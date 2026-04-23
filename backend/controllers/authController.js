import axios from 'axios';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import config, { generateState, verifyState, getAuthParams, getTokenParams } from '../config/oauth.js';
import User from '../models/user.js';

const client = new OAuth2Client(config.clientId);

// Helper function to build complete user object with profile data
const buildUserObject = async (userId) => {
  const dbUser = await User.findById(userId).select('_id name email role createdAt');
  if (!dbUser) return null;

  return {
    userId: dbUser._id,
    name: dbUser.name,
    email: dbUser.email,
    role: dbUser.role,
    createdAt: dbUser.createdAt,
  };
};

export const getAuthUrl = (_, res) => {
  const state = generateState();
  res.json({
    url: `${config.authUrl}?${getAuthParams(state)}`,
  });
};

export const getToken = async (req, res) => {
  const { code, state } = req.query;
  if (!code) return res.status(400).json({ message: 'Authorization code required' });

  if (!state || !verifyState(state)) return res.status(403).json({ message: 'Invalid or expired state' });

  try {
    const tokenParam = getTokenParams(code);

    const {
      data: { id_token },
    } = await axios.post(`${config.tokenUrl}?${tokenParam}`);

    if (!id_token) return res.status(400).json({ message: 'Auth error' });

    // ✅ VERIFY Google ID token signature
    const ticket = await client.verifyIdToken({
      idToken: id_token,
      audience: config.clientId,
    });

    const payload = ticket.getPayload();
    const { email, name } = payload;

    if (!email.endsWith('@bvrithyderabad.edu.in')) {
      return res.status(403).json({ message: 'Only bvrithyderabad.edu.in email allowed' });
    }

    // Find or create user in database
    let dbUser = await User.findOne({ email });

    if (!dbUser) {
      dbUser = new User({ email, name });
      await dbUser.save();
    } else {
      // Update last logged in and name
      dbUser.lastLoggedIn = new Date();
      dbUser.name = name;
      await dbUser.save();
    }

    const user = await buildUserObject(dbUser._id);

    const token = jwt.sign({ user }, config.tokenSecret, {
      expiresIn: config.tokenExpiration,
    });

    res.cookie('token', token, {
      maxAge: config.tokenExpiration * 1000,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    });

    res.json({ user });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Server error' });
  }
};

export const checkLoggedIn = async (req, res) => {
  try {
    const token = req.cookies.token;
    if (!token) return res.json({ loggedIn: false });

    const { user: jwtUser } = jwt.verify(token, config.tokenSecret);

    // Rebuild user object with fresh data from database
    const user = await buildUserObject(jwtUser.userId);

    if (!user) {
      return res.json({ loggedIn: false });
    }

    const newToken = jwt.sign({ user }, config.tokenSecret, {
      expiresIn: config.tokenExpiration,
    });

    res.cookie('token', newToken, {
      maxAge: config.tokenExpiration * 1000,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    });

    res.json({ loggedIn: true, user });
  } catch {
    res.json({ loggedIn: false });
  }
};

export const logout = (_, res) => {
  res
    .clearCookie('token', {
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    })
    .json({ message: 'Logged out' });
};
