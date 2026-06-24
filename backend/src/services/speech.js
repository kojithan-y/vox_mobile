import fs from 'node:fs';
import speech from '@google-cloud/speech';

const SUPPORTED_LANGUAGES = new Set(['en-US', 'ta-IN', 'si-LK']);

export function isSupportedLanguage(language) {
  return SUPPORTED_LANGUAGES.has(language);
}

function isGoogleConfigured() {
  return Boolean(
    process.env.GOOGLE_CLOUD_PROJECT &&
      process.env.GOOGLE_APPLICATION_CREDENTIALS &&
      fs.existsSync(process.env.GOOGLE_APPLICATION_CREDENTIALS)
  );
}

function mimeTypeToEncoding(mimeType) {
  if (!mimeType) return 'ENCODING_UNSPECIFIED';
  if (mimeType.includes('wav')) return 'LINEAR16';
  if (mimeType.includes('mp3') || mimeType.includes('mpeg')) return 'MP3';
  if (mimeType.includes('ogg')) return 'OGG_OPUS';
  if (mimeType.includes('webm')) return 'WEBM_OPUS';
  if (mimeType.includes('flac')) return 'FLAC';
  return 'ENCODING_UNSPECIFIED';
}

async function transcribeWithV1(audioBuffer, mimeType, languageCode) {
  const client = new speech.SpeechClient();
  const encoding = mimeTypeToEncoding(mimeType);

  const config = {
    languageCode,
    enableAutomaticPunctuation: true,
  };

  if (encoding !== 'ENCODING_UNSPECIFIED') {
    config.encoding = encoding;
  }

  const [response] = await client.recognize({
    audio: { content: audioBuffer.toString('base64') },
    config,
  });

  return extractTranscript(response.results);
}

async function transcribeWithV2(audioBuffer, languageCode) {
  const client = new speech.v2.SpeechClient();
  const projectId = process.env.GOOGLE_CLOUD_PROJECT;
  const location = process.env.SPEECH_LOCATION || 'global';
  const model = process.env.SPEECH_MODEL || 'chirp_2';

  const [response] = await client.recognize({
    recognizer: `projects/${projectId}/locations/${location}/recognizers/_`,
    config: {
      autoDecodingConfig: {},
      model,
      languageCodes: [languageCode],
      features: {
        enableAutomaticPunctuation: true,
      },
    },
    content: audioBuffer,
  });

  return extractTranscript(response.results);
}

function extractTranscript(results = []) {
  return results
    .map((result) => result.alternatives?.[0]?.transcript ?? '')
    .join(' ')
    .trim();
}

function mockTranscription(languageCode) {
  const samples = {
    'en-US': 'This is a mock English transcription. Connect Google Cloud Speech to use Chirp.',
    'ta-IN': 'இது ஒரு மாதிரி தமிழ் மொழிபெயர்ப்பு. Chirp பயன்படுத்த Google Cloud ஐ இணைக்கவும்.',
    'si-LK': 'මෙය නිදර්ශන සිංහල පිටපතකි. Chirp සඳහා Google Cloud සම්බන්ධ කරන්න.',
  };

  return samples[languageCode] ?? samples['en-US'];
}

export async function transcribeAudio({ audioBuffer, mimeType, languageCode }) {
  if (!isSupportedLanguage(languageCode)) {
    throw new Error(`Unsupported language: ${languageCode}`);
  }

  if (process.env.MOCK_TRANSCRIPTION === 'true') {
    return {
      text: mockTranscription(languageCode),
      source: 'mock',
    };
  }

  if (!isGoogleConfigured()) {
    throw new Error(
      'Google Cloud Speech is not configured. Set GOOGLE_CLOUD_PROJECT and GOOGLE_APPLICATION_CREDENTIALS, or enable MOCK_TRANSCRIPTION=true.'
    );
  }

  const useV2 = process.env.SPEECH_API_VERSION === 'v2';
  const text = useV2
    ? await transcribeWithV2(audioBuffer, languageCode)
    : await transcribeWithV1(audioBuffer, mimeType, languageCode);

  if (!text) {
    throw new Error('No speech detected in the audio.');
  }

  return {
    text,
    source: useV2 ? `google-${process.env.SPEECH_MODEL || 'chirp_2'}` : 'google-v1',
  };
}

export function getSpeechStatus() {
  const mock = process.env.MOCK_TRANSCRIPTION === 'true';
  const google = isGoogleConfigured();

  return {
    mode: mock ? 'mock' : google ? 'google' : 'unconfigured',
    speechApiVersion: process.env.SPEECH_API_VERSION || 'v1',
    speechModel: process.env.SPEECH_MODEL || 'chirp_2',
    supportedLanguages: [...SUPPORTED_LANGUAGES],
  };
}
