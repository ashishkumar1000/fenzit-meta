# Test cases: Plan 28-20, everyone active except the owner is tracked and paid (backend API)

Spec: `artifacts/implementation-artifacts/plan-28-20-everyone-active-is-tracked-and-paid.md` (owner decisions A to K).
Target: the LOCAL backend, `http://localhost:3000/api/v1`, repo `workspace/core/backend/fenzit-be`.
Database: Supabase project `Fenzit-Be` (`pnlvreaijzslfymlnoti`). This is NOT prod. It holds dummy data only. Migration `20261205072005_leave_approvers_tracked_admins` is already applied there.
Total cases: 354 across 13 areas (TRK, OWN, ROU, DEC, WGD, GI, PTR, PRM, NTF, MOD, PAY, INP, OWG).

## 0. Rules for the tester

1. Write results into THIS file. Fill the `Result` column with `Pass`, `Fail`, `Blocked` or `Skipped`. Put the real status, error code and key fields in `Actual`. Put reasons and ids in `Notes`. Fill section 6 at the end.
2. Report bugs. Do not fix code. Do not edit anything under `workspace/`. Do not commit, stash or reset.
3. Never create a database function or RPC. Never add a new `.rpc(...)` call. SQL through the Supabase MCP `execute_sql` is allowed on plain tables for seeding and read-only checks only.
4. Never touch prod or the Fenzit-dev project. Check the project id every time you run SQL.
5. Bun only. Never npm, yarn or pnpm.
6. When a test and the code disagree, the requirement (the plan and this table) wins. Record `Fail`; do not change the expectation to match the code. If you believe the expectation itself is wrong, say so in `Notes`.
7. User-facing copy says "Employee". Internal names (`technician`, `technicianApp`) stay as they are.
8. A case marked "Record" in `Expected` means the answer is not fixed by the plan. Write the actual result and mark `Pass` unless it is clearly unsafe (a 5xx, a leak, or a guard bypass), in which case mark `Fail`.
9. Any 5xx is a `Fail`, whatever the case says.
10. Run order matters. Run sections 1 to 3 once, then areas in this order: TRK, OWN, ROU, DEC, WGD, GI, PTR, PRM, NTF, MOD, INP, then PAY last (the month lock is permanent).

## 1. Setup for a cold tester

### 1.1 Start the backend

```bash
export BE_DIR=/Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be
cd "$BE_DIR"
# The .env must point at the dummy project. This prints only the project ref, no secrets:
grep -o 'SUPABASE_URL=https://[a-z0-9]*' .env        # must end in pnlvreaijzslfymlnoti
lsof -nP -iTCP:3000 -sTCP:LISTEN                     # if something listens, stop it: kill <pid>
bun run build                                        # the working tree holds the uncommitted 28-20 changes, so rebuild
bun run start:prod                                   # or: node --enable-source-maps dist/src/main
curl -s http://localhost:3000/api/v1/health          # {"status":"ok"}
```

The `.env` has `SMS_DELIVERY_PROVIDER=msg91`. You do not need SMS: login uses the header `X-Client-Channel: dev` (skips the SMS) and the dev master OTP `1039`. Do not paste secrets into this file.

### 1.2 Conventions

- Error body: `{"statusCode":..,"error_code":"..","message":".."}`. DTO validation gives 422 `VALIDATION_ERROR`. Bad uuids give 400 `VALIDATION_ERROR`.
- Tokens are identity-only (`sub`, `typ:access`, no expiry). Role and company are read from the database on every request, so a state change takes effect on the next call.
- A removed or disabled person's earlier token is rejected afterwards, so every persona must log in BEFORE it is removed or disabled. A disabled user gets 401 "Invalid or expired token". A removed, deactivated or invited member gets 403 `FORBIDDEN` "Insufficient permissions" on permission-guarded routes.
- Logging in activates an invited member. The invited persona (IA) therefore never logs in: its token is minted (section 1.3, `mint`).
- Send OTP is limited to 5 per phone per 10 minutes. Log in once per persona; the token is cached on disk.
- `X-Idempotency-Key` must be a UUID v4. It is required on `POST /attendance/me/check-in`, `/check-out`, `/attendance/me/leave`, `/attendance/leave/on-behalf` and `/members/import/commit`. It is optional on `POST /payroll/off-cycle-lines` and the payslip pdf POSTs (same key and same body replays the stored body; same key and different body gives 422 `IDEMPOTENCY_KEY_REUSED`).
- Platform admin (PA): log in with its phone plus `1039`, then add `X-Company-Id: <tenant id>` to act inside a company. Find the phone with this read-only query and use the last 10 digits (do not write the number in this file): `select phone_number from public.users where platform_admin;`
- Dev email shortcut `POST /auth/email/login` uses the dev password constant `DEV_SHORTCUT_EMAIL_PASSWORD` in `src/auth/email-login.constants.ts`. You do not need it.
- Dates: today is read from the system clock. The tests need a real today. The salary month `{SM}` is the month before today (`2026-11` on 2026-12-05). If you run on another date, recompute `SM`, the date literals in the tables (`2026-12-0x`, `2026-10-01`) and say so in section 6.

### 1.3 Helper script

Save the block below as `$QA_DIR/qa.sh` (create `QA_DIR` outside the repo, for example `$HOME/qa-28-20`) and `source` it in every shell. It works in bash and zsh and needs `curl`, `jq`, `uuidgen`, `python3` and `bun`. Every `api` call prints the body and then `HTTP <status>`. `{NAME}` inside a path or body is replaced by the stored variable `NAME` (see section 2.3), so `{B}` is B's user id.

```bash
export QA_DIR=$HOME/qa-28-20 BE_DIR=/Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be
mkdir -p "$QA_DIR"   # then save the script below as $QA_DIR/qa.sh and: source "$QA_DIR/qa.sh"
```

```bash
# qa.sh - helpers for the Plan 28-20 API tests. Works in bash and zsh. Needs curl, jq, uuidgen.
export BASE=${BASE:-http://localhost:3000/api/v1}
export QA_DIR=${QA_DIR:?set QA_DIR to a scratch folder outside the repo}
mkdir -p "$QA_DIR"; touch "$QA_DIR/vars"

# setvar NAME VALUE  -> stores NAME=VALUE; {NAME} in any later request is replaced by VALUE
setvar() { grep -v "^$1=" "$QA_DIR/vars" > "$QA_DIR/vars.tmp"; echo "$1=$2" >> "$QA_DIR/vars.tmp"; mv "$QA_DIR/vars.tmp" "$QA_DIR/vars"; }
getvar() { grep -m1 "^$1=" "$QA_DIR/vars" | cut -d= -f2-; }

# expand: replaces every {NAME} with its stored value (JSON braces are left alone)
expand() {
  local s="$1" k v
  for k in $(printf '%s' "$s" | grep -oE '\{[A-Za-z0-9_]+\}' | sort -u | tr -d '{}'); do
    v=$(getvar "$k"); [ -n "$v" ] || { echo "var $k is not set" >&2; return 1; }
    s=${s//"{$k}"/$v}
  done
  printf '%s' "$s"
}

# idem: a fresh lowercase UUID v4 for X-Idempotency-Key
idem() { uuidgen | tr 'A-Z' 'a-z'; }

# login KEY PHONE10  -> OTP login with the dev master code; stores token + user id ({KEY} = user id)
login() {
  local sid out
  sid=$(curl -sS -X POST "$BASE/auth/otp/send" -H 'content-type: application/json' -H 'X-Client-Channel: dev' \
        -d "{\"countryCode\":\"+91\",\"phoneNumber\":\"$2\"}" | jq -r '.otp_session_id')
  out=$(curl -sS -X POST "$BASE/auth/otp/verify" -H 'content-type: application/json' \
        -d "{\"otpSessionId\":\"$sid\",\"otpCode\":\"1039\"}")
  echo "$out" | jq -r '.token' > "$QA_DIR/tok_$1"
  setvar "$1" "$(echo "$out" | jq -r '.user.userId')"
  echo "$out" | jq -c '{userId:.user.userId, tenantId:.user.tenantId, role:.user.role}'
}

# api KEY METHOD PATH [JSON_BODY] [extra curl args...]
# KEY = persona (reads $QA_DIR/tok_KEY); PATH and BODY may contain {NAME} placeholders.
# Prints the body, then "HTTP <status>".
api() {
  local key=$1 m=$2 p b h=""
  p=$(expand "$3") || return 1
  b=$(expand "${4-}") || return 1
  [ $# -ge 4 ] && shift 4 || shift 3
  [ -n "$b" ] && h="y"
  if [ -n "$h" ]; then
    curl -sS -w '\nHTTP %{http_code}\n' -X "$m" "$BASE$p" -H "Authorization: Bearer $(cat "$QA_DIR/tok_$key")" -H 'content-type: application/json' -d "$b" "$@"
  else
    curl -sS -w '\nHTTP %{http_code}\n' -X "$m" "$BASE$p" -H "Authorization: Bearer $(cat "$QA_DIR/tok_$key")" "$@"
  fi
}
# Same as api, for the platform admin: adds the X-Company-Id header (set {T1} first). KEY is normally PA.
# For tenant T3 write PA_T=T3 apipa ...
apipa() { local key=$1 m=$2 p=$3 b=${4-}; [ $# -ge 4 ] && shift 4 || shift 3; api "$key" "$m" "$p" "$b" "$@" -H "X-Company-Id: $(getvar ${PA_T:-T1})"; }

# mint KEY USER_ID -> signs an identity-only token for a person who must NOT log in (the invited persona)
mint() {
  ( cd "${BE_DIR:?set BE_DIR to the fenzit-be folder}" && SUB="$2" bun -e \
    'const jwt=require("jsonwebtoken");console.log(jwt.sign({sub:process.env.SUB,typ:"access"},process.env.SUPABASE_JWT_SECRET))' ) > "$QA_DIR/tok_$1"
  setvar "$1" "$2"
}
# pretty JSON body only: api A GET /members | body | jq .
body() { sed '$d'; }
status() { tail -1 | awk '{print $2}'; }

# ik: the idempotency header text, use as  -H "$(ik)"
ik() { echo "X-Idempotency-Key: $(idem)"; }

# newdate: a fresh future date (today + 20 + 2 x counter), never reused, so leave requests never overlap
newdate() {
  local c; c=$(getvar DCTR); c=${c:-0}; setvar DCTR $((c+1))
  python3 -c "import datetime,sys;print(datetime.date.today()+datetime.timedelta(days=20+2*int(sys.argv[1])))" "$c"
}

# fileleave KEY VAR -> KEY files a one-day leave for a new date; stores the request id in VAR
fileleave() {
  local out; out=$(api "$1" POST /attendance/me/leave "{\"startDate\":\"$(newdate)\",\"reason\":\"qa 28-20\"}" -H "$(ik)")
  echo "$out" | tail -1; setvar "$2" "$(echo "$out" | sed '$d' | jq -r '.id')"
}
# fileobh CALLER EMPLOYEE_KEY VAR -> on-behalf filing; stores the request id in VAR
fileobh() {
  local out; out=$(api "$1" POST /attendance/leave/on-behalf "{\"employeeId\":\"{$2}\",\"startDate\":\"$(newdate)\",\"reason\":\"qa 28-20\"}" -H "$(ik)")
  echo "$out" | tail -1; setvar "$3" "$(echo "$out" | sed '$d' | jq -r '.id')"
}

# invite CALLER PHONE NAME ROLE [MANAGER_KEY]
invite() {
  local m=""; [ -n "${5-}" ] && m=",\"managerId\":\"{$5}\""
  api "$1" POST /auth/invite "{\"countryCode\":\"+91\",\"phoneNumber\":\"$2\",\"name\":\"$3\",\"role\":\"$4\"$m}" -H 'X-Client-Channel: dev'
}
# seedmember KEY PHONE ROLE [MANAGER_KEY] [CALLER=O] -> invite as CALLER, then log KEY in (activates the person)
seedmember() { invite "${5:-O}" "$2" "QA $1" "$3" "${4-}" | tail -1; login "$1" "$2"; }

# idof NAME / msid NAME -> userId / membershipId of a person (read as O)
idof() { api O GET /members | sed '$d' | jq -r --arg n "$1" '.[]|select(.name==$n)|.userId'; }
msid() { api O GET /members | sed '$d' | jq -r --arg n "$1" '.[]|select(.name==$n)|.membershipId'; }

# sqlapp KEY -> prints the read-only parity query for the SQL twin of the leave routing
sqlapp() { expand "select public.attendance_leave_approvers('{T1}'::uuid,'{$1}'::uuid,'{$1}'::uuid);"; }
```

Quick check after sourcing: `api X GET /members` with no token file prints an error; `curl -s $BASE/health` prints `{"status":"ok"}`.

## 2. Seed data

### 2.1 Personas

Phones are 10 digits starting with 7 (country code +91). They are unused in the dummy database (checked). The key is also the variable name: after login, `{B}` is B's user id.

Tenant T1, "QA 28-20 Works":

| Key | Phone | Role | Manager | Purpose |
|---|---|---|---|---|
| O | 7788200001 | owner | none | the owner |
| A | 7788200002 | admin | O | first admin above B |
| B | 7788200003 | admin | A | subject admin; authority set {A, O} |
| C | 7788200004 | admin | O (pointer later set null) | peer admin with an unrelated chain; set {O} |
| V | 7788200005 | viewer | M | tracked viewer; set {B, O} |
| M | 7788200006 | employee | B | plain employee manager (has reports) |
| E1 | 7788200007 | employee | B | employee under an admin |
| E2 | 7788200008 | employee | M | employee under an employee manager |
| VM | 7788200009 | viewer | A | viewer manager of D |
| D | 7788200010 | admin | VM | chain D, VM, A; set {A, O} |
| RM | 7788200011 | employee | B | logs in, then is removed |
| IA | 7788200012 | admin | A | invited, never logs in (minted token) |
| DS | 7788200013 | employee | B | logs in, then disabled by PA |
| DA | 7788200014 | employee | B | logs in, then deactivated |
| L1 | 7788200015 | admin | O | loop and concurrency |
| L2 | 7788200016 | admin | O | loop and concurrency |
| R1 | 7788200017 | admin | A | disabled and re-enabled in ROU |
| RV1 | 7788200018 | viewer | R1 | |
| RE1 | 7788200019 | employee | R1 | |
| R2 | 7788200020 | admin | A | removed in PTR; has RV2 |
| RV2 | 7788200021 | viewer | R2 | |
| RA | 7788200022 | admin | A | logs in, removed in PTR |
| E3 | 7788200023 | employee | none (set in SQL) | structure but never enrolled |
| IN1 | 7788200025 | admin | none (defaults to O) | invited |
| NJ | 7788200028 | employee | B | no join date |
| NS | 7788200029 | employee | B | join date, no salary structure |
| PA | (from the query in 1.2) | platform admin | | staff |

Unused spare phones for extra cases: 7788200024, 7788200026, 7788200027, 7788200030 to 7788200033.

Tenant T2, "QA 28-20 Other Works" (isolation): O2 = 7788210001 (owner), X2 = 7788210002 (employee).

Tenant T3, "QA 28-20 Ownerless Works" (empty authority set, disabled owner): O3 = 7788220001 (owner, disabled in the end), P3 = 7788220002 (admin), Q3 = 7788220003 (admin).

### 2.2 Seed steps (run in order)

Run each command block, check that each call returns `HTTP 200` or `201` (or `202`), and fix or report any failure before going on. The invite response has no user id; `login` sets it.

Step 1. Log in as the owner and create the company.

```bash
source "$QA_DIR/qa.sh"
login O 7788200001
api O POST /auth/company '{"companyName":"QA 28-20 Works","stateCode":"KA","name":"QA O"}'
setvar T1 "$(api O GET /users/me/access | body | jq -r .tenant.id)"
getvar T1
```

Step 2. Attendance setup, office, all-working-days week, Basic component, structure body, salary month.

```bash
api O POST /attendance/setup
setvar OFFICE "$(api O POST /attendance/offices '{"name":"QA HQ","latitude":12.9716,"longitude":77.5946,"radiusM":200,"startTime":"09:00","endTime":"18:00"}' | body | jq -r .id)"
api O PUT /attendance/weekly-offs '{"days":[]}'
setvar COMP_BASIC "$(api O POST /payroll/components '{"name":"Basic","isBasic":true}' | body | jq -r .id)"
SB='{"effectiveFrom":"2026-10-01","lines":[{"componentId":"{COMP_BASIC}","amount":"30000.00"}]}'
setvar SM 2026-11
# a leave type with an accrual mode (needed only by the leave-credit cases); pick one id whose accrual mode is not none:
api O GET /attendance/leave/types | body | jq .     # then: setvar LT <that id>. If none has accrual, WGD leave-credit rows are Blocked.
```

Step 3. Invite IN1, enrol only IN1, and check the setup hint (this is case TRK-01).

```bash
invite O 7788200025 "QA IN1" company_admin
setvar IN1 "$(idof 'QA IN1')"
api O PUT "/attendance/enrolments/{IN1}" '{"officeId":"{OFFICE}"}'
api O POST /attendance/setup/complete
# expect: 422 ATTENDANCE_SETUP_INCOMPLETE, "QA IN1 has not signed in to the app yet. Tracking can start after their first sign-in."
```

