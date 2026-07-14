import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import Chat from '../models/Chat';
import Message from '../models/Message';
import VoiceProfile from '../models/VoiceProfile';

export const getStats = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const userId = req.user.id;

    // Counts
    const totalConversations = await Chat.countDocuments({ userId });
    const totalVoiceProfiles = await VoiceProfile.countDocuments({ userId });

    // Count all messages in user's chats
    const chats = await Chat.find({ userId });
    const chatIds = chats.map((c) => c._id);
    const totalMessages = await Message.countDocuments({ chatId: { $in: chatIds } });

    // Calculate usage minutes (simulated based on message counts)
    const messagesWithAudio = await Message.countDocuments({
      chatId: { $in: chatIds },
      audioUrl: { $ne: '' },
    });
    const usageMinutes = Math.ceil((messagesWithAudio * 15) / 60); // Assumes ~15s per voice response

    res.status(200).json({
      totalConversations,
      totalVoiceProfiles,
      totalMessages,
      usageMinutes,
    });
  } catch (error: any) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const searchChats = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { query } = req.query;
    if (!query) {
      res.status(400).json({ message: 'Search query is required' });
      return;
    }

    const regex = new RegExp(query as string, 'i');

    // Find chats for the user
    const userChats = await Chat.find({ userId: req.user.id });
    const chatIds = userChats.map((c) => c._id);

    // Find messages matching text query
    const matchingMessages = await Message.find({
      chatId: { $in: chatIds },
      text: { $regex: regex },
    });

    const matchingChatIdsFromMessages = matchingMessages.map((m) => m.chatId.toString());

    // Find chats matching title or having matching messages
    const matchedChats = await Chat.find({
      userId: req.user.id,
      $or: [
        { title: { $regex: regex } },
        { _id: { $in: matchingChatIdsFromMessages } },
      ],
    }).sort({ updatedAt: -1 });

    res.status(200).json(matchedChats);
  } catch (error: any) {
    console.error('Error searching chats:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const togglePinChat = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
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

    chat.isPinned = !chat.isPinned;
    await chat.save();

    res.status(200).json(chat);
  } catch (error: any) {
    console.error('Error toggling pin:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const toggleFavoriteChat = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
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

    chat.isFavorite = !chat.isFavorite;
    await chat.save();

    res.status(200).json(chat);
  } catch (error: any) {
    console.error('Error toggling favorite:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
