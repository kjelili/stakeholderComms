#!/usr/bin/env node
/**
 * StakeComms CLI — stakeholder mapping and communication planning, kept locally.
 * Zero dependencies (Node 18.17+). One local JSON file, same shape as the web app's storage. No network.
 */
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import * as core from "./lib/core.mjs";
import { bullet, fail, isDirectRun, mainWrapper, mdCell, readJsonArg, readStore, resolveStore, writeOutput, writeStore } from "./lib/store.mjs";

const DEFAULT_STORE = ".stakecomms/plans.json";
const EMPTY = { projects: [], activeProjectId: null };

const HELP = `StakeComms — stakeholder communication planning

Usage: node stakecomms.mjs <command> [options]

Projects
  project new   --name N [--industry I] [--description D] [--objectives O] [--team-size S]
  project list | project use <id|name>
Stakeholders
  add           --name N [--role R] [--org O] [--influence H|M|L] [--interest H|M|L]
                [--attitude Supporter|Neutral|Resistant] [--channel C] [--frequency F] [--format F] [--notes T]
  update        <stakeholder> [same options]
  remove        <stakeholder>            also removes their plan and touchpoints
  list          [--quadrant manage-closely|keep-satisfied|keep-informed|monitor]
  matrix                                 power/interest grid
Plans
  plan set      <stakeholder> --json '{"communicationGoal":"..","keyMessages":[..],"successMetrics":[..],"escalationTriggers":[..],"toneGuidance":".."}'
  plan starter  <stakeholder> | --all    deterministic starter plan (only where none exists)
  plan show     <stakeholder>
Risks
  risk add      --description D [--stakeholder S] [--type T] [--severity H|M|L] [--mitigation M]
  risk list | risk remove <id>
Timeline
  timeline add  --date YYYY-MM-DD [--stakeholder S] [--type T] [--notes N]
  timeline list [--from D] [--to D] | timeline status <id> <Planned|In Progress|Completed>
  schedule      --start YYYY-MM-DD [--weeks 8] [--apply]   touchpoints from each cadence (preview unless --apply)
Review & output
  dashboard | gaps
  report        [--out FILE.md]          full communication plan document
  csv           --out FILE.csv           stakeholder register (same columns as the web app)
  export        --out FILE.json          project JSON (same as the web app's "Full Plan (JSON)")
  import        FILE.json                add a project exported from the web app

Global: --store PATH (default ./${DEFAULT_STORE} or $STAKECOMMS_STORE), --project ID, --json, --today YYYY-MM-DD
<stakeholder> = id or name (case-insensitive). Values for enums are case-insensitive.
`;

const LEVEL_SHORT = { h: "High", m: "Medium", l: "Low" };
const expandLevel = (v) => (v && LEVEL_SHORT[v.toLowerCase()]) || v;

function findProject(store, key) {
  const k = key ?? store.activeProjectId;
  if (!k) fail("No project selected. Create one with `project new --name ...`.");
  const p = store.projects.find((x) => x.id === k) ?? store.projects.find((x) => x.name.toLowerCase() === String(k).toLowerCase());
  if (!p) fail(`Project not found: ${k}. Run \`project list\`.`);
  for (const key2 of ["stakeholders", "commsPlans", "risks", "timeline"]) if (!Array.isArray(p[key2])) p[key2] = [];
  return p;
}

function findStakeholder(project, key) {
  if (!key) fail("Name or id of a stakeholder is required.");
  const lower = key.toLowerCase();
  const s = project.stakeholders.find((x) => x.id === key) ?? project.stakeholders.find((x) => x.name.toLowerCase() === lower);
  if (s) return s;
  const partial = project.stakeholders.filter((x) => x.name.toLowerCase().includes(lower));
  if (partial.length === 1) return partial[0];
  if (partial.length > 1) fail(`"${key}" matches ${partial.map((p) => p.name).join(", ")}. Be more specific.`);
  fail(`Stakeholder not found: ${key}. Run \`list\`.`);
}

function stakeholderOptions(o) {
  return {
    name: o.name,
    role: o.role,
    organization: o.org,
    influence: expandLevel(o.influence),
    interest: expandLevel(o.interest),
    attitude: o.attitude,
    channel: o.channel,
    frequency: o.frequency,
    format: o.format,
    notes: o.notes
  };
}

function renderStakeholder(s) {
  return `[${s.id}] ${s.name}${s.role ? `, ${s.role}` : ""}${s.organization ? ` (${s.organization})` : ""} — power ${s.influence}, interest ${s.interest}, ${s.attitude}; ${s.frequency} ${s.channel} / ${s.format} → ${core.quadrantOf(s).label}`;
}

