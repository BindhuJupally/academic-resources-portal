import mongoose from 'mongoose';
import path from 'path';

// Map file extensions to MIME types for proper browser display
const getMimeType = (filename) => {
  const ext = path.extname(filename).toLowerCase();
  const mimeTypes = {
    '.pdf': 'application/pdf',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.txt': 'text/plain',
    '.doc': 'application/msword',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  };
  return mimeTypes[ext] || 'application/octet-stream';
};

export const getFile = async (req, res) => {
  try {
    const { fileId } = req.params;

    if (!fileId || !mongoose.Types.ObjectId.isValid(fileId)) {
      return res.status(400).json({ error: 'Invalid file ID' });
    }

    const bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db);
    const objectId = new mongoose.Types.ObjectId(fileId);

    // Check if file exists
    const files = await mongoose.connection.db.collection('fs.files').findOne({
      _id: objectId,
    });

    if (!files) {
      console.log('File not found with ID:', fileId);
      return res.status(404).json({ error: 'File not found' });
    }

    // Use content type stored during upload (from browser file.type)
    // Fallback to filename-based detection if not available
    let contentType = files.contentType;
    if (!contentType || contentType === 'application/octet-stream') {
      contentType = getMimeType(files.filename || fileId);
    }

    console.log('Fetching file:', fileId, 'Content-Type:', contentType, 'Filename:', files.filename);

    // Set appropriate headers for browser display
    res.set('Content-Type', contentType);
    res.set('Content-Length', files.length);

    // Always display inline in browser (unless download param is set)
    const isDownload = req.query.download === 'true';
    const disposition = isDownload ? 'attachment' : 'inline';
    res.set('Content-Disposition', `${disposition}; filename="${files.filename || fileId}"`);

    // Enable caching for files
    if (!isDownload) {
      res.set('Cache-Control', 'public, max-age=31536000');
    }

    // Stream file from GridFS
    const downloadStream = bucket.openDownloadStream(objectId);

    downloadStream.on('error', (err) => {
      console.error('Error streaming file:', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Error retrieving file' });
      }
    });

    downloadStream.pipe(res);
  } catch (err) {
    console.error('Error in file controller:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: err.message });
    }
  }
};