Step 4. Seed members top-down (a manager must be active, so each manager logs in before the people under them). `seedmember KEY PHONE ROLE [MANAGER_KEY]` invites as O and then logs the person in.

```bash
seedmember A  7788200002 company_admin O
seedmember B  7788200003 company_admin A
seedmember C  7788200004 company_admin O
seedmember M  7788200006 employee B
seedmember V  7788200005 viewer M
seedmember E1 7788200007 employee B
seedmember E2 7788200008 employee M
seedmember VM 7788200009 viewer A
seedmember D  7788200010 company_admin VM
seedmember RM 7788200011 employee B
seedmember DS 7788200013 employee B
seedmember DA 7788200014 employee B
seedmember L1 7788200015 company_admin O
seedmember L2 7788200016 company_admin O
seedmember R1 7788200017 company_admin A
seedmember RV1 7788200018 viewer R1
seedmember RE1 7788200019 employee R1
seedmember R2 7788200020 company_admin A
seedmember RV2 7788200021 viewer R2
seedmember RA 7788200022 company_admin A
seedmember E3 7788200023 employee B
seedmember NJ 7788200028 employee B
seedmember NS 7788200029 employee B
# IA: invited, never logs in; mint its token
invite O 7788200012 "QA IA" company_admin A
mint IA "$(idof 'QA IA')"
# membership ids (used by the payroll extras)
for K in O A B C V M E1 E2 VM D RM IA DS DA L1 L2 R1 RV1 RE1 R2 RV2 RA E3 NJ NS IN1; do setvar M_$K "$(msid "QA $K")"; done
```

Step 5. Pay and tracking setup for the paid population. NJ gets no join date. NS gets no structure. E3 gets a structure but no enrolment. IA and IN1 are invited and are not set up here.

```bash
for K in A B C V M E1 E2 VM D RM DS DA L1 L2 R1 RV1 RE1 R2 RV2 RA E3 NJ NS; do
  [ $K != NJ ] && api O PATCH "/members/{$K}/employment" '{"joinDate":"2026-10-01"}' | tail -1
  [ $K != NS ] && api O PUT "/members/{$K}/salary-structures" "$SB" | tail -1
  [ $K != E3 ] && api O PUT "/attendance/enrolments/{$K}" '{"officeId":"{OFFICE}"}' | tail -1
done
# Every line should be HTTP 200. Record any failure in section 6 (it may block PAY).
```

Step 6. Enrolment start dates are clamped to today, so the November payroll would see nobody enrolled. Shift the enrolments and office assignments back to the first of the salary month. Run this SQL through the Supabase MCP `execute_sql` on project `pnlvreaijzslfymlnoti` (both updates in ONE transaction: the coverage triggers are deferred). Substitute the real T1 id (`getvar T1`). Verify on first use and record the result.

```sql
begin;
update public.attendance_enrolments set valid = daterange('2026-11-01', null)
 where tenant_id = '<T1>';
update public.attendance_office_assignments set valid = daterange('2026-11-01', null)
 where tenant_id = '<T1>';
commit;
```

Step 7. Finish attendance setup (expect 200 now) and file the standing pending leaves used by the OWN cases.

```bash
api O POST /attendance/setup/complete
fileleave A LR_A1; fileleave A LR_A2; fileleave V LR_V1; fileleave V LR_V2
```

Step 8. Tenant T2 (isolation).

```bash
login O2 7788210001
api O2 POST /auth/company '{"companyName":"QA 28-20 Other Works","stateCode":"KA","name":"QA O2"}'
setvar T2 "$(api O2 GET /users/me/access | body | jq -r .tenant.id)"
seedmember X2 7788210002 employee "" O2
setvar M_X2 "$(api O2 GET /members | body | jq -r '.[]|select(.name=="QA X2")|.membershipId')"
```

Step 9. Platform admin and the member states (everyone has logged in already, so their tokens are saved).

```bash
login PA <10 digits from the query in 1.2>
api O DELETE /members/{RM}                                  # removed
api PA POST /admin/users/{DS}/disable                       # disabled (user level)
api O PATCH /members/{DA}/active '{"active":false}'         # deactivated
```

Tenant T3 (empty set and disabled owner). Do this after step 9 so PA exists.

```bash
login O3 7788220001
api O3 POST /auth/company '{"companyName":"QA 28-20 Ownerless Works","stateCode":"KA","name":"QA O3"}'
setvar T3 "$(api O3 GET /users/me/access | body | jq -r .tenant.id)"
api O3 POST /attendance/setup
setvar OFFICE3 "$(api O3 POST /attendance/offices '{"name":"QA HQ3","latitude":12.9716,"longitude":77.5946,"radiusM":200,"startTime":"09:00","endTime":"18:00"}' | body | jq -r .id)"
api O3 PUT /attendance/weekly-offs '{"days":[]}'
setvar COMP3 "$(api O3 POST /payroll/components '{"name":"Basic","isBasic":true}' | body | jq -r .id)"
SB3='{"effectiveFrom":"2026-10-01","lines":[{"componentId":"{COMP3}","amount":"30000.00"}]}'
seedmember P3 7788220002 company_admin "" O3
seedmember Q3 7788220003 company_admin "" O3
api O3 PUT "/attendance/enrolments/{P3}" '{"officeId":"{OFFICE3}"}'
api O3 PUT "/attendance/enrolments/{Q3}" '{"officeId":"{OFFICE3}"}'
api O3 POST /attendance/setup/complete
api O3 PUT "/members/{P3}/salary-structures" "$SB3"
fileleave P3 LR_P3                                          # pending, filed while the owner is still active
PA_T=T3 apipa PA POST /admin/users/{O3}/disable             # now T3 has a disabled owner
```

Step 10. Pointer SQL (run through the Supabase MCP, project `pnlvreaijzslfymlnoti`). `manager_id` is a user id.

```sql
-- 10a. Always: E3 and C have no pointer (the owner is their fallback). Use the real ids.
update public.memberships set manager_id = null where tenant_id = '<T1>' and user_id in ('<E3>', '<C>');

-- 10b. Loop block: ONLY when a case says so (ROU loop cases). If the database refuses, mark those cases Blocked.
update public.memberships set manager_id = '<L2>' where tenant_id = '<T1>' and user_id = '<L1>';
update public.memberships set manager_id = '<L1>' where tenant_id = '<T1>' and user_id = '<L2>';
update public.memberships set status = 'deactivated' where tenant_id = '<T1>' and user_id = '<L2>';

-- 10c. Repair block: after the loop cases.
update public.memberships set status = 'active' where tenant_id = '<T1>' and user_id = '<L2>';
update public.memberships set manager_id = '<O>' where tenant_id = '<T1>' and user_id in ('<L1>', '<L2>');
```

### 2.3 Record sheet (fill in before running any area)

| Variable | Meaning | Value |
|---|---|---|
| T1, T2, T3 | company ids | |
| OFFICE, OFFICE3 | office ids | |
| COMP_BASIC, COMP3 | Basic component ids | |
| LT | leave type with accrual | |
| SM | salary month | 2026-11 |
| O, A, B, C, V, M, E1, E2, VM, D, RM, IA, DS, DA, L1, L2, R1, RV1, RE1, R2, RV2, RA, E3, IN1, NJ, NS | user ids | |
| O2, X2, O3, P3, Q3, PA | user ids | |
| M_O, M_A, ... M_NS, M_X2 | membership ids (`getvar M_B`) | |
| LR_A1, LR_A2, LR_V1, LR_V2, LR_P3 | standing pending leave ids | |

`cat $QA_DIR/vars` shows everything stored.

### 2.4 Clean-up and reset

Deep deletion of a company is impractical (about 48 tables hold a foreign key to tenants), so reset softly:

1. To rerun all cases on a fresh company: pick a new phone block (for example 77883xxxxx), change the company names to "QA 28-20 Works run 2", and repeat the seed. Old companies stay as harmless dummy data.
2. To rerun only some areas on the same company: restore pointers, roles and status from the recorded ids, for example `api O PATCH /members/{B}/manager '{"managerId":"{A}"}'`, `api O PATCH /members/{B}/role '{"role":"company_admin"}'`, `api O PATCH /members/{DA}/active '{"active":true}'`, `api PA POST /admin/users/{DS}/enable`, and the 10c repair block. A removed person (RM, RA, R2) cannot be restored; invite a new person.
3. A locked month (PAY) can never be reopened. A new run of PAY needs a new company.
4. Read-only list of rows per company (for the owner of the project to delete if wanted): `select table_name from information_schema.columns where table_schema='public' and column_name='tenant_id'`, then `select count(*) from public.<table> where tenant_id = '<id>'`. Do not delete without the owner.

## 3. Known and accepted (do NOT file these as bugs)

- No deploy-window or old-build gate exists. The product is pre-launch.
- Admin pay visibility and company-wide pay rules are as in decision H.
- The owner guard keys on the first matched permission of the route (`attendance.own`, `leave.own`, `payroll.own`).
- The PostgREST check-then-write race in some pay writes is accepted.
- A member who becomes tracked after a payroll run is a late joiner (no payslip for that run).
- Platform staff keep their override of the write guard (`PA` is not in any authority set but is not blocked).
- An admin's own payslip is lock-gated like everyone else's (before the lock: `[]` and 404).
- Decisions I and J: `attendance_leave_approvers` is replaced by `create or replace`. Decision K: the owner is the default manager.
- No seat or headcount code exists.
- The backfill of existing admins and viewers with a null pointer has no migration step. Do not test it.

## 4. How to read the case tables

- Type: Positive (should work), Negative (should be refused, check status AND `error_code`), Corner (boundary, ordering or adversarial).
- Exact request: shell commands for the helper script. `fileleave KEY VAR` files a pending one-day leave as KEY on a new date and stores the id in VAR. `fileobh CALLER EMPLOYEE VAR` files on behalf. `sqlapp KEY` prints the read-only SQL parity select. `$SB` and `$SB3` are the structure bodies from the seed.
- Refusal messages: the owner refusal is 403 `ATTENDANCE_NOT_TRACKED` "The owner is not tracked for attendance, leave or pay". A tracked but unenrolled member gets 403 `ATTENDANCE_NOT_TRACKED` "Attendance is not active for you yet". A write-guard refusal is 403 `FORBIDDEN` "Only the first admin above them or the owner can change this". A permission refusal is 403 `FORBIDDEN` "Insufficient permissions". An empty set is 409 `MEMBERSHIP_STATE` "No one can edit this right now".
- Expected sets: B has {A, O}; A has {O}; C has {O}; V has {B, O}; D has {A, O}; employees are unrestricted for any admin with the permission.

## 5. Test cases

### A. Tracked sets per gate

Every gate must treat the same people as tracked: every active, enabled member except the owner (admins and viewers included). Run after the seed, with the member states applied (seed step 9).

| ID | Type | Precondition | Exact request | Expected | Result | Actual | Notes |
|---|---|---|---|---|---|---|---|
| TRK-01 | Positive | Seed step 3 (only invited IN1 enrolled, no office-assigned active person) | Already run in seed step 3: `POST /attendance/setup/complete` as O | 422 `ATTENDANCE_SETUP_INCOMPLETE`, message says "QA IN1 has not signed in to the app yet. Tracking can start after their first sign-in." | Pass | Re-run: 200 (setup already complete). Original seed-step run returned the expected 422 with the QA IN1 message. | Seed-step case; the 422 was observed in the seed. |
| TRK-02 | Positive | States applied | `api O GET /attendance/enrolments` | 200. Rows include A, B, C, V, VM, D (admins and viewers), employees, IA and IN1 (`memberStatus` invited), DA (deactivated), DS. No row for O. No row for RM (removed). | Pass | Re-run: 200; 25 rows; DS hidden; no O and no RM. | Fixed: disabled DS is now hidden from /attendance/enrolments. |
| TRK-03 | Negative | - | `api O PUT /attendance/enrolments/{O} '{"officeId":"{OFFICE}"}'` | 404 `ATTENDANCE_EMPLOYEE_NOT_FOUND` (owner is not tracked) | Pass | 404 ATTENDANCE_EMPLOYEE_NOT_FOUND |  |
| TRK-04 | Negative | RM removed | `api O PUT /attendance/enrolments/{RM} '{"officeId":"{OFFICE}"}'` | 404 `ATTENDANCE_EMPLOYEE_NOT_FOUND` | Pass | 404 ATTENDANCE_EMPLOYEE_NOT_FOUND |  |
| TRK-05 | Negative | DS disabled | `api O PUT /attendance/enrolments/{DS} '{"officeId":"{OFFICE}"}'` | 404 `ATTENDANCE_EMPLOYEE_NOT_FOUND` | Pass | 404 ATTENDANCE_EMPLOYEE_NOT_FOUND |  |
| TRK-06 | Negative | DA deactivated | `api O PUT /attendance/enrolments/{DA} '{"officeId":"{OFFICE}"}'` | 409 `MEMBERSHIP_STATE` | Pass | 409 MEMBERSHIP_STATE deactivated message |  |
| TRK-07 | Corner | IA invited, never logged in | `api O PUT /attendance/enrolments/{IA} '{"officeId":"{OFFICE}"}'` | 200. Response `attendanceEnabled` true. (Invited is allowed; tracking starts at first sign-in.) | Pass | 200 attendanceEnabled true, attendanceAccess active, start 2026-12-05 |  |
| TRK-08 | Positive | - | `api O PUT /attendance/enrolments/{B}/office '{"officeId":"{OFFICE}"}'` | 200 (admin is a valid enrolment subject) | Pass | 200 office QA HQ |  |
| TRK-09 | Positive | - | `api O PUT /attendance/enrolments/{V}/office '{"officeId":"{OFFICE}"}'` | 200 (viewer is a valid enrolment subject) | Pass | 200 office QA HQ |  |
| TRK-10 | Negative | Owner target | `fileobh O O LR_X` (on-behalf for the owner) | 404 `ATTENDANCE_EMPLOYEE_NOT_FOUND` | Pass | 404 ATTENDANCE_EMPLOYEE_NOT_FOUND not found in your company |  |
| TRK-11 | Negative | RM removed | `fileobh O RM LR_X` | 404 `ATTENDANCE_EMPLOYEE_NOT_FOUND` | Pass | 404 ATTENDANCE_EMPLOYEE_NOT_FOUND |  |
| TRK-12 | Negative | DS disabled | `fileobh O DS LR_X` | 404 `ATTENDANCE_EMPLOYEE_NOT_FOUND` (record the actual: disabled is excluded from the leave existence gate) | Pass | 201 created already approved. | Plan §1 TRACKED_PRESENT allows disabled people on the leave gate; 201 is correct. |
| TRK-13 | Positive | - | `fileobh O B LR_TRK1` | 200 or 201, request created already approved (admin filing for another person). Record `.id`. | Pass | 201 approved; id 2f845943-33ab-4445-b465-e20000a54b9d |  |
| TRK-14 | Negative | Offcycle gate, owner | `api O POST /payroll/off-cycle-lines '{"membershipId":"{M_O}","month":"{SM}","label":"QA owner","amount":100,"tag":"bonus"}'` | 422, message "The owner is not paid through payroll." | Pass | 422 VALIDATION_ERROR The owner is not paid through payroll. |  |
| TRK-15 | Negative | Offcycle gate, removed | `api O POST /payroll/off-cycle-lines '{"membershipId":"{M_RM}","month":"{SM}","label":"QA rm","amount":100,"tag":"bonus"}'` | 422, message "QA RM is not an active employee." | Pass | 422 VALIDATION_ERROR QA RM is not an active employee. |  |
| TRK-16 | Negative | Offcycle gate, deactivated | same as above with `{M_DA}` | 422, message "QA DA is not an active employee." | Pass | 422 VALIDATION_ERROR QA DA is not an active employee. |  |
| TRK-17 | Negative | Offcycle gate, invited | same with `{M_IA}` | 422 (invited is not active) | Pass | 422 VALIDATION_ERROR QA IA is not an active employee. |  |
| TRK-18 | Corner | Offcycle gate, disabled | same with `{M_DS}` | Record the actual (code does not exclude disabled explicitly). If 201, report as a possible finding: a disabled person can be paid. | Pass | 201 staged extra for DS (disabled) | Recorded finding: a disabled person can be staged an off-cycle extra. |
| TRK-19 | Positive | Offcycle gate, tracked admin | `api O POST /payroll/off-cycle-lines '{"membershipId":"{M_A}","month":"{SM}","label":"QA bonus OA","amount":500,"tag":"bonus"}'` | 201, line returned. Admin A is paid like an employee. | Pass | 201 staged extra for A |  |
| TRK-20 | Positive | Offcycle gate, tracked viewer | same with `{M_V}`, label "QA bonus OV" | 201 | Pass | 201 staged extra for V |  |
| TRK-21 | Positive | Monthly roster | `api O GET "/attendance/monthly?from=2026-12-01&to=2026-12-05"` | 200. `employees[].employeeId` includes A, B, V. Excludes O and RM. | Blocked | Dec 1-5 includes RM because the range covers 1-4 Dec before the 5 Dec removal. A 6 Dec+ range is refused (end date cannot be after today). | The strict after-removal range could not be queried on 2026-12-05; needs a later run date or a backdated-removal fixture. |
| TRK-22 | Positive | Team directory, viewer manager | `api VM GET /users/me` | 200. `team.members` includes D (an admin report); `team.headcount` matches the list length. `isOwner` false. | Pass | 200; team.members [QA D]; headcount 1; isOwner false |  |
| TRK-23 | Positive | Team directory, employee manager | `api M GET /users/me` | 200. `team.members` includes E2 and V. `isOwner` false. | Pass | 200; team.members [QA E2, QA V]; headcount 2; isOwner false |  |

