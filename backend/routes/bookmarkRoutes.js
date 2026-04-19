import express from 'express';
import { saveBookmark, getSavedPapers } from '../controllers/bookmarkController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

router.post('/', auth, saveBookmark);
router.get('/saved/:userId', auth, getSavedPapers);

export default router;
