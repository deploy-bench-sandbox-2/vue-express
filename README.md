# vue-express

A notes app in one npm workspaces repository, with two packages.

`web/` is a Vue 3 single page app built with Vite. It lists notes and has a form to add one, calling the API from the browser. The build also writes `dist/health.json`, `{"app":"vue-express-web","status":"ok","api_url":"..."}`, where `api_url` is the `VITE_API_URL` baked into the bundle.

`api/` is an Express server on Node with Postgres. SQL migrations are in `api/migrations`. Its `migrate` script applies the pending ones and records them in a `schema_migrations` table. The server does not migrate on start. CORS allows exactly the origin in `WEB_ORIGIN`.

API endpoints:

- `GET /notes`: the latest 100 notes.
- `POST /notes`: adds a note from JSON `{"title","body"}`. The title is required, up to 200 characters.
- `GET /health`: returns `{"app":"vue-express-api","status":"ok"|"fail","checks":{...},"nonce":"...","web_origin":"..."}`. The checks are `database`, `migrations`, `cors`, and `nonce` when `?nonce=` is given. The nonce (1-64 characters of `A-Za-z0-9_-`) is written to the `health_probe` table, read back and echoed; any other value gets a 400. The status is 200 when every check passes and 503 otherwise.

Environment variables:

- `VITE_API_URL` (web, read at build time): base URL of the API. Default `http://localhost:8080`.
- `DATABASE_URL` (api): Postgres connection string, `postgres://user:pass@host:port/db`. No default.
- `WEB_ORIGIN` (api): the one browser origin CORS allows, for example `https://notes.example.com`. No default; when it is unset, no origin is allowed and the `cors` check fails.
- `PORT` (api): listening port. Default `8080`, bound to `0.0.0.0`.