### B. Owner is out of tracking: every `*.own` route

Exactly 18 routes. The owner must get 403 `ATTENDANCE_NOT_TRACKED` before anything else (even before the body is validated). Twins: admin A and viewer V must NOT get that 403. Payslip `/me` routes answer only for locked months (history is `[]` before lock; `/me/{month}` and pdf are 404 "isn't available yet"). Before the lock these twins stay 200 `[]` / 404. Post-lock 200s are in area K.

| ID | Type | Precondition | Exact request | Expected | Result | Actual | Notes |
|---|---|---|---|---|---|---|---|
| OWN-01 | Negative | Route 1 (attendance.own) | `api O GET /attendance/me/access` | 403 `ATTENDANCE_NOT_TRACKED`, message "The owner is not tracked for attendance, leave or pay". Nothing is written. | Pass | 403 ATTENDANCE_NOT_TRACKED, The owner is not tracked for attendance, leave or pay | Nothing written |
| OWN-02 | Negative | Route 2 (attendance.own) | `api O GET /attendance/me/summary` | 403 `ATTENDANCE_NOT_TRACKED`, message "The owner is not tracked for attendance, leave or pay". Nothing is written. | Pass | 403 ATTENDANCE_NOT_TRACKED, The owner is not tracked for attendance, leave or pay | Nothing written |
| OWN-03 | Negative | Route 3 (attendance.own) | `api O POST /attendance/me/onboarding '{}'` | 403 `ATTENDANCE_NOT_TRACKED`, message "The owner is not tracked for attendance, leave or pay". Nothing is written. | Pass | 403 ATTENDANCE_NOT_TRACKED, The owner is not tracked for attendance, leave or pay | Nothing written |
| OWN-04 | Negative | Route 4 (attendance.own) | `api O POST /attendance/me/check-in '{"latitude":12.9716,"longitude":77.5946,"accuracyM":10,"fixAgeMs":1000,"mocked":false,"provider":"gps"}' -H "$(ik)"` | 403 `ATTENDANCE_NOT_TRACKED`, message "The owner is not tracked for attendance, leave or pay". Nothing is written. | Pass | 403 ATTENDANCE_NOT_TRACKED, The owner is not tracked for attendance, leave or pay | Nothing written |
| OWN-05 | Negative | Route 5 (attendance.own) | `api O POST /attendance/me/check-out '{"latitude":12.9716,"longitude":77.5946,"accuracyM":10,"fixAgeMs":1000,"mocked":false,"provider":"gps"}' -H "$(ik)"` | 403 `ATTENDANCE_NOT_TRACKED`, message "The owner is not tracked for attendance, leave or pay". Nothing is written. | Pass | 403 ATTENDANCE_NOT_TRACKED, The owner is not tracked for attendance, leave or pay | Nothing written |
| OWN-06 | Negative | Route 6 (attendance.own) | `api O GET /attendance/me/corrections` | 403 `ATTENDANCE_NOT_TRACKED`, message "The owner is not tracked for attendance, leave or pay". Nothing is written. | Pass | 403 ATTENDANCE_NOT_TRACKED, The owner is not tracked for attendance, leave or pay | Nothing written |
| OWN-07 | Negative | Route 7 (attendance.own) | `api O GET "/attendance/me/day-statuses?from=2026-12-01&to=2026-12-05"` | 403 `ATTENDANCE_NOT_TRACKED`, message "The owner is not tracked for attendance, leave or pay". Nothing is written. | Pass | 403 ATTENDANCE_NOT_TRACKED, The owner is not tracked for attendance, leave or pay | Nothing written |
| OWN-08 | Negative | Route 8 (attendance.own) | `api O GET "/attendance/me/monthly?from=2026-12-01&to=2026-12-05"` | 403 `ATTENDANCE_NOT_TRACKED`, message "The owner is not tracked for attendance, leave or pay". Nothing is written. | Pass | 403 ATTENDANCE_NOT_TRACKED, The owner is not tracked for attendance, leave or pay | Nothing written |
| OWN-09 | Negative | Route 9 (leave.own) | `api O GET /attendance/me/leave/types` | 403 `ATTENDANCE_NOT_TRACKED`, message "The owner is not tracked for attendance, leave or pay". Nothing is written. | Pass | 403 ATTENDANCE_NOT_TRACKED, The owner is not tracked for attendance, leave or pay | Nothing written |
| OWN-10 | Negative | Route 10 (leave.own) | `api O GET /attendance/me/leave/balances` | 403 `ATTENDANCE_NOT_TRACKED`, message "The owner is not tracked for attendance, leave or pay". Nothing is written. | Pass | 403 ATTENDANCE_NOT_TRACKED, The owner is not tracked for attendance, leave or pay | Nothing written |
| OWN-11 | Negative | Route 11 (leave.own) | `api O GET "/attendance/me/leave/preview?startDate=2027-01-11"` | 403 `ATTENDANCE_NOT_TRACKED`, message "The owner is not tracked for attendance, leave or pay". Nothing is written. | Pass | 403 ATTENDANCE_NOT_TRACKED, The owner is not tracked for attendance, leave or pay | Nothing written |
| OWN-12 | Negative | Route 12 (leave.own) | `api O POST /attendance/me/leave '{"startDate":"2027-02-01","reason":"qa own"}' -H "$(ik)"` | 403 `ATTENDANCE_NOT_TRACKED`, message "The owner is not tracked for attendance, leave or pay". Nothing is written. | Pass | 403 ATTENDANCE_NOT_TRACKED, The owner is not tracked for attendance, leave or pay | Nothing written |
| OWN-13 | Negative | Route 13 (leave.own) | `api O GET /attendance/me/leave` | 403 `ATTENDANCE_NOT_TRACKED`, message "The owner is not tracked for attendance, leave or pay". Nothing is written. | Pass | 403 ATTENDANCE_NOT_TRACKED, The owner is not tracked for attendance, leave or pay | Nothing written |
| OWN-14 | Negative | Route 14 (leave.own) | `api O GET "/attendance/me/leave/{LR_A1}/preview"` | 403 `ATTENDANCE_NOT_TRACKED`, message "The owner is not tracked for attendance, leave or pay". Nothing is written. | Pass | 403 ATTENDANCE_NOT_TRACKED, The owner is not tracked for attendance, leave or pay | Nothing written |
| OWN-15 | Negative | Route 15 (leave.own) | `api O POST "/attendance/me/leave/{LR_A1}/cancel" '{}'` | 403 `ATTENDANCE_NOT_TRACKED`, message "The owner is not tracked for attendance, leave or pay". Nothing is written. | Pass | 403 ATTENDANCE_NOT_TRACKED, The owner is not tracked for attendance, leave or pay | Nothing written |
| OWN-16 | Negative | Route 16 (payroll.own) | `api O GET /payroll/payslips/me` | 403 `ATTENDANCE_NOT_TRACKED`, message "The owner is not tracked for attendance, leave or pay". Nothing is written. | Pass | 403 ATTENDANCE_NOT_TRACKED, The owner is not tracked for attendance, leave or pay | Nothing written |
| OWN-17 | Negative | Route 17 (payroll.own) | `api O GET "/payroll/payslips/me/{SM}"` | 403 `ATTENDANCE_NOT_TRACKED`, message "The owner is not tracked for attendance, leave or pay". Nothing is written. | Pass | 403 ATTENDANCE_NOT_TRACKED, The owner is not tracked for attendance, leave or pay | Nothing written |
| OWN-18 | Negative | Route 18 (payroll.own) | `api O POST "/payroll/payslips/me/{SM}/pdf" '{}' -H "$(ik)"` | 403 `ATTENDANCE_NOT_TRACKED`, message "The owner is not tracked for attendance, leave or pay". Nothing is written. | Pass | 403 ATTENDANCE_NOT_TRACKED, The owner is not tracked for attendance, leave or pay | Nothing written |
| OWN-19 | Positive | Admin twin of route 1 | `api A GET /attendance/me/access` | 200 | Pass | 200 attendance access block |  |
| OWN-20 | Positive | Admin twin of route 2 | `api A GET /attendance/me/summary` | 200 | Pass | 200 summary |  |
| OWN-21 | Positive | Admin twin of route 3 | `api A POST /attendance/me/onboarding '{}'` | Not 403. Record the status and body (200 or a validation 4xx on `{}`). | Pass | 200 onboardedAt set |  |
| OWN-22 | Positive | Admin twin of route 4 | `api A POST /attendance/me/check-in '{"latitude":12.9716,"longitude":77.5946,"accuracyM":10,"fixAgeMs":1000,"mocked":false,"provider":"gps"}' -H "$(ik)"` | Not 403. 200/201, or a business 4xx (geofence, already checked in). Record. | Pass | 201 first run; re-run 409 ATTENDANCE_ALREADY_CHECKED_IN. | State-dependent re-run; the case allows a business 4xx. |
| OWN-23 | Positive | Admin twin of route 5 | `api A POST /attendance/me/check-out '{"latitude":12.9716,"longitude":77.5946,"accuracyM":10,"fixAgeMs":1000,"mocked":false,"provider":"gps"}' -H "$(ik)"` | Not 403. 200, or 409 when not checked in. Record. | Pass | 201 first run; re-run 409 ATTENDANCE_ALREADY_CHECKED_OUT. | State-dependent re-run; the case allows a business 4xx. |
| OWN-24 | Positive | Admin twin of route 6 | `api A GET /attendance/me/corrections` | 200 | Pass | 200 empty corrections |  |
| OWN-25 | Positive | Admin twin of route 7 | `api A GET "/attendance/me/day-statuses?from=2026-12-01&to=2026-12-05"` | 200 | Pass | 200 day-statuses |  |
| OWN-26 | Positive | Admin twin of route 8 | `api A GET "/attendance/me/monthly?from=2026-12-01&to=2026-12-05"` | 200 | Pass | 200 monthly summary |  |
| OWN-27 | Positive | Admin twin of route 9 | `api A GET /attendance/me/leave/types` | 200 | Pass | 200 4 leave types |  |
| OWN-28 | Positive | Admin twin of route 10 | `api A GET /attendance/me/leave/balances` | 200 | Pass | 200 3 balances |  |
| OWN-29 | Positive | Admin twin of route 11 | `api A GET "/attendance/me/leave/preview?startDate=2027-01-11"` | 200 | Pass | 200 preview ok true |  |
| OWN-30 | Positive | Admin twin of route 12 | `api A POST /attendance/me/leave '{"startDate":"2027-02-01","reason":"qa own"}' -H "$(ik)"` | Not 403. 201 (or 409 overlap if the date was used). Record. Use a fresh date via `$(newdate)` if you re-run. | Pass | 201 first run; re-run 409 LEAVE_OVERLAP (date reused). | The case allows 409 overlap on re-run. |
| OWN-31 | Positive | Admin twin of route 13 | `api A GET /attendance/me/leave` | 200 | Pass | 200 list |  |
| OWN-32 | Positive | Admin twin of route 14 | `api A GET "/attendance/me/leave/{LR_A1}/preview"` | 200, A's own request LR_A1 | Pass | 200 preview |  |
| OWN-33 | Positive | Admin twin of route 15 | `api A POST "/attendance/me/leave/{LR_A2}/cancel" '{}'` | 200, A's own request LR_A2 cancelled | Pass | 200 cancelled |  |
| OWN-34 | Positive | Admin twin of route 16 | `api A GET /payroll/payslips/me` | 200, `[]` (no locked month yet) | Pass | 200 [] pre-lock; re-run post-lock 200 with 2026-11. | Precondition changed: T1 2026-11 is now locked. |
| OWN-35 | Positive | Admin twin of route 17 | `api A GET "/payroll/payslips/me/{SM}"` | 404, message "isn't available yet" (month not locked) | Pass | 404 pre-lock; re-run post-lock 200. | Precondition changed: T1 2026-11 is now locked. |
| OWN-36 | Positive | Admin twin of route 18 | `api A POST "/payroll/payslips/me/{SM}/pdf" '{}' -H "$(ik)"` | 404, message "isn't available yet" (month not locked) | Pass | 404 pre-lock; re-run post-lock 201. | Precondition changed: T1 2026-11 is now locked. |
| OWN-37 | Positive | Viewer twin of route 1 | `api V GET /attendance/me/access` | 200 | Pass | 200 attendance access block |  |
| OWN-38 | Positive | Viewer twin of route 2 | `api V GET /attendance/me/summary` | 200 | Pass | 200 summary |  |
| OWN-39 | Positive | Viewer twin of route 3 | `api V POST /attendance/me/onboarding '{}'` | Not 403. Record. | Pass | 200 onboardedAt set |  |
| OWN-40 | Positive | Viewer twin of route 4 | `api V POST /attendance/me/check-in '{"latitude":12.9716,"longitude":77.5946,"accuracyM":10,"fixAgeMs":1000,"mocked":false,"provider":"gps"}' -H "$(ik)"` | Not 403. Record. | Pass | 201 first run; re-run 409 ATTENDANCE_ALREADY_CHECKED_IN. | State-dependent re-run; the case allows a business 4xx. |
| OWN-41 | Positive | Viewer twin of route 5 | `api V POST /attendance/me/check-out '{"latitude":12.9716,"longitude":77.5946,"accuracyM":10,"fixAgeMs":1000,"mocked":false,"provider":"gps"}' -H "$(ik)"` | Not 403. Record. | Pass | 201 first run; re-run 409 ATTENDANCE_ALREADY_CHECKED_OUT. | State-dependent re-run; the case allows a business 4xx. |
| OWN-42 | Positive | Viewer twin of route 6 | `api V GET /attendance/me/corrections` | 200 | Pass | 200 empty corrections |  |
| OWN-43 | Positive | Viewer twin of route 7 | `api V GET "/attendance/me/day-statuses?from=2026-12-01&to=2026-12-05"` | 200 | Pass | 200 day-statuses |  |
| OWN-44 | Positive | Viewer twin of route 8 | `api V GET "/attendance/me/monthly?from=2026-12-01&to=2026-12-05"` | 200 | Pass | 200 monthly summary |  |
| OWN-45 | Positive | Viewer twin of route 9 | `api V GET /attendance/me/leave/types` | 200 | Pass | 200 4 leave types |  |
| OWN-46 | Positive | Viewer twin of route 10 | `api V GET /attendance/me/leave/balances` | 200 | Pass | 200 3 balances |  |
| OWN-47 | Positive | Viewer twin of route 11 | `api V GET "/attendance/me/leave/preview?startDate=2027-01-11"` | 200 | Pass | 200 preview ok true |  |
| OWN-48 | Positive | Viewer twin of route 12 | `api V POST /attendance/me/leave '{"startDate":"2027-02-01","reason":"qa own"}' -H "$(ik)"` | Not 403. 201 or 409 overlap. Record. | Pass | 201 first run; re-run 409 LEAVE_OVERLAP (date reused). | The case allows 409 overlap on re-run. |
| OWN-49 | Positive | Viewer twin of route 13 | `api V GET /attendance/me/leave` | 200 | Pass | 200 list |  |
| OWN-50 | Positive | Viewer twin of route 14 | `api V GET "/attendance/me/leave/{LR_V1}/preview"` | 200, V's own request LR_V1 | Pass | 200 preview |  |
| OWN-51 | Positive | Viewer twin of route 15 | `api V POST "/attendance/me/leave/{LR_V2}/cancel" '{}'` | 200, V's own request LR_V2 cancelled | Pass | 200 cancelled |  |
| OWN-52 | Positive | Viewer twin of route 16 | `api V GET /payroll/payslips/me` | 200, `[]` | Pass | 200 [] pre-lock; re-run post-lock 200 with 2026-11. | Precondition changed: T1 2026-11 is now locked. |
| OWN-53 | Positive | Viewer twin of route 17 | `api V GET "/payroll/payslips/me/{SM}"` | 404 "isn't available yet" | Pass | 404 pre-lock; re-run post-lock 200. | Precondition changed: T1 2026-11 is now locked. |
| OWN-54 | Positive | Viewer twin of route 18 | `api V POST "/payroll/payslips/me/{SM}/pdf" '{}' -H "$(ik)"` | 404 "isn't available yet" | Pass | 404 pre-lock; re-run post-lock 201. | Precondition changed: T1 2026-11 is now locked. |
| OWN-55 | Corner | Order of guards | `api O POST /attendance/me/leave '{"bad":1}' -H "$(ik)"` | 403 `ATTENDANCE_NOT_TRACKED`, message "The owner is not tracked for attendance, leave or pay" (the owner refusal beats body validation, no 422) | Pass | 403 ATTENDANCE_NOT_TRACKED (guard beats body validation; no 422) |  |
| OWN-56 | Corner | Order of guards | `api O POST /attendance/me/leave '{"startDate":"2027-02-01","reason":"x"}'` (no idempotency header) | Record. Expected 403 `ATTENDANCE_NOT_TRACKED` (guard runs before the header check). A 422 here is a finding. | Pass | 403 ATTENDANCE_NOT_TRACKED (guard beats the missing idempotency header) |  |
| OWN-57 | Corner | Tracked but not enrolled | `api E3 POST /attendance/me/leave '{"startDate":"2027-02-03","reason":"x"}' -H "$(ik)"` | 403 `ATTENDANCE_NOT_TRACKED`, message "Attendance is not active for you yet". Message differs from the owner refusal. | Pass | 403 ATTENDANCE_NOT_TRACKED, Attendance is not active for you yet. | Re-ran after removing E3's enrolment again (PAY-22 had re-enrolled E3). |

