import mongoose from 'mongoose';
import QuestionPaper from '../models/questionPaper.js';
import Bookmark from '../models/bookmark.js';
import Vote from '../models/vote.js';

export const saveBookmark = async (req, res) => {
  try {
    const { paperId } = req.body;
    const userId = req.user.userId;

    // Check if paper exists
    const paper = await QuestionPaper.findById(paperId);
    if (!paper) return res.status(404).json({ error: 'Paper not found' });

    // Check for existing bookmark
    const existingBookmark = await Bookmark.findOne({ paperId, userId });

    if (existingBookmark) {
      // Remove bookmark (toggle off)
      await Bookmark.deleteOne({ _id: existingBookmark._id });
    } else {
      // Add new bookmark
      await Bookmark.create({ paperId, userId });
    }

    res.json({ isBookmarked: !existingBookmark });
  } catch (err) {
    console.error('Bookmark error:', err);
    res.status(500).json({ error: 'Bookmark operation failed' });
  }
};

export const getSavedPapers = async (req, res) => {
  try {
    const { userId } = req.params;
    const { page } = req.query;
    const currentUserId = req.user.userId;

    const currentPage = parseInt(page) || 1;
    const PAGE_SIZE = 20;

    // First, find all bookmarks by the specified user
    const bookmarks = await Bookmark.find({ userId })
      .sort({ updatedAt: -1 })
      .skip((currentPage - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .select('paperId');

    const paperIds = bookmarks.map((b) => b.paperId);

    // Get the total count of bookmarked papers for pagination
    const totalCount = await Bookmark.countDocuments({ userId });

    // Fetch the actual paper details
    const papers = await QuestionPaper.aggregate([
      { $match: { _id: { $in: paperIds }, deleted: false } },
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
                    { $eq: ['$userId', new mongoose.Types.ObjectId(currentUserId)] },
                  ],
                },
              },
            },
            { $project: { voteType: 1 } },
          ],
          as: 'userVote',
        },
      },
      {
        $addFields: {
          userVote: {
            $cond: [
              { $gt: [{ $size: '$userVote' }, 0] },
              { $arrayElemAt: ['$userVote.voteType', 0] },
              null,
            ],
          },
        },
      },
      {
        $lookup: {
          from: 'bookmarks',
          let: { paperId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$paperId', '$$paperId'] },
                    { $eq: ['$userId', new mongoose.Types.ObjectId(currentUserId)] },
                  ],
                },
              },
            },
          ],
          as: 'userBookmark',
        },
      },
      {
        $addFields: {
          isBookmarked: { $gt: [{ $size: '$userBookmark' }, 0] },
        },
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
          isBookmarked: 1,
          uploadedBy: {
            _id: 1,
            name: 1,
            email: 1,
          },
        },
      },
    ]);

    // Re-sort papers based on the order of bookmarks (newest bookmarked first)
    const sortedPapers = paperIds
      .map((id) => papers.find((p) => p._id.toString() === id.toString()))
      .filter(Boolean);

    res.status(200).json({
      papers: sortedPapers,
      currentPage,
      totalPages: Math.ceil(totalCount / PAGE_SIZE),
      totalCount,
    });
  } catch (err) {
    console.error('Get saved papers error:', err);
    res.status(500).json({ error: 'Failed to fetch saved papers' });
  }
};
