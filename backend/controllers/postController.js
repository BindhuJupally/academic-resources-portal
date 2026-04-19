import Post from '../models/post.js';
import PostVote from '../models/postVote.js';

// Create a new post
export const createPost = async (req, res) => {
  try {
    const { title, content } = req.body;
    const userId = req.user.userId;

    if (!title || title.trim().length === 0) {
      return res.status(400).json({ message: 'Title is required' });
    }

    if (title.length > 100) {
      return res.status(400).json({ message: 'Title exceeds 100 characters' });
    }

    if (!content || content.trim().length === 0) {
      return res.status(400).json({ message: 'Content is required' });
    }

    if (content.length > 1000) {
      return res.status(400).json({ message: 'Content exceeds 1000 characters' });
    }

    const post = new Post({
      title: title.trim(),
      content: content.trim(),
      authorId: userId,
      parentPostId: null,
    });

    await post.save();

    const populatedPost = await Post.findById(post._id)
      .populate('authorId', 'name email')
      .lean();

    res.status(201).json(populatedPost);
  } catch (error) {
    console.error('Error creating post:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Create a comment on a post
export const createComment = async (req, res) => {
  try {
    const { postId } = req.params;
    const { content } = req.body;
    const userId = req.user.userId;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({ message: 'Content is required' });
    }

    if (content.length > 1000) {
      return res.status(400).json({ message: 'Content exceeds 1000 characters' });
    }

    // Verify the parent post exists and is not deleted
    const parentPost = await Post.findOne({ _id: postId, deleted: false });
    if (!parentPost) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Ensure parent post is a post (not a comment)
    if (parentPost.parentPostId !== null) {
      return res.status(400).json({ message: 'Cannot comment on a comment' });
    }

    const comment = new Post({
      title: null,
      content: content.trim(),
      authorId: userId,
      parentPostId: postId,
    });

    await comment.save();

    const populatedComment = await Post.findById(comment._id)
      .populate('authorId', 'name email')
      .lean();

    res.status(201).json(populatedComment);
  } catch (error) {
    console.error('Error creating comment:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get all posts with pagination and sorting
export const getPosts = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const sortOrder = req.query.sort === 'asc' ? 1 : -1; // default to desc (newest first)
    const skip = (page - 1) * limit;

    const userId = req.user?.userId;

    const posts = await Post.find({ parentPostId: null, deleted: false })
      .sort({ createdAt: sortOrder })
      .skip(skip)
      .limit(limit)
      .populate('authorId', 'name email')
      .lean();

    const total = await Post.countDocuments({ parentPostId: null, deleted: false });

    // Get user's votes for these posts
    let userVotes = {};
    if (userId) {
      const postIds = posts.map(p => p._id);
      const votes = await PostVote.find({ postId: { $in: postIds }, userId }).lean();
      userVotes = votes.reduce((acc, vote) => {
        acc[vote.postId.toString()] = vote.voteType;
        return acc;
      }, {});
    }

    const postsWithVotes = posts.map(post => ({
      ...post,
      userVote: userVotes[post._id.toString()] || null,
    }));

    res.json({
      posts: postsWithVotes,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalPosts: total,
        hasMore: skip + posts.length < total,
      },
    });
  } catch (error) {
    console.error('Error getting posts:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get comments for a specific post with pagination and sorting
export const getComments = async (req, res) => {
  try {
    const { postId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const sortOrder = req.query.sort === 'asc' ? 1 : -1; // default to desc (newest first)
    const skip = (page - 1) * limit;

    const userId = req.user?.userId;

    // Verify parent post exists
    const parentPost = await Post.findOne({ _id: postId, deleted: false });
    if (!parentPost) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const comments = await Post.find({ parentPostId: postId, deleted: false })
      .sort({ createdAt: sortOrder })
      .skip(skip)
      .limit(limit)
      .populate('authorId', 'name email')
      .lean();

    const total = await Post.countDocuments({ parentPostId: postId, deleted: false });

    // Get user's votes for these comments
    let userVotes = {};
    if (userId) {
      const commentIds = comments.map(c => c._id);
      const votes = await PostVote.find({ postId: { $in: commentIds }, userId }).lean();
      userVotes = votes.reduce((acc, vote) => {
        acc[vote.postId.toString()] = vote.voteType;
        return acc;
      }, {});
    }

    const commentsWithVotes = comments.map(comment => ({
      ...comment,
      userVote: userVotes[comment._id.toString()] || null,
    }));

    res.json({
      comments: commentsWithVotes,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalComments: total,
        hasMore: skip + comments.length < total,
      },
    });
  } catch (error) {
    console.error('Error getting comments:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Vote on a post or comment
export const votePost = async (req, res) => {
  try {
    const { postId } = req.params;
    const { voteType } = req.body;
    const userId = req.user.userId;

    if (!['up', 'down'].includes(voteType)) {
      return res.status(400).json({ message: 'Invalid vote type' });
    }

    // Verify post exists
    const post = await Post.findOne({ _id: postId, deleted: false });
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check if user already voted
    const existingVote = await PostVote.findOne({ postId, userId });

    let upvotesChange = 0;
    let downvotesChange = 0;

    if (existingVote) {
      if (existingVote.voteType === voteType) {
        // Remove vote if clicking same vote type
        await PostVote.deleteOne({ _id: existingVote._id });
        if (voteType === 'up') {
          upvotesChange = -1;
        } else {
          downvotesChange = -1;
        }
      } else {
        // Change vote
        existingVote.voteType = voteType;
        existingVote.updatedAt = Date.now();
        await existingVote.save();
        if (voteType === 'up') {
          upvotesChange = 1;
          downvotesChange = -1;
        } else {
          upvotesChange = -1;
          downvotesChange = 1;
        }
      }
    } else {
      // New vote
      const newVote = new PostVote({ postId, userId, voteType });
      await newVote.save();
      if (voteType === 'up') {
        upvotesChange = 1;
      } else {
        downvotesChange = 1;
      }
    }

    // Update post vote counts
    post.upvotes += upvotesChange;
    post.downvotes += downvotesChange;
    await post.save();

    // Get current user vote status
    const currentVote = await PostVote.findOne({ postId, userId });

    res.json({
      upvotes: post.upvotes,
      downvotes: post.downvotes,
      userVote: currentVote ? currentVote.voteType : null,
    });
  } catch (error) {
    console.error('Error voting on post:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Delete a post or comment (soft delete)
export const deletePost = async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user.userId;

    // Find post/comment (only non-deleted ones)
    const post = await Post.findOne({ _id: postId, deleted: false });
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Authorization: Only author or admin can delete
    const isAuthor = post.authorId.toString() === userId;
    const isAdmin = req.user.role === 'admin';

    if (!isAuthor && !isAdmin) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    // Perform soft delete
    post.deleted = true;
    post.deletedAt = Date.now();
    post.deletedBy = userId;
    await post.save();

    res.json({ message: 'Post deleted successfully' });
  } catch (error) {
    console.error('Error deleting post:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get a single post by ID
export const getPost = async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user?.userId;

    const post = await Post.findOne({ _id: postId, deleted: false })
      .populate('authorId', 'name email')
      .lean();

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Get user's vote for this post
    let userVote = null;
    if (userId) {
      const vote = await PostVote.findOne({ postId, userId }).lean();
      userVote = vote ? vote.voteType : null;
    }

    res.json({
      ...post,
      userVote,
    });
  } catch (error) {
    console.error('Error getting post:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
