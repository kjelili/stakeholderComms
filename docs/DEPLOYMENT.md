# Deployment Guide

## 1) Frontend build

```bash
npm install
npm run build
```

Artifacts are generated in `dist/`.

## Vercel (recommended)

1. Push repository to Git provider.
2. Import into Vercel.
3. Set environment variables in Vercel:
   - `ANTHROPIC_API_KEY` (required)
   - `ALLOWED_ORIGIN` (optional, set to your domain)
   - `VITE_ANTHROPIC_PROXY_URL` (optional; keep empty to use `/api/anthropic/messages`)
4. Deploy with:
   - Build command: `npm run build`
   - Output directory: `dist`

The serverless function `api/anthropic/messages.js` handles Anthropic API calls securely.

## 2) Start proxy service

Set environment variables:

- `ANTHROPIC_API_KEY` (required)
- `ALLOWED_ORIGIN` (optional, default `http://localhost:5173`)
- `PORT` (optional, default `8787`)

Run:

```bash
npm run proxy
```

Health check:

```bash
curl http://localhost:8787/health
```

## 3) Frontend runtime config

Set:

- `VITE_ANTHROPIC_PROXY_URL=http://localhost:8787/api/anthropic/messages`

Then rebuild frontend:

```bash
npm run build
```

## 4) Static hosting options

- Netlify / Vercel / Cloudflare Pages
- Nginx / Apache
- Containerized static host

## 5) Verify launch

- Open app and create project.
- Generate comms plan with proxy enabled.
- Confirm no browser request contains Anthropic API key.
- Export JSON and CSV successfully.
