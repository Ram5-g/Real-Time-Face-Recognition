import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import fs from 'fs';
import routes from './routes/index.js';
import { connectDatabase } from './config/database.js';

const app = express();

const allowedOrigins = (process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const uploadRoot = path.resolve(process.cwd(), process.env.UPLOAD_DIR || './uploads');
if (!fs.existsSync(uploadRoot)) {
  fs.mkdirSync(uploadRoot, { recursive: true });
}

app.use(cors({
  origin: allowedOrigins.length > 0 ? allowedOrigins : true,
  credentials: true,
}));
app.use(helmet());
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));
app.use('/uploads', express.static(uploadRoot));

app.get('/', (req, res) => {
  res.json({ status: 'Bio Attendance API', timestamp: new Date().toISOString() });
});

app.use('/api', routes);

app.use((req, res) => {
  res.status(404).json({ message: 'Not found' });
});

app.use((err, req, res, next) => {
  console.error('[server] Unhandled error:', err);
  if (res.headersSent) {
    return next(err);
  }
  return res.status(500).json({ message: 'Internal server error' });
});

const port = process.env.PORT || 4000;
const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  throw new Error('MONGODB_URI is not defined');
}

connectDatabase(mongoUri)
  .then(() => {
    app.listen(port, () => {
      console.log(`[server] Listening on port ${port}`);
    });
  })
  .catch((error) => {
    console.error('[server] Failed to start server:', error);
    process.exit(1);
  });

