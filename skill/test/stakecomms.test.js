import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sandbox, assertNoNetwork } from "./harness.mjs";
import * as core from "../stakeholder-comms/scripts/lib/core.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../stakeholder-comms");
const CLI = path.join(ROOT, "scripts/stakecomms.mjs");

test("grid placement", () => {
  const q = (influence, interest) => core.quadrantOf({ influence, interest }).key;
  assert.equal(q("High", "High"), "manage-closely");
  assert.equal(q("Medium", "Medium"), "manage-closely");
  assert.equal(q("High", "Low"), "keep-satisfied");
  assert.equal(q("Low", "High"), "keep-informed");
  assert.equal(q("Low", "Low"), "monitor");
});

test("validation of stakeholders, plans and dates", () => {
  assert.throws(() => core.normalizeStakeholder({}), /name is required/);
  assert.throws(() => core.normalizeStakeholder({ name: "A", influence: "Huge" }), /influence must be/);
  assert.equal(core.normalizeStakeholder({ name: "A", attitude: "resistant" }).attitude, "Resistant");
  assert.throws(() => core.normalizePlan({ communicationGoal: "x" }), /key message/);
  assert.throws(() => core.normalizeTimelineItem({ date: "2026-02-30" }), /real date/);
});

test("removing a stakeholder leaves no orphans", () => {
  const p = { stakeholders: [{ id: "a" }, { id: "b" }], commsPlans: [{ stakeholderId: "a" }], risks: [{ id: "r", stakeholderId: "a" }], timeline: [{ id: "t", stakeholderId: "a" }, { id: "u", stakeholderId: "b" }] };
  const n = core.removeStakeholder(p, "a");
  assert.deepEqual(n.stakeholders.map((s) => s.id), ["b"]);
  assert.equal(n.commsPlans.length, 0);
  assert.equal(n.risks[0].stakeholderId, "");
  assert.deepEqual(n.timeline.map((t) => t.id), ["u"]);
});

test("schedule respects cadence, weekdays and existing entries", () => {
  const p = { stakeholders: [
    { id: "d", name: "D", frequency: "Daily", channel: "Slack", format: "Dashboard" },
    { id: "m", name: "M", frequency: "Monthly", channel: "Email", format: "Email Update" },
    { id: "n", name: "N", frequency: "As needed", channel: "Email", format: "Email Update" }
  ], timeline: [{ stakeholderId: "d", date: "2026-03-09" }] };
  const items = core.buildSchedule(p, { start: "2026-03-07", weeks: 2 }); // Sat 7 Mar
  const daily = items.filter((i) => i.stakeholderId === "d").map((i) => i.date);
  assert.ok(!daily.includes("2026-03-09"), "existing entry not duplicated");
  assert.ok(daily.every((d) => ![0, 6].includes(new Date(`${d}T00:00:00Z`).getUTCDay())), "weekdays only");
  assert.equal(items.filter((i) => i.stakeholderId === "m").length, 1);
  assert.equal(items.filter((i) => i.stakeholderId === "n").length, 0);
});

test("CSV neutralises formula injection", () => {
  const csv = core.stakeholdersCsv({ stakeholders: [{ name: "=HYPERLINK(\"x\")", role: "PM" }] });
  assert.match(csv.split("\n")[1], /^"'=HYPERLINK/);
});

test("CLI lifecycle and web-format round trip", () => {
  const { dir, cli } = sandbox(CLI, "stake-");
  const T = ["--today", "2026-03-10"];
  assert.equal(cli(["project", "new", "--name", "Migration"]).code, 0);
  cli(["add", "--name", "Sarah Chen", "--influence", "h", "--interest", "h"]);
  cli(["add", "--name", "David Kim", "--influence", "m", "--interest", "h", "--attitude", "resistant"]);
  assert.match(cli(["add", "--name", "sarah chen"]).err, /already exists/);
  const gaps = cli(["gaps", "--json", ...T]).json().gaps;
  assert.ok(gaps.some((g) => g.severity === "high" && /David Kim is resistant/.test(g.message)));
  const plan = { communicationGoal: "Win support", keyMessages: ["Security gate"], successMetrics: [], escalationTriggers: [], toneGuidance: "" };
  assert.match(cli(["plan", "set", "david", JSON.stringify(plan)]).out, /Saved plan for David Kim/);
  assert.match(cli(["plan", "set", "david", '{"keyMessages":[]}']).err, /key message/);
  assert.match(cli(["schedule", "--weeks", "2", ...T]).out, /Would add \d+/);
  cli(["schedule", "--weeks", "2", "--apply", ...T]);
  assert.match(cli(["schedule", "--weeks", "2", ...T]).out, /Would add 0/);
  const md = cli(["report", ...T]).out;
  assert.match(md, /## Communication plans/);
  assert.match(md, /Win support/);
  const file = path.join(dir, "p.json");
  cli(["export", "--out", file]);
  const other = sandbox(CLI, "stake-");
  assert.match(other.cli(["import", file]).out, /Imported "Migration" with 2 stakeholders/);
  assert.equal(other.cli(["list", "--json"]).json().stakeholders.length, 2);
  cli(["remove", "david"]);
  assert.equal(cli(["plan", "show", "sarah", "--json"]).json().plan, null);
});

test("imports the web app's demo-style export", () => {
  const { dir, cli } = sandbox(CLI, "stake-");
  const file = path.join(dir, "web.json");
  fs.writeFileSync(file, JSON.stringify({ id: "demo-1", name: "Cloud", industry: "Technology", stakeholders: [{ id: "s1", name: "A", influence: "High", interest: "High", attitude: "Supporter", channel: "Meeting", frequency: "Weekly", format: "Verbal Briefing" }], commsPlans: [{ stakeholderId: "s1", keyMessages: ["x"], communicationGoal: "y" }, { stakeholderId: "gone" }], risks: [{ id: "r1", stakeholderId: "gone", severity: "High", riskType: "Resistance", description: "d", mitigation: "m" }], timeline: [{ id: "t1", date: "bad" }] }));
  assert.equal(cli(["import", file]).code, 0);
  const d = cli(["dashboard", "--json", "--today", "2026-03-10"]).json();
  assert.equal(d.stats.plans, 1);
});

test("no network or code execution primitives", () => {
  assertNoNetwork(assert, [CLI, path.join(ROOT, "scripts/lib/core.mjs"), path.join(ROOT, "scripts/lib/store.mjs")]);
});