function buildReport(p, today) {
  const stats = core.dashboardStats(p, today);
  const gaps = core.engagementGaps(p, today);
  const groups = core.groupByQuadrant(p.stakeholders);
  const name = (id) => p.stakeholders.find((s) => s.id === id)?.name ?? "All / general";
  const plans = new Map(p.commsPlans.map((c) => [c.stakeholderId, c]));
  const upcoming = p.timeline.filter((t) => t.status !== "Completed").sort((a, b) => a.date.localeCompare(b.date));
  const lines = [
    `# Stakeholder Communication Plan — ${p.name}`,
    "",
    `${p.industry} · team ${p.teamSize} · generated ${today}`,
    "",
    p.description ? `**Project:** ${p.description}\n` : "",
    p.objectives ? `**Communication objectives:** ${p.objectives}\n` : "",
    `**Summary:** ${stats.stakeholders} stakeholders (${stats.attitude.Supporter} supporters, ${stats.attitude.Neutral} neutral, ${stats.attitude.Resistant} resistant), ${stats.plans} plans, ${stats.risks} risks (${stats.highRisks} high), ${stats.upcoming} open touchpoints${stats.overdue ? `, **${stats.overdue} overdue**` : ""}.`,
    "",
    "## Power / interest grid",
    ""
  ];
  for (const g of groups) lines.push(`- **${g.label}** (${g.description}): ${g.stakeholders.map((s) => s.name).join(", ") || "—"}`);
  lines.push("", "## Stakeholder register", "", "| Name | Role | Organisation | Power | Interest | Attitude | Channel | Frequency | Format |", "|---|---|---|---|---|---|---|---|---|");
  for (const s of p.stakeholders) lines.push(`| ${[s.name, s.role, s.organization, s.influence, s.interest, s.attitude, s.channel, s.frequency, s.format].map(mdCell).join(" | ")} |`);
  lines.push("", "## Communication plans", "");
  for (const g of groups) {
    for (const s of g.stakeholders) {
      const plan = plans.get(s.id);
      lines.push(`### ${s.name} — ${g.label}`, "");
      if (!plan) {
        lines.push("_No plan yet._", "");
        continue;
      }
      lines.push(`**Goal:** ${plan.communicationGoal}`, "", `**Cadence:** ${s.frequency} · ${s.channel} · ${s.format}`, "", "**Key messages**", bullet(plan.keyMessages), "", "**Success measures**", bullet(plan.successMetrics), "", "**Escalate when**", bullet(plan.escalationTriggers), "", `**Tone:** ${plan.toneGuidance || "—"}`, "");
    }
  }
  lines.push("## Risks", "");
  if (!p.risks.length) lines.push("_None recorded._");
  else {
    lines.push("| Severity | Type | Stakeholder | Risk | Mitigation |", "|---|---|---|---|---|");
    const order = { High: 0, Medium: 1, Low: 2 };
    for (const r of [...p.risks].sort((a, b) => order[a.severity] - order[b.severity])) {
      lines.push(`| ${r.severity} | ${r.riskType} | ${mdCell(name(r.stakeholderId))} | ${mdCell(r.description)} | ${mdCell(r.mitigation || "—")} |`);
    }
  }
  lines.push("", "## Upcoming touchpoints", "");
  if (!upcoming.length) lines.push("_None scheduled._");
  else {
    lines.push("| Date | Type | With | Status | Notes |", "|---|---|---|---|---|");
    for (const t of upcoming.slice(0, 40)) lines.push(`| ${t.date}${t.date < today ? " ⚠" : ""} | ${t.type} | ${mdCell(name(t.stakeholderId))} | ${t.status} | ${mdCell(t.notes)} |`);
  }
  lines.push("", "## Engagement gaps", "", gaps.length ? gaps.map((g) => `- **${g.severity}** — ${g.message}`).join("\n") : "_None._");
  return lines.filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n");
}

