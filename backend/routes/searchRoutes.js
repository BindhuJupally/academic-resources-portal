import express from 'express';
import { searchPapers } from '../controllers/searchController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

router.get('/', auth, searchPapers);

export default router;
