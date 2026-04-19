import mongoose from 'mongoose';

const bookmarkSchema = new mongoose.Schema({
  paperId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'QuestionPaper',
    required: true,
    index: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Unique compound index: one bookmark per user per paper
bookmarkSchema.index({ paperId: 1, userId: 1 }, { unique: true });

export default mongoose.model('Bookmark', bookmarkSchema);
