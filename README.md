# Voice Mobile

Voice-to-text app for **English**, **Tamil**, and **Sinhala**.

```
voicemobile/
├── frontend/     # React Native (Expo) mobile app
└── backend/      # Express API server (Google Chirp / mock)
```

## Quick start

### Install everything

```bash
npm run install:all
```

### 1. Start backend

```bash
cd backend
cp .env.example .env
npm run dev
```

### 2. Start frontend

```bash
cd frontend
cp .env.example .env
npm start
```

Or from the project root:

```bash
npm run backend      # terminal 1
npm run frontend     # terminal 2
```

### 3. Connect frontend to backend

Edit `frontend/.env`:

| Environment | `EXPO_PUBLIC_API_URL` |
|-------------|------------------------|
| Android emulator | `http://10.0.2.2:3000` |
| iOS simulator | `http://localhost:3000` |
| Physical device | `http://YOUR_PC_IP:3000` |

### 4. Run on device

```bash
cd frontend
npx expo run:android
# or
npx expo run:ios
```

## Documentation

- [frontend/README.md](frontend/README.md) — mobile app setup
- [backend/README.md](backend/README.md) — API & Google Chirp setup

## Architecture

```
Frontend (Expo)  →  records audio  →  Backend API  →  Google Chirp
                                           ↓
                                 returns transcription
```
