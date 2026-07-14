import { Router } from 'express';
import { createChat, getChats, getMessages, deleteChat, streamChatResponse } from '../controllers/chatController';
import { protect } from '../middleware/authMiddleware';

const router = Router();

router.post('/', protect, createChat);
router.get('/', protect, getChats);
router.get('/:chatId/messages', protect, getMessages);
router.delete('/:chatId', protect, deleteChat);
router.post('/stream', protect, streamChatResponse);

export default router;
