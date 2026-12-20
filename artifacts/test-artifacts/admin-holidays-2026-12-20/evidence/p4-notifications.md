# P3/P4 holiday notification matrix and cleanup

> **Evidence confidence note (review correction):** This file is an execution summary reconstructed from the run; the raw deleted-row `RETURNING` output and per-row SQL results were not archived in `evidence/`. The 18 API steps are in `p3b-notifications.json`; final counts (158 total / 4 baseline holiday rows / 0 other) are independently verified in `p4-final-db.json`. Treat row-level details (recipient/dedupe/payload per row) as execution notes pending re-confirmation.

Tenant `90ce5b2a-79e7-44f5-a286-bb52f6d92ae9`, `attendance_today = 2026-12-20`.
Recipients under F1 split: **T** = TestTech (`1ff82783-a5ab-4ef3-87e2-2e79f013ccd5`, Office 2 from 2026-12-20); **E** = Test Employee (`8ae90f76-0298-4611-8d1d-ca744701ad5e`, TestOffice).
Push delivery was inert: 0 `device_tokens` at baseline and final; rows carried `job_id = null`, `entity_type = attendance`, `entity_id = holiday id`, `dedupe_key = <tenant>:<event_type>:<user_id>:<holiday_id>:<holidayDate>`, and `pushed_at` populated by the dispatcher.

## Matrix observed live (23 rows)

| Step (P3, `evidence/p3b-notifications.json`) | Expected rows | Observed rows |
|---|---|---:|
| POST future 2027-03-15 scope TestOffice (O1) | added E | 1 |
| POST future 2027-03-16 scope Office 2 (O2) | added T | 1 |
| POST future 2027-03-17 scope all | added T,E | 2 |
| POST future 2027-03-18 scope O1 | added E | 1 |
| PATCH 2027-03-18 O1 -> O1+O2 (applicability only) | added newly covered T only | 1 |
| POST future 2027-03-19 scope all | added T,E | 2 |
| PATCH 2027-03-19 -> 2027-03-20 (future date move) | removed old T,E + added new T,E | 4 |
| POST future 2027-03-21 scope all | added T,E | 2 |
| PATCH 2027-03-21 -> past 2026-12-14 | removed old future T,E | 2 |
| POST past 2026-12-13 | none | 0 |
| PATCH past 2026-12-13 -> future 2027-03-22 | added T,E | 2 |
| PATCH 2027-03-17 name/description only | none | 0 |
| DELETE future 2027-03-15 O1 | removed E only | 1 |
| Bulk create 2027-03-23 | none (silent bulk) | 0 |
| DELETE bulk-created 2027-03-23 | removed T,E | 2 |
| POST future 2027-03-24 O1 | added E | 1 |
| PATCH 2027-03-24 O1 -> all (applicability) | added newly covered T only | 1 |
| Duplicate POST 2027-03-17 (409) | none | 0 |
| **Total rows written during P3** | | **23** |

## P4 cleanup (11 more rows, then delete)

P4 deleted 18 remaining holidays through the live API (`evidence/p4-cleanup-holidays.json`, 18 × 204, list `[]`). The 12 past/today dates emitted 0 notifications. The 6 future dates emitted 11 `attendance.holiday_removed` rows:

| Future holiday deleted in P4 | Scope | Removed rows |
|---|---|---:|
| 2027-03-16 | O2 (T) | 1 |
| 2027-03-17 | all | 2 |
| 2027-03-18 | O1+O2 | 2 |
| 2027-03-20 | all | 2 |
| 2027-03-22 | all | 2 |
| 2027-03-24 | all | 2 |
| **Total** | | **11** |

**All QA notification rows: 23 + 11 = 34**, entity IDs exactly the 10 QA holiday IDs:
`9657922d-6150-438d-930d-0c89c53f9cde`, `995761a1-2af3-4391-84ed-4aa8fc366bcb`, `4fc9d9d9-b352-4545-92b7-3d88a9269057`, `88378a52-dc03-4cb0-851a-a0008e3078bd`, `bfb01e1a-6c92-42ce-940c-476cc0f33f83`, `558549a3-5c09-4c57-ae04-c313034fdd13`, `36b8c903-1941-485d-bb15-5438d774c2f2`, `883a638c-0c0d-4cd4-b1a9-2aebe9b5ec28`, `887bd284-9676-45f4-a722-eddbf44ea852`, `a1afcca8-306e-4d07-86ac-16a005775e71`.

## Cleanup SQL (exact)

```sql
DELETE FROM public.notifications
WHERE tenant_id = '90ce5b2a-79e7-44f5-a286-bb52f6d92ae9'
  AND event_type IN ('attendance.holiday_added','attendance.holiday_removed')
  AND entity_id = ANY(ARRAY[
    '9657922d-6150-438d-930d-0c89c53f9cde','995761a1-2af3-4391-84ed-4aa8fc366bcb',
    '4fc9d9d9-b352-4545-92b7-3d88a9269057','88378a52-dc03-4cb0-851a-a0008e3078bd',
    'bfb01e1a-6c92-42ce-940c-476cc0f33f83','558549a3-5c09-4c57-ae04-c313034fdd13',
    '36b8c903-1941-485d-bb15-5438d774c2f2','883a638c-0c0d-4cd4-b1a9-2aebe9b5ec28',
    '887bd284-9676-45f4-a722-eddbf44ea852','a1afcca8-306e-4d07-86ac-16a005775e71'
  ]::uuid[])
RETURNING id, user_id, event_type, entity_id, payload->>'holidayDate' AS holiday_date;
```

Deleted: **34 rows**. Verified after cleanup (`evidence/p4-final-db.json`):
notifications total 158; holiday events 4; all 4 match baseline entity `f1ee92b3-1fb4-4f6e-9ae3-e4c59b10e85f` with baseline ids/users/dates; `other_holiday_notifications = 0`; no QA payload rows; `device_tokens = 0`.
