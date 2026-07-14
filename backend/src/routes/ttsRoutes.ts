import { Router } from 'express';
import { generateSpeech } from '../controllers/ttsController';
import { protect } from '../middleware/authMiddleware';

const router = Router();

router.post('/', protect, generateSpeech);

export default router;
