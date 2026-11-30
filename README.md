# SmartFleet

AI-powered fleet management app (work in progress).

## Stack
- Backend: Node.js, Express 5, Mongoose, MongoDB Atlas
- Tests: Vitest, Supertest

## Run the backend
1. `cd backend`
2. `npm install`
3. Copy `.env.example` to `.env` and fill in `MONGODB_URI`
4. `node server.js`
5. Check `http://localhost:5000/api/health`

## Test
`cd backend` then `npm test`

## Status
Phase 1 (backend foundation) complete. Next: vehicle management.