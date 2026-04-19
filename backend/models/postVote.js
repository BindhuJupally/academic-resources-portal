import mongoose from 'mongoose';

const postVoteSchema = new mongoose.Schema({
  postId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post',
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

// Unique compound index: one vote per user per post
postVoteSchema.index({ postId: 1, userId: 1 }, { unique: true });

export default mongoose.model('PostVote', postVoteSchema);
