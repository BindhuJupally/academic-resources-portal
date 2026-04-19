import mongoose from 'mongoose';
import QuestionPaper from '../models/questionPaper.js';

export const uploadPaper = async (req, res) => {
  console.log('--- Upload Controller ---');
  try {
    console.log('req.body:', req.body);
    console.log('req.files:', req.files);
    console.log('req.user:', req.user);

    if (!req.files || !req.files.file) {
      console.log('No file received by controller.');
      return res.status(400).json({ error: 'No file uploaded.' });
    }
    if (!req.user) {
      console.log('No user object in request.');
      return res.status(500).json({ error: 'User not authenticated correctly.' });
    }

    const mainFile = req.files.file[0];
    const bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db);

    // Upload main file to GridFS
    const fileId = await new Promise((resolve, reject) => {
      const uploadStream = bucket.openUploadStream(mainFile.originalname, {
        contentType: mainFile.mimetype,
      });
      uploadStream.end(mainFile.buffer);
      uploadStream.on('finish', () => resolve(uploadStream.id));
      uploadStream.on('error', reject);
    });

    console.log('File uploaded to GridFS with ID:', fileId);

    // Upload thumbnail if provided
    let thumbnailId = null;
    if (req.files.thumbnail) {
      try {
        const thumbnailFile = req.files.thumbnail[0];
        thumbnailId = await new Promise((resolve, reject) => {
          const uploadStream = bucket.openUploadStream(`thumbnail_${Date.now()}.jpg`, {
            contentType: thumbnailFile.mimetype,
            metadata: { type: 'thumbnail', originalFileId: fileId },
          });
          uploadStream.end(thumbnailFile.buffer);
          uploadStream.on('finish', () => resolve(uploadStream.id));
          uploadStream.on('error', reject);
        });
        console.log('Thumbnail uploaded to GridFS with ID:', thumbnailId);
      } catch (thumbErr) {
        console.error('Thumbnail upload failed, continuing without thumbnail:', thumbErr.message);
        thumbnailId = null;
      }
    }

    const { regulation, academicYear, branch, course, examination, paperType } = req.body;

    const paper = new QuestionPaper({
      fileId,
      fileType: mainFile.mimetype,
      thumbnailId,
      regulation,
      academicYear,
      branch,
      course,
      examination,
      paperType,
      uploadedBy: req.user.userId,
    });

    await paper.save();
    console.log('Paper saved successfully.');

    res.status(201).json({ message: 'Uploaded successfully' });
  } catch (err) {
    console.error('Error in upload controller:', err);
    res.status(500).json({ error: err.message });
  }
};
