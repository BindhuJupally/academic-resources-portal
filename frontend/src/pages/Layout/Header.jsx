import axios from 'axios';
import { useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';

import { UserOutlined } from '@ant-design/icons';

import { useAuth } from '../../context/AuthContext';
import Button from '../../components/Button';
import LetterAvatar from '../../components/LetterAvatar/LetterAvatar';
import './Header.css';

const serverUrl = process.env.REACT_APP_SERVER_URL;

const Header = () => {
  const navigate = useNavigate();
  const { location } = useLocation();
  const { user, checkLoginState } = useAuth();

  const [showProfile, setShowProfile] = useState(false);
  const profileRef = useRef(null);

  const navPath = window.location.pathname;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfile(false);
      }
    };

    if (showProfile) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showProfile]);

  const handleLogout = async () => {
    try {
      await axios.post(`${serverUrl}/auth/logout`);
      checkLoginState();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <header className="header">
      <div className="container header-container">
        <div className="header-left">
          <h3 className="logo">Resource Portal</h3>
          <div className="header-actions">
            <Button
              variant="nav"
              className={navPath == '/search' ? 'nav-active' : ''}
              onClick={() => navigate('/search')}
            >
              Search
            </Button>
            <Button
              variant="nav"
              className={navPath == '/upload' ? 'nav-active' : ''}
              onClick={() => navigate('/upload')}
            >
              Upload
            </Button>
            <Button
              variant="nav"
              className={navPath == '/posts' ? 'nav-active' : ''}
              onClick={() => navigate('/posts')}
            >
              Posts
            </Button>
          </div>
        </div>

        <div className="profile-section" ref={profileRef}>
          <div className="profile-icon-wrapper" onClick={() => setShowProfile(!showProfile)}>
            <LetterAvatar name={user?.name} identifier={user?.email} size="medium" />
          </div>
          {showProfile && (
            <div className="profile-dropdown">
              <div
                className="profile-info"
                onClick={() => {
                  navigate(`/profile/${user?.userId}`);
                  setShowProfile(false);
                }}
              >
                <h4>{user?.name}</h4>
                <p>{user?.email}</p>
              </div>

              <div className="divider" />

              <Button variant="danger" fullWidth onClick={handleLogout}>
                Logout
              </Button>
            </div>
          )}
        </div>
      </div>

      {user.role === 'admin' && (
        <div className="admin-banner-footer">
          You're accessing the portal as an <b>ADMIN</b>
        </div>
      )}
    </header>
  );
};

export default Header;
