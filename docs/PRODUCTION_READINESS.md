# Production Readiness Guide

## Objective

Launch StakeComms as a reliable, secure, and maintainable web product for project professionals.

## Architecture for launch

- **Frontend**: Vite + React app served as static assets.
- **AI backend**:
  - Vercel serverless function: `api/anthropic/messages.js` (recommended)
  - Local fallback proxy: `server/anthropic-proxy.mjs`
- **Storage**:
  - Local mode: browser storage for single-user usage.
  - Team mode (recommended next): external database + auth.

## Launch gates

### Gate 1 - Code quality

- `npm run lint` passes.
- `npm run build` passes.
- `npm run check` passes.

### Gate 2 - Security

- Do not expose Anthropic key to browser in production.
- Use `ANTHROPIC_API_KEY` only in server runtime.
- Restrict proxy CORS with `ALLOWED_ORIGIN`.

### Gate 3 - Runtime reliability

- Proxy health endpoint returns 200 from `/health`.
- AI generation degrades gracefully to fallback plan if upstream fails.
- App remains usable without AI.

### Gate 4 - UX quality

- Mobile/touch workflows complete without overlap or truncation.
- Keyboard focus is visible.
- Contrast remains high in dark mode.

## Deployment checklist

- [ ] Configure `VITE_ANTHROPIC_PROXY_URL` in frontend environment.
- [ ] Configure `ANTHROPIC_API_KEY` and `ALLOWED_ORIGIN` in Vercel environment.
- [ ] Run `npm run check` in CI before deployment.
- [ ] Enable HTTPS.
- [ ] Capture error logs and uptime checks.

## Post-launch roadmap (recommended)

- Multi-user auth + role-based access.
- Shared workspaces and collaboration.
- Audit trails and approval workflows.
- Reporting dashboard with KPI benchmarks.
