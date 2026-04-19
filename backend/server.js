import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import authRoutes from './routes/authRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import searchRoutes from './routes/searchRoutes.js';
import voteRoutes from './routes/voteRoutes.js';
import bookmarkRoutes from './routes/bookmarkRoutes.js';
import paperRoutes from './routes/paperRoutes.js';
import fileRoutes from './routes/fileRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import deleteRoutes from './routes/deleteRoutes.js';
import metadataRoutes from './routes/metadataRoutes.js';
import postRoutes from './routes/postRoutes.js';
import { requestLogger } from './middleware/logger.js';

import config from './config/oauth.js';
import connectDB from './config/db.js';

const app = express();

app.use(
  helmet({
    crossOriginOpenerPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
);

app.use(
  cors({
    origin: [config.clientUrl],
    credentials: true,
  }),
);

app.use(express.json());
app.use(cookieParser());

// Global request logger
app.use(requestLogger);

app.use('/auth', authRoutes);
app.use('/api', uploadRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/vote', voteRoutes);
app.use('/api/bookmark', bookmarkRoutes);
app.use('/api/paper', paperRoutes);
app.use('/api/paper', deleteRoutes);
app.use('/api/file', fileRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/metadata', metadataRoutes);
app.use('/api/posts', postRoutes);

const PORT = process.env.PORT || 5000;

(async () => {
  await connectDB();
  app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
})();
