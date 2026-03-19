# Build Stability Checklist

## Web app

- [x] `npm install` succeeds.
- [x] `npm run build` succeeds with no blocking errors.
- [x] `npm run lint` completes without blocking errors.
- [x] `npm run preview` starts.
- [x] App persists data in browser sessions.
- [x] App renders correctly on desktop, tablet, and mobile widths.

## Functional checks

- [x] Landing page renders and can create project.
- [x] Demo project loads from landing page.
- [x] Stakeholder add/edit/delete functions.
- [x] Matrix view renders from stakeholder data.
- [x] Communication plan generation:
  - [x] Works with AI config.
  - [x] Falls back without AI config.
- [x] Risks add/delete works.
- [x] Timeline schedule/toggle/delete works.
- [x] JSON and CSV exports download.

## Accessibility checks

- [x] Modals have dialog semantics.
- [x] Focus rings visible on actionable controls.
- [x] Buttons meet touch target expectations.
- [x] High-contrast palette maintained.

## Remotion

- [x] Remotion demo project installs.
- [x] Composition is registered.
- [ ] Render command outputs MP4 (currently blocked by low disk space / ENOSPC).
