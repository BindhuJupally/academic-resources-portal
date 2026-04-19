import axios from 'axios';
import { useState, useEffect, useCallback } from 'react';
import './PostCard.css';
import LetterAvatar from '../LetterAvatar/LetterAvatar';
import {
  LikeOutlined,
  LikeFilled,
  DislikeOutlined,
  DislikeFilled,
  MessageOutlined,
  DeleteFilled,
  LoadingOutlined,
} from '@ant-design/icons';

const serverUrl = process.env.REACT_APP_SERVER_URL;

// Helper function to convert URLs in text to clickable links
const linkifyText = (text) => {
  if (!text) return null;
  
  // Regular expression to match URLs
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  
  const parts = text.split(urlRegex);
  
  return parts.map((part, index) => {
    if (part.match(urlRegex)) {
      return (
        <a
          key={index}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="post-link"
          onClick={(e) => e.stopPropagation()}
        >
          {part}
        </a>
      );
    }
    return part;
  });
};

const PostCard = ({ post, onVote, currentUserId }) => {
  const [voteState, setVoteState] = useState({
    upvotes: post.upvotes || 0,
    downvotes: post.downvotes || 0,
    userVote: post.userVote || null,
  });
  const [isVoting, setIsVoting] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsPagination, setCommentsPagination] = useState(null);
  const [commentsPage, setCommentsPage] = useState(1);
  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  const isAuthor = post.authorId?._id === currentUserId;

  const fetchComments = async (page = 1) => {
    setCommentsLoading(true);
    try {
      const response = await axios.get(`${serverUrl}/api/posts/${post._id}/comments`, {
        params: { page, limit: 10, sort: 'desc' },
        withCredentials: true,
      });
      setComments(response.data.comments);
      setCommentsPagination(response.data.pagination);
      setCommentsPage(page);
    } catch (error) {
      console.error('Failed to fetch comments:', error);
    } finally {
      setCommentsLoading(false);
    }
  };

  useEffect(() => {
    if (showComments) {
      fetchComments();
    }
  }, [showComments]);

  const handleVote = async (voteType) => {
    if (isVoting) return;

    const oldState = { ...voteState };

    // Optimistic update
    let newUserVote = null;
    let newUpvotes = voteState.upvotes;
    let newDownvotes = voteState.downvotes;

    if (voteState.userVote === voteType) {
      newUserVote = null;
      if (voteType === 'up') newUpvotes--;
      else newDownvotes--;
    } else {
      if (voteState.userVote === 'up') newUpvotes--;
      else if (voteState.userVote === 'down') newDownvotes--;

      newUserVote = voteType;
      if (voteType === 'up') newUpvotes++;
      else newDownvotes++;
    }

    setVoteState({ upvotes: newUpvotes, downvotes: newDownvotes, userVote: newUserVote });

    try {
      setIsVoting(true);
      const response = await axios.post(
        `${serverUrl}/api/posts/${post._id}/vote`,
        { voteType },
        { withCredentials: true },
      );

      const newVoteData = {
        upvotes: response.data.upvotes,
        downvotes: response.data.downvotes,
        userVote: response.data.userVote,
      };
      setVoteState(newVoteData);

      if (onVote) {
        onVote(newVoteData);
      }
    } catch (error) {
      console.error('Vote failed:', error);
      setVoteState(oldState);
      alert('Failed to vote. Please try again.');
    } finally {
      setIsVoting(false);
    }
  };

  const handleCommentVote = (commentId, voteData) => {
    setComments((prev) => prev.map((comment) => (comment._id === commentId ? { ...comment, ...voteData } : comment)));
  };

  const handleCreateComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) {
      alert('Comment cannot be empty');
      return;
    }
    if (newComment.length > 1000) {
      alert('Comment exceeds 1000 characters');
      return;
    }

    setSubmittingComment(true);
    try {
      await axios.post(
        `${serverUrl}/api/posts/${post._id}/comments`,
        { content: newComment },
        { withCredentials: true },
      );
      setNewComment('');
      fetchComments(1);
    } catch (error) {
      console.error('Failed to create comment:', error);
      alert('Failed to post comment. Please try again.');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeletePost = async () => {
    if (!window.confirm('Are you sure you want to delete this post?')) return;

    try {
      await axios.delete(`${serverUrl}/api/posts/${post._id}`, {
        withCredentials: true,
      });
      window.location.reload();
    } catch (error) {
      console.error('Failed to delete post:', error);
      alert('Failed to delete post. Please try again.');
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="post-card">
      <div className="post-header">
        <div className="post-author">
          <LetterAvatar name={post.authorId?.name} identifier={post.authorId?.email} size="small" />
          <div className="post-author-info">
            <span className="post-author-name">{post.authorId?.name}</span>
            <span>•</span>
            <span className="post-timestamp">{formatDate(post.createdAt)}</span>
          </div>
        </div>
        {isAuthor && (
          <button className="post-delete-btn" onClick={handleDeletePost} title="Delete post">
            <DeleteFilled />
          </button>
        )}
      </div>

      <h3 className="post-title">{post.title}</h3>
      <div className="post-content">{linkifyText(post.content)}</div>

      <div className="post-actions">
        <div className="post-vote-section">
          <button
            className={`post-vote-btn upvote ${voteState.userVote === 'up' ? 'active' : ''}`}
            onClick={() => handleVote('up')}
            disabled={isVoting}
          >
            {voteState.userVote === 'up' ? <LikeFilled /> : <LikeOutlined />}
            <span>{voteState.upvotes}</span>
          </button>
          <button
            className={`post-vote-btn downvote ${voteState.userVote === 'down' ? 'active' : ''}`}
            onClick={() => handleVote('down')}
            disabled={isVoting}
          >
            {voteState.userVote === 'down' ? <DislikeFilled /> : <DislikeOutlined />}
            <span>{voteState.downvotes}</span>
          </button>
        </div>
        <button className="post-comment-btn" onClick={() => setShowComments(!showComments)}>
          <MessageOutlined />
          <span>{showComments ? 'Hide Comments' : 'View Comments'}</span>
        </button>
      </div>

      {showComments && (
        <div className="post-comments-section">
          <form onSubmit={handleCreateComment} className="comment-form">
            <div className="character-counts">
              <span className="character-count">{newComment.length}/1000</span>
            </div>
            <textarea
              placeholder="Add a comment..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              maxLength={1000}
              rows={3}
              className="comment-textarea"
            />
            <div className="comment-form-footer">
              <button type="submit" disabled={submittingComment || !newComment.trim()} className="comment-submit-btn">
                {submittingComment ? 'Posting...' : 'Comment'}
              </button>
            </div>
          </form>

          {commentsLoading ? (
            <div className="comments-loading">
              <LoadingOutlined spin />
            </div>
          ) : comments.length > 0 ? (
            <>
              <div className="comments-list">
                {comments.map((comment) => (
                  <Comment
                    key={comment._id}
                    comment={comment}
                    currentUserId={currentUserId}
                    onVote={(voteData) => handleCommentVote(comment._id, voteData)}
                  />
                ))}
              </div>
              {commentsPagination && commentsPagination.totalPages > 1 && (
                <div className="comments-pagination">
                  <button disabled={commentsPage === 1} onClick={() => fetchComments(commentsPage - 1)}>
                    ← Previous
                  </button>
                  <span>
                    Page {commentsPage} of {commentsPagination.totalPages}
                  </span>
                  <button
                    disabled={commentsPage === commentsPagination.totalPages}
                    onClick={() => fetchComments(commentsPage + 1)}
                  >
                    Next →
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="comments-empty">No comments yet. Be the first to comment!</div>
          )}
        </div>
      )}
    </div>
  );
};

const Comment = ({ comment, currentUserId, onVote }) => {
  const [voteState, setVoteState] = useState({
    upvotes: comment.upvotes || 0,
    downvotes: comment.downvotes || 0,
    userVote: comment.userVote || null,
  });
  const [isVoting, setIsVoting] = useState(false);

  const isAuthor = comment.authorId?._id === currentUserId;

  const handleVote = async (voteType) => {
    if (isVoting) return;

    const oldState = { ...voteState };

    let newUserVote = null;
    let newUpvotes = voteState.upvotes;
    let newDownvotes = voteState.downvotes;

    if (voteState.userVote === voteType) {
      newUserVote = null;
      if (voteType === 'up') newUpvotes--;
      else newDownvotes--;
    } else {
      if (voteState.userVote === 'up') newUpvotes--;
      else if (voteState.userVote === 'down') newDownvotes--;

      newUserVote = voteType;
      if (voteType === 'up') newUpvotes++;
      else newDownvotes++;
    }

    setVoteState({ upvotes: newUpvotes, downvotes: newDownvotes, userVote: newUserVote });

    try {
      setIsVoting(true);
      const response = await axios.post(
        `${serverUrl}/api/posts/${comment._id}/vote`,
        { voteType },
        { withCredentials: true },
      );

      const newVoteData = {
        upvotes: response.data.upvotes,
        downvotes: response.data.downvotes,
        userVote: response.data.userVote,
      };
      setVoteState(newVoteData);

      if (onVote) {
        onVote(newVoteData);
      }
    } catch (error) {
      console.error('Vote failed:', error);
      setVoteState(oldState);
      alert('Failed to vote. Please try again.');
    } finally {
      setIsVoting(false);
    }
  };

  const handleDeleteComment = async () => {
    if (!window.confirm('Are you sure you want to delete this comment?')) return;

    try {
      await axios.delete(`${serverUrl}/api/posts/${comment._id}`, {
        withCredentials: true,
      });
      window.location.reload();
    } catch (error) {
      console.error('Failed to delete comment:', error);
      alert('Failed to delete comment. Please try again.');
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="comment">
      <div className="comment-header">
        <div className="comment-author">
          <LetterAvatar name={comment.authorId?.name} identifier={comment.authorId?.email} size="small" />
          <div className="comment-author-info">
            <span className="comment-author-name">{comment.authorId?.name}</span>
            <span>•</span>
            <span className="comment-timestamp">{formatDate(comment.createdAt)}</span>
          </div>
        </div>
        {isAuthor && (
          <button className="comment-delete-btn" onClick={handleDeleteComment} title="Delete comment">
            <DeleteFilled />
          </button>
        )}
      </div>

      <div className="comment-content">{linkifyText(comment.content)}</div>

      <div className="comment-vote-section">
        <button
          className={`comment-vote-btn upvote ${voteState.userVote === 'up' ? 'active' : ''}`}
          onClick={() => handleVote('up')}
          disabled={isVoting}
        >
          {voteState.userVote === 'up' ? <LikeFilled /> : <LikeOutlined />}
          <span>{voteState.upvotes}</span>
        </button>
        <button
          className={`comment-vote-btn downvote ${voteState.userVote === 'down' ? 'active' : ''}`}
          onClick={() => handleVote('down')}
          disabled={isVoting}
        >
          {voteState.userVote === 'down' ? <DislikeFilled /> : <DislikeOutlined />}
          <span>{voteState.downvotes}</span>
        </button>
      </div>
    </div>
  );
};

export default PostCard;
