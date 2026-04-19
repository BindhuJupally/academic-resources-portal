import queryString from 'query-string';
import crypto from 'crypto';

const config = {
  clientId: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenUrl: 'https://oauth2.googleapis.com/token',
  redirectUrl: process.env.REDIRECT_URL,
  clientUrl: process.env.CLIENT_URL,
  tokenSecret: process.env.TOKEN_SECRET,
  tokenExpiration: 2 * 14 * 60 * 60, // 2 days
};

export const generateState = () => {
  const timestamp = Date.now();
  const nonce = crypto.randomBytes(16).toString('hex');
  const data = `${timestamp}.${nonce}`;
  const signature = crypto.createHmac('sha256', config.tokenSecret).update(data).digest('hex');
  return `${data}.${signature}`;
};

export const verifyState = (state, maxAge = 10 * 60 * 1000) => {
  try {
    const parts = state.split('.');
    if (parts.length !== 3) return false;

    const [timestamp, nonce, signature] = parts;
    const data = `${timestamp}.${nonce}`;

    const expectedSig = crypto.createHmac('sha256', config.tokenSecret).update(data).digest('hex');

    const isValidSignature = signature === expectedSig;
    const isWithinMaxAge = Date.now() - parseInt(timestamp) < maxAge;

    return isValidSignature && isWithinMaxAge;
  } catch {
    return false;
  }
};

export const getAuthParams = (state) =>
  queryString.stringify({
    client_id: config.clientId,
    redirect_uri: config.redirectUrl,
    response_type: 'code',
    scope: 'openid profile email',
    access_type: 'offline',
    state,
    prompt: 'consent',
  });

export const getTokenParams = (code) =>
  queryString.stringify({
    client_id: config.clientId,
    client_secret: config.clientSecret,
    code,
    grant_type: 'authorization_code',
    redirect_uri: config.redirectUrl,
  });

export default config;
