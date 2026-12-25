# Deploying the Web App

The web app is a set of static files plus the Node.js API in `server-api/`.
Serve both from the same origin so the session cookie works without extra
CORS configuration.

## 1. Build the static files

```bash
npm install --prefix web-app
npm run web:build
```

The output is in `dist/web/`. The app itself is at `/web-app/`, and
`/index.html` redirects there. To check the build locally (with the API
running, see below):

```bash
npm run preview --prefix web-app   # http://localhost:4173/web-app/
```

## 2. Run the API

```bash
cp server-api/.env.example server-api/.env   # then edit it
npm run api                                  # listens on PORT (default 8787)
```

Set at least these in production:

| Variable | Value |
| --- | --- |
| `AUTH_PUBLIC_BASE_URL` | The public URL of the site, e.g. `https://maps.example.org`. Fixes OAuth redirect URLs and enables `Secure` cookies. |
| `TRUST_PROXY` | `1` when the API runs behind your reverse proxy, so client IPs and HTTPS are detected correctly. |
| `AUTH_USERS_FILE` | A path outside the deployment directory that survives redeploys, e.g. `/var/lib/nexamap/users.json`. |
| `OPENAI_API_KEY` | Only if the map assistant should be available. Signed-in users only, 30 requests per user per hour. |

Known limitations of the current API: sessions are kept in memory (users
sign in again after a restart, and only one API instance is supported), and
accounts are stored in a JSON file.

## 3. Serve both behind one origin

Example nginx configuration:

```nginx
server {
    listen 443 ssl;
    server_name maps.example.org;
    # ssl_certificate ... ;

    root /srv/nexamap/dist/web;

    location /api/ {
        proxy_pass http://127.0.0.1:8787;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        client_max_body_size 1m;
    }

    location / {
        try_files $uri $uri/ =404;
    }
}
```

If the static files and the API must live on different origins, set
`CORS_ALLOWED_ORIGINS` on the API to the static site's origin and set
`window.__NEXAMAP_WEB_CONFIG__.apiBaseUrl` in `web-app/index.html` to the API's
URL before building.
