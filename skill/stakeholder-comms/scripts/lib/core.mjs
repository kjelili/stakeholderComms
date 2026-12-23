// Stakeholder Comms core — shared by the web app (stakeholder-comms-planner.jsx) and the agent skill.
// Pure data and functions: no DOM, no storage, no network.

export const CHANNELS = ["Email", "Slack", "Meeting", "Report", "Dashboard", "Newsletter", "Town Hall", "1:1", "Presentation"];
export const TIMELINE_TYPES = [...CHANNELS, "Update", "Feedback Session", "Escalation", "Review"];
export const FREQUENCIES = ["Daily", "Weekly", "Bi-weekly", "Monthly", "Quarterly", "As needed"];
export const FORMATS = ["Written Report", "Verbal Briefing", "Dashboard", "Email Update", "Presentation", "Video Call"];
export const INDUSTRIES = ["Technology", "Healthcare", "Finance", "Construction", "Education", "Government", "Retail", "Manufacturing", "Consulting", "Other"];
export const RISK_TYPES = ["Resistance", "Disengagement", "Miscommunication", "Scope Creep", "Trust Deficit", "Information Overload", "Political Conflict"];
export const LEVELS = ["High", "Medium", "Low"];
export const ATTITUDES = ["Supporter", "Neutral", "Resistant"];
export const TIMELINE_STATUSES = ["Planned", "In Progress", "Completed"];
export const TEAM_SIZES = ["1-10", "11-50", "51-200", "200+"];

export const QUADRANTS = Object.freeze([
  { key: "manage-closely", label: "Manage Closely", description: "High Power · High Interest" },
  { key: "keep-satisfied", label: "Keep Satisfied", description: "High Power · Low Interest" },
  { key: "keep-informed", label: "Keep Informed", description: "Low Power · High Interest" },
  { key: "monitor", label: "Monitor", description: "Low Power · Low Interest" }
]);

export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "ValidationError";
  }
}

const clean = (v, max = 500) => String(v ?? "").replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, max);
const level = (l) => (l === "High" ? 3 : l === "Medium" ? 2 : 1);

/**
 * Power/interest grid. Medium counts as "high" on both axes, which matches the
 * web app and errs towards more engagement rather than less.
 */
export function quadrantIndex(s) {
  const power = level(s.influence);
  const interest = level(s.interest);
  if (power >= 2 && interest >= 2) return 0;
  if (power >= 2) return 1;
  if (interest >= 2) return 2;
  return 3;
}

export function quadrantOf(s) {
  return QUADRANTS[quadrantIndex(s)];
}

export function groupByQuadrant(stakeholders = []) {
  const groups = QUADRANTS.map((q) => ({ ...q, stakeholders: [] }));
  stakeholders.forEach((s) => groups[quadrantIndex(s)].stakeholders.push(s));
  return groups;
}

function oneOf(value, allowed, field, fallback) {
  if (value === undefined || value === null || value === "") return fallback;
  const match = allowed.find((a) => a.toLowerCase() === String(value).toLowerCase());
  if (!match) throw new ValidationError(`${field} must be one of: ${allowed.join(", ")}`);
  return match;
}

export function normalizeStakeholder(input = {}, existing = {}) {
  const merged = { ...existing, ...Object.fromEntries(Object.entries(input).filter(([, v]) => v !== undefined)) };
  const name = clean(merged.name, 120);
  if (!name) throw new ValidationError("Stakeholder name is required.");
  return {
    id: existing.id ?? merged.id,
    name,
    role: clean(merged.role, 120),
    organization: clean(merged.organization, 120),
    influence: oneOf(merged.influence, LEVELS, "influence", "Medium"),
    interest: oneOf(merged.interest, LEVELS, "interest", "Medium"),
    attitude: oneOf(merged.attitude, ATTITUDES, "attitude", "Neutral"),
    channel: oneOf(merged.channel, CHANNELS, "channel", "Email"),
    frequency: oneOf(merged.frequency, FREQUENCIES, "frequency", "Monthly"),
    format: oneOf(merged.format, FORMATS, "format", "Email Update"),
    notes: clean(merged.notes, 1000)
  };
}

const PLAN_LISTS = ["keyMessages", "successMetrics", "escalationTriggers"];

export function normalizePlan(input = {}, stakeholderId) {
  const plan = { stakeholderId };
  for (const key of PLAN_LISTS) {
    const value = input[key];
    if (value !== undefined && !Array.isArray(value)) throw new ValidationError(`${key} must be an array of strings.`);
    plan[key] = (value ?? []).map((x) => clean(x, 400)).filter(Boolean).slice(0, 10);
  }
  plan.communicationGoal = clean(input.communicationGoal, 600);
  plan.toneGuidance = clean(input.toneGuidance, 400);
  if (!plan.keyMessages.length) throw new ValidationError("A plan needs at least one key message.");
  if (!plan.communicationGoal) throw new ValidationError("A plan needs a communicationGoal.");
  return plan;
}

