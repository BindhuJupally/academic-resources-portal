import express from 'express';
import { uploadWithThumbnail } from '../middleware/upload.js';
import { uploadPaper } from '../controllers/uploadController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

router.post(
  '/upload',
  auth,
  uploadWithThumbnail.fields([
    { name: 'file', maxCount: 1 },
    { name: 'thumbnail', maxCount: 1 },
  ]),
  uploadPaper,
);

export default router;
