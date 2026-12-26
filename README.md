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

## Sign-in URLs

- Members: `/` (member sign-in and registration)
- Administrators: `/#/admin-login` (sign-in only)

Both routes use the same backend authentication endpoint. The frontend directs each role to its matching sign-in route; backend authorization protects admin data.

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

## Deploy to Ubuntu

The production Nginx config serves the frontend from `54.252.186.99` and proxies
`/api/` requests to the backend at `16.176.98.40:3000`. The browser uses the
same-origin `/api/v1` URL, so the API does not need to allow browser CORS from
the frontend host.

On the frontend server, allow inbound HTTP (port 80) in its firewall/security
group. Allow backend port 3000 from the frontend server only; do not expose the
API port publicly. Then run:

```bash
sudo apt update
sudo apt install -y nginx git
sudo mkdir -p /var/www/gymcare
sudo chown "$USER:$USER" /var/www/gymcare
git clone --branch main --depth 1 https://github.com/pheara-koeurn/frontend.git /var/www/gymcare/frontend
sudo cp /var/www/gymcare/frontend/nginx.ubuntu.conf /etc/nginx/sites-available/gymcare-frontend
sudo ln -sfn /etc/nginx/sites-available/gymcare-frontend /etc/nginx/sites-enabled/gymcare-frontend
sudo nginx -t
sudo systemctl enable --now nginx
sudo systemctl reload nginx
```

Visit `http://54.252.186.99`. To deploy later changes, run
`git pull --ff-only origin main` in `/var/www/gymcare/frontend`, then validate
and reload Nginx with `sudo nginx -t && sudo systemctl reload nginx`.

Use a domain with HTTPS before handling real member data.
