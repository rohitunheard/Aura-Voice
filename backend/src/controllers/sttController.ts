import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { OpenAiService } from '../services/openaiService';
import { resolveKeys } from './settingsController';
import fs from 'fs';

export const transcribeAudio = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    if (!req.file) {
      res.status(400).json({ message: 'No audio file provided' });
      return;
    }

    const { openAiKey } = await resolveKeys(req.user.id);
    if (!openAiKey) {
      res.status(400).json({ message: 'OpenAI API key not configured. Add it in Settings.' });
      return;
    }

    const transcription = await OpenAiService.transcribeAudio(req.file.path, openAiKey);

    // Clean up temporary file asynchronously
    fs.unlink(req.file.path, (err) => {
      if (err) console.error('Failed to delete temp audio file:', err);
    });

    res.status(200).json({ text: transcription });
  } catch (error: any) {
    console.error('STT Error:', error);
    if (req.file) {
      fs.unlink(req.file.path, () => {});
    }
    res.status(500).json({ message: 'Speech-to-text failed', error: error.message });
  }
};
