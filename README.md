# Sanjivani Examination Portal

A full-stack examination portal with separate Express/SQLite and React/Vite applications.

## Requirements

- Node.js 18 or newer
- npm

## Run on Windows, macOS, or Linux

From the repository root:

```bash
cd backend
npm install
copy .env.example .env
# macOS/Linux: cp .env.example .env
npm run seed
npm start
```

In a second terminal, from the repository root:

```bash
cd frontend
npm install
npm run dev
```

Open the URL printed by Vite (normally `http://localhost:5173`). Set `JWT_SECRET` in `backend/.env` to a unique long random value before running the backend.

For a frontend running on a different machine or port, set `VITE_API_URL` to the backend URL before starting Vite, for example:

```bash
# backend/.env
CORS_ORIGIN=http://localhost:5173

# frontend/.env
VITE_API_URL=http://localhost:4000
```

## Production build

```bash
cd frontend
npm install
npm run build
```

The deployable frontend is in `frontend/dist`.

