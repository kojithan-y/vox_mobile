# Voice Mobile — Frontend

React Native (Expo) mobile app for voice-to-text in English, Tamil, and Sinhala.

## Setup

```bash
cd frontend
npm install
cp .env.example .env
```

## Environment

Edit `.env`:

```env
# Android emulator
EXPO_PUBLIC_API_URL=http://10.0.2.2:3000

# Physical device (use your computer's IP)
# EXPO_PUBLIC_API_URL=http://192.168.1.5:3000

EXPO_PUBLIC_API_KEY=
```

The backend must be running before you transcribe. See [../backend/README.md](../backend/README.md).

## Run

```bash
npm start
```

Build and run on a device:

```bash
npx expo run:android
npx expo run:ios
```

## Project structure

```
frontend/
├── app.json              # Expo config
├── src/
│   ├── app/              # Screens (expo-router)
│   ├── components/       # UI components
│   ├── config/           # API URL config
│   ├── hooks/            # Voice recording hook
│   ├── services/         # Backend API client
│   ├── types/            # Shared types
│   └── utils/            # Local storage
└── assets/               # Images & icons
```

## Key files

| File | Purpose |
|------|---------|
| `src/app/index.tsx` | Main voice-to-text screen |
| `src/hooks/use-voice-recognition.ts` | Record audio, send to backend |
| `src/services/transcription-api.ts` | HTTP calls to backend |
| `src/config/api.ts` | Backend URL from env |
