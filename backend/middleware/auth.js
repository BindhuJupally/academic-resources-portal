import jwt from 'jsonwebtoken';
import config from '../config/oauth.js';

const auth = (req, res, next) => {
  try {
    const token = req.cookies.token;
    if (!token) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const decoded = jwt.verify(token, config.tokenSecret);
    req.user = decoded.user;
    next();
  } catch (err) {
    console.error('Auth error:', err.message);
    res.status(401).json({ message: 'Unauthorized' });
  }
};

export default auth;