/** Deterministic starter plan, used when no richer plan has been written. */
export function fallbackPlan(s) {
  return {
    keyMessages: ["Project progress and milestone updates", "Impact on their area of responsibility", "Opportunities for input and feedback"],
    communicationGoal: `Keep ${s.name} informed via ${String(s.frequency).toLowerCase()} ${String(s.channel).toLowerCase()} communications.`,
    successMetrics: ["Response rate to updates", "Engagement in feedback", "Alignment with goals"],
    escalationTriggers: ["Missed two consecutive communications", "Expressed concerns"],
    toneGuidance: s.attitude === "Resistant" ? "Empathetic, solution-focused." : "Collaborative, transparent."
  };
}

export function normalizeRisk(input = {}, stakeholderIds = []) {
  const description = clean(input.description, 1000);
  if (!description) throw new ValidationError("Risk description is required.");
  const stakeholderId = input.stakeholderId ? String(input.stakeholderId) : "";
  if (stakeholderId && !stakeholderIds.includes(stakeholderId)) throw new ValidationError(`Unknown stakeholder: ${stakeholderId}`);
  return {
    id: input.id,
    stakeholderId,
    riskType: oneOf(input.riskType, RISK_TYPES, "riskType", "Resistance"),
    severity: oneOf(input.severity, LEVELS, "severity", "Medium"),
    description,
    mitigation: clean(input.mitigation, 1000)
  };
}

export function isIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function normalizeTimelineItem(input = {}, stakeholderIds = []) {
  if (!isIsoDate(input.date)) throw new ValidationError("date must be a real date in YYYY-MM-DD format.");
  const stakeholderId = input.stakeholderId ? String(input.stakeholderId) : "";
  if (stakeholderId && !stakeholderIds.includes(stakeholderId)) throw new ValidationError(`Unknown stakeholder: ${stakeholderId}`);
  return {
    id: input.id,
    stakeholderId,
    type: oneOf(input.type, TIMELINE_TYPES, "type", "Update"),
    date: input.date,
    notes: clean(input.notes, 600),
    status: oneOf(input.status, TIMELINE_STATUSES, "status", "Planned")
  };
}

/** Remove a stakeholder and everything that points at them (the web app used to leave orphans). */
export function removeStakeholder(project, stakeholderId) {
  return {
    ...project,
    stakeholders: project.stakeholders.filter((s) => s.id !== stakeholderId),
    commsPlans: (project.commsPlans ?? []).filter((c) => c.stakeholderId !== stakeholderId),
    risks: (project.risks ?? []).map((r) => (r.stakeholderId === stakeholderId ? { ...r, stakeholderId: "" } : r)),
    timeline: (project.timeline ?? []).filter((t) => t.stakeholderId !== stakeholderId)
  };
}

// ---------------------------------------------------------------------------
// Scheduling
// ---------------------------------------------------------------------------

const STEP_DAYS = { Daily: 1, Weekly: 7, "Bi-weekly": 14, Monthly: 0, Quarterly: 0 };

function addDays(iso, days) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function addMonths(iso, months) {
  const d = new Date(`${iso}T00:00:00Z`);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d.toISOString().slice(0, 10);
}

function isWeekend(iso) {
  const day = new Date(`${iso}T00:00:00Z`).getUTCDay();
  return day === 0 || day === 6;
}

function nextWeekday(iso) {
  let d = iso;
  while (isWeekend(d)) d = addDays(d, 1);
  return d;
}

/**
 * Generate planned touchpoints from each stakeholder's frequency between `start`
 * and `start + weeks`. Daily cadences are emitted on weekdays only; existing
 * entries for the same stakeholder and date are not duplicated. "As needed" is skipped.
 */
