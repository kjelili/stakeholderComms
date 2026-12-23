# StakeComms Web App

StakeComms is a stakeholder communication planning application designed for daily project communication operations. It includes stakeholder mapping, communication planning, matrix analysis, risk management, timeline scheduling, and exports.

## What was implemented

- Converted from a standalone artifact-style JSX file into a full Vite + React web app.
- Added Tailwind + PostCSS setup for consistent styling and responsive behavior.
- Added browser-safe persistence fallback:
  - Uses `window.storage` when available (artifact runtime).
  - Falls back to `localStorage` for standard web deployment.
- Fixed AI plan generation wiring:
  - Added required Anthropic headers when calling API directly.
  - Added support for proxy endpoint via `VITE_ANTHROPIC_PROXY_URL`.
  - Added robust fallback plan generation when API is unavailable.
- Fixed plan editor array handling crash when optional arrays are missing.
- Unified timeline communication types through shared constant.
- Added accessibility improvements for modal semantics and touch-friendly minimum button target sizing.
- Added step-by-step implementation and build verification documentation in `docs/`.
- Added Remotion demo video project scaffold in `remotion-demo/`.

## Quick start

1. Install dependencies:

```bash
npm install
```

2. Configure environment:

```bash
copy .env.example .env
```

3. Run development server:

```bash
npm run dev
```

4. Build production bundle:

```bash
npm run build
```

5. Preview production build:

```bash
npm run preview
```

## Environment variables

- `VITE_ANTHROPIC_API_KEY`: direct browser call key (development only).
- `VITE_ANTHROPIC_PROXY_URL`: recommended server-side proxy URL for Anthropic requests.
- `ANTHROPIC_API_KEY`: required by local proxy server (`server/anthropic-proxy.mjs`).
- `ALLOWED_ORIGIN`: optional CORS origin for proxy server.

If both are present, proxy URL is preferred.

## Production-safe AI setup

1. Start proxy server:

```bash
set ANTHROPIC_API_KEY=your_key_here
set ALLOWED_ORIGIN=http://localhost:5173
npm run proxy
```

2. Set frontend to use proxy in `.env`:

```bash
VITE_ANTHROPIC_PROXY_URL=http://localhost:8787/api/anthropic/messages
```

3. Run app:

```bash
npm run dev
```

## Deploy on Vercel

1. Import the project into Vercel.
2. Keep framework as `Vite`.
3. Set environment variables in Vercel Project Settings:
   - `ANTHROPIC_API_KEY` (required)
   - `ALLOWED_ORIGIN` (optional, e.g. `https://your-domain.vercel.app`)
   - `VITE_ANTHROPIC_PROXY_URL` (optional; leave empty to use built-in `/api/anthropic/messages`)
4. Deploy.

The app will call the Vercel serverless function at `api/anthropic/messages` by default when `VITE_ANTHROPIC_API_KEY` is not set.

## Project structure

- `stakeholder-comms-planner.jsx`: feature-complete app logic and UI.
- `src/App.jsx`: app entry shim.
- `src/main.jsx`: React mount.
- `src/index.css`: Tailwind entry + global styles.
- `docs/IMPLEMENTATION_LOG.md`: phase-by-phase delivery notes.
- `docs/BUILD_STABILITY_CHECKLIST.md`: verification and stability checks.
- `remotion-demo/`: standalone demo video rendering project.

## Demo video (Remotion)

The Remotion demo setup is in `remotion-demo/`.

```bash
cd remotion-demo
npm install
npx remotion render src/index.ts DemoVideo out/demo.mp4
```

## Notes

- The original GPT link may require authentication and cannot be fetched from an unauthenticated environment. The implementation here is based on the local project source and documents.
- For production use, avoid client-side API keys and use a backend proxy.
- Remotion render may fail on low disk space; free space and re-run `npm run render` in `remotion-demo/`.

## Agent skill

`skill/stakeholder-comms/` packages this app as a `SKILL.md` agent skill (Claude Code, Codex, Cursor and other
SKILL.md-compatible agents) with a zero-dependency Node CLI that keeps data in one local JSON file and
makes no network calls. The web app imports its rules from `skill/stakeholder-comms/scripts/lib/core.mjs`, so the app and the skill always give the same results.

- Try it: `node skill/stakeholder-comms/scripts/stakecomms.mjs --help`
- Test: `npm run test`
- Package for a marketplace: `skill:npm run package:skill` → `skill/dist/stakeholder-comms-skill.zip` (SKILL.md at the zip root)
