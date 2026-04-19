import mongoose from 'mongoose';

const voteSchema = new mongoose.Schema({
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
  voteType: {
    type: String,
    enum: ['up', 'down'],
    required: true,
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

// Unique compound index: one vote per user per paper
voteSchema.index({ paperId: 1, userId: 1 }, { unique: true });

export default mongoose.model('Vote', voteSchema);
