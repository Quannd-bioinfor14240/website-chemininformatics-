# R service — Docker + HTTPS

The R plumber microservice runs in a container behind a **Caddy** HTTPS edge.
The browser (front-end) talks to the R container **directly over HTTPS**; the R
port itself is never published to the host.

## Flow

```
   user / front-end (browser)
            │   HTTPS (443)
            ▼
        Caddy  (TLS termination, reverse proxy)
            │   HTTP (internal docker network, never exposed)
            ▼
      r-service  (plumber, :8787)
            │   HTTPS (443) response
            ▼
   user / front-end (browser)
```

Caddy chooses the certificate automatically from the hostname:

| `R_SERVICE_DOMAIN` | Certificate |
| --- | --- |
| `localhost` (default) | Caddy internal self-signed CA (local dev) |
| a real public domain | Let's Encrypt (needs public ports 80/443 + DNS) |

## Run (local dev)

```bash
cd r_service
cp .env.example .env        # optional: edit domain / CORS origin
docker compose up -d --build
```

Then:

- API over HTTPS: `https://localhost/health`
- Swagger UI: `https://localhost/__docs__/`

The light `gprofiler` engine is built by default. To include the heavy
Bioconductor engine (clusterProfiler/ReactomePA/STRINGdb):

```bash
R_INSTALL_OPTIONAL=true docker compose up -d --build
```

### Trusting the self-signed cert (dev)

With `R_SERVICE_DOMAIN=localhost` the cert is signed by Caddy's internal CA, so
the browser will warn the first time. Either:

- open `https://localhost/health` once and accept the warning, or
- trust Caddy's root CA so the warning disappears:

  ```bash
  docker compose exec caddy caddy trust
  ```

## Production (real domain)

In `.env`:

```env
R_SERVICE_DOMAIN=r.yourdomain.com
ACME_EMAIL=ops@yourdomain.com
CORS_ALLOWED_ORIGIN=https://app.yourdomain.com
```

Point the DNS A/AAAA record at the host, keep ports 80/443 open, then
`docker compose up -d --build`. Caddy provisions and renews the Let's Encrypt
certificate automatically.

## Pointing the front-end at the R container

Set in `frontend/.env.local`:

```env
VITE_R_SERVICE_URL=https://localhost      # or https://r.yourdomain.com
```

Then use the helper instead of calling the Node.js backend proxy:

```js
import { callR } from './lib/rService.js';

const data = await callR('/analyze', { targets: genes, engine: 'gprofiler' });
const health = await callR('/health');
```

If `VITE_R_SERVICE_URL` is empty, `callR()` automatically falls back to the
existing Node.js backend proxy routes (`/api/r/...`, `/api/analyze/`), so existing pages
keep working unchanged.

> CORS: the R container only allows the origin in `CORS_ALLOWED_ORIGIN`. Set it
> to the exact front-end origin (scheme + host + port) for direct browser calls.

## Useful commands

```bash
docker compose logs -f r-service     # R service logs
docker compose logs -f caddy         # TLS / proxy logs
docker compose ps                    # status + health
docker compose down                  # stop (keeps cert volume)
```
