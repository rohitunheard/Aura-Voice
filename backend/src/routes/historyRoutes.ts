import { Router } from 'express';
import { getStats, searchChats, togglePinChat, toggleFavoriteChat } from '../controllers/historyController';
import { protect } from '../middleware/authMiddleware';

const router = Router();

router.get('/stats', protect, getStats);
router.get('/search', protect, searchChats);
router.put('/:chatId/pin', protect, togglePinChat);
router.put('/:chatId/favorite', protect, toggleFavoriteChat);

export default router;
