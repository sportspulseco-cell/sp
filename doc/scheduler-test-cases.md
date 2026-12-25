# Scheduler — Tester Playbook

Covers every flow exercised during the commercial-fitness drive on
2026-05-31. Tests are organised **deep → light → shallow**:

- **Deep** — multi-step user journeys; the headline product flows.
- **Light** — single-feature checks that are still user-visible.
- **Shallow** — error branches, edge inputs, defensive code paths.

Each test lists **Role**, **Surface**, **Steps**, **Expected**, and a
**Pass / Fail / Blocked** column to tick. Filing a bug? Use the log
format at the bottom — quoting the **TC ID** lets the dev jump straight
to the file and line.

---

## 0 · Environment & login matrix

| Surface | URL |
|---|---|
| Super-admin | https://sp-superadmin.vercel.app |
| Org-admin | https://sp-org-admin.vercel.app |
| Team-admin | https://sp-team-admin.vercel.app |
| Player | https://sp-player-red.vercel.app |
| Landing | https://sp-landing-seven.vercel.app |
| API | https://sp-api-one.vercel.app |

### Test accounts (request fresh credentials before running)

| Role | Login at | Notes |
|---|---|---|
| super_admin | sp-superadmin | platform-wide; bypasses scope filters |
| org_admin (QA Walkthrough Org) | sp-org-admin | scoped to QA org only |
| league_admin (Spring 2027 Hockey League) | sp-superadmin | league-scoped admin sees only their league |
| season_admin (Spring 2027 Hockey) | sp-superadmin | season-scoped only |
| division_admin (Spring 2027 Hockey ▸ U18 Division) | sp-superadmin | division-scoped only |
| captain (Team Alpha) | sp-team-admin | captain-only flows |
| player (any team) | sp-player-red | discovery flows |

### Seed test fixture

- Org: **QA Walkthrough Org**
- League: **Spring 2027 Hockey League**
- Season: **Spring 2027 Hockey**
- Division: **U18 Division** (6 teams: Alpha / Bravo / Charlie / Delta / Echo / Foxtrot)
- 24 ice slots across 2 surfaces at QA Test Arena
- 4 playoff-reserved slots

---

## 1 · DEEP flows

> Full end-to-end journeys. Always run **as the indicated role**, in the
> indicated **deployed app**, with a clean browser session.

### TC-D-01 · Regular-season schedule end-to-end

**Role:** org_admin → captain → player
**Surface:** sp-org-admin → sp-team-admin → sp-player-red

| Step | Action | Expected |
|---|---|---|
| 1 | Org-admin → Scheduling → **Generate** for Spring 2027 ▸ U18 | Banner "Generated N games" within 5s; run row status = OPTIMAL |
| 2 | Verify list shows N games with dates, surfaces, time bands | Every game has venue + surface + start time; no `null`s |
| 3 | Click **Publish** | Counter shows "N games published"; `published_at` set on every row |
| 4 | Open second tab, sign in as **captain (Alpha)** on sp-team-admin | Captain dashboard surfaces Alpha's scheduled fixtures (the published ones, not unpublished) |
| 5 | Third tab, sign in as **player (Alpha roster)** on sp-player-red | Player dashboard surfaces same fixtures, with venue + start time |
| 6 | Back in org-admin tab, click **Generate** again (same div) | Run completes; unlocked generated games replaced; locked/completed games preserved |

**Pass / Fail / Blocked:** ___

---

### TC-D-02 · Realtime cross-tab publish

**Role:** org_admin (two browser tabs)
**Surface:** sp-org-admin

| Step | Action | Expected |
|---|---|---|
| 1 | Tab A: open Scheduling for Spring 2027 ▸ U18 | Schedule view loads |
| 2 | Tab B (separate window): same page | Schedule view loads |
| 3 | Tab A: click **Publish** | Tab B updates within 2s WITHOUT refresh, showing "LAST: N GAMES @ HH:MM:SS" |

**Pass / Fail / Blocked:** ___

---

