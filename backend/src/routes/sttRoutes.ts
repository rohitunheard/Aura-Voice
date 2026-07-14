import { Router } from 'express';
import { transcribeAudio } from '../controllers/sttController';
import { protect } from '../middleware/authMiddleware';
import { upload } from '../middleware/upload';

const router = Router();

router.post('/', protect, upload.single('audio'), transcribeAudio);

export default router;
