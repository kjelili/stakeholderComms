---
name: stakeholder-comms
description: Stakeholder mapping and communication planning for projects. Builds a stakeholder register, places people on a power/interest grid, writes tailored communication plans (goal, key messages, success measures, escalation triggers, tone), records engagement risks, schedules touchpoints from each person's cadence, flags engagement gaps and produces a full communication plan document. Local-first, no network. Use when the user mentions stakeholders, a stakeholder map or matrix, a comms/communication plan, engagement planning, keeping sponsors or teams informed, or handling a resistant stakeholder.
---

# StakeComms

One CLI, one local JSON file, no network calls.

```
node <skill-dir>/scripts/stakecomms.mjs <command> [options]
```

Needs Node.js 18.17+. `--help` lists everything; add `--json` when you need IDs or to parse output.
Data lives in `./.stakecomms/plans.json` (or `--store PATH` / `STAKECOMMS_STORE`). Tell the user where
on first use; never delete it. Stakeholders can be referred to by name (case-insensitive) or id.

## Workflow

1. **Project.** `project new --name "..." --industry ... --objectives "..."` (objectives = what the
   communication must achieve, e.g. "secure InfoSec sign-off before phase 1").
2. **Register stakeholders** from whatever the user gives you (org chart, email list, meeting notes):
   ```bash
   node scripts/stakecomms.mjs add --name "David Kim" --role "Head of Security" --org InfoSec \
     --influence h --interest h --attitude resistant --channel Meeting --frequency Bi-weekly \
     --format Presentation --notes "Worried about data residency"
   ```
   Only record power, interest and attitude the user stated or clearly implied. If unsure, ask —
   a wrong "Supporter" hides a real risk. Personal notes should be professional and factual; do not
   record health, family or other private details about stakeholders.
3. **Check the grid:** `matrix`. Medium counts as high on both axes, so the grid errs towards more
   engagement.
4. **Write plans** — this is where you add the most value. For each stakeholder, starting with
   *Manage Closely*, write a plan tailored to their role, concerns, attitude and the project:
   ```bash
   node scripts/stakecomms.mjs plan set "David Kim" '{"communicationGoal":"Turn InfoSec from blocker to co-owner of the security gate","keyMessages":["Phase 1 holds no customer PII","InfoSec signs off each phase gate"],"successMetrics":["Security sign-off for phase 1 by 14 Apr"],"escalationTriggers":["Two missed reviews","New residency concern raised"],"toneGuidance":"Evidence-led; invite challenge"}'
   ```
   Key messages are things you would actually say to that person, not generic topics. For
   resistant stakeholders, also add a risk with a mitigation (`risk add`).
   `plan starter --all` writes generic placeholders — use it only if the user wants a quick
   skeleton, and say they are generic.
5. **Schedule.** `schedule --start YYYY-MM-DD --weeks 8` previews touchpoints from each cadence
   (weekdays only, no duplicates); add `--apply` after the user agrees. One-offs: `timeline add`.
6. **Review gaps:** `gaps` (or `dashboard`). Fix high-severity gaps or tell the user what remains.
7. **Deliver:** `report --out comms-plan.md` (full document), `csv --out register.csv`.

## Keeping it current

Mark touchpoints done with `timeline status <id> Completed`; overdue items show in `gaps` and the
report. When someone's stance changes, `update <name> --attitude ...` and revisit their plan.

## Drafting messages

When asked to draft the actual email/update for a stakeholder, read their plan (`plan show`) and
write to their key messages, tone and format. Do not send anything — this skill has no messaging
access; hand the draft to the user.

## Interop

`export`/`import` use the StakeComms web app's "Full Plan (JSON)" format; `csv` matches its
stakeholder CSV (with spreadsheet-formula protection). Rules: `references/rules.md`.
