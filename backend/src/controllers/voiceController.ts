import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import VoiceProfile from '../models/VoiceProfile';
import Settings from '../models/Settings';
import { TtsService } from '../services/ttsService';
import { OpenAiService } from '../services/openaiService';
import { resolveKeys } from './settingsController';
import fs from 'fs';
import path from 'path';

export const createVoiceProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { name, description, voiceId: customVoiceId, provider } = req.body;
    if (!name) {
      res.status(400).json({ message: 'Voice name is required' });
      return;
    }

    // Direct registration of existing ElevenLabs or Gradium voice ID
    if (customVoiceId) {
      const newProfile = await VoiceProfile.create({
        userId: req.user.id,
        name,
        description,
        voiceId: customVoiceId,
        provider: provider || 'elevenlabs',
        sampleUrls: [],
        refText: `Custom Linked Voice ID (${provider || 'elevenlabs'})`,
      });
      res.status(201).json(newProfile);
      return;
    }

    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      res.status(400).json({ message: 'Please upload at least one voice recording sample' });
      return;
    }

    const samplePaths = files.map((file) => file.path);
    const { elevenLabsKey, openAiKey, gradiumKey } = await resolveKeys(req.user.id);

    let voiceId = `local_voice_${Date.now()}`;
    let finalProvider: 'elevenlabs' | 'fallback' | 'local' | 'gradium' = 'local';

    if (gradiumKey) {
      try {
        const provider = TtsService.getProvider('gradium', gradiumKey);
        voiceId = await provider.cloneVoice(name, samplePaths);
        finalProvider = 'gradium';
      } catch (err) {
        console.warn('Gradium voice cloning failed, falling back...', err);
      }
    }

    if (finalProvider === 'local' && elevenLabsKey) {
      try {
        const provider = TtsService.getProvider('elevenlabs', elevenLabsKey);
        voiceId = await provider.cloneVoice(name, samplePaths);
        finalProvider = 'elevenlabs';
      } catch (err) {
        console.warn('ElevenLabs voice cloning failed, creating local profile stub.', err);
        finalProvider = 'local';
        voiceId = `local_voice_${Date.now()}`;
      }
    }

    // Transcribe first sample clip to use as reference text for local F5-TTS
    let refText = 'This is a sample recording of my voice.';
    if (samplePaths[0] && openAiKey) {
      try {
        refText = await OpenAiService.transcribeAudio(samplePaths[0], openAiKey);
      } catch (transcribeErr) {
        console.warn('Failed to transcribe reference voice sample, using default refText:', transcribeErr);
      }
    }

    // Generate static file URLs for saved samples
    const protocol = req.headers['x-forwarded-proto'] || req.protocol;
    const host = req.get('host');
    const sampleUrls = files.map((file) => `${protocol}://${host}/uploads/${file.filename}`);

    const newProfile = await VoiceProfile.create({
      userId: req.user.id,
      name,
      description,
      voiceId,
      provider: finalProvider,
      sampleUrls,
      refText,
    });

    res.status(201).json(newProfile);
  } catch (error: any) {
    console.error('Error creating voice profile:', error);
    res.status(500).json({ message: 'Failed to create voice profile', error: error.message });
  }
};

export const getVoiceProfiles = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const profiles = await VoiceProfile.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.status(200).json(profiles);
  } catch (error: any) {
    console.error('Error fetching voice profiles:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const deleteVoiceProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { id } = req.params;
    const profile = await VoiceProfile.findOne({ _id: id, userId: req.user.id });

    if (!profile) {
      res.status(404).json({ message: 'Voice profile not found' });
      return;
    }

    // If active voice is deleted, reset settings active voice
    const settings = await Settings.findOne({ userId: req.user.id });
    if (settings && settings.activeVoiceId === profile.voiceId) {
      settings.activeVoiceId = 'default';
      await settings.save();
    }

    // Call ElevenLabs to delete if using elevenlabs provider
    if (profile.provider === 'elevenlabs') {
      const { elevenLabsKey } = await resolveKeys(req.user.id);
      if (elevenLabsKey) {
        const provider = TtsService.getProvider('elevenlabs', elevenLabsKey);
        await provider.deleteVoice(profile.voiceId);
      }
    }

    // Delete static samples from disk
    profile.sampleUrls.forEach((url) => {
      try {
        const filename = url.split('/uploads/')[1];
        if (filename) {
          const filepath = path.join(__dirname, '../../uploads', filename);
          if (fs.existsSync(filepath)) {
            fs.unlinkSync(filepath);
          }
        }
      } catch (err) {
        console.error('Failed to delete sample file:', err);
      }
    });

    await VoiceProfile.deleteOne({ _id: id });
    res.status(200).json({ message: 'Voice profile deleted successfully' });
  } catch (error: any) {
    console.error('Error deleting voice profile:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const toggleVoiceActive = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { voiceId } = req.body;
    if (!voiceId) {
      res.status(400).json({ message: 'voiceId is required' });
      return;
    }

    // Reset other active status in profiles for safety
    await VoiceProfile.updateMany({ userId: req.user.id }, { isActive: false });

    if (voiceId !== 'default') {
      const profile = await VoiceProfile.findOneAndUpdate(
        { userId: req.user.id, voiceId },
        { isActive: true },
        { new: true }
      );

      if (!profile) {
        res.status(404).json({ message: 'Voice profile not found' });
        return;
      }
    }

    // Update settings activeVoiceId
    const settings = await Settings.findOne({ userId: req.user.id });
    if (settings) {
      settings.activeVoiceId = voiceId;
      await settings.save();
    }

    res.status(200).json({ message: 'Active voice updated successfully', activeVoiceId: voiceId });
  } catch (error: any) {
    console.error('Error toggling voice status:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
