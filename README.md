# 💎 TON Provider Explorer

[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-blue?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-blue?logo=react&logoColor=white)](https://react.dev/)
[![Docker](https://img.shields.io/badge/Docker-blue?logo=docker&logoColor=white)](https://www.docker.com/)

![TON Provider Explorer](public/banner.png)

**TON Provider Explorer** is a web catalog of TON Storage providers. Browse the list with search, sorting and
filters, open any provider to see its status, telemetry, hardware and network details, and pin favorites — theme
and language are remembered by the browser.

## Usage

Requires Node 22 and pnpm 11.

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Start the dev server:

   ```bash
   pnpm dev
   ```

The app starts on `:5173` — or the next free port, if that one is taken — and fetches providers from the public catalog API.

Opening `#<pubkey>` shows that provider straight away; the key is case-insensitive.

### Production build

```bash
pnpm build
```

The app is built into static files in `dist/`, served by any static host. To check the result locally:

```bash
pnpm preview
```

Unit tests cover `src/lib`:

```bash
pnpm test
```

Two optional build-time variables point at the production site by default and are baked into the bundle:

| Variable        | Description                                                   | Default                            |
|-----------------|---------------------------------------------------------------|------------------------------------|
| `VITE_API_URL`  | Base URL serving `/providers/search`                          | `https://mytonprovider.org/api/v1` |
| `VITE_SITE_URL` | Origin the app is served from, for absolute links in previews | `https://mytonprovider.org`        |

To build for another origin:

```bash
VITE_API_URL=https://example.com/api/v1 \
VITE_SITE_URL=https://example.com \
pnpm build
```

## Docker

To run a self-hosted instance (behind your own reverse proxy, for example) without installing Node:

```bash
docker compose up -d --build
```

The app is served on `${PORT}`, which falls back to `:8080`. One image serves any origin: the container reads
two variables when it starts and writes them into `index.html`. Copy `.env.example` to `.env` and set `PORT`
and these variables there — compose reads `.env` on its own.

| Variable   | Description                                                   | Default                            |
|------------|---------------------------------------------------------------|------------------------------------|
| `SITE_URL` | Origin the app is served from, for absolute links in previews | `https://mytonprovider.org`        |
| `API_URL`  | Base URL serving `/providers/search`                          | `https://mytonprovider.org/api/v1` |

An empty variable counts as unset. A value that is not an http(s) URL, or ends with a slash, stops the
container at start.

To only build the static files without Node or a running container:

```bash
docker build --target dist --output dist .
```

Pass `VITE_API_URL` and `VITE_SITE_URL` with `--build-arg`, or these files keep the placeholders the container
fills at start.

### Docker Hub image

Build and push a production image (same pattern as coordinator/agent in the backend repo):

```bash
docker login
FRONTEND_IMAGE=<user>/mytonprovider-frontend:latest task image:build:push
```

Optional build-time overrides: `VITE_API_URL` (default `https://api.mytonprovider.org/api/v1`) and `VITE_SITE_URL` (default `https://mytonprovider.org`). Copy `.env.example` to `.env` to set them for both `task image:build` and `docker compose`.

### Production layout (separate frontend + coordinator)

- **UI:** `mytonprovider.org` — this repo, `task hub:up` (container on `${PORT:-80}`)
- **API:** `api.mytonprovider.org` — [mytonprovider-backend](https://github.com/mytonprovider/mytonprovider-backend) coordinator, `task coordinator:hub:up`

Point both DNS records to the VPS. In coordinator `.env.hub` set `CORS_ALLOWED_ORIGINS=https://mytonprovider.org`. Build the frontend image with the default `VITE_API_URL` (API subdomain) before `task image:build:push`.

TLS for both hostnames is configured outside these compose stacks (Cloudflare, certbot, etc.).

On a VPS, pull and run the prebuilt image (no Node on the host):

```bash
task hub:init
# edit .env.hub: FRONTEND_IMAGE and PORT
task hub:up
task hub:ps
task hub:logs
task hub:down
```

## Deployment

Every push to `master`, and every pull request, runs lint, tests and build in CI.

Deployment is self-hosted: pull `master` on the host and rebuild the container as shown in [Docker](#docker).

## License

This repository is distributed under the [Apache License 2.0](LICENSE).
