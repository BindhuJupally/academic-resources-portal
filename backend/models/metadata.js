import mongoose from 'mongoose';

const metadataSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true,
    enum: ['regulation', 'course', 'branch', 'examination', 'paperType'],
  },
  value: {
    type: String,
    required: true,
  }
});

// Ensure unique value per type
metadataSchema.index({ type: 1, value: 1 }, { unique: true });

export default mongoose.model('Metadata', metadataSchema);
