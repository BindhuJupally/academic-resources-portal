import { useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const serverUrl = process.env.REACT_APP_SERVER_URL;

const Callback = () => {
  const called = useRef(false);
  const { checkLoginState, loggedIn } = useAuth();
  const navigate = useNavigate();

  const validateCallback = async () => {
    if (loggedIn === false) {
      if (called.current) return;
      called.current = true;

      try {
        await axios.get(`${serverUrl}/auth/token${window.location.search}`);
        checkLoginState();
        navigate('/');
      } catch (err) {
        const message = err.response.data.message;

        window.alert(message);

        console.log({ err });
        navigate('/');
      }
    } else if (loggedIn === true) {
      navigate('/');
    }
  };

  useEffect(() => {
    validateCallback();
  }, [checkLoginState, loggedIn, navigate]);

  return null;
};

export default Callback;
