# Configuration

NexaMap 0.9 has no preferences screen or configuration files of its own.
The few settings it has are environment variables.

## Desktop app

| Variable | Purpose |
| --- | --- |
| `OPENAI_API_KEY` | Enables the map assistant. Requests are billed to this key. |
| `OPENAI_MODEL` | Model for the assistant (default `gpt-4o-mini`). |

Set them in your environment, or in a `.env` file in the repository root or
in `electron-app/`. The environment wins over both files, and the
repository-root `.env` wins over `electron-app/.env`.

## API server (web app)

The server reads `server-api/.env` on startup (Node.js 22.13 or later);
variables already set in the environment take precedence. Every variable is
listed with an explanation in [server-api/.env.example](../server-api/.env.example).

| Variable | Purpose |
| --- | --- |
| `PORT` | Port to listen on (default 8787). |
| `AUTH_DB_FILE` | SQLite database for accounts and sessions (default `server-api/data/nexamap.db`). |
| `AUTH_USERS_FILE` | Accounts file of 0.9.0-beta.1 and earlier, imported when the database is created. |
| `AUTH_PUBLIC_BASE_URL` | Public URL of the site; fixes OAuth redirects and enables `Secure` cookies. |
| `AUTH_POST_LOGIN_REDIRECT` | Full URL to return to after sign-in (default `<public URL>/web-app/`). |
| `CORS_ALLOWED_ORIGINS` | Extra origins allowed to call the API (comma-separated). |
| `TRUST_PROXY` | `1` behind a reverse proxy you control. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` | Google sign-in. |
| `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`, `LINKEDIN_REDIRECT_URI` | LinkedIn sign-in. |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | Map assistant for signed-in users. |

Production settings are covered in [DEPLOYMENT.md](DEPLOYMENT.md).

## Web app page

`web-app/index.html` sets `window.__NEXAMAP_WEB_CONFIG__.apiBaseUrl` (default
`/api`). Change it only if the API is served from a different origin.
