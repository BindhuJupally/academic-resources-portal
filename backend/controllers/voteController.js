import mongoose from 'mongoose';
import QuestionPaper from '../models/questionPaper.js';
import Vote from '../models/vote.js';

export const votePaper = async (req, res) => {
  try {
    const { paperId, voteType } = req.body;
    const userId = req.user.userId;

    // Validate voteType
    if (!['up', 'down'].includes(voteType)) {
      return res.status(400).json({ error: 'Invalid vote type' });
    }

    // Check if paper exists
    const paper = await QuestionPaper.findById(paperId);
    if (!paper) return res.status(404).json({ error: 'Paper not found' });

    // Check for existing vote
    const existingVote = await Vote.findOne({ paperId, userId });

    if (existingVote) {
      if (existingVote.voteType === voteType) {
        // Remove vote (toggle off)
        await Vote.deleteOne({ _id: existingVote._id });
        if (voteType === 'up') {
          await QuestionPaper.findByIdAndUpdate(paperId, { $inc: { upvotes: -1 } });
        } else {
          await QuestionPaper.findByIdAndUpdate(paperId, { $inc: { downvotes: -1 } });
        }
      } else {
        // Change vote
        const oldType = existingVote.voteType;
        existingVote.voteType = voteType;
        existingVote.updatedAt = new Date();
        await existingVote.save();

        // Update counts atomically
        const updates = {};
        if (oldType === 'up') updates.$inc = { upvotes: -1, downvotes: 1 };
        else updates.$inc = { upvotes: 1, downvotes: -1 };

        await QuestionPaper.findByIdAndUpdate(paperId, updates);
      }
    } else {
      // Add new vote
      await Vote.create({ paperId, userId, voteType });

      if (voteType === 'up') {
        await QuestionPaper.findByIdAndUpdate(paperId, { $inc: { upvotes: 1 } });
      } else {
        await QuestionPaper.findByIdAndUpdate(paperId, { $inc: { downvotes: 1 } });
      }
    }

    // Return updated paper with vote counts and user's current vote
    const updatedPaper = await QuestionPaper.findById(paperId).select('upvotes downvotes');
    const userVote = await Vote.findOne({ paperId, userId }).select('voteType');

    res.json({
      upvotes: updatedPaper.upvotes,
      downvotes: updatedPaper.downvotes,
      userVote: userVote ? userVote.voteType : null,
    });
  } catch (err) {
    console.error('Vote error:', err);
    res.status(500).json({ error: 'Voting failed' });
  }
};

export const getLikedPapers = async (req, res) => {
  try {
    const { userId } = req.params;
    const { page } = req.query;
    const currentUserId = req.user.userId;

    const currentPage = parseInt(page) || 1;
    const PAGE_SIZE = 20;

    // First, find all upvotes by the specified user
    const upvotes = await Vote.find({ userId, voteType: 'up' })
      .sort({ updatedAt: -1 })
      .skip((currentPage - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .select('paperId');

    const paperIds = upvotes.map((v) => v.paperId);

    // Get the total count of liked papers for pagination
    const totalCount = await Vote.countDocuments({ userId, voteType: 'up' });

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
            email: 1,
          },
        },
      },
    ]);

    // Re-sort papers based on the order of upvotes (newest liked first)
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
    console.error('Get liked papers error:', err);
    res.status(500).json({ error: 'Failed to fetch liked papers' });
  }
};