export function run(argv, { stdout = process.stdout } = {}) {
  const { values: o, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      store: { type: "string" }, project: { type: "string" }, json: { type: "boolean", default: false }, help: { type: "boolean", short: "h", default: false },
      today: { type: "string" }, name: { type: "string" }, industry: { type: "string" }, description: { type: "string" }, objectives: { type: "string" },
      "team-size": { type: "string" }, role: { type: "string" }, org: { type: "string" }, influence: { type: "string" }, interest: { type: "string" },
      attitude: { type: "string" }, channel: { type: "string" }, frequency: { type: "string" }, format: { type: "string" }, notes: { type: "string" },
      quadrant: { type: "string" }, all: { type: "boolean", default: false }, stakeholder: { type: "string" }, type: { type: "string" },
      severity: { type: "string" }, mitigation: { type: "string" }, date: { type: "string" }, from: { type: "string" }, to: { type: "string" },
      start: { type: "string" }, weeks: { type: "string" }, apply: { type: "boolean", default: false }, out: { type: "string" }
    }
  });
  const [command, sub, ...rest] = positionals;
  const out = (text, data) => stdout.write(`${o.json ? JSON.stringify(data ?? text, null, 2) : text}\n`);
  if (o.help || !command || command === "help") return out(HELP, { help: HELP });

  const today = o.today ?? new Date().toISOString().slice(0, 10);
  if (!core.isIsoDate(today)) fail("--today must be YYYY-MM-DD.");
  const storePath = resolveStore(o.store, "STAKECOMMS_STORE", DEFAULT_STORE);
  const store = readStore(storePath, EMPTY);
  if (!Array.isArray(store.projects)) fail("Data file has no projects array.");
  const save = () => writeStore(storePath, store);
  const newId = () => randomUUID().slice(0, 8);

  switch (command) {
    case "project": {
      if (sub === "new") {
        const p = core.newProject({ name: o.name, description: o.description, industry: o.industry, objectives: o.objectives, teamSize: o["team-size"], id: newId() });
        store.projects.push(p);
        store.activeProjectId = p.id;
        save();
        return out(`Created project ${p.id} "${p.name}" (${p.industry}).`, { project: p });
      }
      if (sub === "list") {
        const rows = store.projects.map((p) => `${p.id === store.activeProjectId ? "*" : " "} ${p.id}  ${p.name} — ${p.stakeholders?.length ?? 0} stakeholders`);
        return out(rows.join("\n") || "No projects yet.", { projects: store.projects.map((p) => ({ id: p.id, name: p.name })), active: store.activeProjectId });
      }
      if (sub === "use") {
        const p = findProject(store, rest[0]);
        store.activeProjectId = p.id;
        save();
        return out(`Active project: ${p.name}`, { active: p.id });
      }
      return fail("project needs new, list or use.");
    }
    case "add": {
      const p = findProject(store, o.project);
      const s = { ...core.normalizeStakeholder(stakeholderOptions(o)), id: newId() };
      if (p.stakeholders.some((x) => x.name.toLowerCase() === s.name.toLowerCase())) fail(`A stakeholder called ${s.name} already exists. Use \`update\`.`);
      p.stakeholders.push(s);
      save();
      return out(`Added ${renderStakeholder(s)}`, { stakeholder: s });
    }
    case "update": {
      const p = findProject(store, o.project);
      const s = findStakeholder(p, sub);
      const next = core.normalizeStakeholder(stakeholderOptions(o), s);
      Object.assign(s, next);
      save();
      return out(`Updated ${renderStakeholder(s)}`, { stakeholder: s });
    }
    case "remove": {
      const p = findProject(store, o.project);
      const s = findStakeholder(p, sub);
      Object.assign(p, core.removeStakeholder(p, s.id));
      save();
      return out(`Removed ${s.name}, their plan and their touchpoints. Risks naming them are now marked general.`, { removed: s.id });
    }
    case "list": {
      const p = findProject(store, o.project);
      let list = p.stakeholders;
      if (o.quadrant) {
        if (!core.QUADRANTS.some((q) => q.key === o.quadrant)) fail(`--quadrant must be one of ${core.QUADRANTS.map((q) => q.key).join(", ")}`);
        list = list.filter((s) => core.quadrantOf(s).key === o.quadrant);
      }
      return out(list.map(renderStakeholder).join("\n") || "No stakeholders.", { stakeholders: list.map((s) => ({ ...s, quadrant: core.quadrantOf(s).key })) });
    }
    case "matrix": {
      const p = findProject(store, o.project);
      const groups = core.groupByQuadrant(p.stakeholders);
      const text = groups.map((g) => `${g.label} (${g.description})\n${g.stakeholders.map((s) => `  - ${s.name} — ${s.attitude}`).join("\n") || "  —"}`).join("\n\n");
      return out(text, { quadrants: groups });
    }
    case "plan": {
      const p = findProject(store, o.project);
      if (sub === "set") {
        const s = findStakeholder(p, rest[0]);
        if (!o.json && !rest[1]) fail("plan set needs the plan as JSON: plan set <stakeholder> '{...}' or @file.json");
        const input = readJsonArg(rest[1] ?? "{}", "plan");
        const plan = { ...core.normalizePlan(input, s.id), generatedAt: new Date().toISOString(), author: "agent" };
        p.commsPlans = [...p.commsPlans.filter((c) => c.stakeholderId !== s.id), plan];
        save();
        return out(`Saved plan for ${s.name}: ${plan.keyMessages.length} key messages.`, { plan });
      }
      if (sub === "starter") {
        const targets = o.all ? p.stakeholders : [findStakeholder(p, rest[0])];
        const created = [];
        for (const s of targets) {
          if (p.commsPlans.some((c) => c.stakeholderId === s.id)) continue;
          p.commsPlans.push({ stakeholderId: s.id, ...core.fallbackPlan(s), generatedAt: new Date().toISOString(), author: "starter" });
          created.push(s.name);
        }
        save();
        return out(created.length ? `Starter plans created for: ${created.join(", ")}. Replace them with tailored plans.` : "Every selected stakeholder already has a plan.", { created });
      }
      if (sub === "show") {
        const s = findStakeholder(p, rest[0]);
        const plan = p.commsPlans.find((c) => c.stakeholderId === s.id);
        if (!plan) return out(`${s.name} has no plan yet.`, { plan: null });
        return out([`${s.name} — ${core.quadrantOf(s).label}`, `Goal: ${plan.communicationGoal}`, "Key messages:", bullet(plan.keyMessages), "Success measures:", bullet(plan.successMetrics), "Escalate when:", bullet(plan.escalationTriggers), `Tone: ${plan.toneGuidance}`].join("\n"), { plan });
      }
      return fail("plan needs set, starter or show.");
    }
    case "risk": {
      const p = findProject(store, o.project);
      if (sub === "add") {
        const stakeholderId = o.stakeholder ? findStakeholder(p, o.stakeholder).id : "";
        const r = { ...core.normalizeRisk({ stakeholderId, riskType: o.type, severity: expandLevel(o.severity), description: o.description, mitigation: o.mitigation }, p.stakeholders.map((s) => s.id)), id: newId() };
        p.risks.push(r);
        save();
        return out(`Added ${r.severity} ${r.riskType} risk ${r.id}${r.mitigation ? "" : " (no mitigation yet)"}.`, { risk: r });
      }
      if (sub === "list") {
        const name = (id) => p.stakeholders.find((s) => s.id === id)?.name ?? "General";
        return out(p.risks.map((r) => `[${r.id}] ${r.severity} ${r.riskType} — ${name(r.stakeholderId)}: ${r.description}\n    mitigation: ${r.mitigation || "—"}`).join("\n") || "No risks.", { risks: p.risks });
      }
      if (sub === "remove") {
        const before = p.risks.length;
        p.risks = p.risks.filter((r) => r.id !== rest[0]);
        if (p.risks.length === before) fail(`Risk not found: ${rest[0]}`);
        save();
        return out(`Removed risk ${rest[0]}.`, { removed: rest[0] });
      }
      return fail("risk needs add, list or remove.");
    }
    case "timeline": {
      const p = findProject(store, o.project);
      const name = (id) => p.stakeholders.find((s) => s.id === id)?.name ?? "All";
      if (sub === "add") {
        const stakeholderId = o.stakeholder ? findStakeholder(p, o.stakeholder).id : "";
        const t = { ...core.normalizeTimelineItem({ stakeholderId, type: o.type, date: o.date, notes: o.notes }, p.stakeholders.map((s) => s.id)), id: newId() };
        p.timeline.push(t);
        save();
        return out(`Scheduled ${t.type} with ${name(t.stakeholderId)} on ${t.date} [${t.id}].`, { item: t });
      }
      if (sub === "list") {
        const items = p.timeline.filter((t) => (!o.from || t.date >= o.from) && (!o.to || t.date <= o.to)).sort((a, b) => a.date.localeCompare(b.date));
        return out(items.map((t) => `[${t.id}] ${t.date}${t.status !== "Completed" && t.date < today ? " OVERDUE" : ""} ${t.type} — ${name(t.stakeholderId)} (${t.status}) ${t.notes}`).join("\n") || "Nothing scheduled.", { timeline: items });
      }
      if (sub === "status") {
        const t = p.timeline.find((x) => x.id === rest[0]) ?? fail(`Timeline item not found: ${rest[0]}`);
        const status = core.TIMELINE_STATUSES.find((s) => s.toLowerCase() === String(rest.slice(1).join(" ")).toLowerCase());
        if (!status) fail(`Status must be one of ${core.TIMELINE_STATUSES.join(", ")}`);
        t.status = status;
        save();
        return out(`${t.type} on ${t.date} is now ${status}.`, { item: t });
      }
      return fail("timeline needs add, list or status.");
    }
    case "schedule": {
      const p = findProject(store, o.project);
      const weeks = Math.min(52, Math.max(1, Number.parseInt(o.weeks ?? "8", 10) || 8));
      const items = core.buildSchedule(p, { start: o.start ?? today, weeks });
      const name = (id) => p.stakeholders.find((s) => s.id === id)?.name ?? "All";
      if (o.apply) {
        p.timeline.push(...items.map((t) => ({ ...t, id: newId() })));
        save();
      }
      const preview = items.slice(0, 30).map((t) => `${t.date} ${t.type} — ${name(t.stakeholderId)}`).join("\n");
      return out(`${o.apply ? "Added" : "Would add"} ${items.length} touchpoint(s) over ${weeks} week(s).${o.apply ? "" : " Re-run with --apply to save."}\n${preview}${items.length > 30 ? `\n… ${items.length - 30} more` : ""}`, { applied: o.apply, items });
    }
    case "dashboard": {
      const p = findProject(store, o.project);
      const s = core.dashboardStats(p, today);
      const gaps = core.engagementGaps(p, today);
      return out(
        [`${p.name}`, `Stakeholders ${s.stakeholders} | Plans ${s.plans} | Risks ${s.risks} (high ${s.highRisks}) | Open touchpoints ${s.upcoming} | Overdue ${s.overdue}`, `Attitude: ${s.attitude.Supporter} supporter / ${s.attitude.Neutral} neutral / ${s.attitude.Resistant} resistant`, `Top gaps:`, bullet(gaps.slice(0, 5).map((g) => `${g.severity}: ${g.message}`))].join("\n"),
        { stats: s, gaps }
      );
    }
    case "gaps": {
      const p = findProject(store, o.project);
      const gaps = core.engagementGaps(p, today);
      return out(gaps.length ? gaps.map((g) => `${g.severity.padEnd(6)} ${g.message}`).join("\n") : "No engagement gaps found.", { gaps });
    }
    case "report": {
      const p = findProject(store, o.project);
      const md = buildReport(p, today);
      if (o.out) return out(`Wrote ${writeOutput(o.out, md)}`, { file: o.out });
      return out(md, { markdown: md });
    }
    case "csv": {
      const p = findProject(store, o.project);
      if (!o.out) fail("csv needs --out FILE.csv");
      return out(`Wrote ${writeOutput(o.out, core.stakeholdersCsv(p))}`, { file: o.out });
    }
    case "export": {
      const p = findProject(store, o.project);
      if (!o.out) fail("export needs --out FILE.json");
      return out(`Wrote ${writeOutput(o.out, JSON.stringify(p, null, 2))}`, { file: o.out });
    }
    case "import": {
      if (!sub) fail("import needs a project JSON file.");
      let p;
      try {
        p = JSON.parse(fs.readFileSync(sub, "utf8"));
      } catch (error) {
        fail(`Cannot read ${sub}: ${error.message}`);
      }
      if (!p?.name || !Array.isArray(p.stakeholders)) fail("Not a StakeComms project export (needs name and stakeholders).");
      if (store.projects.some((x) => x.id === p.id)) p = { ...p, id: newId() };
      const ids = [];
      p.stakeholders = p.stakeholders.map((s) => {
        const n = { ...core.normalizeStakeholder(s), id: String(s.id ?? newId()) };
        ids.push(n.id);
        return n;
      });
      p.commsPlans = (p.commsPlans ?? []).filter((c) => ids.includes(c.stakeholderId));
      p.risks = (p.risks ?? []).map((r) => ({ ...r, stakeholderId: ids.includes(r.stakeholderId) ? r.stakeholderId : "" }));
      p.timeline = (p.timeline ?? []).filter((t) => core.isIsoDate(t.date));
      store.projects.push(p);
      store.activeProjectId = p.id;
      save();
      return out(`Imported "${p.name}" with ${p.stakeholders.length} stakeholders.`, { project: p.id });
    }
    default:
      fail(`Unknown command "${command}". Run with --help.`);
  }
  return undefined;
}

if (isDirectRun(import.meta.url, fileURLToPath)) mainWrapper(run, core.ValidationError);
