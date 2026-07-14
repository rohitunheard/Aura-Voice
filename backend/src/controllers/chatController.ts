import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import Chat from '../models/Chat';
import Message from '../models/Message';
import VoiceProfile from '../models/VoiceProfile';
import { OpenAiService } from '../services/openaiService';
import { resolveKeys } from './settingsController';
import { TtsService } from '../services/ttsService';
import path from 'path';
import fs from 'fs';

export const createChat = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { title } = req.body;
    const chat = await Chat.create({
      userId: req.user.id,
      title: title || 'New Conversation',
    });

    res.status(201).json(chat);
  } catch (error: any) {
    console.error('Error creating chat:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const getChats = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const chats = await Chat.find({ userId: req.user.id }).sort({ updatedAt: -1 });
    res.status(200).json(chats);
  } catch (error: any) {
    console.error('Error fetching chats:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const getMessages = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { chatId } = req.params;
    const messages = await Message.find({ chatId }).sort({ createdAt: 1 });
    res.status(200).json(messages);
  } catch (error: any) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const deleteChat = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { chatId } = req.params;
    const chat = await Chat.findOne({ _id: chatId, userId: req.user.id });

    if (!chat) {
      res.status(404).json({ message: 'Chat not found' });
      return;
    }

    // Delete messages
    await Message.deleteMany({ chatId });
    await Chat.deleteOne({ _id: chatId });

    res.status(200).json({ message: 'Conversation deleted successfully' });
  } catch (error: any) {
    console.error('Error deleting chat:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const streamChatResponse = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { chatId, messageText } = req.body;
    if (!chatId || !messageText) {
      res.status(400).json({ message: 'Missing chatId or messageText' });
      return;
    }

    // Resolve API keys and settings
    const { openAiKey, elevenLabsKey, gradiumKey, settings } = await resolveKeys(req.user.id);
    if (!openAiKey) {
      res.status(400).json({ message: 'OpenAI API Key is missing. Configure it in settings.' });
      return;
    }

    // 1. Fetch Chat and past messages for context
    const chat = await Chat.findOne({ _id: chatId, userId: req.user.id });
    if (!chat) {
      res.status(404).json({ message: 'Conversation not found' });
      return;
    }

    // Save user's message
    await Message.create({
      chatId,
      sender: 'user',
      text: messageText,
    });

    const pastMessages = await Message.find({ chatId }).sort({ createdAt: 1 }).limit(20);
    const messagesPayload = pastMessages.map((msg) => ({
      role: (msg.sender === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
      content: msg.text,
    }));

    // Setup SSE Headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const systemPrompt = settings?.aiPersonality || 'You are a helpful assistant.';
    const temperature = settings?.temperature !== undefined ? settings.temperature : 0.7;

    // Get stream from OpenAI
    const stream = await OpenAiService.getStreamedChatCompletion(
      messagesPayload,
      systemPrompt,
      temperature,
      openAiKey
    );

    let assistantReplyText = '';

    stream.on('data', async (chunk: any) => {
      const lines = chunk.toString().split('\n').filter((line: string) => line.trim() !== '');
      for (const line of lines) {
        const message = line.replace(/^data: /, '');
        if (message === '[DONE]') {
          break;
        }
        try {
          const parsed = JSON.parse(message);
          const content = parsed.choices[0]?.delta?.content || '';
          if (content) {
            assistantReplyText += content;
            res.write(`data: ${JSON.stringify({ text: content })}\n\n`);
          }
        } catch (err) {
          // Chunk splitting boundary issue, skip parse
        }
      }
    });

    stream.on('end', async () => {
      // 2. Save assistant's message in MongoDB
      const dbMessage = await Message.create({
        chatId,
        sender: 'assistant',
        text: assistantReplyText,
      });

      // Update chat's updatedAt timestamp
      chat.updatedAt = new Date();
      // If title is default, set a dynamic title
      if (chat.title === 'New Conversation') {
        chat.title = messageText.length > 30 ? messageText.substring(0, 30) + '...' : messageText;
      }
      await chat.save();

      // 3. Generate Speech Audio if configured
      let audioUrl = '';
      const targetVoiceId = settings?.activeVoiceId || 'default';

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
      const speed = settings?.speakingSpeed || 1.0;

      try {
        if (isElevenLabs && elevenLabsKey && targetVoiceId !== 'default' && !targetVoiceId.startsWith('fallback')) {
          const provider = TtsService.getProvider('elevenlabs', elevenLabsKey);
          audioBuffer = await provider.generateSpeech(assistantReplyText, targetVoiceId, speed);
        } else if (isGradium && gradiumKey) {
          const provider = TtsService.getProvider('gradium', gradiumKey);
          audioBuffer = await provider.generateSpeech(assistantReplyText, targetVoiceId, speed);
        } else if (isLocal) {
          const provider = TtsService.getProvider('local');
          audioBuffer = await provider.generateSpeech(assistantReplyText, targetVoiceId, speed);
        }

        if (audioBuffer) {
          const filename = `speech-${dbMessage._id}.mp3`;
          const filepath = path.join(__dirname, '../../uploads', filename);
          await fs.promises.writeFile(filepath, audioBuffer);

          const protocol = req.headers['x-forwarded-proto'] || req.protocol;
          const host = req.get('host');
          audioUrl = `${protocol}://${host}/uploads/${filename}`;

          // Save audioUrl to db message
          dbMessage.audioUrl = audioUrl;
          await dbMessage.save();
        }
      } catch (err) {
        console.error('Speech synthesis failed inside end stream:', err);
      }

      // Write final metadata block containing audio info and end SSE stream
      res.write(
        `data: ${JSON.stringify({
          done: true,
          audioUrl,
          messageId: dbMessage._id.toString(),
        })}\n\n`
      );
      res.end();
    });

    stream.on('error', (err: any) => {
      console.error('OpenAI stream error:', err);
      res.write(`data: ${JSON.stringify({ error: 'Stream failed' })}\n\n`);
      res.end();
    });
  } catch (error: any) {
    console.error('Chat response error:', error);
    res.status(500).json({ message: 'Failed to generate chat response', error: error.message });
  }
};
