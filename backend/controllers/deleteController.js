import mongoose from 'mongoose';
import QuestionPaper from '../models/questionPaper.js';

export const deletePaper = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    // Validate paper ID format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid paper ID format' });
    }

    // Find paper by ID
    const paper = await QuestionPaper.findById(id);
    if (!paper) {
      return res.status(404).json({ error: 'Paper not found' });
    }

    // Check if already deleted
    if (paper.deleted) {
      return res.status(410).json({ error: 'Paper already deleted' });
    }

    // Check permission: allow if admin OR owner of paper
    const isAdmin = req.user.role === 'admin';
    const isOwner = paper.uploadedBy.toString() === userId.toString();

    if (!isAdmin && !isOwner) {
      return res.status(403).json({ error: 'Forbidden: You can only delete your own papers' });
    }

    // Soft delete
    paper.deleted = true;
    paper.deletedAt = new Date();
    paper.deletedBy = userId;
    await paper.save();

    res.status(200).json({ message: 'Paper deleted successfully' });
  } catch (err) {
    console.error('Delete error:', err);
    res.status(500).json({ error: 'Delete failed' });
  }
};
