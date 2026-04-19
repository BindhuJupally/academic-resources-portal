import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { UploadOutlined, HeartOutlined, TagOutlined } from '@ant-design/icons';
import './Profile.css';
import LetterAvatar from '../../components/LetterAvatar/LetterAvatar';
import ResourceCard from '../../components/ResourceCard';
import { useAuth } from '../../context/AuthContext';

const serverUrl = process.env.REACT_APP_SERVER_URL;

const Profile = () => {
  const { userId } = useParams();
  const { user } = useAuth();
  const [profileData, setProfileData] = useState(null);
  const [uploads, setUploads] = useState([]);
  const [likedPapers, setLikedPapers] = useState([]);
  const [savedPapers, setSavedPapers] = useState([]);
  const [totalUploads, setTotalUploads] = useState(0);
  const [totalLiked, setTotalLiked] = useState(0);
  const [totalSaved, setTotalSaved] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [activeTab, setActiveTab] = useState('uploads'); // 'uploads', 'liked', or 'saved'
  const [loading, setLoading] = useState(true);
  const contentGridRef = useRef(null);
  const isOwnProfile = user?.userId === userId;

  useEffect(() => {
    if (isOwnProfile && user) {
      setProfileData(user);
      setLoading(false);
    } else {
      fetchProfileData();
    }
  }, [userId, isOwnProfile, user]);

  useEffect(() => {
    // Reset page when tab changes
    setCurrentPage(1);
  }, [activeTab, userId]);

  useEffect(() => {
    if (activeTab === 'uploads') {
      fetchUploads();
    } else if (activeTab === 'liked') {
      fetchLikedPapers();
    } else if (activeTab === 'saved') {
      fetchSavedPapers();
    }
  }, [currentPage, userId, activeTab]);

  const fetchProfileData = async () => {
    try {
      const response = await axios.get(`${serverUrl}/api/profile/${userId}`, {
        withCredentials: true,
      });
      setProfileData(response.data);
      setLoading(false);
    } catch (err) {
      console.error('Failed to fetch profile:', err);
      setLoading(false);
    }
  };

  const fetchUploads = async () => {
    try {
      const response = await axios.get(`${serverUrl}/api/search?uploadedBy=${userId}&page=${currentPage}`, {
        withCredentials: true,
      });
      setUploads(response.data.papers);
      setTotalUploads(response.data.totalCount);
    } catch (err) {
      console.error('Failed to fetch uploads:', err);
    }
  };

  const fetchLikedPapers = async () => {
    try {
      const response = await axios.get(`${serverUrl}/api/vote/liked/${userId}?page=${currentPage}`, {
        withCredentials: true,
      });
      setLikedPapers(response.data.papers);
      setTotalLiked(response.data.totalCount);
    } catch (err) {
      console.error('Failed to fetch liked papers:', err);
    }
  };

  const fetchSavedPapers = async () => {
    try {
      const response = await axios.get(`${serverUrl}/api/bookmark/saved/${userId}?page=${currentPage}`, {
        withCredentials: true,
      });
      setSavedPapers(response.data.papers);
      setTotalSaved(response.data.totalCount);
    } catch (err) {
      console.error('Failed to fetch saved papers:', err);
    }
  };

  const handlePageInputChange = (e) => {
    const value = e.target.value;
    if (value === '') return;

    const pageNum = parseInt(value, 10);
    if (isNaN(pageNum)) return;

    const total = activeTab === 'uploads' ? totalUploads : totalLiked;
    const totalPages = Math.ceil((total || 0) / 20);
    const newPage = Math.max(1, Math.min(pageNum, totalPages));

    if (newPage !== currentPage) {
      setCurrentPage(newPage);
      contentGridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const handleDeletePaper = () => {
    if (activeTab === 'uploads') {
      if (currentPage === 1) fetchUploads();
      else setCurrentPage(1);
    }
  };

  const handleVote = () => {
    // Refetch all tabs to keep vote data in sync when switching between them
    fetchLikedPapers();
    fetchUploads();
    fetchSavedPapers();
  };

  const handleBookmark = () => {
    // Refetch all tabs to keep bookmark data in sync
    fetchSavedPapers();
    fetchLikedPapers();
    fetchUploads();
  };

  if (loading) {
    return (
      <main className="container">
        <p>Loading profile...</p>
      </main>
    );
  }

  if (!profileData) {
    return (
      <main className="container">
        <p>Failed to load profile</p>
      </main>
    );
  }

  const totalCount = activeTab === 'uploads' ? totalUploads : activeTab === 'liked' ? totalLiked : totalSaved;
  const totalPages = Math.ceil((totalCount || 0) / 20);
  const currentItems = activeTab === 'uploads' ? uploads : activeTab === 'liked' ? likedPapers : savedPapers;

  return (
    <main className="container">
      <div className="profile-page">
        {/* Profile Header */}
        <div className="profile-header">
          <div className="user-avatar">
            <LetterAvatar name={profileData.name} identifier={profileData.email} size="xlarge" />
            {profileData.role === 'admin' && <div className="admin-banner">ADMIN</div>}
          </div>
          <div className="profile-info-section">
            <h1>{profileData.name}</h1>
            <p className="profile-email">{profileData.email}</p>
            <p className="profile-joined">Joined {formatDate(profileData.createdAt)}</p>
          </div>
        </div>

        {/* Centered Tabs */}
        <div className="profile-tabs-container">
          <div className="profile-tabs">
            <button
              className={`tab-button ${activeTab === 'uploads' ? 'active' : ''}`}
              onClick={() => setActiveTab('uploads')}
            >
              <UploadOutlined className="tab-icon" />
              Uploads
            </button>
            <button
              className={`tab-button ${activeTab === 'liked' ? 'active' : ''}`}
              onClick={() => setActiveTab('liked')}
            >
              <HeartOutlined className="tab-icon" />
              Activity
            </button>
            <button
              className={`tab-button ${activeTab === 'saved' ? 'active' : ''}`}
              onClick={() => setActiveTab('saved')}
            >
              <TagOutlined className="tab-icon" />
              Saved
            </button>
          </div>
        </div>

        {/* Content Section */}
        <div className={activeTab === 'uploads' ? 'uploads-section' : 'activity-section'}>
          <div className="uploads-header">
            <h2 className="section-title">
              {activeTab === 'uploads' ? `Your Uploads (${totalUploads})` : activeTab === 'liked' ? `Your Likes (${totalLiked})` : `Your Saved (${totalSaved})`}
            </h2>
            {currentItems.length > 0 && totalPages > 1 && (
              <div className="pagination">
                <button
                  className="pagination-arrow"
                  disabled={currentPage === 1}
                  onClick={() => {
                    setCurrentPage(currentPage - 1);
                    contentGridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  aria-label="Previous page"
                >
                  ←
                </button>
                <input
                  type="number"
                  min="1"
                  max={totalPages}
                  value={currentPage}
                  onChange={handlePageInputChange}
                  className="page-input"
                />
                <span className="page-info">of {totalPages}</span>
                <button
                  className="pagination-arrow"
                  disabled={currentPage === totalPages}
                  onClick={() => {
                    setCurrentPage(currentPage + 1);
                    contentGridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  aria-label="Next page"
                >
                  →
                </button>
              </div>
            )}
          </div>
          {currentItems.length === 0 ? (
            <p className="no-uploads">{activeTab === 'uploads' ? 'No uploads yet' : activeTab === 'liked' ? 'No liked papers yet' : 'No saved papers yet'}</p>
          ) : (
            <div className="uploads-grid" ref={contentGridRef}>
              {currentItems.map((item) => (
                <ResourceCard
                  key={item._id}
                  file={item}
                  hideUploadedBy={activeTab === 'uploads'}
                  showMenu={isOwnProfile && activeTab === 'uploads'}
                  onDelete={handleDeletePaper}
                  onVote={handleVote}
                  onBookmark={handleBookmark}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
};

export default Profile;