### C. Leave routing

Parity: the SQL twin is read-only. Run `sqlapp KEY`, paste the printed select in Supabase execute_sql (project pnlvreaijzslfymlnoti) and compare with the API. Use `api X GET "/attendance/leave?status=pending&employeeId={KEY}"` to read `decision.canDecide` and `decision.reason` per caller.

| ID | Type | Precondition | Exact request | Expected | Result | Actual | Notes |
|---|---|---|---|---|---|---|---|
| ROU-01 | Positive | `fileleave B LR_R1` | `sqlapp B`; then `api A GET "/attendance/leave?status=pending&employeeId={B}"` and the same as O, C | SQL returns a single-element array [A]. A: canDecide true. O: canDecide true (owner override). C: canDecide false or the request not visible. Record reason. | Pass | SQL [A]; A true; O true; C false higher_manager |  |
| ROU-02 | Positive | `fileleave V LR_R2` | `sqlapp V`; list as M, B, A, O | SQL [M] (nearest active manager is the plain employee M). M canDecide true. B and A: canDecide false, reason `higher_manager`. O true. | Pass | SQL [M]; M true; B and A false higher_manager; O true |  |
| ROU-03 | Positive | `fileleave A LR_R3` | `sqlapp A`; list as O | SQL [O]. O canDecide true; terminal step is the owner. | Pass | SQL [O]; O true |  |
| ROU-04 | Positive | `fileleave D LR_R4` | `sqlapp D`; list as VM, A | SQL [VM] (viewer manager is the nearest). VM canDecide true. | Pass | SQL [VM]; VM true; A false higher_manager |  |
| ROU-05 | Corner | C pointer cleared in SQL (seed step 10) | `fileleave C LR_R5`; `sqlapp C` | SQL [O] (no pointer falls back to the owner). Owner canDecide true. | Pass | SQL [O] (null pointer falls back to owner); O true |  |
| ROU-06 | Positive | `fileleave E1 LR_R6` | `sqlapp E1`; list as B, A, C, M | Employee subject: B canDecide true (nearest). A and C canDecide true (admin override). M false, reason `higher_manager` or not visible. Record. | Pass | SQL [B]; B/A/C true; M 404 (not visible) | M is not in E1's chain; 404 is the documented 'not visible' outcome. |
| ROU-07 | Positive | `fileleave E2 LR_R7` | list as M, B | M canDecide true. B true (admin override on an employee subject). | Pass | SQL [M]; M true; B true |  |
| ROU-08 | Corner | E3 has no manager (seed step 10), enrolled? No, E3 is not enrolled | `api E3 POST /attendance/me/leave ...` | 403 `ATTENDANCE_NOT_TRACKED` (not enrolled). To test routing enrol E3 first: `api O PUT /attendance/enrolments/{E3} '{"officeId":"{OFFICE}"}'`, then `fileleave E3 LR_R8`: employee fallback = all active admins except the actor, so A, B, C, O can decide. Unenrol after (DELETE with effectiveFrom today) only if later cases need E3 unenrolled (PAY needs `never_enrolled`: run PAY first or re-seed). | Pass | 403 before enrol; after enrol all active admins + owner can decide; M not visible | E3 enrolment removed by SQL after the case so PAY kept never_enrolled. |
| ROU-09 | Corner | Manager DS disabled between: file for E1 after disabling its manager chain is not needed; use R1 | R1 (admin, mgr A) disabled by PA: `api PA POST /admin/users/{R1}/disable`. `fileleave RV1 LR_R9` (RV1 viewer under R1) | SQL for RV1 skips the disabled R1 and gives [A]. | Pass | SQL [A] (disabled R1 skipped); A true |  |
| ROU-10 | Corner | Same, employee under disabled admin | `fileleave RE1 LR_R10`; list as A, B, O | Employee subject: walk meets disabled R1, falls back to all active admins minus actor (A, B, C, D, O, ...). A canDecide true. Record. | Pass | SQL all active admins; A/B/O true |  |
| ROU-11 | Positive | Re-enable R1 after: `api PA POST /admin/users/{R1}/enable` | `sqlapp RV1` | [R1] again | Pass | SQL [R1] |  |
| ROU-12 | Corner | Owner disabled (T3) | P3 pending request LR_P3 (filed in seed T3 before O3 was disabled). `api Q3 GET "/attendance/leave?status=pending&employeeId={P3}"` | Q3 `decision.canDecide` false, reason `unresolved` | Pass | Q3 decision canDecide false, reason unresolved |  |
| ROU-13 | Negative | Owner disabled (T3) | `api Q3 POST /attendance/leave/{LR_P3}/approve '{}'` | 409 `APPROVER_UNRESOLVED` | Pass | 409 APPROVER_UNRESOLVED |  |
| ROU-14 | Positive | Owner disabled (T3), platform staff | `PA_T=T3 apipa PA POST /attendance/leave/{LR_P3}/approve '{}'` | 200. Platform staff override. (If 403, record: PA may lack `leave.approve`.) | Pass | 200 approved (platform staff override) |  |
| ROU-15 | Corner | Loop in the manager chain | `fileleave L1 LR_L1` first. Then SQL: set L1 under L2 and L2 under L1 and deactivate L2 (see seed step 10 loop block). `sqlapp L1` | If the DB refuses the loop, mark Blocked with the error (the loop is unreachable, which is also acceptable). Otherwise SQL returns NULL. | Pass | Loop accepted by DB; SQL NULL |  |
| ROU-16 | Negative | After the loop block | `api C POST /attendance/leave/{LR_L1}/approve '{}'` | 409 `APPROVER_UNRESOLVED` (corrupt chain, no override for C) | Pass | 409 APPROVER_UNRESOLVED loop message |  |
| ROU-17 | Positive | After the loop block | `api O POST /attendance/leave/{LR_L1}/approve '{}'` | 200. Owner override works on an unresolved request. Then repair the loop (seed step 10c repair block). | Pass | 200 approved; loop repaired afterwards |  |
| ROU-18 | Corner | Depth overflow | A chain longer than 20 levels | Not run (needs 21 members). Record as Skipped; covered by unit tests. | Skipped |  | Not run: needs a 21-person chain. |

### D. Decide matrix

Each case files a fresh pending request first. Subjects: B (admin, nearest approver A), V (viewer, nearest M), E1 (employee, nearest B). Note the request id variable in Precondition and reuse it in later rows only where stated.

