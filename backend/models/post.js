import mongoose from 'mongoose';

const postSchema = new mongoose.Schema({
  title: {
    type: String,
    maxlength: 100,
    default: null,
    validate: {
      validator: function(value) {
        // If this is a post (parentPostId is null), title is required
        if (this.parentPostId === null) {
          return value && value.trim().length > 0;
        }
        // If this is a comment (parentPostId is not null), title is not required
        return true;
      },
      message: 'Title is required for posts'
    }
  },
  content: {
    type: String,
    required: true,
    maxlength: 1000,
  },
  authorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  parentPostId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post',
    default: null,
    index: true,
  },
  upvotes: {
    type: Number,
    default: 0,
  },
  downvotes: {
    type: Number,
    default: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
  deleted: {
    type: Boolean,
    default: false,
    index: true,
  },
  deletedAt: {
    type: Date,
    default: null,
  },
  deletedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
});

// Index for efficient querying of posts (parentPostId is null for posts)
postSchema.index({ parentPostId: 1, createdAt: -1 });
postSchema.index({ deleted: 1, parentPostId: 1, createdAt: -1 });

export default mongoose.model('Post', postSchema);
