import express from 'express';
import { getMetadata, addMetadata, updateMetadata, deleteMetadata } from '../controllers/metadataController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

const isAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ error: 'Forbidden: Admin access required' });
  }
};

router.get('/', getMetadata);
router.post('/', auth, isAdmin, addMetadata);
router.put('/:type/:id', auth, isAdmin, updateMetadata);
router.delete('/:type/:id', auth, isAdmin, deleteMetadata);

export default router;
