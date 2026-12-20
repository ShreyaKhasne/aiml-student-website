# Sanjivani Examination Portal Backend

Node.js/Express REST API with SQLite.

## Setup

```bash
cd backend
copy .env.example .env
```

Generate and set a strong unique `JWT_SECRET` in `.env` before starting the server. The server refuses to start with a missing or known placeholder secret.

```bash
npm install
npm run seed
npm start
```

The API runs at `http://localhost:4000`. Set `CORS_ORIGIN` to the frontend URL.

## Seed accounts

| Role | Identifier | Password |
| --- | --- | --- |
| Admin | admin | Admin@123 |
| Faculty | faculty | Faculty@123 |
| Student | student | Student@123 |
| Proctor | proctor | Proctor@123 |

All API routes except health and `/api/auth/*` require `Authorization: Bearer <token>`.

Main route groups:

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `/api/users`
- `/api/questions`
- `/api/exams` and `/api/exams/:id/submissions`
- `/api/schedules`
- `/api/submissions/:id/answers`, `/api/submissions/:id/submit`
- `/api/results`
