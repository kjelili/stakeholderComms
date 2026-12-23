# StakeComms rules

## Power / interest grid
Levels map High = 3, Medium = 2, Low = 1. Power (influence) ≥ 2 and interest ≥ 2 → **Manage Closely**;
power ≥ 2 only → **Keep Satisfied**; interest ≥ 2 only → **Keep Informed**; otherwise **Monitor**.
Medium therefore counts as high on both axes.

## Engagement gaps (`gaps`)
| Severity | Rule |
|---|---|
| high | Manage Closely stakeholder with no communication plan |
| high | Resistant stakeholder in Manage Closely / Keep Satisfied with no risk recorded |
| high | High-severity risk with no mitigation |
| medium | Keep Satisfied stakeholder with no plan |
| medium | Resistant stakeholder elsewhere with no risk |
| medium | Touchpoint past its date and not Completed |
| medium | Manage Closely stakeholder with nothing scheduled in the next 30 days |
| low | Keep Satisfied / Keep Informed stakeholder with nothing scheduled in the next 30 days |
| low | Manage Closely stakeholder contacted less often than bi-weekly |

"As needed" cadences are never flagged for missing touchpoints.

## Scheduling (`schedule`)
Daily = every weekday; Weekly = 7 days; Bi-weekly = 14 days; Monthly / Quarterly = same day of month
(clamped to month end), moved to the next weekday. Entries already on the timeline for the same
stakeholder and date are skipped. Preview by default; `--apply` saves.
