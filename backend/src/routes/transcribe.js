import { Router } from 'express';
import multer from 'multer';

import { requireApiKey } from '../middleware/auth.js';
import { isSupportedLanguage, transcribeAudio } from '../services/speech.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

const router = Router();

router.post('/', requireApiKey, upload.single('audio'), async (req, res) => {
  try {
    const language = req.body.language;

    if (!language || !isSupportedLanguage(language)) {
      res.status(400).json({
        error: 'Invalid language. Use en-US, ta-IN, or si-LK.',
      });
      return;
    }

    if (!req.file) {
      res.status(400).json({ error: 'Audio file is required (field name: audio).' });
      return;
    }

    const { text, source } = await transcribeAudio({
      audioBuffer: req.file.buffer,
      mimeType: req.file.mimetype,
      languageCode: language,
    });

    res.json({
      text,
      language,
      source,
    });
  } catch (error) {
    console.error('Transcription error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Transcription failed.',
    });
  }
});

export default router;
