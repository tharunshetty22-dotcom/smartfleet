# SmartFleet

AI-powered fleet management app: vehicles, drivers, maintenance, alerts, a dashboard and an AI assistant. Built as a portfolio project.

## Stack
- Frontend: React 19, Vite
- Backend: Node.js, Express 5, Mongoose, MongoDB Atlas
- AI: provider-agnostic adapter on the backend (labelled mock, Groq)
- Tests: Vitest, Supertest, React Testing Library
- CI: GitHub Actions (lint, tests and build on every push)

## Features
- Vehicles, drivers and maintenance records, with driver assignment
- Alerts for upcoming and overdue maintenance, insurance and emissions (India time)
- Dashboard with fleet counts and alerts
- Login with JWT and two roles (admin and manager), protected API, security headers, CORS allow-list and rate limiting
- AI assistant that answers questions from a small set of fleet facts

## Run it locally
1. Backend: cd backend, npm install, copy .env.example to .env and fill in the values (never commit .env)
2. Start the backend: node server.js (port 5000)
3. Frontend, in a second terminal: cd frontend, npm install, npm run dev (port 5173)
4. Create the first manager once: node scripts/seedManager.js in backend

## Test
Run npm run lint and npm test in backend and in frontend. Run npm run build in frontend.

## AI assistant
- POST /api/ai/ask needs a login token. The answer says where it came from: mock, fallback or groq
- Set AI_PROVIDER=groq with GROQ_API_KEY and GROQ_MODEL in backend/.env for a real model. If unset, the labelled mock is used
- Only vehicle counts, alert counts and short alert messages are sent to the model. No driver names, phone numbers or licence numbers
- A 10 second timeout cancels the request. On any failure the app returns the mock summary labelled fallback

## Status
Phases 0 to 6 complete (foundation, vehicles, CI, drivers, maintenance, alerts, dashboard, security, AI assistant). Next: AWS deployment.

## Roles and accounts
- Two roles: admin and manager. Both can view everything, use the AI assistant, add records and assign drivers. Only admins can edit, delete and manage accounts.
- The seed script creates a manager. To get the first admin, change that user's role to admin in the database, then log out and in again (the role is stored in the login token).
- The backend connects to MongoDB Atlas as a limited user with readWrite on the smartfleet database only.