export function buildSchedule(project, { start, weeks = 8, maxPerStakeholder = 60 } = {}) {
  if (!isIsoDate(start)) throw new ValidationError("start must be YYYY-MM-DD.");
  const end = addDays(start, weeks * 7);
  const existing = new Set((project.timeline ?? []).map((t) => `${t.stakeholderId}|${t.date}`));
  const out = [];
  for (const s of project.stakeholders ?? []) {
    if (s.frequency === "As needed") continue;
    let date = nextWeekday(start);
    let count = 0;
    let monthStep = 0;
    while (date < end && count < maxPerStakeholder) {
      if (!existing.has(`${s.id}|${date}`)) {
        out.push({ stakeholderId: s.id, type: TIMELINE_TYPES.includes(s.channel) ? s.channel : "Update", date, notes: `${s.frequency} ${s.format.toLowerCase()} for ${s.name}`, status: "Planned" });
        existing.add(`${s.id}|${date}`);
      }
      count += 1;
      if (s.frequency === "Monthly" || s.frequency === "Quarterly") {
        monthStep += s.frequency === "Monthly" ? 1 : 3;
        date = nextWeekday(addMonths(nextWeekday(start), monthStep));
      } else {
        date = addDays(date, STEP_DAYS[s.frequency] ?? 7);
        if (s.frequency === "Daily") date = nextWeekday(date);
      }
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

// ---------------------------------------------------------------------------
// Analysis
// ---------------------------------------------------------------------------

export function dashboardStats(project, today) {
  const { stakeholders = [], commsPlans = [], risks = [], timeline = [] } = project;
  const attitude = { Supporter: 0, Neutral: 0, Resistant: 0 };
  const influence = { High: 0, Medium: 0, Low: 0 };
  stakeholders.forEach((s) => {
    attitude[s.attitude] = (attitude[s.attitude] ?? 0) + 1;
    influence[s.influence] = (influence[s.influence] ?? 0) + 1;
  });
  return {
    stakeholders: stakeholders.length,
    plans: commsPlans.length,
    risks: risks.length,
    highRisks: risks.filter((r) => r.severity === "High").length,
    upcoming: timeline.filter((t) => t.status !== "Completed").length,
    overdue: today ? timeline.filter((t) => t.status !== "Completed" && t.date < today).length : 0,
    attitude,
    influence
  };
}

/**
 * Engagement gaps a PM should act on. Each: { severity: "high"|"medium"|"low", message, stakeholderId? }.
 */
export function engagementGaps(project, today, { horizonDays = 30 } = {}) {
  const { stakeholders = [], commsPlans = [], risks = [], timeline = [] } = project;
  const gaps = [];
  const planned = new Set(commsPlans.map((p) => p.stakeholderId));
  const horizon = today ? addDays(today, horizonDays) : null;
  for (const s of stakeholders) {
    const q = quadrantIndex(s);
    if (q === 0 && !planned.has(s.id)) gaps.push({ severity: "high", stakeholderId: s.id, message: `${s.name} (Manage Closely) has no communication plan.` });
    else if (q <= 1 && !planned.has(s.id)) gaps.push({ severity: "medium", stakeholderId: s.id, message: `${s.name} (${QUADRANTS[q].label}) has no communication plan.` });
    if (s.attitude === "Resistant" && !risks.some((r) => r.stakeholderId === s.id)) {
      gaps.push({ severity: q <= 1 ? "high" : "medium", stakeholderId: s.id, message: `${s.name} is resistant but has no risk or mitigation recorded.` });
    }
    if (q === 0 && s.frequency !== "Daily" && s.frequency !== "Weekly" && s.frequency !== "Bi-weekly") {
      gaps.push({ severity: "low", stakeholderId: s.id, message: `${s.name} is Manage Closely but only contacted ${s.frequency.toLowerCase()}.` });
    }
    if (today && s.frequency !== "As needed") {
      const next = timeline.some((t) => t.stakeholderId === s.id && t.status !== "Completed" && t.date >= today && t.date <= horizon);
      if (!next && q <= 2) gaps.push({ severity: q === 0 ? "medium" : "low", stakeholderId: s.id, message: `No touchpoint scheduled for ${s.name} in the next ${horizonDays} days.` });
    }
  }
  if (today) {
    timeline
      .filter((t) => t.status !== "Completed" && t.date < today)
      .forEach((t) => {
        const who = stakeholders.find((s) => s.id === t.stakeholderId)?.name ?? "All stakeholders";
        gaps.push({ severity: "medium", message: `Overdue: ${t.type} with ${who} on ${t.date} is still ${t.status.toLowerCase()}.` });
      });
  }
  risks
    .filter((r) => r.severity === "High" && !r.mitigation)
    .forEach((r) => gaps.push({ severity: "high", message: `High-severity risk has no mitigation: ${r.description}` }));
  const order = { high: 0, medium: 1, low: 2 };
  return gaps.sort((a, b) => order[a.severity] - order[b.severity]);
}

export function stakeholdersCsv(project) {
  const header = ["Name", "Role", "Organisation", "Influence", "Interest", "Attitude", "Channel", "Frequency", "Format"];
  const cell = (v) => {
    let text = String(v ?? "");
    // Neutralise spreadsheet formula injection.
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const rows = (project.stakeholders ?? []).map((s) => [s.name, s.role, s.organization, s.influence, s.interest, s.attitude, s.channel, s.frequency, s.format].map(cell));
  return [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
}

export function newProject({ name, description = "", industry = "Other", objectives = "", teamSize = "1-10", id, now = new Date() }) {
  const projectName = clean(name, 160);
  if (!projectName) throw new ValidationError("Project name is required.");
  return {
    id: id ?? String(new Date(now).getTime()),
    name: projectName,
    description: clean(description, 2000),
    industry: oneOf(industry, INDUSTRIES, "industry", "Other"),
    objectives: clean(objectives, 2000),
    teamSize: oneOf(teamSize, TEAM_SIZES, "teamSize", "1-10"),
    stakeholders: [],
    commsPlans: [],
    risks: [],
    timeline: [],
    createdAt: new Date(now).toISOString()
  };
}
