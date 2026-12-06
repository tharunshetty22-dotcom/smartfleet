# Interview Notes (draft: rewrite in my own words)

## Design and data
- Why app.js and server.js are separate: app.js builds the app and server.js only starts listening, so Supertest can test the app without opening a port.
- How double assignment is prevented: the driver is stored only on the Vehicle, and a unique partial index in MongoDB rejects a second vehicle with the same driver. The database enforces it, not just the UI.
- Why maintenance status is calculated: it depends on today's date and odometer, so a stored value would go stale.
- Why the alert rule is a pure function: no database and no clock, so every boundary (due today, exactly 30 days, 31 days, exactly 500 km, 501 km) is a quick unit test. A thin service loads the data.
- Why today is decided in India time: a server in another timezone would flip alerts at the wrong hour. The rule uses Asia/Kolkata.

## Security
- Login: the password is hashed with bcrypt (12 rounds) and never stored or printed. A correct login returns a signed JWT. requireAuth checks it on every data route.
- Proof: requireAuth tests reject a missing header, wrong scheme, garbage token, wrong secret, tampered payload, expired token, wrong algorithm and an unsigned token. A missing JWT_SECRET returns 500 and never lets the request through.
- A wrong password and an unknown user get exactly the same response, so an attacker cannot learn which usernames exist.
- Risk: the token is kept in localStorage, which injected script (XSS) could read. An httpOnly cookie would be safer.
- Also in place: helmet security headers, a CORS allow-list and rate limiting. I have not reviewed those settings line by line.
- Roles: admin and manager. Both can view everything and add records. Only admins can edit, delete and manage accounts. The server enforces it with requireRole (403 otherwise). The frontend only hides buttons, because hiding is not security.
- Limit: the role lives in the 1 hour login token, so a role change or a deleted account takes effect only at next login or when the token expires.

## AI assistant
- Why an adapter: the app talks to one function and a provider name. Swapping the mock for Groq, or any other model, changes one registry line, not the controller.
- What is sent to the model: vehicle counts, alert counts and, per alert, type, severity, registration number and message (at most 50). Left out on purpose: ids, driver names, phone numbers and licence numbers. aiFacts.js decides this, and its tests check it.
- When the model is slow or fails: a 10 second timeout, then the labelled mock summary is returned with source fallback. The user always gets an answer and knows where it came from.
- How the timeout really cancels: an AbortController is created for each call, its signal is passed to the provider and on to fetch, and on timeout abort() is called, so the HTTP request stops. A test checks that the signal is aborted.
- Mock vs real model: the mock builds a fixed summary from dashboard data and cannot read the question. A real model reads the question and facts. The UI labels each: mock, fallback or the provider name.
- How the provider is tested without the internet: a fake fetch checks the URL, the Authorization header, the model, the facts in the request, the returned text, an error on an HTTP failure and the abort signal.
- Why Groq and gpt-oss-20b: a free tier, an OpenAI-compatible API and a small fast model. The model name comes from GROQ_MODEL, so changing it needs no code change. I have not verified the free-plan limits on my own Limits page.
- Why reasoning_effort low and a token limit: the model can spend its token budget thinking and return an empty answer, so I keep thinking small and the limit generous.
- The API key lives only in backend/.env, which is not in Git. .env.example lists names only.
- How I checked the answers: I compared them with the dashboard numbers and the alerts list.

## Testing and CI
- Backend: Vitest and Supertest with an in-memory MongoDB (176 tests). Frontend: Vitest and React Testing Library (60 tests).
- CI runs lint, tests and the frontend build on every push. To prove it catches failures I pushed a deliberately broken test (red), then reverted it (green).

## Problems I solved
- Atlas SRV lookup failed on my network: used the mongodb:// connection form instead.
- A false 404: an old Node server was still running old code. I stopped it and restarted. It happened again with the AI route.
- Pasted files looked broken: lint, build and tests proved the files on disk were fine.
- Frontend tests and build failed with a missing import: a very long command never created the file. I created it in shorter pieces and checked line counts.
- An append command ran twice and duplicated code: I rewrote the small file and checked the line count.
- Adapter test failed after adding the cancel signal: the old test expected exactly question and facts, so I updated it and added a test that a timeout aborts the request.

## CI lessons
- CI #28 failed on a duplicate import (a lint error) although all tests passed locally. Tests and lint check different things, so I always look at lint before committing.
- CI #33 and #35 failed because a git add left one file out: the test file went in without the page, then the page without its test file. CI caught it. Now I check git status after git add and before git commit.

- Managers tab showed Not found: an old backend was still running without the new account routes. I stopped all node processes and restarted.
- Lint warning on the Managers page: the effect called a function that set state. I made the effect load the list itself and ignore the result if the page was closed.
- Old admin database user removed: I first checked that the app ran on the limited user, then deleted the admin user and restarted.
