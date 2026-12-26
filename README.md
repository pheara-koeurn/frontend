# GymCare frontend

Static HTML/CSS/JavaScript UI for GymCare. Talks to the backend REST API via `api.js`.

## Structure

```
frontend/
├── index.html
├── styles.css
├── app.js
├── api.js
├── assets/
├── nginx.conf                 # Dev / full-stack proxy to service "api"
├── nginx.production.conf
├── nginx.ubuntu.conf          # Split-server Ubuntu Nginx site
└── docker-compose.yml
```

## Configure API URL

In `index.html`, set the meta tag (or leave default for local Docker full stack):

```html
<meta name="gymcare-api-url" content="http://localhost:3000/api/v1" />
```

When Nginx proxies `/api/` to the backend, the browser can use a relative base URL if you configure the meta tag accordingly.

## Run with Docker

```bash
docker compose up -d
```

Open http://localhost:8080

By default `nginx.conf` proxies `/api/` to `http://api:3000` (Docker Compose service name used by the root full-stack compose). For frontend-only against a host API, change `proxy_pass` to `http://host.docker.internal:3000/api/` (Docker Desktop) or your API private IP.

## Run without Docker

```bash
npx http-server . -p 8080
# or any static file server
```

Set the API meta tag to `http://localhost:3000/api/v1` if the API runs on the host.

## Production (Ubuntu / split servers)

1. Deploy this folder to `/var/www/gymcare/frontend`
2. Install `nginx.ubuntu.conf` as the site config (update upstream API host)
3. `sudo nginx -t && sudo systemctl reload nginx`
4. Prefer HTTPS with a real domain before handling real member data
