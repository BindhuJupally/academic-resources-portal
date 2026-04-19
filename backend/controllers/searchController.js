import QuestionPaper from '../models/questionPaper.js';
import mongoose from 'mongoose';

export const searchPapers = async (req, res) => {
  try {
    const { regulation, academicYear, branch, course, examination, paperType, uploadedBy, page, sort } = req.query;
    const userId = new mongoose.Types.ObjectId(req.user.userId);

    let matchStage = {
      deleted: false
    };

    if (regulation) matchStage.regulation = regulation;
    if (academicYear) matchStage.academicYear = academicYear;
    if (branch) matchStage.branch = branch;
    if (course) matchStage.course = course;
    if (examination) matchStage.examination = examination;
    if (paperType) matchStage.paperType = paperType;
    if (uploadedBy) matchStage.uploadedBy = new mongoose.Types.ObjectId(uploadedBy);

    const currentPage = parseInt(page) || 1;
    const PAGE_SIZE = 20;
    console.log({ filter: matchStage, page: currentPage, sort });

    // Determine sort stage based on sort parameter
    let sortStage = { uploadedAt: -1 }; // default: newest first
    if (sort === 'votes') {
      sortStage = { upvotes: -1, uploadedAt: -1 };
    } else if (sort === 'downvotes') {
      // Only admins can sort by downvotes
      if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Only admins can sort by downvotes' });
      }
      sortStage = { downvotes: -1, uploadedAt: -1 };
    }

    // Get total count
    const totalCount = await QuestionPaper.countDocuments(matchStage);

    // Aggregation pipeline with $lookup for votes
    const papers = await QuestionPaper.aggregate([
      { $match: matchStage },
      {
        $lookup: {
          from: 'votes',
          let: { paperId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$paperId', '$$paperId'] },
                    { $eq: ['$userId', userId] }
                  ]
                }
              }
            },
            { $project: { voteType: 1 } }
          ],
          as: 'userVote'
        }
      },
      {
        $addFields: {
          userVote: {
            $cond: [
              { $gt: [{ $size: '$userVote' }, 0] },
              { $arrayElemAt: ['$userVote.voteType', 0] },
              null
            ]
          }
        }
      },
      { $lookup: { from: 'users', localField: 'uploadedBy', foreignField: '_id', as: 'uploadedBy' } },
      { $unwind: '$uploadedBy' },
      {
        $project: {
          _id: 1,
          fileId: 1,
          fileType: 1,
          thumbnailId: 1,
          regulation: 1,
          academicYear: 1,
          branch: 1,
          course: 1,
          examination: 1,
          paperType: 1,
          uploadedAt: 1,
          upvotes: 1,
          downvotes: 1,
          userVote: 1,
          uploadedBy: {
            _id: 1,
            name: 1,
            email: 1
          }
        }
      },
      { $sort: sortStage },
      { $skip: (currentPage - 1) * PAGE_SIZE },
      { $limit: PAGE_SIZE }
    ]);

    const totalPages = Math.ceil(totalCount / PAGE_SIZE);

    res.status(200).json({
      papers,
      currentPage,
      totalPages,
      pageSize: PAGE_SIZE,
      totalCount,
    });
  } catch (err) {
    console.error('Search error:', err);
    res.status(500).json({ error: 'Search failed' });
  }
};
