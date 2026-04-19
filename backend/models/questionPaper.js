import mongoose from 'mongoose';

const questionPaperSchema = new mongoose.Schema({
  fileId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
  },
  fileType: String,
  thumbnailId: {
    type: mongoose.Schema.Types.ObjectId,
    required: false,
  },
  regulation: String,
  academicYear: String,
  branch: String,
  course: String,
  examination: String,
  paperType: String,
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  uploadedAt: {
    type: Date,
    default: Date.now,
  },
  upvotes: {
    type: Number,
    default: 0,
  },
  downvotes: {
    type: Number,
    default: 0,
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

export default mongoose.model('QuestionPaper', questionPaperSchema);
