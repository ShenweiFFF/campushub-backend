# CampusHub

CampusHub is a small campus booking app. A student picks a room, lab, or piece of equipment and reserves a time window. Overlapping bookings on the same resource are rejected. Cancelling a booking frees the slot.

The backend is Express and Mongoose. The client is Vite and React. Shared resource and reservation types live in `src/types/contracts.ts`. Layer rules for agents are in `AGENTS.md` and `.cursorrules`.

```mermaid
flowchart LR
  browser[Browser]
  web[React client]
  api[Express]
  routes[Routes]
  controllers[Controllers]
  services[Services]
  mongo[(MongoDB)]

  browser --> web
  web -->|"fetch /api/v1"| api
  api --> routes --> controllers --> services --> mongo
```

Routes only wire paths. Controllers parse input and throw `AppError`. Services own overlap checks and status changes. Models are Mongoose schemas. `errorHandler` turns a thrown error into JSON.

## Live

- App: https://campushub-web-ls4d.onrender.com
- API health: https://campushub-api-sxnw.onrender.com/api/v1/health

Health returns `{ "status": "ok" }`. The hosted page was checked by booking Lecture Room 201 as `student-1`. Render and Atlas setup notes are in `docs/deployment.md`. The prompt audit is in `docs/prompt-trajectory-report.md`.

## Screencast

Five-minute walkthrough (live booking, `.cursorrules`, and the test run):

<!-- Replace this line with the public Loom, Zoom, or YouTube URL before the Canvas submission. -->

## Run with Docker

Docker is the setup that matches production locally. Copy `.env-example` to `.env`. `JWT_SECRET` must be at least 16 characters. `.env` is gitignored.

```bash
docker compose up --build
```

- App: http://localhost:5173
- API health: http://localhost:5000/api/v1/health
- Mongo: localhost:27017

The web container is nginx. It serves the React build and proxies `/api` to the API container, so the browser sees one origin. The seed container loads four sample resources. A second `up` runs that seed again and wipes reservations.

Inside the API container, `MONGODB_URI` is `mongodb://database:27017/campushub`. The value in `.env` is for Node on the host, not for Compose.

## Run with Node

Use this when you want the Vite dev server and hot reload.

1. `npm install`
2. Copy `.env-example` to `.env`.
3. Start MongoDB and run `npm run seed`. Resource ids are ObjectIds. Read them from `GET /api/v1/resources`.
4. `npm run dev` starts the API on `PORT` (3000 in `.env-example`).
5. In `client/`: `npm install`, then `npm run dev`. Vite proxies `/api` to `http://127.0.0.1:3000`.

There is no password store. `POST /api/v1/session` with `{ "userId": "student-1" }` returns a bearer token. Creating, listing, confirming, and cancelling a reservation send that token. Resources and health are public.

## Environment

| Variable | Role |
|---|---|
| `PORT` | API port. Host dev uses 3000. Compose sets 5000 inside the API container. Render injects its own port. |
| `MONGODB_URI` | Mongo connection string. Atlas in production. Local Docker uses the `database` hostname. |
| `JWT_SECRET` | HMAC secret, at least 16 characters. |
| `CLIENT_ORIGIN` | Allowed browser origin, no path. Comma-separated if you have more than one. Empty means no CORS headers. |
| `NODE_ENV` | `development` locally, `production` on Render. |
| `VITE_API_BASE_URL` | Baked into the client at build time. Compose uses `/api/v1`. The static site uses `https://<api-host>/api/v1`. Changing it requires a new web build. |

## Tests

`npm test` runs the Jest unit and route tests with coverage. The audit run was 19 passed. Statement coverage was 99.35%. `npm run e2e` runs the Playwright booking journeys against a local API and the Vite app. `npm run lint` typechecks `src` and runs ESLint.

## Endpoints

Details are in `docs/openapi.yaml`.

- `GET /api/v1/health`
- `GET /api/v1/resources`
- `POST /api/v1/session`
- `POST /api/v1/reservations`
- `GET /api/v1/reservations/user/{userId}`
- `PATCH /api/v1/reservations/{id}/confirm`
- `PATCH /api/v1/reservations/{id}/cancel`

A conflicting booking returns 409 and the client shows "This resource is already reserved for the selected time window".
