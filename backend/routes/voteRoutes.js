import express from 'express';
import { votePaper, getLikedPapers } from '../controllers/voteController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

router.post('/', auth, votePaper);
router.get('/liked/:userId', auth, getLikedPapers);

export default router;
