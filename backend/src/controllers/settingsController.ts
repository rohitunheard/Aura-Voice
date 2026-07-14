import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import Settings from '../models/Settings';

export const getSettings = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    let settings = await Settings.findOne({ userId: req.user.id });
    if (!settings) {
      settings = await Settings.create({ userId: req.user.id });
    }

    // Omit sensitive API keys or mask them before sending
    const maskedSettings = settings.toObject();
    if (maskedSettings.openaiApiKey) {
      maskedSettings.openaiApiKey = '••••••••••••••••';
    }
    if (maskedSettings.elevenlabsApiKey) {
      maskedSettings.elevenlabsApiKey = '••••••••••••••••';
    }
    if (maskedSettings.gradiumApiKey) {
      maskedSettings.gradiumApiKey = '••••••••••••••••';
    }

    res.status(200).json(maskedSettings);
  } catch (error: any) {
    console.error('Error fetching settings:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const updateSettings = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const {
      temperature,
      speakingSpeed,
      aiPersonality,
      activeVoiceId,
      theme,
      openaiApiKey,
      elevenlabsApiKey,
      gradiumApiKey,
      useUserKeys,
    } = req.body;

    let settings = await Settings.findOne({ userId: req.user.id });
    if (!settings) {
      settings = new Settings({ userId: req.user.id });
    }

    if (temperature !== undefined) settings.temperature = temperature;
    if (speakingSpeed !== undefined) settings.speakingSpeed = speakingSpeed;
    if (aiPersonality !== undefined) settings.aiPersonality = aiPersonality;
    if (activeVoiceId !== undefined) settings.activeVoiceId = activeVoiceId;
    if (theme !== undefined) settings.theme = theme;
    if (useUserKeys !== undefined) settings.useUserKeys = useUserKeys;

    // Only update API keys if they are not the masked string
    if (openaiApiKey && openaiApiKey !== '••••••••••••••••') {
      settings.openaiApiKey = openaiApiKey;
    }
    if (elevenlabsApiKey && elevenlabsApiKey !== '••••••••••••••••') {
      settings.elevenlabsApiKey = elevenlabsApiKey;
    }
    if (gradiumApiKey && gradiumApiKey !== '••••••••••••••••') {
      settings.gradiumApiKey = gradiumApiKey;
    }

    await settings.save();

    // Mask for response
    const responseSettings = settings.toObject();
    if (responseSettings.openaiApiKey) {
      responseSettings.openaiApiKey = '••••••••••••••••';
    }
    if (responseSettings.elevenlabsApiKey) {
      responseSettings.elevenlabsApiKey = '••••••••••••••••';
    }
    if (responseSettings.gradiumApiKey) {
      responseSettings.gradiumApiKey = '••••••••••••••••';
    }

    res.status(200).json(responseSettings);
  } catch (error: any) {
    console.error('Error updating settings:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Helper utility to resolve keys
export const resolveKeys = async (userId: string) => {
  const settings = await Settings.findOne({ userId });
  const openAiKey = (settings?.useUserKeys && settings.openaiApiKey)
    ? settings.openaiApiKey
    : process.env.OPENAI_API_KEY;

  const elevenLabsKey = (settings?.useUserKeys && settings.elevenlabsApiKey)
    ? settings.elevenlabsApiKey
    : process.env.ELEVENLABS_API_KEY;

  const gradiumKey = (settings?.useUserKeys && settings.gradiumApiKey)
    ? settings.gradiumApiKey
    : process.env.GRADIUM_API_KEY;

  return {
    openAiKey,
    elevenLabsKey,
    gradiumKey,
    settings,
  };
};
