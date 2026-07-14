import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { TtsService } from '../services/ttsService';
import { resolveKeys } from './settingsController';
import VoiceProfile from '../models/VoiceProfile';
import path from 'path';
import fs from 'fs';

export const generateSpeech = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { text, voiceId } = req.body;
    if (!text) {
      res.status(400).json({ message: 'No text provided' });
      return;
    }

    const { elevenLabsKey, gradiumKey, settings } = await resolveKeys(req.user.id);
    const targetVoiceId = voiceId || settings?.activeVoiceId || 'default';
    const speed = settings?.speakingSpeed || 1.0;

    // Resolve voice provider from DB
    const voiceProfile = await VoiceProfile.findOne({ voiceId: targetVoiceId });
    let isElevenLabs = false;
    let isGradium = false;
    let isLocal = false;

    if (voiceProfile) {
      isElevenLabs = voiceProfile.provider === 'elevenlabs';
      isGradium = voiceProfile.provider === 'gradium';
      isLocal = voiceProfile.provider === 'local';
    } else {
      isElevenLabs = targetVoiceId !== 'default' && targetVoiceId.length > 15 && 
                     !targetVoiceId.startsWith('fallback') && 
                     !targetVoiceId.startsWith('local');
      isGradium = targetVoiceId.startsWith('gradium_');
      isLocal = targetVoiceId.startsWith('local');
    }

    let audioBuffer: Buffer | null = null;

    if (isElevenLabs && elevenLabsKey && targetVoiceId !== 'default' && !targetVoiceId.startsWith('fallback')) {
      const provider = TtsService.getProvider('elevenlabs', elevenLabsKey);
      audioBuffer = await provider.generateSpeech(text, targetVoiceId, speed);
    } else if (isGradium && gradiumKey) {
      const provider = TtsService.getProvider('gradium', gradiumKey);
      audioBuffer = await provider.generateSpeech(text, targetVoiceId, speed);
    } else if (isLocal) {
      const provider = TtsService.getProvider('local');
      audioBuffer = await provider.generateSpeech(text, targetVoiceId, speed);
    }

    if (audioBuffer) {
      // Save the audio buffer to the uploads directory
      const filename = `speech-${Date.now()}-${Math.round(Math.random() * 1e9)}.mp3`;
      const filepath = path.join(__dirname, '../../uploads', filename);

      await fs.promises.writeFile(filepath, audioBuffer);

      const protocol = req.headers['x-forwarded-proto'] || req.protocol;
      const host = req.get('host');
      const audioUrl = `${protocol}://${host}/uploads/${filename}`;

      res.status(200).json({ audioUrl, text });
      return;
    }

    // Default Fallback (Frontend Web Speech API synthesis)
    res.status(200).json({ audioUrl: '', text, fallback: true });
  } catch (error: any) {
    console.error('TTS Generation Error:', error);
    res.status(500).json({ message: 'Text-to-speech failed', error: error.message });
  }
};