### TC-D-03 · Conflict resolve + apply

**Role:** org_admin
**Surface:** sp-org-admin

| Step | Action | Expected |
|---|---|---|
| 1 | Manually move two games to share a slot (use admin edit) | Conflict view lists the pair |
| 2 | Click **Resolve** on the row | Modal shows ≥1 candidate slot with rationale; rejected slots show reason |
| 3 | Pick a candidate, click **Apply** | Game moves; toast confirms; both tabs (if open) refresh via Realtime |
| 4 | Conflict list re-loads | Pair is gone |
| 5 | Try Apply again with same payload | Idempotent: returns success with no further movement (or 409 if slot now taken) |

**Pass / Fail / Blocked:** ___

---

### TC-D-04 · Playoff bracket end-to-end

**Role:** org_admin
**Surface:** sp-org-admin

| Step | Action | Expected |
|---|---|---|
| 1 | Make sure division has ≥4 standings rows (run TC-L-12 first if blank) | Standings populated |
| 2 | Scheduling → **Generate Bracket**, topN=4 | 2 SF games created against 2 playoff-reserved slots; bracket row inserted |
| 3 | **Advance** SF #1 with a real winner team | Final slot becomes half-populated |
| 4 | **Advance** SF #2 with a real winner | Final game materialised (both teams known) |
| 5 | **Advance** Final | Bracket marked complete; winner recorded |

**Pass / Fail / Blocked:** ___

---

### TC-D-05 · Tournament tier rotation

**Role:** org_admin
**Surface:** sp-org-admin

| Step | Action | Expected |
|---|---|---|
| 1 | Scheduling → Tournament → **Init Round 1** with 6 teams split 2 upper / 2 middle / 2 lower | Round row inserted; per-tier round-robin fixtures generated; state=active |
| 2 | Mark all round-1 games completed (use score entry) | Standings within each tier populated |
| 3 | Tournament → **Advance to Round 2**, topFraction=0.25, bottomFraction=0.25 | New round assignments: top performers move up a tier, bottom move down; fixtures created |
| 4 | Verify NO fixture lands on an already-occupied slot | (this is the slot-collision fix; should never fire again) |

**Pass / Fail / Blocked:** ___

---

### TC-D-06 · Parity window apply with regen kick

**Role:** org_admin
**Surface:** sp-org-admin

| Step | Action | Expected |
|---|---|---|
| 1 | Run a few games so standings have spread | Standings show clear top/bottom |
| 2 | Scheduling → Parity → **Compute window** | Window row inserted, state=review_open, recommendations populated |
| 3 | Approve one move (team X to target division) | Confirmation modal lists the affected divisions |
| 4 | Click **Apply** | Window state → applied; affected divisions re-generate automatically; future unlocked games replaced |
| 5 | Locked / completed games of the moved team **remain untouched** | Verified by ID comparison before/after |

**Pass / Fail / Blocked:** ___

---

### TC-D-07 · Rink notification — happy path

**Role:** org_admin
**Surface:** sp-org-admin + DB

