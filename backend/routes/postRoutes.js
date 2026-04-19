import express from 'express';
import auth from '../middleware/auth.js';
import {
  createPost,
  createComment,
  getPosts,
  getComments,
  getPost,
  votePost,
  deletePost,
} from '../controllers/postController.js';

const router = express.Router();

// All routes require authentication
router.use(auth);

// Post routes
router.post('/', createPost);
router.get('/', getPosts);
router.get('/:postId', getPost);
router.delete('/:postId', deletePost);

// Comment routes
router.post('/:postId/comments', createComment);
router.get('/:postId/comments', getComments);

// Vote routes (works for both posts and comments)
router.post('/:postId/vote', votePost);

export default router;
