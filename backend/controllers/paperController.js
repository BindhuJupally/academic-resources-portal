import QuestionPaper from '../models/questionPaper.js';

export const getPaper = async (req, res) => {
  try {
    const { id } = req.params;
    const paper = await QuestionPaper.findById(id).populate('uploadedBy', 'name email');

    if (!paper) {
      return res.status(404).json({ error: 'Paper not found' });
    }

    // Return paper metadata only
    // Use /api/file/:fileId to retrieve the actual file
    res.status(200).json(paper);
  } catch (err) {
    console.error('Error fetching paper:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
