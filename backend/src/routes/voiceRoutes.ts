import { Router } from 'express';
import { createVoiceProfile, getVoiceProfiles, deleteVoiceProfile, toggleVoiceActive } from '../controllers/voiceController';
import { protect } from '../middleware/authMiddleware';
import { upload } from '../middleware/upload';

const router = Router();

router.post('/', protect, upload.array('files', 5), createVoiceProfile);
router.get('/', protect, getVoiceProfiles);
router.delete('/:id', protect, deleteVoiceProfile);
router.post('/activate', protect, toggleVoiceActive);

export default router;
