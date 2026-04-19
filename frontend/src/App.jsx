import './App.css';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

import Login from './pages/Login';
import Callback from './pages/Callback';
import Search from './pages/Search';
import Upload from './pages/Upload';
import Profile from './pages/Profile';
import Posts from './pages/Posts';
import Layout from './pages/Layout';

function App() {
  const { loggedIn } = useAuth();

  if (loggedIn === null) {
    return null;
  }

  if (!loggedIn) {
    return (
      <div className="App">
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/auth/callback" element={<Callback />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    );
  }

  return (
    <div className="App">
      <Routes>
        <Route element={<Layout />}>
          <Route path="/search" element={<Search />} />
          <Route path="/upload" element={<Upload />} />
          <Route path="/posts" element={<Posts />} />
          <Route path="/profile/:userId" element={<Profile />} />
          <Route path="/" element={<Navigate to="/search" replace />} />
          <Route path="*" element={<Navigate to="/search" replace />} />
        </Route>
      </Routes>
    </div>
  );
}

export default App;
