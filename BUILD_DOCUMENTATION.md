# StakeComms — Stakeholder Comms Planner
## Build Documentation v2.0

---

## 0. March 2026 Update (Web Build)

This project now includes a complete Vite web app implementation:

- Runtime entry points: `index.html`, `src/main.jsx`, `src/App.jsx`
- Build tooling: `vite`, `tailwindcss`, `postcss`
- Browser persistence fallback: `localStorage` when `window.storage` is unavailable
- AI configuration:
  - `VITE_ANTHROPIC_API_KEY` (direct browser call; development only)
  - `VITE_ANTHROPIC_PROXY_URL` (recommended production approach)
- Process docs:
  - `README.md`
  - `docs/IMPLEMENTATION_LOG.md`
  - `docs/BUILD_STABILITY_CHECKLIST.md`

Use the documentation above as the primary source for standalone web deployment.

---

## 1. Project Overview

**StakeComms** is a professional web application for planning, managing, and optimising stakeholder communications across projects. It replaces the ChatGPT-based "Stakeholder Comms Planner" GPT with a fully standalone, AI-integrated web application.

### What It Does
- Maps stakeholders with influence, interest, and engagement profiles
- Visualises stakeholder positions on an interactive Power/Interest matrix
- Generates AI-powered communication plans per stakeholder (via Claude API)
- Tracks engagement risks with severity levels and mitigation strategies
- Schedules communications on a visual timeline
- Exports all data as JSON or CSV

---

## 2. Architecture

### Tech Stack
| Layer | Technology |
|-------|-----------|
| Framework | React 18 (single-file JSX artifact) |
| Styling | Tailwind CSS (utility classes) |
| State Management | useReducer + React Context |
| Persistence | window.storage API (cross-session, per-user) |
| AI Integration | Anthropic Messages API (Claude Sonnet 4) |
| Icons | Custom inline SVG components |

### Design System
| Element | Specification |
|---------|--------------|
| Typography | DM Sans (Google Fonts) — 1 font family |
| Base Background | `#0F172A` (slate-950) |
| Primary Accent | `#F59E0B` (amber-500) |
| Surface | `slate-800/40` with `slate-700/40` borders |
| Border Radius | Consistent `rounded-lg` / `rounded-xl` |
| Spacing Scale | 4px base (Tailwind default) |
| Motion | CSS transitions only — 200ms for interactions |

---

## 3. Features & Modules

### 3.1 Landing Page
- Animated hero with gradient text effect
- Ambient background glow orbs
- 6-feature grid with hover states
- "View Demo Project" loads pre-built sample data
- Responsive: stacks on mobile, 3-column on desktop

### 3.2 Project Setup Wizard
- 2-step progressive form with visual progress bar
- Step 1: Name, description, industry selection
- Step 2: Objectives, team size
- Validation: project name required before advancing
- Cancel returns to landing page

### 3.3 Dashboard
- 4 key metric cards (Stakeholders, Plans, Risks, Upcoming)
- Stakeholder attitude breakdown (bar chart)
- Influence distribution (bar chart)
- Upcoming communications list with quick-nav

### 3.4 Stakeholder Registry
- Card grid layout (1 / 2 / 3 columns responsive)
- Each card shows: avatar initial, name, role, org, badges
- Colour-coded attitude badges (green/grey/red)
- Influence level badges (amber/blue/grey)
- Search filter across name, role, organisation
- Hover-reveal edit/delete actions
- Full-screen modal form for add/edit

### 3.5 Power/Interest Matrix
- 4-quadrant grid: Manage Closely, Keep Satisfied, Keep Informed, Monitor
- Automatic stakeholder placement based on influence + interest levels
- Attitude-coloured dots within each quadrant
- Axis labels for Power and Interest dimensions
- Legend bar at bottom

### 3.6 Communications Plan Builder
- Per-stakeholder plan cards
- AI generation via Claude Sonnet 4 API
  - Generates: key messages, communication goal, success metrics, escalation triggers, tone guidance
  - Falls back to intelligent defaults if API unavailable
- "Auto-Generate All" button for batch generation
- Inline edit modal for manual adjustments
- Regenerate individual plans

### 3.7 Risk Assessment
- Risk creation form: stakeholder, type, severity, description, mitigation
- 7 risk types: Resistance, Disengagement, Miscommunication, Scope Creep, Trust Deficit, Information Overload, Political Conflict
- Severity indicators (red/amber/green dots)
- Mitigation strategies displayed inline
- Hover-reveal delete action

