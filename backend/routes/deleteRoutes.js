import express from 'express';
import { deletePaper } from '../controllers/deleteController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

router.delete('/:id', auth, deletePaper);

export default router;
