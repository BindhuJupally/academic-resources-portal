import axios from 'axios';
import { useState, useEffect, useRef, useCallback } from 'react';
import './ResourceCard.css';
import LetterAvatar from '../LetterAvatar/LetterAvatar';
import ConfirmDialog from '../ConfirmDialog';

import { DeleteFilled, LikeOutlined, LikeFilled, DislikeOutlined, DislikeFilled, TagOutlined, TagFilled } from '@ant-design/icons';

const getFileType = (fileType) => {
  if (fileType?.includes('pdf')) return 'PDF';
  if (fileType?.includes('image')) return 'IMG';
  if (fileType?.includes('text')) return 'TXT';

  return '?';
};

const serverUrl = process.env.REACT_APP_SERVER_URL;

const ResourceCard = ({ file, hideUploadedBy = false, showMenu = false, onDelete, onVote, onBookmark }) => {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [voteState, setVoteState] = useState({
    upvotes: file.upvotes || 0,
    downvotes: file.downvotes || 0,
    userVote: file.userVote || null,
  });
  const [bookmarkState, setBookmarkState] = useState({
    isBookmarked: file.isBookmarked || false,
  });
  const [isVoting, setIsVoting] = useState(false);
  const [isBookmarking, setIsBookmarking] = useState(false);
  const voteTimeoutRef = useRef(null);
  const bookmarkTimeoutRef = useRef(null);
  const userVoteRef = useRef(file.userVote || null);
  const userBookmarkRef = useRef(file.isBookmarked || false);
  const fileType = getFileType(file.fileType);

  const openFileInNewTab = () => {
    window.open(`${serverUrl}/api/file/${file.fileId}`);
  };

  const openUserProfile = (e) => {
    e.stopPropagation();
    window.open(`/profile/${file.uploadedBy._id}`, '_blank');
  };

  // Debounced vote submission
  const submitVote = useCallback(
    async (voteType) => {
      try {
        setIsVoting(true);
        const response = await axios.post(
          `${serverUrl}/api/vote`,
          { paperId: file._id, voteType },
          { withCredentials: true },
        );
        const newVoteData = {
          upvotes: response.data.upvotes,
          downvotes: response.data.downvotes,
          userVote: response.data.userVote,
        };
        setVoteState(newVoteData);
        // Update ref to reflect new state
        userVoteRef.current = response.data.userVote;

        // Notify parent to re-sort if necessary
        if (onVote) {
          onVote(newVoteData);
        }
      } catch (err) {
        console.error('Vote submission failed:', err);
        alert('Vote submission failed. Try again later!');
        window.location.reload();
      } finally {
        setIsVoting(false);
      }
    },
    [file._id],
  );

  // Debounced bookmark submission
  const submitBookmark = useCallback(
    async () => {
      try {
        setIsBookmarking(true);
        const response = await axios.post(
          `${serverUrl}/api/bookmark`,
          { paperId: file._id },
          { withCredentials: true },
        );
        const newBookmarkData = {
          isBookmarked: response.data.isBookmarked,
        };
        setBookmarkState(newBookmarkData);
        // Update ref to reflect new state
        userBookmarkRef.current = response.data.isBookmarked;

        // Notify parent to re-sync bookmarks
        if (onBookmark) {
          onBookmark(newBookmarkData);
        }
      } catch (err) {
        console.error('Bookmark submission failed:', err);
        alert('Bookmark operation failed. Try again later!');
        window.location.reload();
      } finally {
        setIsBookmarking(false);
      }
    },
    [file._id],
  );

  const handleVote = useCallback(
    (voteType) => {
      if (isVoting) return;

      let newUserVoteStatus = null;

      // Optimistic update
      setVoteState((prev) => {
        const { userVote: oldUserVote, upvotes: oldUpvotes, downvotes: oldDownvotes } = prev;

        let updatedUpvotes = oldUpvotes;
        let updatedDownvotes = oldDownvotes;

        if (oldUserVote === voteType) {
          // User removed their vote
          newUserVoteStatus = null;
          if (voteType === 'up') updatedUpvotes--;
          else updatedDownvotes--;
        } else {
          // New or change vote
          if (oldUserVote === 'up') updatedUpvotes--;
          else if (oldUserVote === 'down') updatedDownvotes--;

          newUserVoteStatus = voteType;

          if (voteType === 'up') updatedUpvotes++;
          else updatedDownvotes++;
        }

        // Clear previous timeout
        if (voteTimeoutRef.current) {
          clearTimeout(voteTimeoutRef.current);
        }

        let newUserVote = null;
        const lastUserVoteStatus = userVoteRef.current;

        if (lastUserVoteStatus === newUserVoteStatus) {
          // do nothing
        } else if (newUserVoteStatus === null) {
          newUserVote = lastUserVoteStatus;
        } else {
          newUserVote = newUserVoteStatus;
        }

        if (newUserVote) {
          // Debounce vote submission (1000ms)
          voteTimeoutRef.current = setTimeout(() => {
            submitVote(newUserVote);
          }, 1000);
        }

        return { userVote: newUserVoteStatus, upvotes: updatedUpvotes, downvotes: updatedDownvotes };
      });
    },
    [isVoting, submitVote],
  );

  const handleBookmark = useCallback(
    () => {
      if (isBookmarking) return;

      // Optimistic update
      setBookmarkState((prev) => {
        const { isBookmarked: wasBookmarked } = prev;
        const newBookmarkedStatus = !wasBookmarked;

        // Clear previous timeout
        if (bookmarkTimeoutRef.current) {
          clearTimeout(bookmarkTimeoutRef.current);
        }

        // Debounce bookmark submission (1000ms)
        bookmarkTimeoutRef.current = setTimeout(() => {
          submitBookmark();
        }, 1000);

        return { isBookmarked: newBookmarkedStatus };
      });
    },
    [isBookmarking, submitBookmark],
  );

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (voteTimeoutRef.current) {
        clearTimeout(voteTimeoutRef.current);
      }
      if (bookmarkTimeoutRef.current) {
        clearTimeout(bookmarkTimeoutRef.current);
      }
    };
  }, []);

  const handleDeleteClick = (e) => {
    e.stopPropagation();
    setShowDeleteDialog(true);
  };

  const handleDeleteConfirm = async () => {
    setIsDeleting(true);
    try {
      await axios.delete(`${serverUrl}/api/paper/${file._id}`, {
        withCredentials: true,
      });
      setShowDeleteDialog(false);
      if (onDelete) {
        onDelete(file._id);
      }
    } catch (err) {
      console.error('Delete failed:', err);
      alert('Failed to delete paper. Please try again.');
      setIsDeleting(false);
      setShowDeleteDialog(false);
    }
  };

  return (
    <div className="resource-card" onClick={openFileInNewTab}>
      <div className="resource-card-preview">{fileType}</div>
      {file.thumbnailId && (
        <img src={`${serverUrl}/api/file/${file.thumbnailId}`} className="resource-card-preview-img" alt="Preview" />
      )}
      <div className="resource-card-banner">
        <div className="course">{file.course}</div>
        <div className="details">
          {file.examination} • {file.paperType}
        </div>

        {!hideUploadedBy && (
          <div className="uploadedby" onClick={openUserProfile}>
            <LetterAvatar name={file.uploadedBy.name} identifier={file.uploadedBy.email} size="small" />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{file.uploadedBy.name}</span>
          </div>
        )}
        <div className="resource-card-actions">
          <div className="vote-section">
            <button
              className={`vote-button upvote-button ${voteState.userVote === 'up' ? 'active' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                handleVote('up');
              }}
              disabled={isVoting}
              title="Upvote"
              aria-label="Upvote"
            >
              {voteState.userVote === 'up' ? <LikeFilled /> : <LikeOutlined />}
              <span>{voteState.upvotes}</span>
            </button>
            <button
              className={`vote-button downvote-button ${voteState.userVote === 'down' ? 'active' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                handleVote('down');
              }}
              disabled={isVoting}
              title="Downvote"
              aria-label="Downvote"
            >
              {voteState.userVote === 'down' ? <DislikeFilled /> : <DislikeOutlined />}
              <span>{voteState.downvotes}</span>
            </button>
          </div>
          <button
            className={`action-button bookmark-button ${bookmarkState.isBookmarked ? 'active' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              handleBookmark();
            }}
            disabled={isBookmarking}
            title="Save paper"
            aria-label="Save paper"
          >
            {bookmarkState.isBookmarked ? <TagFilled /> : <TagOutlined />}
          </button>
          {showMenu && (
            <button
              className="action-button delete-button"
              onClick={handleDeleteClick}
              title="Delete paper"
              aria-label="Delete paper"
            >
              <DeleteFilled />
            </button>
          )}
        </div>
      </div>

      <div className="resource-card-branch">{file.branch}</div>
      <div className="resource-card-year">{file.academicYear}</div>

      <ConfirmDialog
        isOpen={showDeleteDialog}
        title="Delete Paper"
        message="Are you sure you want to delete this paper? This action cannot be undone."
        confirmText={isDeleting ? 'Deleting...' : 'Delete'}
        cancelText="Cancel"
        variant="danger"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setShowDeleteDialog(false)}
      />
    </div>
  );
};

export default ResourceCard;
