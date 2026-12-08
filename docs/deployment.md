# Deployment

## Local stack

Copy `.env-example` to `.env` and leave `JWT_SECRET` at least 16 characters. `.env` stays untracked.

```bash
docker compose up --build
```

`docker-compose up --build` is the same command if that binary is the one on your PATH.

- App: http://localhost:5173
- API health: http://localhost:5000/api/v1/health
- Mongo: localhost:27017

The API container listens on 5000. The web container is nginx on 5173. Nginx serves the React build and forwards `/api` to the `backend` service on the compose network, so the page and the API look like one origin in the browser. The seed container retries `dist/scripts/seed.js` for about half a minute, because Mongo is often not ready on the first try. That script still wipes and reinserts the sample rooms, so a second `up` clears reservations.

`MONGODB_URI` inside the API container is `mongodb://database:27017/campushub`. The value in `.env` is for running Node on the host, not inside Docker.

## Render and Atlas

`render.yaml` describes two services: `campushub-api` (the Dockerfile) and `campushub-web` (static files from `client/dist`).

1. Create a free Atlas cluster and copy the connection string.
2. New Blueprint on Render from this repo.
3. When Render asks, set `MONGODB_URI`, a long `JWT_SECRET`, and `CLIENT_ORIGIN` to the static site origin only (`https://...`, no path).
4. Set `VITE_API_BASE_URL` to `https://<api-host>/api/v1` and redeploy the static site. Vite reads that variable while it builds, so changing it later does nothing until the next build.

`CLIENT_ORIGIN` can be a comma-separated list. A request whose `Origin` is not in that list gets no CORS header. Health checks do not send an `Origin`, so they still work.

Live app: https://campushub-web-ls4d.onrender.com

Live API health: https://campushub-api-sxnw.onrender.com/api/v1/health. A good response is `{ "status": "ok" }`.
