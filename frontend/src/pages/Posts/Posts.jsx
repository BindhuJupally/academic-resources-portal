import './Posts.css';
import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/Button';
import PostCard from '../../components/PostCard';
import { LoadingOutlined, MessageOutlined } from '@ant-design/icons';

const serverUrl = process.env.REACT_APP_SERVER_URL;

const Posts = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostContent, setNewPostContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchPosts = async (page = 1) => {
    setLoading(true);
    try {
      const response = await axios.get(`${serverUrl}/api/posts`, {
        params: { page, limit: 10, sort: 'desc' },
        withCredentials: true,
      });
      setPosts(response.data.posts);
      setPagination(response.data.pagination);
      setCurrentPage(page);
    } catch (error) {
      console.error('Failed to fetch posts:', error);
      alert('Failed to load posts. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!newPostTitle.trim()) {
      alert('Post title cannot be empty');
      return;
    }
    if (newPostTitle.length > 100) {
      alert('Post title exceeds 100 characters');
      return;
    }
    if (!newPostContent.trim()) {
      alert('Post content cannot be empty');
      return;
    }
    if (newPostContent.length > 1000) {
      alert('Post content exceeds 1000 characters');
      return;
    }

    setSubmitting(true);
    try {
      await axios.post(
        `${serverUrl}/api/posts`,
        { title: newPostTitle, content: newPostContent },
        { withCredentials: true },
      );
      setNewPostTitle('');
      setNewPostContent('');
      setShowCreatePost(false);
      fetchPosts(1);
    } catch (error) {
      console.error('Failed to create post:', error);
      alert('Failed to create post. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVote = (postId, voteData) => {
    setPosts((prev) => prev.map((post) => (post._id === postId ? { ...post, ...voteData } : post)));
  };

  const handlePageChange = (newPage) => {
    fetchPosts(newPage);
  };

  const handlePageInputChange = (e) => {
    const value = e.target.value;
    if (value === '') return;

    const pageNum = parseInt(value, 10);
    if (isNaN(pageNum)) return;

    const totalPages = pagination?.totalPages || 1;
    const newPage = Math.max(1, Math.min(pageNum, totalPages));

    if (newPage !== currentPage) {
      handlePageChange(newPage);
    }
  };

  return (
    <main className="posts-container">
      <div className="posts-header">
        <h1>Community Posts</h1>
        {!showCreatePost && (
          <Button style={{ height: '36px' }} variant="primary" onClick={() => setShowCreatePost(!showCreatePost)}>
            Create Post
          </Button>
        )}
      </div>

      {showCreatePost && (
        <div className="create-post-form">
          <form onSubmit={handleCreatePost}>
            <div className="post-title-container">
              <div className="character-counts">
                <span className="character-count">{newPostTitle.length}/100</span>
              </div>
              <input
                type="text"
                placeholder="Title..."
                value={newPostTitle}
                onChange={(e) => setNewPostTitle(e.target.value)}
                maxLength={100}
                className="post-title-input"
                required
              />
            </div>
            <div className="post-content-container">
              <div className="character-counts">
                <span className="character-count">{newPostContent.length}/1000</span>
              </div>
              <textarea
                placeholder="What's on your mind?"
                value={newPostContent}
                onChange={(e) => setNewPostContent(e.target.value)}
                maxLength={1000}
                rows={5}
                className="post-textarea"
              />
            </div>
            <div className="create-post-footer">
              <Button style={{ height: '36px' }} variant="secondary" onClick={() => setShowCreatePost(!showCreatePost)}>
                Cancel
              </Button>
              <Button
                style={{ height: '36px' }}
                variant="primary"
                type="submit"
                disabled={submitting || !newPostTitle.trim() || !newPostContent.trim()}
              >
                {submitting ? 'Posting...' : 'Post'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="posts-pagination">
          <button
            className="pagination-arrow"
            disabled={currentPage === 1}
            onClick={() => handlePageChange(currentPage - 1)}
          >
            ←
          </button>
          <input
            type="number"
            min="1"
            max={pagination.totalPages}
            value={currentPage}
            onChange={handlePageInputChange}
            className="page-input"
          />
          <span className="page-info">of {pagination.totalPages}</span>
          <button
            className="pagination-arrow"
            disabled={currentPage === pagination.totalPages}
            onClick={() => handlePageChange(currentPage + 1)}
          >
            →
          </button>
        </div>
      )}

      {loading ? (
        <div className="posts-loading">
          <LoadingOutlined style={{ fontSize: '48px' }} spin />
        </div>
      ) : posts.length > 0 ? (
        <div className="posts-list">
          {posts.map((post) => (
            <PostCard
              key={post._id}
              post={post}
              onVote={(voteData) => handleVote(post._id, voteData)}
              currentUserId={user?.userId}
            />
          ))}
        </div>
      ) : (
        <div className="posts-empty">
          <MessageOutlined style={{ fontSize: '64px', color: '#ccc' }} />
          <p>No posts yet. Be the first to post!</p>
        </div>
      )}
    </main>
  );
};

export default Posts;
