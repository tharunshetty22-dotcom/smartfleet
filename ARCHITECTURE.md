# SmartFleet Architecture

## Overview
SmartFleet is a fleet management app: vehicles, drivers, maintenance, alerts, a dashboard and an AI assistant. A React single-page app talks to an Express REST API, which stores data in MongoDB Atlas.

    Browser (React + Vite)
        |  /api/*  (JWT in Authorization header)
        v
    Express API (Node.js)
        |-- Mongoose --> MongoDB Atlas
        |-- AI adapter --> mock or Groq (HTTPS, backend only)

## Backend layout
- app.js builds the Express app; server.js only starts it. This lets Supertest test the app without opening a port.
- routes -> controllers -> models, with zod validation in validation/ and business logic in services/.
- Security middleware: helmet, CORS allow-list and rate limits (off when NODE_ENV is test). requireAuth protects every data route; only /api/auth and /api/health are open.

## Key design decisions
- Driver is stored only on Vehicle. A unique partial index blocks assigning one driver to two vehicles.
- Maintenance status is calculated, not stored, so it can never go stale.
- Alert rules are a pure function (no database, no clock), so boundaries such as exactly 30 days and exactly 500 km are easy to test. A thin service loads the data. Today is decided in India time (Asia/Kolkata).
- Login: passwords are hashed with bcrypt and sessions use a JWT. An unknown user and a wrong password get the same response. requireAuth is tested against missing, malformed, tampered, expired, wrong-algorithm and unsigned tokens.

## AI assistant
- POST /api/ai/ask needs a login. Body: a question of 1 to 500 characters. Response: answer and source ('mock', 'fallback' or the provider name).
- Adapter pattern: the controller calls askAssistant with a provider name. A provider is a plain async function that takes question, facts and an abort signal and returns text. Adding a provider changes one registry line.
- Privacy by construction: aiFacts.js decides what the model may see: vehicle counts, alert counts and, per alert, type, severity, registration number and message (at most 50). No ids, driver names, phone numbers or licence numbers.
- Failure handling: a 10 second timeout really cancels the request (AbortController). On an error, timeout, empty answer or unknown provider, the labelled mock summary is returned with source 'fallback'.
- Honest labelling: the UI shows where each answer came from, and the mock is labelled as not from an AI model.
- Groq provider: Node fetch, model from GROQ_MODEL, reasoning_effort low and a token limit so the model cannot spend its whole budget thinking. The API key is read from the environment at call time and is never logged or committed.
- Automated tests never call the internet: the provider is tested with a fake fetch.

## Testing and CI
- Backend: Vitest and Supertest with an in-memory MongoDB (155 tests). Frontend: Vitest and React Testing Library (47 tests).
- GitHub Actions runs lint, tests and the frontend build on every push. CI was proven to catch failures with a deliberately broken test (red), then reverted (green).

## Known limitations
- The JWT is kept in localStorage, which injected script (XSS) could read. An httpOnly cookie would be safer.
- Delete checks and deletes are separate steps, so simultaneous requests could slip between them.
- Optional fields such as completedAt cannot be cleared through PUT.
- Role and identity live in the 1 hour login token, so a role change or a deleted account takes effect only at the next login or when the token expires.
- No password reset or change, and no way to disable an account. The only last-admin protection is that you cannot delete your own account.
- The AI assistant sees only summary facts, so it cannot answer questions about individual drivers or full vehicle details.
- Not deployed yet: CI only, no automated deployment.

## Accounts and database access
- Two roles: admin and manager (default manager). Both can view everything, use the AI assistant, add vehicles, drivers and maintenance records, and assign drivers.
- Only admins can edit and delete records and create, list or delete accounts. The server enforces this with requireRole and returns 403 otherwise.
- The frontend only hides buttons and tabs the user cannot use (it reads the role from the token). It is a convenience, not security.
- The app connects to MongoDB Atlas as a limited user (readWrite on the smartfleet database only), not as an admin user.
