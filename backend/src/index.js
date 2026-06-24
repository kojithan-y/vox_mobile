import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import multer from 'multer';

import transcribeRouter from './routes/transcribe.js';
import { getSpeechStatus } from './services/speech.js';

dotenv.config();

const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/status', (_req, res) => {
  res.json(getSpeechStatus());
});

app.use('/api/transcribe', transcribeRouter);

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    res.status(400).json({ error: err.message });
    return;
  }

  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error.' });
});

app.listen(port, () => {
  const status = getSpeechStatus();
  console.log(`Voice Mobile API running on http://localhost:${port}`);
  console.log(`Mode: ${status.mode} | Languages: ${status.supportedLanguages.join(', ')}`);
});