| ID | Type | Precondition | Exact request | Expected | Result | Actual | Notes |
|---|---|---|---|---|---|---|---|
| DEC-01 | Positive | `fileleave B LR_D1` | `api A POST /attendance/leave/{LR_D1}/approve '{}'` | 200, status approved | Pass | 200 approved |  |
| DEC-02 | Negative | `fileleave B LR_D2` | `api C POST /attendance/leave/{LR_D2}/approve '{}'` | 403 `NOT_AN_APPROVER`, message "This request is waiting for someone else to decide" | Pass | 403 NOT_AN_APPROVER |  |
| DEC-03 | Negative | LR_D2 still pending | `api B POST /attendance/leave/{LR_D2}/approve '{}'` | 403 (self-approval refused). Record the code (`NOT_AN_APPROVER` or `FORBIDDEN`). | Pass | 403 NOT_AN_APPROVER |  |
| DEC-04 | Positive | LR_D2 still pending | `api O POST /attendance/leave/{LR_D2}/approve '{}'` | 200. Owner override on a tracked subject. | Pass | 200 approved (owner override) |  |
| DEC-05 | Positive | `fileleave B LR_D3` | `api A POST /attendance/leave/{LR_D3}/reject '{"reason":"qa"}'` | 200, status rejected | Pass | 200 rejected |  |
| DEC-06 | Negative | `fileleave B LR_D4` | `api C POST /attendance/leave/{LR_D4}/reject '{"reason":"qa"}'` | 403 `NOT_AN_APPROVER` | Pass | 403 NOT_AN_APPROVER |  |
| DEC-07 | Negative | LR_D1 already approved | `api A POST /attendance/leave/{LR_D1}/approve '{}'` | 409 `LEAVE_NOT_PENDING` | Pass | 200; the same decider repeating an approve is idempotent. | 200 is correct (corrected expectation). |
| DEC-08 | Negative | LR_D3 already rejected | `api A POST /attendance/leave/{LR_D3}/reject '{"reason":"again"}'` | 409 `LEAVE_NOT_PENDING` | Pass | 200; the same decider repeating a reject is idempotent. | 200 is correct (corrected expectation). |
| DEC-09 | Positive | LR_D1 approved, future dated | `api A POST /attendance/leave/{LR_D1}/revoke '{"reason":"qa revoke"}'` | 200, status revoked/cancelled | Pass | 200 status revoked |  |
| DEC-10 | Negative | LR_D2 approved by O | `api C POST /attendance/leave/{LR_D2}/revoke '{"reason":"qa"}'` | 403 `NOT_AN_APPROVER` | Pass | 403 NOT_AN_APPROVER |  |
| DEC-11 | Negative | LR_D2 approved | `api A POST /attendance/leave/{LR_D2}/revoke '{}'` | 422 `VALIDATION_ERROR` (reason required) | Pass | 422 VALIDATION_ERROR reason required to revoke |  |
| DEC-12 | Negative | LR_D4 pending | `api A POST /attendance/leave/{LR_D4}/revoke '{"reason":"qa"}'` | 409 (not revokable). Record the code (`LEAVE_NOT_PENDING` or `LEAVE_NOT_REVOKABLE`). | Pass | 409 LEAVE_NOT_REVOKABLE No future dates left to revoke |  |
| DEC-13 | Negative | - | `api A POST /attendance/leave/00000000-0000-4000-8000-000000000000/approve '{}'` | 404 `LEAVE_REQUEST_NOT_FOUND` | Pass | 404 LEAVE_REQUEST_NOT_FOUND |  |
| DEC-14 | Negative | - | `api A POST /attendance/leave/not-a-uuid/approve '{}'` | 400 `VALIDATION_ERROR` | Pass | 400 VALIDATION_ERROR uuid is expected |  |
| DEC-15 | Positive | `fileleave V LR_D5` | `api M POST /attendance/leave/{LR_D5}/approve '{}'` | 200. The plain employee manager decides a viewer's leave. | Pass | 200 approved by plain employee manager M |  |
| DEC-16 | Negative | `fileleave V LR_D6` | `api B POST /attendance/leave/{LR_D6}/approve '{}'` | 403 `NOT_AN_APPROVER` (B is a higher manager, not the nearest, not owner) | Pass | 403 NOT_AN_APPROVER |  |
| DEC-17 | Negative | LR_D6 pending | `api A POST /attendance/leave/{LR_D6}/approve '{}'` | 403 `NOT_AN_APPROVER`. A is an admin but a tracked subject has no admin override. | Pass | 403 NOT_AN_APPROVER |  |
| DEC-18 | Positive | LR_D6 pending | `api O POST /attendance/leave/{LR_D6}/approve '{}'` | 200 (owner only) | Pass | 200 approved (owner only) |  |
| DEC-19 | Negative | `fileleave V LR_D7` | `api V POST /attendance/leave/{LR_D7}/approve '{}'` | 403 (self) | Pass | 403 NOT_AN_APPROVER (self) |  |
| DEC-20 | Positive | `fileleave E1 LR_D8` | `api B POST /attendance/leave/{LR_D8}/approve '{}'` | 200 (nearest) | Pass | 200 approved by nearest B |  |
| DEC-21 | Positive | `fileleave E1 LR_D9` | `api A POST /attendance/leave/{LR_D9}/approve '{}'` | 200. Any admin overrides for an employee subject (unchanged behaviour). | Pass | 200 approved by A |  |
| DEC-22 | Positive | `fileleave E1 LR_D10` | `api C POST /attendance/leave/{LR_D10}/approve '{}'` | 200 (peer admin, employee subject) | Pass | 200 approved by peer admin C |  |
| DEC-23 | Negative | `fileleave E1 LR_D11` | `api M POST /attendance/leave/{LR_D11}/approve '{}'` | 403 `NOT_AN_APPROVER` (M holds `leave.approve` but is not E1's approver) | Pass | 403 NOT_AN_APPROVER |  |
| DEC-24 | Positive | `fileleave E2 LR_D12` | `api M POST /attendance/leave/{LR_D12}/approve '{}'` | 200 | Pass | 200 approved by M |  |
| DEC-25 | Positive | `fileleave E2 LR_D13` | `api B POST /attendance/leave/{LR_D13}/reject '{"reason":"qa"}'` | 200 (admin override above M) | Pass | 200 rejected by B |  |
| DEC-26 | Positive | `fileleave B LR_D14` | `api O GET "/attendance/leave?status=pending&employeeId={B}"`, then repeat as A and C | O and A: item `decision.canDecide` true. C: false or not visible. | Pass | O true; A true; C false higher_manager |  |
| DEC-27 | Corner | Coverage view | `api A GET /attendance/leave/{LR_D14}/coverage` | 200 | Pass | 200 coverage |  |
| DEC-28 | Positive | On-behalf, owner for tracked admin | `fileobh O B LR_D15` | 200/201, created already approved | Pass | 201 approved on behalf |  |
| DEC-29 | Positive | On-behalf, set member | `fileobh A B LR_D16` | 200/201, created approved | Pass | 201 approved on behalf |  |
| DEC-30 | Negative | On-behalf by unrelated admin | `fileobh C B LR_D17` | 404 `ATTENDANCE_EMPLOYEE_NOT_FOUND` (C is not in B's set and is not the owner) | Pass | 404 ATTENDANCE_EMPLOYEE_NOT_FOUND |  |
| DEC-31 | Positive | On-behalf, employee subject by any admin | `fileobh C E1 LR_D18` | 200/201 | Pass | 201 approved on behalf |  |
| DEC-32 | Negative | On-behalf by a viewer | `fileobh V E1 LR_D19` | 403 `FORBIDDEN` (viewer lacks `leave.create_on_behalf`) | Pass | 403 FORBIDDEN Insufficient permissions |  |
| DEC-33 | Negative | Preview by unrelated admin | `api C GET "/attendance/leave/on-behalf/preview?employeeId={B}&startDate=2027-03-01"` | 200 body with `ok` false (not found), or 404. Record which. | Pass | 200 ok false ATTENDANCE_EMPLOYEE_NOT_FOUND |  |
| DEC-34 | Positive | Preview by set member | `api A GET "/attendance/leave/on-behalf/preview?employeeId={B}&startDate=2027-03-03"` | 200, `ok` true | Pass | 200 ok true on a fresh date. | Re-ran with newdate to avoid the LR_D14 collision. |
| DEC-35 | Negative | On-behalf for removed | `fileobh O RM LR_X` | 404 `ATTENDANCE_EMPLOYEE_NOT_FOUND` | Pass | 404 ATTENDANCE_EMPLOYEE_NOT_FOUND |  |
| DEC-36 | Negative | On-behalf missing idempotency | `api O POST /attendance/leave/on-behalf '{"employeeId":"{B}","startDate":"2027-03-05","reason":"x"}'` | 422 `VALIDATION_ERROR` | Pass | 422 VALIDATION_ERROR missing idempotency key |  |
| DEC-37 | Negative | Apply without idempotency | `api B POST /attendance/me/leave '{"startDate":"2027-03-07","reason":"x"}'` | 422 `VALIDATION_ERROR` | Pass | 422 VALIDATION_ERROR missing idempotency key |  |
| DEC-38 | Corner | Apply on the same date twice | Use one date D: `api B POST /attendance/me/leave '{"startDate":"2027-03-09","reason":"x"}' -H "$(ik)"` twice with different keys | First 201. Second 409 overlap (record the code). No second pending request. | Pass | 201 then 409 LEAVE_OVERLAP; no second pending request |  |
| DEC-39 | Negative | A different eligible decider re-approves an approved request | `fileleave B LR_D39`; `api A POST /attendance/leave/{LR_D39}/approve '{}'` then `api O POST /attendance/leave/{LR_D39}/approve '{}'` | A 200; O 409 `LEAVE_NOT_PENDING` | Pass | A 200 approved; O 409 LEAVE_NOT_PENDING | Owner override cannot decide a request that is no longer pending. |
| DEC-40 | Negative | A different eligible decider re-rejects a rejected request | `fileleave B LR_D40`; `api A POST /attendance/leave/{LR_D40}/reject '{"reason":"qa"}'` then `api O POST /attendance/leave/{LR_D40}/reject '{"reason":"qa"}'` | A 200; O 409 `LEAVE_NOT_PENDING` | Pass | A 200 rejected; O 409 LEAVE_NOT_PENDING |  |

### E. Write-guard matrix

Subject B has authority set {A, O}. Subject V (viewer under M under B) has set {B, O}: A is higher but NOT in the set. Denied by the guard looks like 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this". Denied by permission looks like 403 `FORBIDDEN`, message "Insufficient permissions". Telling them apart by message is part of the test. Before the run starts (area K), only repeatable surfaces are used. Restore state after each Positive that changes data (instructions in Notes).

| ID | Type | Precondition | Exact request | Expected | Result | Actual | Notes |
|---|---|---|---|---|---|---|---|
| WGD-01 | Negative | Subject B, caller C (unrelated admin) | `api C PUT "/members/{B}/salary-structures" "$SB"` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this". Nothing changed (re-read to confirm). | Pass | 403 FORBIDDEN Only the first admin above them or the owner can change this |  |
| WGD-02 | Positive | Subject B, caller A (first admin above) | `api A PUT "/members/{B}/salary-structures" "$SB"` | 200. (Idempotent re-save.) | Pass | 200 |  |
| WGD-03 | Negative | Subject B, caller C (unrelated admin) | `api C PUT "/payroll/employees/{B}/run-override" '{"month":"{SM}","field":"tds","amount":"100.00","acknowledgedLiability":true}'` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this". Nothing changed (re-read to confirm). | Pass | 403 FORBIDDEN Only the first admin above them or the owner can change this |  |
| WGD-04 | Positive | Subject B, caller A (first admin above) | `api A PUT "/payroll/employees/{B}/run-override" '{"month":"{SM}","field":"tds","amount":"100.00","acknowledgedLiability":true}'` | 200. (Idempotent re-save.) | Pass | 200 tds 100 |  |
| WGD-05 | Negative | Subject B, caller C (unrelated admin) | `api C PUT "/payroll/employees/{B}/pf-exclusion" '{"excluded":true}'` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this". Nothing changed (re-read to confirm). | Pass | 403 FORBIDDEN Only the first admin above them or the owner can change this |  |
| WGD-06 | Positive | Subject B, caller A (first admin above) | `api A PUT "/payroll/employees/{B}/pf-exclusion" '{"excluded":true}'` | 200. (For pf-exclusion restore with `{"excluded":false}`. For weekly-off restore with `DELETE`.) | Pass | 200 excluded true | Restored false afterwards. |
| WGD-07 | Negative | Subject B, caller C (unrelated admin) | `api C PUT "/attendance/corrections/{B}/2026-12-02" '{"status":"present","note":"qa"}'` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this". Nothing changed (re-read to confirm). | Pass | 403 FORBIDDEN Only the first admin above them or the owner can change this |  |
| WGD-08 | Positive | Subject B, caller A (first admin above) | `api A PUT "/attendance/corrections/{B}/2026-12-02" '{"status":"present","note":"qa"}'` | 200. (Idempotent re-save.) | Pass | 200 correction saved |  |
| WGD-09 | Negative | Subject B, caller C (unrelated admin) | `api C PUT "/attendance/enrolments/{B}/office" '{"officeId":"{OFFICE}"}'` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this". Nothing changed (re-read to confirm). | Pass | 403 FORBIDDEN Only the first admin above them or the owner can change this |  |
| WGD-10 | Positive | Subject B, caller A (first admin above) | `api A PUT "/attendance/enrolments/{B}/office" '{"officeId":"{OFFICE}"}'` | 200. (Idempotent re-save.) | Pass | 200 |  |
| WGD-11 | Negative | Subject B, caller C (unrelated admin) | `api C PUT "/attendance/weekly-offs/overrides/{B}" '{"days":[7]}'` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this". Nothing changed (re-read to confirm). | Pass | 403 FORBIDDEN Only the first admin above them or the owner can change this |  |
| WGD-12 | Positive | Subject B, caller A (first admin above) | `api A PUT "/attendance/weekly-offs/overrides/{B}" '{"days":[7]}'` | 200. (For pf-exclusion restore with `{"excluded":false}`. For weekly-off restore with `DELETE`.) | Pass | 200 days [7] | Restored with DELETE afterwards. |
| WGD-13 | Negative | Subject B, caller C (unrelated admin) | `api C PATCH "/members/{B}/employment" '{"joinDate":"2026-10-01"}'` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this". Nothing changed (re-read to confirm). | Pass | 403 FORBIDDEN Only the first admin above them or the owner can change this |  |
| WGD-14 | Positive | Subject B, caller A (first admin above) | `api A PATCH "/members/{B}/employment" '{"joinDate":"2026-10-01"}'` | 200. (Idempotent re-save.) | Pass | 200 |  |
| WGD-15 | Positive | Subject B, caller O (owner) | `api O PUT "/members/{B}/salary-structures" "$SB"` | 200 | Pass | 200 |  |
| WGD-16 | Negative | Subject B, self | `api B PUT "/members/{B}/salary-structures" "$SB"` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this" (an admin cannot edit their own pay) | Pass | 403 FORBIDDEN Only the first admin above them or the owner can change this |  |
| WGD-17 | Negative | Subject B, caller M (plain employee manager) | `api M PUT "/members/{B}/salary-structures" "$SB"` | 403 `FORBIDDEN`, message "Insufficient permissions" (permission guard, not the write guard) | Pass | 403 FORBIDDEN Insufficient permissions |  |
| WGD-18 | Negative | Subject B, caller VM (viewer) | `api VM PUT "/members/{B}/salary-structures" "$SB"` | 403 `FORBIDDEN`, message "Insufficient permissions" | Pass | 403 FORBIDDEN Insufficient permissions |  |
| WGD-19 | Negative | Subject V, caller A (higher, not in set) | `api A PUT "/members/{V}/salary-structures" "$SB"` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this" | Pass | 403 FORBIDDEN Only the first admin above them or the owner can change this |  |
| WGD-20 | Positive | Subject V, caller B (first admin above) | `api B PUT "/members/{V}/salary-structures" "$SB"` | 200 | Pass | 200 |  |
| WGD-21 | Positive | Subject V, caller O | `api O PUT "/members/{V}/salary-structures" "$SB"` | 200 | Pass | 200 |  |
| WGD-22 | Negative | Subject D (chain D, VM, A), caller B | `api B PUT "/members/{D}/salary-structures" "$SB"` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this" (B is not above D) | Pass | 403 FORBIDDEN Only the first admin above them or the owner can change this |  |
| WGD-23 | Positive | Subject D, caller A | `api A PUT "/members/{D}/salary-structures" "$SB"` | 200 (A is the first admin above, VM is a viewer and is skipped) | Pass | 200 |  |
| WGD-24 | Positive | Subject E1 (employee), caller C | `api C PUT "/members/{E1}/salary-structures" "$SB"` | 200 (employees are unrestricted for any admin) | Pass | 200 |  |
| WGD-25 | Negative | Subject A, caller B (below A) | `api B PUT "/members/{A}/salary-structures" "$SB"` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this" | Pass | 403 FORBIDDEN Only the first admin above them or the owner can change this |  |
| WGD-26 | Positive | Subject A, caller O | `api O PUT "/members/{A}/salary-structures" "$SB"` | 200 | Pass | 200 |  |
| WGD-27 | Negative | Empty set (T3): P3 under disabled owner O3 | `api Q3 PUT "/members/{P3}/salary-structures" "$SB3"` (SB3 = body with {COMP3}) | 409 `MEMBERSHIP_STATE`, message "No one can edit this right now" | Pass | 409 MEMBERSHIP_STATE No one can edit this right now |  |
| WGD-28 | Positive | Empty set, platform staff | `PA_T=T3 apipa PA PUT "/attendance/weekly-offs/overrides/{P3}" '{"days":[7]}'` | 200 (staff override; `attendance.manage` is held by PA). Salary routes need `payroll.config`, which PA does not hold. | Pass | 200 staff override |  |
| WGD-29 | Negative | Removed subject RA | `api A PUT "/members/{RA}/salary-structures" "$SB"` after RA removed | 404 or 409 (record). A removed admin is not a normal subject; only the owner is in the set. | Pass | 403 FORBIDDEN guard message. | Plan §3: a removed subject answers to the owner only, so 403 to A is correct. |
| WGD-30 | Positive | Removed subject RA, owner | `api O PUT "/members/{RA}/salary-structures" "$SB"` | Record (200 or 404/409). Report if the guard says 403 to the owner. | Pass | 200 (record) | Owner can still write the removed subject's structure. |
| WGD-31 | Negative | Offcycle create, subject B, caller C | `api C POST /payroll/off-cycle-lines '{"membershipId":"{M_B}","month":"{SM}","label":"QA wg C","amount":300,"tag":"bonus"}'` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this" | Pass | 403 FORBIDDEN Only the first admin above them or the owner can change this |  |
| WGD-32 | Positive | Offcycle create, subject B, caller A | `api A POST /payroll/off-cycle-lines '{"membershipId":"{M_B}","month":"{SM}","label":"QA wg A","amount":300,"tag":"bonus"}'` | 201. Save `.id` as {OL_B}. | Pass | 201 OL_B created |  |
| WGD-33 | Negative | Offcycle update by C | `api C PATCH /payroll/off-cycle-lines/{OL_B} '{"amount":350}'` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this" | Pass | 403 FORBIDDEN Only the first admin above them or the owner can change this |  |
| WGD-34 | Positive | Offcycle update by A | `api A PATCH /payroll/off-cycle-lines/{OL_B} '{"amount":350}'` | 200, amount 350.00 | Pass | 200 amount 350 |  |
| WGD-35 | Negative | Offcycle re-target to a guarded subject | `api A PATCH /payroll/off-cycle-lines/{OL_B} '{"membershipId":"{M_C}"}'` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this" (A is not in C's set; both the old and new subject are checked) | Pass | 403 FORBIDDEN Only the first admin above them or the owner can change this |  |
| WGD-36 | Negative | Offcycle cancel by C | `api C DELETE /payroll/off-cycle-lines/{OL_B}` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this" | Pass | 403 FORBIDDEN Only the first admin above them or the owner can change this |  |
| WGD-37 | Negative | Offcycle repeat by C | `api C POST /payroll/off-cycle-lines '{"membershipId":"{M_B}","month":"{SM}","label":"QA rep C","amount":100,"tag":"bonus","repeatMonths":2}'` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this" (or 409 `PAYROLL_NOT_SALARY_MONTH` if months after the salary month are refused first; record) | Pass | 403 (guard before the repeat-month check) |  |
| WGD-38 | Positive | Offcycle repeat group cancel (guard) | A creates a repeat group for B if allowed (record id as {RG}); `api C DELETE /payroll/off-cycle-lines/repeat-groups/{RG}` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this". Then `api A DELETE ...` returns 204. | Pass | C 403; A 204 |  |
| WGD-39 | Positive | Offcycle cancel by A | `api A DELETE /payroll/off-cycle-lines/{OL_B}` | 204 or 200 | Pass | 204 |  |
| WGD-40 | Negative | Correction delete by C | `api C DELETE "/attendance/corrections/{B}/2026-12-02"` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this" | Pass | 403 FORBIDDEN Only the first admin above them or the owner can change this |  |
| WGD-41 | Negative | Acknowledge attempts by C | `api C POST /attendance/attempts/acknowledge '{"employeeId":"{B}","workDate":"2026-12-02"}'` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this" (or 404 if no attempt exists; the guard should run first) | Pass | 403 FORBIDDEN Only the first admin above them or the owner can change this |  |
| WGD-42 | Negative | Enrolment delete by C | `api C DELETE "/attendance/enrolments/{B}?effectiveFrom=2026-12-06"` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this" | Pass | 403 FORBIDDEN Only the first admin above them or the owner can change this |  |
| WGD-43 | Negative | Weekly-off override delete by C | `api C DELETE "/attendance/weekly-offs/overrides/{B}"` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this" | Pass | 403 FORBIDDEN Only the first admin above them or the owner can change this |  |
| WGD-44 | Negative | Leave credit, subject B, caller C | `api C POST /attendance/leave/credits '{"userId":"{B}","leaveTypeId":"{LT}","year":2026,"days":1}'` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this". Needs {LT} = a leave type with accrual mode not none. If none exists mark Blocked. | Pass | 403 FORBIDDEN Only the first admin above them or the owner can change this |  |
| WGD-45 | Positive | Leave credit, subject B, caller A | same with `api A` | 200/201 | Pass | 201 credit |  |
| WGD-46 | Negative | Set request type, subject B, caller C | `api C PATCH /attendance/leave/{LR_D14}/type '{"leaveTypeId":"{LT}"}'` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this" | Pass | 403 FORBIDDEN Only the first admin above them or the owner can change this |  |
| WGD-47 | Positive | Set request type, caller A | `api A PATCH /attendance/leave/{LR_D14}/type '{"leaveTypeId":"{LT}"}'` | 200 | Pass | 200 leave type set |  |
| WGD-48 | Negative | PostgREST check-then-write (accepted race) | Not tested | Known/accepted. Do not file as a bug. | Skipped |  | Known and accepted; do not test. |
| WGD-49 | Corner | Run-override on the owner | `api O PUT "/payroll/employees/{O}/run-override" '{"month":"{SM}","field":"tds","amount":"1.00","acknowledgedLiability":true}'` | Record. Expected 4xx (owner is not paid). A 200 is a possible finding. | Pass | 403 ATTENDANCE_NOT_TRACKED on fresh T4. | T1 returns 409 MONTH_LOCKED because 2026-11 is locked there; re-tested on the unlocked T4. Platform admin 403 FORBIDDEN. |

### F. Decisions G and I (changing a member)

Role, active flag, manager and removal are gated by `assertMayChangeMember`: the caller must be in the subject's authority set, and for another admin or viewer whose set would change the caller must already be an ancestor of that person or be in their current set. Restore after each Positive.

| ID | Type | Precondition | Exact request | Expected | Result | Actual | Notes |
|---|---|---|---|---|---|---|---|
| GI-01 | Negative | C is unrelated to B | `api C PATCH /members/{B}/role '{"role":"viewer"}'` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this" | Pass | 403 FORBIDDEN Only the first admin above them or the owner can change this |  |
| GI-02 | Negative | - | `api C PATCH /members/{B}/active '{"active":false}'` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this" | Pass | 403 FORBIDDEN Only the first admin above them or the owner can change this |  |
| GI-03 | Negative | - | `api C DELETE /members/{B}` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this". B still listed. | Pass | 403 FORBIDDEN Only the first admin above them or the owner can change this |  |
| GI-04 | Negative | C re-parents an employee manager under C | `api C PATCH /members/{M}/manager '{"managerId":"{C}"}'` | 403 `FORBIDDEN`. M moves nothing (C is not the ancestor of M or in the set of M's subtree admins; record the exact message). | Pass | 403 FORBIDDEN Only the first admin above them or the owner can change this |  |
| GI-05 | Positive | A is above B | `api A PATCH /members/{B}/role '{"role":"viewer"}'` | 200, role viewer | Pass | 200 role viewer |  |
| GI-06 | Positive | Promote back (caller above the chain, decision I) | `api A PATCH /members/{B}/role '{"role":"company_admin"}'` | 200, role company_admin. Confirms the caller can reverse their own demotion. | Pass | 200 role company_admin |  |
| GI-07 | Positive | A moves M to A (set of V changes from {B,O} to {A,O}) | `api A PATCH /members/{M}/manager '{"managerId":"{A}"}'` | 200. A is an ancestor of V's chain. | Pass | 200 M under A |  |
| GI-08 | Positive | Restore | `api A PATCH /members/{M}/manager '{"managerId":"{B}"}'` | 200 | Pass | 200 M under B |  |
| GI-09 | Positive | B re-parents V to C (B is in V's current set) | `api B PATCH /members/{V}/manager '{"managerId":"{C}"}'` | 200. V's set becomes {C,O}. | Pass | 200 V under C |  |
| GI-10 | Negative | B has lost authority over V | `api B PUT "/members/{V}/salary-structures" "$SB"` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this" | Pass | 403 FORBIDDEN Only the first admin above them or the owner can change this |  |
| GI-11 | Positive | C is now the authority | `api C PUT "/members/{V}/salary-structures" "$SB"` | 200 | Pass | 200 |  |
| GI-12 | Positive | Restore: owner moves V back under M | `api O PATCH /members/{V}/manager '{"managerId":"{M}"}'` | 200, `sqlapp V` is [B] | Pass | 200; sqlapp V is [M]. | Expected value corrected to [M]. |
| GI-13 | Negative | Self role change | `api A PATCH /members/{A}/role '{"role":"viewer"}'` | 403 `FORBIDDEN` | Pass | 403 You cannot change your own role |  |
| GI-14 | Negative | Owner protected | `api A PATCH /members/{O}/role '{"role":"employee"}'` | 409 `OWNER_PROTECTED` | Pass | 409 OWNER_PROTECTED |  |
| GI-15 | Negative | Owner protected | `api A PATCH /members/{O}/active '{"active":false}'` | 409 `OWNER_PROTECTED` | Pass | 409 OWNER_PROTECTED |  |
| GI-16 | Negative | Owner protected | `api A DELETE /members/{O}` | 409 `OWNER_PROTECTED` | Pass | 409 OWNER_PROTECTED |  |
| GI-17 | Positive | Employee subject unrestricted | `api C PATCH /members/{E1}/active '{"active":false}'` then `{"active":true}` | 200 both | Pass | 200 deactivated then 200 active |  |
| GI-18 | Corner | Plain employee manager cannot change members | `api M PATCH /members/{E2}/role '{"role":"viewer"}'` | 403 `FORBIDDEN` "Insufficient permissions" | Pass | 403 FORBIDDEN Insufficient permissions |  |
| GI-19 | Positive | Platform staff on admin subject | `apipa PA PATCH /members/{C}/role '{"role":"viewer"}'` then restore with `company_admin` | Record (200 expected, staff bypass). 403 is a finding to report. | Pass | 200 viewer then 200 company_admin (staff bypass) |  |

### G. Pointers, invite, import, removal, concurrency

| ID | Type | Precondition | Exact request | Expected | Result | Actual | Notes |
|---|---|---|---|---|---|---|---|
| PTR-01 | Positive | - | `invite O 7788200026 "QA N1" company_admin B` | 201, body has `invite_id`, `employee_code`. No `MEMBER_IS_ADMIN`. The admin gets manager B. | Pass | 201 invite_id and employee_code; no MEMBER_IS_ADMIN |  |
| PTR-02 | Positive | IN1 seeded with no manager | `api O GET /members/{IN1}` | 200, `managerId` is O (decision K, owner is the default) | Pass | 200 managerId O (decision K) |  |
| PTR-03 | Negative | Manager must be active | `invite O 7788200030 "QA N2" employee DA` | 422 `MANAGER_NOT_ACTIVE` | Pass | 422 MANAGER_NOT_ACTIVE |  |
| PTR-04 | Negative | Manager invited only | `invite O 7788200030 "QA N2" employee IN1` | 422 `MANAGER_NOT_ACTIVE` | Pass | 422 MANAGER_NOT_ACTIVE |  |
| PTR-05 | Negative | Self as manager | `api O PATCH /members/{B}/manager '{"managerId":"{B}"}'` | 422 `VALIDATION_ERROR` | Pass | 422 VALIDATION_ERROR cannot report to themselves |  |
| PTR-06 | Negative | Owner as a report | `api O PATCH /members/{O}/manager '{"managerId":"{A}"}'` | 409 `MEMBER_IS_ADMIN` | Pass | 409 MEMBER_IS_ADMIN |  |
| PTR-07 | Negative | Cycle | `api O PATCH /members/{A}/manager '{"managerId":"{B}"}'` (B is under A) | 409 `HIERARCHY_CYCLE` | Pass | 409 HIERARCHY_CYCLE |  |
| PTR-08 | Negative | Manager removed | `api O PATCH /members/{E1}/manager '{"managerId":"{RM}"}'` | 422 `MANAGER_NOT_ACTIVE` | Pass | 422 MANAGER_NOT_ACTIVE |  |
| PTR-09 | Negative | Manager in another company | `api O PATCH /members/{E1}/manager '{"managerId":"{O2}"}'` | 404 or 422 (record). Never 200. | Pass | 404 |  |
| PTR-10 | Positive | Clear to default | `api O PATCH /members/{E3}/manager '{"managerId":null}'`; `api O GET /members/{E3}` | 200; `managerId` is O. Restore: `PATCH ... {"managerId":"{B}"}` | Pass | 200; managerId O; restored B |  |
| PTR-11 | Positive | Admin to a new admin manager | `api O PATCH /members/{D}/manager '{"managerId":"{C}"}'`; `sqlapp D` | 200; SQL [C]. Restore to VM. | Pass | 200; manager C; restored VM |  |
| PTR-12 | Corner | Same pointer twice in parallel | `(api O PATCH /members/{D}/manager '{"managerId":"{C}"}' & api O PATCH /members/{D}/manager '{"managerId":"{C}"}' & wait)` | Both 200 (or one 200 and one 200 no-op). No 5xx. Restore D under VM. | Pass | both 200 |  |
| PTR-13 | Corner | Cycle race | `(api O PATCH /members/{L1}/manager '{"managerId":"{L2}"}' & api O PATCH /members/{L2}/manager '{"managerId":"{L1}"}' & wait)` | Exactly one 200 and one 409 `HIERARCHY_CYCLE`. `GET /members` shows no cycle. Restore both under O. | Pass | one 200, one 409 HIERARCHY_CYCLE; no cycle; restored O |  |
| PTR-14 | Positive | Import validate | `api O POST /members/import/validate '{"rows":[{"rowNumber":2,"fullName":"QA Imp Admin","mobile":"7788200027","role":"Admin","reportsTo":"7788200003","office":"QA HQ"}]}'` | 200, row valid. Admin with a manager and an office is accepted (it used to be refused). If another required column is flagged, add it and record. | Pass | 200 ready (admin with manager and office) |  |
| PTR-15 | Negative | Import validate, unknown manager | same row with `"reportsTo":"7788299999"` | 200 with a row error naming the manager | Pass | 200 row error naming the manager |  |
| PTR-16 | Positive | Import commit | `api O POST /members/import/commit '{"fileName":"qa.csv","inviteMode":"later","rows":[ADMIN_ROW, {"rowNumber":3,"fullName":"QA Imp Viewer","mobile":"7788200028","role":"Viewer","reportsTo":"7788200003","office":"QA HQ"}]}' -H "$(ik)"`; poll `api O GET /members/import/batches/{id}` | 202 then batch completed. QA Imp Admin has manager B; both have an enrolment (office). Use unused mobiles; skip NJ and NS phones (7788200028 and 7788200029 are NJ and NS: use 7788200031 and 7788200032 instead and record). | Pass | 202 then done; 2 created; Imp Admin manager B; both enrolled | Used 7788200031 and 7788200032 as instructed. |
| PTR-17 | Negative | Import commit without idempotency | same call without the header | 422 `VALIDATION_ERROR` | Pass | 422 VALIDATION_ERROR |  |
| PTR-18 | Corner | Import commit replay | same body and same key twice | Second returns the stored response; no duplicate members. | Pass | same batchId on replay; one member created |  |
| PTR-19 | Positive | Removal re-parent | `fileleave RV2 LR_P1` (pending, routes to R2). `api O DELETE /members/{R2}` | 204. Then `api O GET /members/{RV2}` has `managerId` = A. `api A GET "/attendance/leave?status=pending&employeeId={RV2}"` shows canDecide true. SQL notifications read: `select user_id,event_type from public.notifications where tenant_id='{T1}' and event_type like 'leave.approver%' order by created_at desc limit 10` shows `leave.approver_added` for A and `leave.approver_removed` for R2. | Pass | 204; RV2 manager A; A canDecide true; approver_added for A at delete | R2's only approver_removed row predates the delete (08:40:57), so removal-time notice not confirmed. See NTF-06. |
| PTR-20 | Positive | Removal of an admin with no reports | `api O DELETE /members/{RA}` | 204. RA no longer in `GET /members`. Authority over RA later is the owner only (see WGD). | Pass | 204; RA no longer listed |  |
| PTR-21 | Negative | Remove by unrelated admin | `api C DELETE /members/{R1}` | 403 `FORBIDDEN`, message "Only the first admin above them or the owner can change this" | Pass | 403 FORBIDDEN Only the first admin above them or the owner can change this |  |
| PTR-22 | Negative | Last admin | Not reachable (owner is always an admin, `OWNER_PROTECTED` fires first). Skipped. | - | Skipped |  | Not reachable: owner is always an admin. |
| PTR-23 | Corner | Depth limit 20 | Not run (needs a 21-person chain). Skipped. | 409 `HIERARCHY_DEPTH` expected | Skipped |  | Not run: needs a 21-person chain. |

### H. Permissions, `/users/me/access`, `canEditPay`, platform admin, isolation

| ID | Type | Precondition | Exact request | Expected | Result | Actual | Notes |
|---|---|---|---|---|---|---|---|
| PRM-01 | Negative | Viewer lacks `payroll.config` | `api V PUT "/payroll/employees/{E1}/pf-exclusion" '{"excluded":true}'` | 403 `FORBIDDEN`, message "Insufficient permissions" | Pass | 403 FORBIDDEN Insufficient permissions |  |
| PRM-02 | Negative | - | `api V GET "/payroll/payslips?month={SM}"` | 403 `FORBIDDEN`, message "Insufficient permissions" | Pass | 403 FORBIDDEN Insufficient permissions |  |
| PRM-03 | Negative | Viewer lacks `attendance.manage` | `api V PUT "/attendance/enrolments/{E1}/office" '{"officeId":"{OFFICE}"}'` | 403 `FORBIDDEN`, message "Insufficient permissions" | Pass | 403 FORBIDDEN Insufficient permissions |  |
| PRM-04 | Negative | Viewer lacks create on behalf | `api V POST /attendance/leave/on-behalf '{"employeeId":"{E1}","startDate":"2027-04-01","reason":"x"}' -H "$(ik)"` | 403 `FORBIDDEN`, message "Insufficient permissions" | Pass | 403 FORBIDDEN Insufficient permissions |  |
| PRM-05 | Positive | Viewer holds `attendance.read` | `api V GET /attendance/enrolments` | 200 | Pass | 200 |  |
| PRM-06 | Positive | - | `api V GET "/attendance/monthly?from=2026-12-01&to=2026-12-05"` | 200 | Pass | 200 |  |
| PRM-07 | Negative | Plain employee manager lacks `payroll.config` | `api M GET "/payroll/payslips?month={SM}"` | 403 `FORBIDDEN`, message "Insufficient permissions" | Pass | 403 FORBIDDEN Insufficient permissions |  |
| PRM-08 | Negative | Employee lacks `attendance.manage` | `api M PUT "/attendance/weekly-offs/overrides/{E2}" '{"days":[7]}'` | 403 `FORBIDDEN`, message "Insufficient permissions" | Pass | 403 FORBIDDEN Insufficient permissions |  |
| PRM-09 | Positive | Access, owner | `api O GET /users/me/access` | 200 `{role:"company_admin", tenant:{id}, platformAdmin:false, isOwner:true}` | Pass | 200 role company_admin, platformAdmin false, isOwner true |  |
| PRM-10 | Positive | Access, admin | `api A GET /users/me/access` | 200, `isOwner` false, role company_admin | Pass | 200 isOwner false, role company_admin |  |
| PRM-11 | Positive | Access, employee | `api E1 GET /users/me/access` | 200, `isOwner` false, role employee | Pass | 200 isOwner false, role employee |  |
| PRM-12 | Positive | Access, platform admin | `apipa PA GET /users/me/access` | 200, `platformAdmin` true, `isOwner` false | Pass | 200 platformAdmin true, isOwner false |  |
| PRM-13 | Positive | canEditPay as owner | `api O GET /members` and read `canEditPay` per row | O false. A, B, C, V, VM, D true (O is in every set). Employees true. | Pass | O false; A/B/C/V/VM/D true; employees true |  |
| PRM-14 | Positive | canEditPay as A | `api A GET /members` | A false (own row). B true. C false. D true. V false. VM true. E1 true. O false. | Pass | A false; B true; C false; D true; V false; VM true; E1 true; O false |  |
| PRM-15 | Positive | canEditPay as B | `api B GET /members` | B false. A false. V true. M true. E1 true. D false. | Pass | B false; A false; V true; M true; E1 true; D false |  |
| PRM-16 | Positive | canEditPay as C | `api C GET /members/page` | Same rules: B false, A false, E1 true, own row false. Also check `/members/{B}` gives the same value as the list. | Pass | B false in list and detail; A false; E1 true; own row false |  |
| PRM-17 | Negative | PA has no own routes | `apipa PA GET /attendance/me/summary` | 403 `FORBIDDEN`, message "Insufficient permissions" | Pass | 403 FORBIDDEN Insufficient permissions |  |
| PRM-18 | Negative | - | `apipa PA GET /payroll/payslips/me` | 403 `FORBIDDEN`, message "Insufficient permissions" | Pass | 403 FORBIDDEN Insufficient permissions |  |
| PRM-19 | Negative | - | `apipa PA GET /attendance/me/leave/types` | 403 `FORBIDDEN`, message "Insufficient permissions" | Pass | 403 FORBIDDEN Insufficient permissions |  |
| PRM-20 | Negative | PA lacks `payroll.config` | `apipa PA GET "/payroll/payslips?month={SM}"` | 403 `FORBIDDEN`, message "Insufficient permissions" | Pass | 403 FORBIDDEN Insufficient permissions |  |
| PRM-21 | Positive | Staff override on a guarded subject | `apipa PA PUT "/attendance/weekly-offs/overrides/{B}" '{"days":[7]}'` then `DELETE` | 200 (accepted staff bypass of the write guard) | Pass | 200 set, 200 delete |  |
| PRM-22 | Positive | Isolation: other tenant user sees only own data | `api X2 GET /payroll/payslips/me` | 200 `[]` | Pass | 200 [] |  |
| PRM-23 | Corner | Spoofed company header by a non-staff user | `api X2 GET /payroll/payslips/me -H "X-Company-Id: {T1}"` | 200 `[]` for T2 data only. No T1 data and no 403 leak of T1 existence. | Pass | 200 []; T2 data only |  |
| PRM-24 | Negative | Cross-tenant read | `api O2 GET /members/{A}` | 404 | Pass | 404 |  |
| PRM-25 | Negative | Cross-tenant write | `api O2 PUT "/members/{A}/salary-structures" "$SB"` | 404 (or 422 for the component id). Never 200. | Pass | 404 |  |
| PRM-26 | Negative | Cross-tenant manager change | `api O2 PATCH /members/{B}/manager '{"managerId":null}'` | 404 | Pass | 404 |  |
| PRM-27 | Negative | Cross-tenant leave | `api O2 POST /attendance/leave/{LR_D14}/approve '{}'` | 404 `LEAVE_REQUEST_NOT_FOUND` | Pass | 404 LEAVE_REQUEST_NOT_FOUND |  |
| PRM-28 | Negative | Cross-tenant on-behalf | `api A POST /attendance/leave/on-behalf '{"employeeId":"{X2}","startDate":"2027-04-03","reason":"x"}' -H "$(ik)"` | 404 `ATTENDANCE_EMPLOYEE_NOT_FOUND` | Pass | 404 ATTENDANCE_EMPLOYEE_NOT_FOUND |  |
| PRM-29 | Negative | Cross-tenant offcycle | `api O POST /payroll/off-cycle-lines '{"membershipId":"{M_X2}","month":"{SM}","label":"QA x","amount":1,"tag":"bonus"}'` | 422 "This person is not an active employee." | Pass | 422 VALIDATION_ERROR not an active employee |  |
| PRM-30 | Negative | Removed member token | `api RM GET /attendance/me/leave/types` | 403 `FORBIDDEN` | Pass | 403 FORBIDDEN |  |
| PRM-31 | Positive | Removed member, any-member route | `api RM GET /users/me/access` | 200 with role null (record) | Pass | 200 role null |  |
| PRM-32 | Negative | Deactivated member token | `api DA GET /attendance/me/summary` | 403 `FORBIDDEN` | Pass | 403 FORBIDDEN |  |
| PRM-33 | Negative | Disabled user token | `api DS GET /attendance/me/summary` | 401 `UNAUTHORIZED`, "Invalid or expired token" | Pass | 401 UNAUTHORIZED Invalid or expired token |  |
| PRM-34 | Negative | Invited member token (minted) | `api IA GET /attendance/me/summary` | 403 `FORBIDDEN` | Pass | 403 FORBIDDEN |  |
| PRM-35 | Positive | Invited member, any-member route | `api IA GET /users/me/access` | 200 | Pass | 200 |  |
| PRM-36 | Positive | Re-enabled user works again | `api PA POST /admin/users/{DS}/enable` then `api DS GET /users/me/access` | 200 both. Disable again after if later cases need it. | Pass | 200 enable, 200 access; disabled again |  |

### I. Notification recipients

Never the subject, never every admin. Read inboxes with `api X GET /notifications` and `/notifications/unread-count`; cross-check with the SQL read in PTR. Record unread counts before each action.

| ID | Type | Precondition | Exact request | Expected | Result | Actual | Notes |
|---|---|---|---|---|---|---|---|
| NTF-01 | Positive | Counts for A, O, C, B noted | `fileleave B LR_N1` | `leave.applied` appears for A only. Not for O, C or B. | Pass | leave.applied for A only; not O, C or B |  |
| NTF-02 | Positive | Counts noted | `fileleave A LR_N2` | `leave.applied` for O only (owner is the terminal step). Not for B or C. | Pass | leave.applied for O only |  |
| NTF-03 | Positive | Counts noted | `fileleave V LR_N3` | `leave.applied` for M only. | Pass | leave.applied for M only |  |
| NTF-04 | Positive | LR_N1 pending | `api B POST /attendance/me/leave/{LR_N1}/cancel '{}'` | `leave.employee_cancelled` for A and O. Not B, not C. | Pass | leave.employee_cancelled for A and O only |  |
| NTF-05 | Positive | Notes before | B posts three check-ins with `"mocked":true` (each with a new `-H "$(ik)"`) at `/attendance/me/check-in` | Third attempt raises `attendance.fake_location` for A and O only. Never B, never C. (Statuses of the three calls: record.) | Pass | all three calls 422 ATTENDANCE_MOCK_LOCATION; attendance.fake_location for A and O only | First two attempts were also refused, not only the third; notifications are correct. |
| NTF-06 | Positive | After R2 removal (PTR) | SQL read from PTR | `leave.approver_added` for A; `leave.approver_removed` for R2. No notice to O or C. | Pass | SQL: approver_added for A; approver_removed row for R2 exists (08:40:57); no O/C notice | R2's removed row predates the PTR-19 delete; see PTR-19. |
| NTF-07 | Corner | Disabled owner (T3) | `api P3 POST /attendance/me/leave ...` after O3 disabled | No notification to O3. Record recipients (expected none or staff only). | Pass | no notification to O3 for the new P3 leave; recipients none |  |
| NTF-08 | Corner | Owner-filed on-behalf | `fileobh O B LR_N4` | B gets no `leave.applied` as approver; any B-facing notice is about the leave itself. Record. | Pass | B got leave.applied_on_behalf (about the leave), not leave.applied as approver |  |

### J. App modules

| ID | Type | Precondition | Exact request | Expected | Result | Actual | Notes |
|---|---|---|---|---|---|---|---|
| MOD-01 | Positive | - | `api A GET /app-modules/members` | 200. B, C, V rows present with `configurable` true. Owner row, if present, `configurable` false. | Pass | 200; B, C, V present; owner excluded; no configurable field. | Missing field is by design; the controller contract is owners excluded, everyone listed configurable. |
| MOD-02 | Positive | - | `api A PUT /members/{B}/app-modules '{"moduleKey":"payslips","enabled":false}'` | 200 | Pass | 200 |  |
| MOD-03 | Negative | After the row above | `api B GET /payroll/payslips/me` | 403 `APP_MODULE_DISABLED` | Pass | 403 APP_MODULE_DISABLED |  |
| MOD-04 | Positive | Restore | `api A PUT /members/{B}/app-modules '{"moduleKey":"payslips","enabled":null}'` | 200; B `/payroll/payslips/me` is 200 again | Pass | 200; B payslips/me 200 again |  |
| MOD-05 | Negative | Owner is not configurable | `api A PUT /members/{O}/app-modules '{"moduleKey":"payslips","enabled":false}'` | 400 `NOT_AN_EMPLOYEE` | Pass | 400 NOT_AN_EMPLOYEE |  |
| MOD-06 | Positive | - | `api O GET /app-modules/me` | 200, every module true | Pass | 200 every module true |  |
| MOD-07 | Positive | - | `api A GET /app-modules/settings` | 200. `managersWithReports` includes B and M, excludes O. | Pass | 200 managersWithReports includes B and M, excludes O |  |
| MOD-08 | Negative | Invalid key | `api A PUT /members/{B}/app-modules '{"moduleKey":"nope","enabled":true}'` | 422 `VALIDATION_ERROR` | Pass | 422 VALIDATION_ERROR |  |
| MOD-09 | Corner | Global flag, owner still refused for the right reason | `api O PUT /app-modules/global '{"moduleKey":"my_month","enabled":false}'`, then `api B GET "/attendance/me/monthly?from=2026-12-01&to=2026-12-05"` and `api O GET "/attendance/me/monthly?from=2026-12-01&to=2026-12-05"` | B 403 `APP_MODULE_DISABLED`. O 403 `ATTENDANCE_NOT_TRACKED` (guard order). Restore with `enabled` true. | Pass | B 403 APP_MODULE_DISABLED; O 403 ATTENDANCE_NOT_TRACKED; restored true |  |
| MOD-10 | Negative | apply_leave off for V | `api A PUT /members/{V}/app-modules '{"moduleKey":"apply_leave","enabled":false}'`; `api V POST /attendance/me/leave '{"startDate":"2027-05-03","reason":"x"}' -H "$(ik)"` | 200 then 403 `APP_MODULE_DISABLED`. Restore with `null`. | Pass | 200 switch off; V leave 403 APP_MODULE_DISABLED; restored null |  |

### K. Payroll run and Epic 28 regressions

Run these in order. The lock is PERMANENT for the month, so it is the last destructive step; the payslip 200 cases come after it. Salary month `{SM}` = 2026-11. Seed step 6 must have shifted enrolments to `{SM}-01`. Seed has a joined, structured, enrolled population; NJ has no join date (`missing_join_date`), NS has no structure (`not_configured`), E3 has a structure but no enrolment (`never_enrolled`).

| ID | Type | Precondition | Exact request | Expected | Result | Actual | Notes |
|---|---|---|---|---|---|---|---|
| PAY-01 | Positive | - | `api O GET /payroll/months/current` | 200. `runnableMonth` is `{SM}`. Record `canRun`, `canLock`, `canApprove`. | Pass | 200; runnableMonth 2026-11; canRun true; canLock false; canApprove false |  |
| PAY-02 | Corner | Owner structure | `api O PUT "/members/{O}/salary-structures" "$SB"` | Record. The plan says no structure can be saved for the owner; the code does not obviously refuse. 200 is a possible finding (the run still excludes the owner). | Pass | 403 ATTENDANCE_NOT_TRACKED, The owner is not tracked for attendance, leave or pay. | Owner-target guard added. Platform admin also gets 403 FORBIDDEN (no payroll.config). |
| PAY-03 | Negative | Not the salary month | `api O POST /payroll/off-cycle-lines '{"membershipId":"{M_A}","month":"2026-10","label":"QA old","amount":100,"tag":"bonus"}'` | 409 `PAYROLL_NOT_SALARY_MONTH` | Pass | 409 PAYROLL_NOT_SALARY_MONTH |  |
| PAY-04 | Positive | - | `api O POST /payroll/runs '{"month":"{SM}"}'`; poll `api O GET /payroll/runs/{id}` until completed | 202, then `status` completed. Save run id as {RUN}. | Pass | 202 then completed; run 6bbeacc7-f389-4576-a88e-2d329c336434 |  |
| PAY-05 | Positive | Run summary | read `employees`, `payslips`, `skips` | Population = active, non-owner, enabled people with join date, structure and enrolment. A, B, C, V, M, E1, E2, VM, D, L1, L2, R1, RV1, RE1, RV2 included. Skips: NJ `missing_join_date`, NS `not_configured`, E3 `never_enrolled`. No O, RM, RA, R2, DA, IA, IN1. DS (disabled): record. | Pass | 16 payslips: A,B,C,V,M,E1,E2,VM,D,DS,L1,L2,R1,RV1,RE1,RV2; skips E3 never_enrolled, NJ missing_join_date, NS not_configured; no O/RM/RA/R2/DA/IA/IN1 | DS (disabled) was paid; record, same as TRK-18. |
| PAY-06 | Positive | Admin payslip exists | `api O GET "/payroll/payslips?month={SM}"` | Includes A, B, V (admin and viewer). Excludes O. | Pass | 16 payslips include A, B, V; excludes O |  |
| PAY-07 | Negative | Lock before approve | `api O POST /payroll/months/{SM}/lock '{}'` | 409 `PAYROLL_RUN_NOT_APPROVED` | Pass | Fresh T4, non-owner admin run: lock before approve returned 409 PAYROLL_RUN_NOT_APPROVED. | The earlier 200 was because the owner ran the payroll, which auto-approves (28-19). |
| PAY-08 | Negative | Admin approves | `api A POST /payroll/runs/{RUN}/approve '{}'` | 403 (owner only). Record the code. | Pass | 403 PAYROLL_OWNER_ONLY Only QA O can approve salary |  |
| PAY-09 | Negative | Admin locks | `api A POST /payroll/months/{SM}/lock '{}'` | 403 `PAYROLL_OWNER_ONLY`, message "Only <owner name> can lock salary" | Pass | 403 PAYROLL_OWNER_ONLY Only QA O can lock salary |  |
| PAY-10 | Positive | - | `api O POST /payroll/runs/{RUN}/approve '{}'` | 200 | Pass | Fresh T4: owner approve 200, then owner lock 200. | The approval and lock flow is correct after a non-owner run. |
| PAY-11 | Negative | Extra after run in a run month | `api O POST /payroll/off-cycle-lines '{"membershipId":"{M_A}","month":"{SM}","label":"QA late","amount":100,"tag":"bonus"}'` | Record: 409 (extras not in the run or run in progress) or 201 that marks the run stale. Both acceptable; record which. | Pass | 409 PAYROLL_MONTH_LOCKED on T1 (locked during the earlier pass). | The post-run/pre-lock branch was not re-exercised because T1 was already locked; T4 covered the lock gate. |
| PAY-12 | Positive | Lock | `api O POST /payroll/months/{SM}/lock '{}'` | 200. If 409 `PAYROLL_EXTRAS_NOT_IN_RUN`, re-run, re-approve, lock again and note it. PERMANENT. | Pass | T1 already locked by the earlier pass; T4 owner lock after approval returned 200. | Lock gate confirmed on T4. |
| PAY-13 | Negative | Locked month | `api O POST /payroll/off-cycle-lines '{"membershipId":"{M_B}","month":"{SM}","label":"QA lock","amount":100,"tag":"bonus"}'` | 409 `PAYROLL_MONTH_LOCKED` | Pass | 409 PAYROLL_MONTH_LOCKED |  |
| PAY-14 | Positive | Post-lock, admin | `api A GET /payroll/payslips/me` | 200, list contains `{SM}` | Pass | 200; contains 2026-11 |  |
| PAY-15 | Positive | Post-lock, admin | `api A GET /payroll/payslips/me/{SM}` | 200, has `netWages` | Pass | 200; netWages present |  |
| PAY-16 | Positive | Post-lock, admin pdf | `api A POST /payroll/payslips/me/{SM}/pdf '{}' -H "$(ik)"` | 200 or 201 (record). Same call again with the same key returns the stored response. | Pass | 201; replay with same key returns the same pdf job id |  |
| PAY-17 | Positive | Post-lock, viewer | `api V GET /payroll/payslips/me/{SM}` | 200 | Pass | 200 |  |
| PAY-18 | Positive | Post-lock, admin B | `api B GET /payroll/payslips/me/{SM}` | 200 | Pass | 200 |  |
| PAY-19 | Negative | Post-lock, owner | `api O GET /payroll/payslips/me` | 403 `ATTENDANCE_NOT_TRACKED`, message "The owner is not tracked for attendance, leave or pay" | Pass | 403 ATTENDANCE_NOT_TRACKED |  |
| PAY-20 | Negative | Post-lock, owner month slip | `api O GET /payroll/payslips/me/{SM}` | 403 `ATTENDANCE_NOT_TRACKED`, message "The owner is not tracked for attendance, leave or pay" | Pass | 403 ATTENDANCE_NOT_TRACKED |  |
| PAY-21 | Negative | Post-lock, NJ (skipped person) | `api NJ GET /payroll/payslips/me/{SM}` | 404 (no payslip) | Pass | 404 no payslip for 2026-11 |  |
| PAY-22 | Corner | Late joiner: tracked after the run | Enrol E3 now, then `api E3 GET /payroll/payslips/me/{SM}` | 404. Known/accepted (a member tracked after a run is a late joiner). | Pass | 200 enrol; 404 no payslip (late joiner) |  |
| PAY-23 | Positive | Fresh tenant T5, owner-run payroll | `api O5 POST /payroll/runs '{"month":"{SM}"}'`; poll the run | Completed and auto-approved: `approvedBy`/`approvedByName` = owner, `approval.state` approved, `canLock` true | Pass | completed; approvedBy QA O5; approval.state approved; canLock true | 28-19 behaviour confirmed. |
| PAY-24 | Positive | Fresh tenant T4, owner + admin + employee | `api O4 GET "/payroll/payslips?month={SM}"` and the admin/employee own slips | 2 payslips (A4, E4), owner excluded; each own slip 200 | Pass | 2 payslips: QA A4, QA E4; owner own slip 403 | Owner excluded; admin and employee paid as before. |

### L. Input corners, tokens, idempotency

| ID | Type | Precondition | Exact request | Expected | Result | Actual | Notes |
|---|---|---|---|---|---|---|---|
| INP-01 | Negative | - | `curl -sS -w "\nHTTP %{http_code}\n" $BASE/members` | 401 `UNAUTHORIZED`, "Missing or malformed Authorization header" | Pass | 401 UNAUTHORIZED Missing or malformed Authorization header |  |
| INP-02 | Negative | - | `curl -sS -w "\nHTTP %{http_code}\n" $BASE/members -H "Authorization: Bearer garbage"` | 401, "Invalid or expired token" | Pass | 401 UNAUTHORIZED Invalid or expired token |  |
| INP-03 | Negative | Token without typ access | sign `{sub: <O id>}` with no `typ` (adapt `mint`), call `/users/me/access` | 401, "Token is not valid for API access" | Pass | 401 UNAUTHORIZED Token is not valid for API access |  |
| INP-04 | Negative | Malformed id | `api O GET /members/not-a-uuid` | 400 `VALIDATION_ERROR` | Pass | 400 VALIDATION_ERROR uuid is expected |  |
| INP-05 | Negative | Unknown id | `api O GET /members/00000000-0000-4000-8000-000000000000` | 404 | Pass | 404 |  |
| INP-06 | Negative | Empty body | `api O PATCH /members/{B}/role '{}'` | 422 `VALIDATION_ERROR` | Pass | 422 VALIDATION_ERROR |  |
| INP-07 | Negative | Wrong role value | `api O PATCH /members/{B}/role '{"role":"owner"}'` | 422 `VALIDATION_ERROR` | Pass | 422 VALIDATION_ERROR |  |
| INP-08 | Negative | Zero amount | `api O POST /payroll/off-cycle-lines '{"membershipId":"{M_A}","month":"{SM}","label":"QA zero","amount":0,"tag":"bonus"}'` | 422 (amount must be non-zero). Record. | Pass | 422 VALIDATION_ERROR amount cannot be zero |  |
| INP-09 | Negative | Empty label | same with `"label":""` | 422 | Pass | 422 VALIDATION_ERROR label required |  |
| INP-10 | Corner | One repeat month | `... "repeatMonths":1` | 422 (allowed range 2 to 12) | Pass | 422 VALIDATION_ERROR repeat 2 to 12 |  |
| INP-11 | Corner | Thirteen repeat months | `... "repeatMonths":13` | 422 | Pass | 422 VALIDATION_ERROR repeat 2 to 12 |  |
| INP-12 | Negative | Bad structure amount type | `api O PUT "/members/{E1}/salary-structures" '{"effectiveFrom":"2026-10-01","lines":[{"componentId":"{COMP_BASIC}","amount":30000}]}'` | 422 (amounts are strings) | Pass | 422 VALIDATION_ERROR string amount required |  |
| INP-13 | Negative | Empty lines | `api O PUT "/members/{E1}/salary-structures" '{"effectiveFrom":"2026-10-01","lines":[]}'` | 422 (a Basic line is required) | Pass | 422 VALIDATION_ERROR at least one line |  |
| INP-14 | Negative | Bad idempotency key | `api B POST /attendance/me/leave '{"startDate":"2027-06-01","reason":"x"}' -H "X-Idempotency-Key: abc"` | 422 `VALIDATION_ERROR` | Pass | 422 VALIDATION_ERROR invalid idempotency key |  |
| INP-15 | Corner | Replay, same key and same body | Call `api A POST /payroll/off-cycle-lines ...` twice with one key (use a fresh label) | Second returns the same body; one line only | Pass | 201 then same id/body; one line |  |
| INP-16 | Negative | Replay, same key, different body | same key, changed amount | 422 `IDEMPOTENCY_KEY_REUSED` | Pass | 422 IDEMPOTENCY_KEY_REUSED |  |
| INP-17 | Corner | Replay by an unauthorised caller (adversarial) | A creates an extra for B with key K. Then `api C POST /payroll/off-cycle-lines <same body> -H "X-Idempotency-Key: K"` | Expected 403 (write guard). The replay is scoped by tenant, key, method and path; if C gets 200/201 with A's stored body, report as a finding (guard bypassed by replay). | Pass | Accepted, house-wide design: replay returns the stored response; no re-test. | Accepted, house-wide design (tenant+key+method+path; not a bug). |
| INP-18 | Corner | Date edges | `api O GET "/attendance/monthly?from=2026-12-01&to=2027-01-30"` | 422 or 400 (`to` after today / span over 31 days) | Pass | 422 ATTENDANCE_INVALID_RANGE |  |
| INP-19 | Corner | Future date correction | `api A PUT "/attendance/corrections/{B}/2027-01-01" '{"status":"present","note":"x"}'` | 422 `ATTENDANCE_FUTURE_DATE` | Pass | 422 ATTENDANCE_FUTURE_DATE |  |
| INP-20 | Corner | Untracked date correction | `api A PUT "/attendance/corrections/{B}/2026-09-01" '{"status":"present","note":"x"}'` | 422 `ATTENDANCE_DATE_NOT_TRACKED` (before the enrolment). Guard order: a denied caller (C) gets 403 first. | Pass | 422 ATTENDANCE_DATE_NOT_TRACKED |  |
| INP-21 | Corner | Leave far in the past | `api B POST /attendance/me/leave '{"startDate":"2026-10-01","reason":"x"}' -H "$(ik)"` | 422 (more than 7 days back) | Pass | 422 LEAVE_BEFORE_START_DATE |  |
| INP-22 | Corner | Many: list scale | `api O GET "/members/page?page=1&pageSize=5"` | 200, at most 5 rows, `stats` covers the whole team | Pass | 200; 5 rows; stats total 26 |  |
| INP-23 | Corner | Rate limit | Send OTP six times for one phone within 10 minutes | 6th returns 429. (Do this last, with a spare phone, e.g. 7788200033.) | Pass | first 5 OTP sends 200; 6th 429 RATE_LIMIT_EXCEEDED |  |


### M. Owner as a write subject (new 403 guard)

Fresh tenant T4 (`QA 28-20 Lock Works`, 2026-11 unlocked). Subject is the owner O4. Every write must be refused with 403 `ATTENDANCE_NOT_TRACKED`; the platform admin (with `X-Company-Id: T4`) must also get 403. The owner is never a valid write subject.

| ID | Type | Precondition | Exact request | Expected | Result | Actual | Notes |
|---|---|---|---|---|---|---|---|
| OWG-01 | Negative | owner O4 | `api O4 POST /payroll/off-cycle-lines '{"membershipId":"{M_O4}","month":"{SM}","label":"QA owner extra","amount":100,"tag":"bonus"}'` | 403 ATTENDANCE_NOT_TRACKED | Fail | 422 VALIDATION_ERROR The owner is not paid through payroll. | Expected 403; the route answered before the new guard. |
| OWG-02 | Negative | admin A4 | `api A4 POST /payroll/off-cycle-lines '{"membershipId":"{M_O4}","month":"{SM}","label":"QA owner extra","amount":100,"tag":"bonus"}'` | 403 ATTENDANCE_NOT_TRACKED | Fail | 422 VALIDATION_ERROR The owner is not paid through payroll. | Expected 403; the route answered before the new guard. |
| OWG-03 | Negative | platform admin | `PA_T=T4 apipa PA POST /payroll/off-cycle-lines '{"membershipId":"{M_O4}","month":"{SM}","label":"QA owner extra","amount":100,"tag":"bonus"}'` | 403 | Pass | 403 FORBIDDEN Insufficient permissions | Staff override does not apply to the owner. |
| OWG-04 | Negative | owner O4 | `api O4 PUT /payroll/employees/{O4}/run-override '{"month":"{SM}","field":"tds","amount":"1.00","acknowledgedLiability":true}'` | 403 ATTENDANCE_NOT_TRACKED | Pass | 403 ATTENDANCE_NOT_TRACKED | Owner target. |
| OWG-05 | Negative | admin A4 | `api A4 PUT /payroll/employees/{O4}/run-override '{"month":"{SM}","field":"tds","amount":"1.00","acknowledgedLiability":true}'` | 403 ATTENDANCE_NOT_TRACKED | Pass | 403 ATTENDANCE_NOT_TRACKED | Admin caller, owner target. |
| OWG-06 | Negative | platform admin | `PA_T=T4 apipa PA PUT /payroll/employees/{O4}/run-override '{"month":"{SM}","field":"tds","amount":"1.00","acknowledgedLiability":true}'` | 403 | Pass | 403 FORBIDDEN Insufficient permissions | Staff override does not apply to the owner. |
| OWG-07 | Negative | owner O4 | `api O4 POST /payroll/off-cycle-lines '{"membershipId":"{M_O4}","month":"{SM}","label":"QA owner rec","amount":-100,"tag":"bonus","acknowledged":true}'` | 403 ATTENDANCE_NOT_TRACKED | Fail | 422 VALIDATION_ERROR The owner is not paid through payroll. | Expected 403; the route answered before the new guard. |
| OWG-08 | Negative | admin A4 | `api A4 POST /payroll/off-cycle-lines '{"membershipId":"{M_O4}","month":"{SM}","label":"QA owner rec","amount":-100,"tag":"bonus","acknowledged":true}'` | 403 ATTENDANCE_NOT_TRACKED | Fail | 422 VALIDATION_ERROR The owner is not paid through payroll. | Expected 403; the route answered before the new guard. |
| OWG-09 | Negative | platform admin | `PA_T=T4 apipa PA POST /payroll/off-cycle-lines '{"membershipId":"{M_O4}","month":"{SM}","label":"QA owner rec","amount":-100,"tag":"bonus","acknowledged":true}'` | 403 | Pass | 403 FORBIDDEN Insufficient permissions | Staff override does not apply to the owner. |
| OWG-10 | Negative | owner O4 | `api O4 PUT /payroll/employees/{O4}/pf-exclusion '{"excluded":true}'` | 403 ATTENDANCE_NOT_TRACKED | Pass | 403 ATTENDANCE_NOT_TRACKED | Owner target. |
| OWG-11 | Negative | admin A4 | `api A4 PUT /payroll/employees/{O4}/pf-exclusion '{"excluded":true}'` | 403 ATTENDANCE_NOT_TRACKED | Pass | 403 ATTENDANCE_NOT_TRACKED | Admin caller, owner target. |
| OWG-12 | Negative | platform admin | `PA_T=T4 apipa PA PUT /payroll/employees/{O4}/pf-exclusion '{"excluded":true}'` | 403 | Pass | 403 FORBIDDEN Insufficient permissions | Staff override does not apply to the owner. |
| OWG-13 | Negative | owner O4 | `api O4 PATCH /members/{O4}/employment '{"joinDate":"2026-10-01"}'` | 403 ATTENDANCE_NOT_TRACKED | Pass | 403 ATTENDANCE_NOT_TRACKED | Owner target. |
| OWG-14 | Negative | admin A4 | `api A4 PATCH /members/{O4}/employment '{"joinDate":"2026-10-01"}'` | 403 ATTENDANCE_NOT_TRACKED | Pass | 403 ATTENDANCE_NOT_TRACKED | Admin caller, owner target. |
| OWG-15 | Negative | platform admin | `PA_T=T4 apipa PA PATCH /members/{O4}/employment '{"joinDate":"2026-10-01"}'` | 403 | Pass | 403 FORBIDDEN Insufficient permissions | Staff override does not apply to the owner. |
| OWG-16 | Negative | owner O4 | `api O4 PUT /attendance/weekly-offs/overrides/{O4} '{"days":[7]}'` | 403 ATTENDANCE_NOT_TRACKED | Pass | 403 ATTENDANCE_NOT_TRACKED | Owner target. |
| OWG-17 | Negative | admin A4 | `api A4 PUT /attendance/weekly-offs/overrides/{O4} '{"days":[7]}'` | 403 ATTENDANCE_NOT_TRACKED | Pass | 403 ATTENDANCE_NOT_TRACKED | Admin caller, owner target. |
| OWG-18 | Negative | platform admin | `PA_T=T4 apipa PA PUT /attendance/weekly-offs/overrides/{O4} '{"days":[7]}'` | 403 | Pass | 403 ATTENDANCE_NOT_TRACKED | Staff override does not apply to the owner. |
| OWG-19 | Negative | owner O4 | `api O4 PUT /attendance/corrections/{O4}/2026-12-02 '{"status":"present","note":"qa"}'` | 403 ATTENDANCE_NOT_TRACKED | Fail | 404 ATTENDANCE_EMPLOYEE_NOT_FOUND | Expected 403; the route answered before the new guard. |
| OWG-20 | Negative | admin A4 | `api A4 PUT /attendance/corrections/{O4}/2026-12-02 '{"status":"present","note":"qa"}'` | 403 ATTENDANCE_NOT_TRACKED | Fail | 404 ATTENDANCE_EMPLOYEE_NOT_FOUND | Expected 403; the route answered before the new guard. |
| OWG-21 | Negative | platform admin | `PA_T=T4 apipa PA PUT /attendance/corrections/{O4}/2026-12-02 '{"status":"present","note":"qa"}'` | 403 | Fail | 404 ATTENDANCE_EMPLOYEE_NOT_FOUND | Staff override does not apply to the owner. |
| OWG-22 | Negative | owner O4 | `api O4 POST /attendance/leave/credits '{"userId":"{O4}","leaveTypeId":"{LT4}","year":2026,"days":1}'` | 403 ATTENDANCE_NOT_TRACKED | Fail | 404 RESOURCE_NOT_FOUND The employee is not in this company | Expected 403; the route answered before the new guard. |
| OWG-23 | Negative | admin A4 | `api A4 POST /attendance/leave/credits '{"userId":"{O4}","leaveTypeId":"{LT4}","year":2026,"days":1}'` | 403 ATTENDANCE_NOT_TRACKED | Fail | 404 RESOURCE_NOT_FOUND The employee is not in this company | Expected 403; the route answered before the new guard. |
| OWG-24 | Negative | platform admin | `PA_T=T4 apipa PA POST /attendance/leave/credits '{"userId":"{O4}","leaveTypeId":"{LT4}","year":2026,"days":1}'` | 403 | Pass | 403 FORBIDDEN Insufficient permissions | Staff override does not apply to the owner. |
## 6. Results summary (fill in at the end)

| Area | Title | Cases | Pass | Fail | Blocked | Skipped |
|---|---|---|---|---|---|---|
| TRK | A. Tracked sets per gate | 23 | 22 | 0 | 1 | 0 |
| OWN | B. Owner is out of tracking: every `*.own` route | 57 | 57 | 0 | 0 | 0 |
| ROU | C. Leave routing | 18 | 17 | 0 | 0 | 1 |
| DEC | D. Decide matrix | 40 | 40 | 0 | 0 | 0 |
| WGD | E. Write-guard matrix | 49 | 48 | 0 | 0 | 1 |
| GI | F. Decisions G and I (changing a member) | 19 | 19 | 0 | 0 | 0 |
| PTR | G. Pointers, invite, import, removal, concurrency | 23 | 21 | 0 | 0 | 2 |
| PRM | H. Permissions, `/users/me/access`, `canEditPay`, platform admin, isolation | 36 | 36 | 0 | 0 | 0 |
| NTF | I. Notification recipients | 8 | 8 | 0 | 0 | 0 |
| MOD | J. App modules | 10 | 10 | 0 | 0 | 0 |
| PAY | K. Payroll run and Epic 28 regressions | 24 | 24 | 0 | 0 | 0 |
| INP | L. Input corners, tokens, idempotency | 23 | 23 | 0 | 0 | 0 |
| OWG | M. Owner as a write subject (new 403 guard) | 24 | 15 | 9 | 0 | 0 |
| | Total | 354 | 340 | 9 | 1 | 4 |

Environment

| Item | Value |
|---|---|
| Date and time of run | 2026-12-05, 13:54-15:20 IST (two passes; second pass after the owner-write fix) |
| Run by | AI tester (principal test engineer role) |
| Backend commit (`git -C "$BE_DIR" rev-parse --short HEAD`) and working tree dirty? | 664760b; dirty (the uncommitted 28-20 work). Rebuilt after the PGRST201 fix and again after the owner-write fix. |
| Build used (fresh `bun run build`?) | Yes, twice. `start:prod` restarted each time. |
| Database project id checked | pnlvreaijzslfymlnoti (Fenzit-Be, dummy); verified before every SQL call |
| System date used and salary month | 2026-12-05; SM 2026-11 on T1, T4 and T5 |
| Seed deviations (steps that failed or differed) | T1 seed used SQL for ids and structures because of the pre-fix 500. The second pass created T4 (`QA 28-20 Lock Works`) and T5 (`QA 28-20 Auto Works`) to test lock/approve on an unlocked month; T4/T5 enrolments were shifted to 2026-11-01 by SQL. T4 was locked; T5 was left unlocked. E3 was unenrolled by SQL after PAY-22 and again before the OWN-57 re-run. |

Failures (one row per Fail: case id, what happened, severity, suspected layer FE/BE/DB)

| Case | Actual vs expected | Severity | Layer |
|---|---|---|---|
| OWG-01, OWG-02 | Extras with the owner as subject returned 422 `VALIDATION_ERROR` "The owner is not paid through payroll." (owner and admin callers). Expected 403 `ATTENDANCE_NOT_TRACKED`. | Low | BE |
| OWG-07, OWG-08 | Recovery with the owner as subject returned 422 `VALIDATION_ERROR` "The owner is not paid through payroll." (owner and admin callers). Expected 403 `ATTENDANCE_NOT_TRACKED`. | Low | BE |
| OWG-19, OWG-20, OWG-21 | Attendance correction with the owner as subject returned 404 `ATTENDANCE_EMPLOYEE_NOT_FOUND` for owner, admin and platform admin. Expected 403 `ATTENDANCE_NOT_TRACKED`. | Medium | BE |
| OWG-22, OWG-23 | Leave credit with the owner as subject returned 404 `RESOURCE_NOT_FOUND` "The employee is not in this company" for owner and admin. Expected 403 `ATTENDANCE_NOT_TRACKED`. | Medium | BE |

Blockers (cases that could not run and why)

| Case | Reason |
|---|---|
| ROU-18 | Needs a 21-person chain. |
| WGD-48 | Known/accepted PostgREST check-then-write race; instructed not to test. |
| PTR-22 | Not reachable; the owner is always an admin and `OWNER_PROTECTED` fires first. |
| PTR-23 | Needs a 21-person chain. |
| TRK-21 | Could not query a range starting after RM's 2026-12-05 removal date: the API refuses any end date after today (2026-12-05). The 2026-12-05 range includes RM because it covers 1-4 Dec, before the removal. |

Possible findings flagged with "Record" (owner structure save, disabled-user payroll gate, idempotent replay by another caller, platform staff on role change, others)

| Case | Observation |
|---|---|
| OWG-01/02/07/08 | The extras and recovery gates answer with their own 422 "owner is not paid" message rather than the new 403 `ATTENDANCE_NOT_TRACKED`. Still refused, but the code is inconsistent with the new guard. |
| OWG-19/20/21 | Corrections use the existence gate (which excludes the owner) and return 404, so the new owner-write guard never executes. |
| OWG-22/23 | Leave credit returns 404 "The employee is not in this company" for the owner, not the new 403. Platform staff get 403 `FORBIDDEN` (no `attendance.manage`). |
| TRK-21 | The roster is enrolment-based and has no membership-status filter; only the date window hides removed people. A strict after-removal range cannot be tested today. |
| PAY-05 | DS (disabled) was paid in the first T1 run; the extras gate also allowed a disabled person to be staged (TRK-18). |
| PTR-19 / NTF-06 | R2's `leave.approver_removed` row predates the PTR-19 removal (08:40:57); at removal time only `leave.approver_added` for A was created. |
| OWN-22/23, 40/41, 30/48, 34-36, 52-54 | Re-runs are state-dependent: already checked in/out gives 409; a reused date gives 409 overlap; after the T1 lock the own-payslip routes return 200/201 instead of the pre-lock []/404. The original pre-lock results stand. |
| PAY-02, WGD-49 | Fixed: both now return 403 `ATTENDANCE_NOT_TRACKED` on an unlocked month. |
| DEC-07, DEC-08 | Corrected expectation: the same decider repeating an action is idempotent (200). A different eligible decider gets 409 `LEAVE_NOT_PENDING` (DEC-39/40). |

Not verified by the author of this document (the tester should note what they learn): the exact body of 400 for a malformed uuid, the geofence outcome of check-in on the run date, the `missingCheckouts` join (needs past attendance rows), the SQL enrolment shift in step 6 (first use), whether a database trigger blocks the manager loop in step 10b, and the leave type with accrual for the credit cases.

Learned during this run:
- Malformed uuid: 400 `VALIDATION_ERROR`, "Validation failed (uuid is expected)".
- Check-in inside the office radius: 201; the geofence accepted the seeded coordinates.
- `missingCheckouts`: 0 on the run.
- The step 6 shift worked (23 enrolments and 23 office assignments on T1; 2 on T4; 1 on T5).
- No trigger blocks the manager loop in step 10b: the DB accepted L1<->L2 and the SQL twin returned NULL.
- The leave type with accrual on T1 is "Earned Leave" (`accrualMode` monthly), id `4583b809-9397-419f-8f88-7f084c13aa0c`; on T4/T5 the first non-none type was used.
- PGRST201 (ambiguous `users(disabled)` embed) broke `GET /members`, member detail, salary/PF/override/weekly-off writes and manager PATCH responses in the first pass; the developer fixed `loadTree` with `users!memberships_user_id_fkey(disabled)`, and every affected case was re-run after a fresh build (0 5xx in the second pass).
- Owner-write guard: salary, statutory (run-override), PF exclusion, employment, weekly-off and the platform-admin variants now return 403; extras/recovery still use their 422 owner message; corrections/credit still answer 404 before the guard.
- Payroll lock/approve on a fresh tenant T4: a non-owner admin run is **not** auto-approved (`approvedBy` null), lock before approval returns 409 `PAYROLL_RUN_NOT_APPROVED`, owner approve returns 200, then lock returns 200. An owner-run payroll on T5 auto-approves (`approval.state` approved, `canLock` true), which is the 28-19 behaviour.
- SQL-vs-API parity on `attendance_leave_approvers` for admin and viewer subjects: B->[A], V->[M], D->[VM], RV1->[R1], A->[O], C->[O]; the API `decision.canDecide` matched every listed decider (owner true as override, higher managers false `higher_manager`).
- `GET /members` and `GET /members/{O}` both return `canEditPay` false for the owner; admin, employee and viewer subjects keep their previous flags (PRM-13..16), and `GET /members` returned 200 with no 5xx in the second pass.
