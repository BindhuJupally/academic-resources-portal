import express from 'express';
import { getFile } from '../controllers/fileController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// Protected route - requires authentication
router.get('/:fileId', auth, getFile);

export default router;
