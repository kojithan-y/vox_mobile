# Voice Mobile Backend

Express API that accepts audio from the **frontend** mobile app and returns speech-to-text transcriptions.

Supports **English**, **Tamil**, and **Sinhala**. Designed to plug in **Google Cloud Speech-to-Text (Chirp)** when your supervisor provides credentials.

## Quick start (mock mode — no Google Cloud)

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

The server runs at `http://localhost:3000` and returns sample text in mock mode.

## API endpoints

### `GET /health`

Health check.

### `GET /api/status`

Returns current speech mode and supported languages.

### `POST /api/transcribe`

Transcribe an audio recording.

**Headers (optional):**

```
Authorization: Bearer your-api-key
```

**Body:** `multipart/form-data`

| Field    | Type   | Required | Description                    |
|----------|--------|----------|--------------------------------|
| `audio`  | file   | yes      | Recorded audio (m4a, wav, etc) |
| `language` | string | yes    | `en-US`, `ta-IN`, or `si-LK`   |

**Response:**

```json
{
  "text": "transcribed text here",
  "language": "en-US",
  "source": "mock"
}
```

## Connect Google Chirp (production)

1. Get a Google Cloud service account JSON key from your supervisor.
2. Save it as `backend/service-account.json` (already gitignored).
3. Update `.env`:

```env
MOCK_TRANSCRIPTION=false
GOOGLE_CLOUD_PROJECT=your-project-id
GOOGLE_APPLICATION_CREDENTIALS=./service-account.json
SPEECH_API_VERSION=v2
SPEECH_MODEL=chirp_2
SPEECH_LOCATION=global
```

4. Restart the server.

## Environment variables

| Variable | Description |
|----------|-------------|
| `PORT` | Server port (default: 3000) |
| `API_KEY` | Optional Bearer token for clients |
| `MOCK_TRANSCRIPTION` | `true` = mock responses, `false` = use Google |
| `GOOGLE_CLOUD_PROJECT` | Google Cloud project ID |
| `GOOGLE_APPLICATION_CREDENTIALS` | Path to service account JSON |
| `SPEECH_API_VERSION` | `v1` or `v2` (Chirp uses v2) |
| `SPEECH_MODEL` | e.g. `chirp_2` |
| `SPEECH_LOCATION` | e.g. `global`, `us`, `asia-southeast1` |

## Testing with curl

```bash
curl -X POST http://localhost:3000/api/transcribe \
  -F "language=en-US" \
  -F "audio=@sample.wav"
```
