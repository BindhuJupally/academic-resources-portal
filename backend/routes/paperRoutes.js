import express from 'express';
import { getPaper } from '../controllers/paperController.js';
import auth from '../middleware/auth.js'; // Optional: if you want protection. User didn't specify, but existing routes use it.
// Papers might be public? Search is auth protected?
// server.js: router.get("/search", auth, ...)
// So viewing should probably be auth protected too?
// I'll add auth for now to be safe, consistent with searchRoutes.

const router = express.Router();

// GET /paper/:id?download=true
router.get('/:id', auth, getPaper);

export default router;