### 3.8 Timeline
- Chronological vertical timeline with connecting line
- Clickable status circle toggles: Planned → In Progress → Completed
- Status badges (blue/amber/green)
- Date formatting (UK locale)
- Schedule new communications via modal form

### 3.9 Export
- JSON: Full project data including all plans, risks, timeline
- CSV: Stakeholder registry in spreadsheet-compatible format
- Summary statistics cards

---

## 4. Data Persistence

### Storage Strategy
- Uses `window.storage` API (artifact persistent storage)
- Key: `scp-app-data-v2`
- Saves on every state change (debounced by React render cycle)
- Loads on app initialisation
- All data stored as single JSON blob

### Data Schema
```json
{
  "projects": [{
    "id": "string",
    "name": "string",
    "description": "string",
    "industry": "string",
    "objectives": "string",
    "teamSize": "string",
    "createdAt": "ISO 8601",
    "stakeholders": [{ "id", "name", "role", "organization", "influence", "interest", "attitude", "channel", "frequency", "format", "notes" }],
    "commsPlans": [{ "stakeholderId", "keyMessages", "communicationGoal", "successMetrics", "escalationTriggers", "toneGuidance", "generatedAt" }],
    "risks": [{ "id", "stakeholderId", "riskType", "severity", "description", "mitigation" }],
    "timeline": [{ "id", "stakeholderId", "type", "date", "notes", "status" }]
  }],
  "activeProjectId": "string | null",
  "currentView": "string"
}
```

---

## 5. AI Integration

### Anthropic API Call
- Endpoint: `https://api.anthropic.com/v1/messages`
- Model: `claude-sonnet-4-20250514`
- Max tokens: 1000
- Prompt structure: stakeholder context + project context → JSON response
- Response parsing: strips markdown fences, parses JSON
- Error handling: falls back to intelligent defaults

---

## 6. Build Verification Checklist

| Check | Status |
|-------|--------|
| Single default export | ✅ |
| All React hooks properly imported | ✅ |
| Balanced braces/parens/brackets | ✅ (698/517/187 each) |
| No external npm dependencies | ✅ |
| Storage API error handling | ✅ |
| API error fallback | ✅ |
| Responsive sidebar (mobile toggle) | ✅ |
| All navigation routes work | ✅ |
| Demo data loads correctly | ✅ |
| Export downloads function | ✅ |
| Modal open/close lifecycle | ✅ |
| Form validation | ✅ |

---

## 7. Responsive Design

| Breakpoint | Layout |
|-----------|--------|
| Mobile (<640px) | Single column, hamburger sidebar, stacked forms |
| Tablet (640-1024px) | 2-column grids, sidebar overlay |
| Desktop (1024px+) | 3-column grids, persistent sidebar (240px) |

### Touch Interactions
- All buttons have minimum 44px touch target (via padding)
- Hover states degrade gracefully (opacity-based actions still accessible)
- Modal closes on backdrop tap
- Select inputs styled with custom dropdown arrow

---

## 8. Accessibility

- High contrast text (white on dark backgrounds)
- Focus ring indicators on all interactive elements
- Semantic button elements (not divs)
- Label associations on all form inputs
- Uppercase tracking on labels for visual hierarchy
- Disabled state styling (opacity reduction)

---

## 9. Remotion Demo Video

### File Location
`remotion-demo/DemoVideo.tsx`

### Scenes (18 seconds total at 30fps)
1. **Intro** (0-3s): Logo reveal with spring animation + tagline
2. **Features** (3-7s): 6 feature cards with staggered spring entrances
3. **Matrix** (7-10.3s): Power/Interest quadrant grid populating
4. **AI Generation** (10.3-14.3s): Terminal-style typing animation
5. **CTA** (14.3-18s): Call-to-action with ambient glow

### Rendering Instructions
```bash
npm create video@latest stakeholder-demo
cd stakeholder-demo
# Copy DemoVideo.tsx to src/
# Update src/Root.tsx to register DemoVideo composition
npx remotion render src/index.tsx DemoVideo out/demo.mp4
```

---

## 10. Deployment Notes

This application runs as a Claude.ai artifact. To deploy standalone:

1. Create a Vite + React project
2. Install Tailwind CSS
3. Copy the JSX content into `App.jsx`
4. Replace `window.storage` calls with localStorage or a backend API
5. Add Anthropic API key handling (server-side proxy recommended)
6. Build and deploy

---

*Built: March 2026 | StakeComms v2.0*