| Step | Action | Expected |
|---|---|---|
| 1 | Configure a `webhook` rink_integration pointing at a request-bin (https://webhook.site) | Integration row exists, circuit_state=closed |
| 2 | Publish a fresh schedule | Outbox rows enqueued, eventType=game_scheduled |
| 3 | Trigger dispatch (cron or manual) | Webhook bin receives one POST per game; outbox row → delivered |

**Pass / Fail / Blocked:** ___

---

### TC-D-08 · RBAC drill — wrong role sees nothing

**Role:** captain → org_admin
**Surface:** sp-team-admin / sp-org-admin

| Step | Action | Expected |
|---|---|---|
| 1 | Sign in as **captain** on sp-team-admin | No "Scheduling" item in nav; URL /scheduling 404s |
| 2 | Sign in as **division_admin** (only division X) on sp-superadmin | Sees ONLY division X games; cannot publish for division Y (button disabled or 403) |
| 3 | Sign in as **org_admin** of another org | Cannot list / publish / generate for QA org (403) |

**Pass / Fail / Blocked:** ___

---

## 2 · LIGHT flows

> User-visible single-feature checks. Run after the relevant DEEP flow
> passes.

### TC-L-09 · Generate variations

**Role:** org_admin · Surface: sp-org-admin

| TC | Input | Expected |
|---|---|---|
| TC-L-09a | Generate with **explicit seed** "fixed-seed-1" | Same seed + same input → same schedule (re-run twice, compare game IDs/slots) |
| TC-L-09b | Generate with **gamesPerPair=2** | Each team pair produces 2 games |
| TC-L-09c | Generate with **maxLateFraction=0** | Zero games land in the "late" band |
| TC-L-09d | Generate with **timeLimitSeconds=1** on a hard instance | Result status=TIMEOUT; status banner explains; nothing inserted |

**Pass / Fail / Blocked:** ___

---

### TC-L-10 · Publish scope filters

**Role:** org_admin · Surface: sp-org-admin

| TC | Scope | Expected |
|---|---|---|
| TC-L-10a | seasonId only | Publishes every unpublished game in season |
| TC-L-10b | seasonId + divisionId | Only that division's games publish |
| TC-L-10c | seasonId + scheduleRunId | Only games from that specific run publish |
| TC-L-10d | Re-publish (everything already published) | Returns `gamesPublished: 0`, no errors |

**Pass / Fail / Blocked:** ___

---

### TC-L-11 · Scope chain — every variant lands

**Role:** depends · Surface: sp-superadmin

| TC | Assignment scope_type | Action attempted | Expected |
|---|---|---|---|
| TC-L-11a | platform | publish on any season | 200 |
| TC-L-11b | org | publish on a season inside that org | 200 |
| TC-L-11c | league | publish on a season inside that league | 200 |
| TC-L-11d | season | publish on that season | 200 |
| TC-L-11e | division | publish with divisionId in payload | 200 |
| TC-L-11f | division | publish without divisionId | 403 (correct — no ctx to match) |
| TC-L-11g | team | publish anything | 403 (scheduler never checks team scope) |

**Pass / Fail / Blocked:** ___

---

### TC-L-12 · Standings recompute

**Role:** org_admin · Surface: sp-org-admin

| Step | Action | Expected |
|---|---|---|
| 1 | Enter scores for ≥3 completed games | Game rows status=completed |
| 2 | Standings → **Recompute** | Standings table reflects W=2pts, T=1pt; sorted by points then GD |
| 3 | Cross-check against raw game results | Hand-count matches displayed numbers |

**Pass / Fail / Blocked:** ___

---

### TC-L-13 · Conflict-list surfaces what's broken

**Role:** org_admin · Surface: sp-org-admin

| Step | Action | Expected |
|---|---|---|
| 1 | Manually create a team-overlap conflict (two games for team X at same start_ts on different slots) | Conflicts panel lists the pair, kind=team_overlap |
| 2 | Manually create a slot double-book (two games on same slot) | Listed kind=slot_double_book (note: DB unique index normally prevents this; manual SQL needed) |
| 3 | No conflicts present | Panel shows empty-state with "No conflicts found" |

**Pass / Fail / Blocked:** ___

---

### TC-L-14 · Game lock invariant

**Role:** org_admin · Surface: sp-org-admin

| Step | Action | Expected |
|---|---|---|
| 1 | Lock a generated game (admin action sets `locked_at`) | Game shows lock icon |
| 2 | Re-run Generate for same division | Locked game preserved; surrounding regenerated |
| 3 | Try to move locked game via conflict-apply | 409 `game_locked` |
| 4 | Run parity-window apply that would touch this division | Locked game NOT deleted from the partial-regen sweep |

**Pass / Fail / Blocked:** ___

---

### TC-L-15 · Rink retry + circuit-breaker + dead-letter

**Role:** org_admin · Surface: DB + cron

| Step | Action | Expected |
|---|---|---|
| 1 | Point integration at a URL that always returns 500 | All outbox rows → failed, attempt_count grows |
| 2 | Observe circuit_state | Trips to `open` after 3 consecutive failures |
| 3 | Manually close circuit, retry | Same row continues from attempt_count + 1 |
| 4 | Drive a single row to attempt_count=5 | Row → dead_lettered; next dispatch skips it |
| 5 | Switch URL back to a 200-responding bin | New outbox rows deliver; dead-lettered rows stay dead until manual requeue |

**Pass / Fail / Blocked:** ___

---

### TC-L-16 · Audit / provenance trail

**Role:** org_admin → super_admin · Surface: sp-superadmin + DB

| Step | Action | Expected |
|---|---|---|
| 1 | Run Generate | `game_provenance` rows inserted with `placement_pass='initial_assignment'`, candidate_slots populated |
| 2 | Apply a conflict resolution | Provenance row with `placement_pass='conflict_resolution'`, `human_actor_id` = your user, override_reason populated |
| 3 | Generate playoff bracket | Provenance rows with `placement_pass='bracket'` |
| 4 | Super-admin → Activity log | Mutations from steps 1–3 appear with action keys `scheduler.run`, `scheduler.publish`, `scheduler.resolve_conflict` |

**Pass / Fail / Blocked:** ___

---

## 3 · SHALLOW flows (error branches)

> Defensive code-paths. Each maps to a specific guard in the Edge
> Function. Fire them and confirm the exact response code + body.

### TC-S-17 · scheduler-generate guards

| TC | Input | Expected response |
|---|---|---|
| TC-S-17a | empty body `{}` | 400 `{"error":"missing_required_fields","fields":["seasonId","divisionId"]}` |
| TC-S-17b | seasonId of an unknown UUID | 404 `season_not_found` |
| TC-S-17c | valid season + divisionId from another season | 400 `division_outside_season` |
| TC-S-17d | gamesPerPair=50 on a 4-team division (no slot room) | 200 `status: "INFEASIBLE"` with `insufficient_inventory` hard violation |
| TC-S-17e | timeLimitSeconds=0 | 200 `status: "TIMEOUT"`; run row status=partial |

---

### TC-S-18 · scheduler-publish guards

| TC | Input | Expected |
|---|---|---|
| TC-S-18a | missing seasonId | 400 `missing_required_fields` |
| TC-S-18b | unknown seasonId | 404 `season_not_found` |
| TC-S-18c | signed in as captain | 403 `scheduler.publish permission required` |
| TC-S-18d | unknown divisionId | 200 with `gamesPublished: 0` |

---

### TC-S-19 · scheduler-bracket-advance guards

| TC | Input | Expected |
|---|---|---|
| TC-S-19a | bogus bracketId | 404 `bracket_not_found` |
| TC-S-19b | winnerTeamId not in slot | 409 `winner_not_in_slot` |
| TC-S-19c | advance an already-decided slot | 409 `slot_already_decided` |
| TC-S-19d | bracket-generate with topN=8 on a 4-team division | 422 `insufficient_teams` |

---

### TC-S-20 · scheduler-conflict-apply guards

| TC | Input | Expected |
|---|---|---|
| TC-S-20a | bogus gameId | 404 `game_not_found` |
| TC-S-20b | bogus slotId | 404 `slot_not_found` |
| TC-S-20c | move to a slot with status='blocked' | 409 `slot_not_available` |
| TC-S-20d | move to a `is_playoff_reservation=true` slot | 409 `slot_is_playoff_reservation` |
| TC-S-20e | move to a slot already taken by another live game | 409 `slot_occupied` |
| TC-S-20f | move to a slot whose time clashes with another game of one of this game's teams | 409 `team_overlap_at_new_slot` |
| TC-S-20g | move a `locked_at IS NOT NULL` game | 409 `game_locked` |

---

### TC-S-21 · scheduler-parity-window-apply guards

| TC | Input | Expected |
|---|---|---|
| TC-S-21a | missing decisions field | 400 `missing_required_fields` |
| TC-S-21b | non-JSON body | 400 `invalid_json` |
| TC-S-21c | unknown windowId | 404 `window_not_found` |
| TC-S-21d | window already in state=applied | 409 `window_already_applied` |
| TC-S-21e | targetDivisionId belongs to a different season | 400 `target_division_outside_season` |
| TC-S-21f | empty decisions array | 200 `state: "skipped"` (no moves applied) |

---

### TC-S-22 · scheduler-tournament guards

| TC | Endpoint | Input | Expected |
|---|---|---|---|
| TC-S-22a | round-advance | missing fromRoundId | 400 `missing_required_fields` |
| TC-S-22b | round-advance | bogus fromRoundId | 404 `from_round_not_found` |
| TC-S-22c | round-advance | non-JSON body | 400 `invalid_json` |
| TC-S-22d | round-init | missing assignments | 400 `missing_required_fields` |
| TC-S-22e | round-init | assignment with tier='bogus' | 400 `invalid_assignment` |

---

### TC-S-23 · Rink integration unimplemented kinds

| TC | rink_integration.kind | Expected |
|---|---|---|
| TC-S-23a | `crossbar` | outbox row → failed; last_error = "kind crossbar not implemented" |
| TC-S-23b | `horizon` | same shape, "kind horizon not implemented" |
| TC-S-23c | `manual` | same shape, "kind manual not implemented" |
| TC-S-23d | `sportsengine` | same shape, "kind sportsengine not implemented" |

---

### TC-S-24 · Conflict-resolve special cases

| TC | Input | Expected |
|---|---|---|
| TC-S-24a | Two games with no overlap | `conflictKind: "unknown"` + diagnostic; options=[]; rejected slots listed |
| TC-S-24b | Both games locked | options=[]; diagnosis mentions "both LOCKED — unlock one first" |
| TC-S-24c | gameA and gameB belong to different seasons | 404 `games_not_found` |

---

### TC-S-25 · CORS sanity

| TC | Action | Expected |
|---|---|---|
| TC-S-25a | Hit any scheduler-* function from sp-org-admin browser context | No CORS console error on success OR failure |
| TC-S-25b | Trigger a 403 (e.g. wrong role) | Response reaches browser with `Access-Control-Allow-Origin: *`; UI surfaces the actual error text, NOT "Failed to send a request to the Edge Function" |

---

### TC-S-26 · Migration idempotency

| TC | Action | Expected |
|---|---|---|
| TC-S-26a | Re-run migration 0046 on a DB where it's already applied | No errors; column + indexes already present; ALTER / CREATE INDEX use `IF NOT EXISTS` |
| TC-S-26b | Query `SELECT COUNT(*) FROM games WHERE season_id IS NULL` | Only manual-source games with NULL division_id remain NULL (these predate the schema) |

---

## 4 · Bug log template

For every finding, file in your tracker using:

```
[BUG-N] <feature> · <severity: blocker | major | minor>
  TC: <ID, e.g. TC-D-03>
  Surface: <super-admin / org-admin / team-admin / player / api>
  Repro:
    1. ...
    2. ...
  Expected: <quote from this doc>
  Actual: <what you saw + screenshot/HAR>
  Notes: <browser, role used, time, env>
```

Severity guidance:
- **blocker** — happy path broken, data loss, RBAC leak
- **major** — visible-to-tester bug, wrong default, missing field
- **minor** — copy / spacing / label drift

---

## 5 · Out-of-scope code paths (logic-verified, not driven)

Document these in your report as "verified by inspection, not by run":

- `scheduler-conflict-apply` `season_mismatch` (400) — gated behind cross-season permission a normal tester won't hold.
- `scheduler-parity-window-apply` `season_mismatch` (400) — same gating.
- `scheduler-generate` FAILED status (502 from solver) — needs solver outage to reproduce; trivial catch block.
- `slot_double_book` conflict kind — DB unique index `game_slot_uniq` prevents the state at the DB layer; the diagnose() branch is a safety net.

Anything outside this list that you can't reproduce IS a bug — please file it.
