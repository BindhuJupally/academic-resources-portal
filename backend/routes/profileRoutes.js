import express from 'express';
import auth from '../middleware/auth.js';
import { getProfile } from '../controllers/profileController.js';

const router = express.Router();

router.get('/:userId', auth, getProfile);

export default router;
