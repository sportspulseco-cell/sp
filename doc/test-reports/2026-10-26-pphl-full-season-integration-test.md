# PPHL full-season integration test

**Date:** 26 October 2026
**Environment:** SportsPulse **staging**, organization "PPHL Staging". Production and PPHL's real data were not touched.
**Run tag:** `SMVPHKJ4E` (every account, team and record made by the run carries it)
**Result:** 143 of 145 API steps passed. Findings F-1 to F-5 were fixed the same day (see section 3); they reach staging with the 26 Oct evening deploy (the 2 failures were local test-machine infrastructure, explained below). 8 of 8 browser checks passed, each signed in as the real role on its own app.

---

## 1. What we changed in the brief, and why

The brief was written without access to the code. Seven of its steps do not match how SportsEngine-style leagues work in SportsPulse, so we adapted them to the real product:

| Brief said | What the product actually does | What we ran |
|---|---|---|
| Use organization "PPHL" | PPHL's production organization holds the client's real data. Tests never write there. | The staging copy, "PPHL Staging" (same setup, test data only). |
| "Create" teams | Teams are not typed in by an admin. A captain registers a team in the public registration funnel, pays the team fee, and the league accepts it. Acceptance creates the team, enters it in the division and makes the registrant its captain. | 12 captains ("Capt Alpha" … "Capt Lima") each registered a team through the real funnel. |
| "Create" 5 players per team | Players join a team by registering for the season from the team's link: account, waivers, fee, then league approval puts them on the roster. | 4 players per team ("Play1 Alpha" …) registered from their team's link. With the captain that makes 5 per team. |
| "Designate" a captain | The captain is whoever registered the team. There is no separate step. | Checked that each registering captain got the captain role and a roster spot. |
| "Roster approval locks" | The league sets a roster lock date. After it, nobody joins a roster. | Set the lock, then tried a registration and a captain invite. |
| Generate a schedule | The scheduler needs rinks and ice times first, which the brief did not mention. | One rink, two surfaces, weekly ice Tue/Thu/Sat at 7:00 PM and 8:30 PM (164 slots), then a double round robin per division. |
| Name prefixes | The brief's names were kept exactly: league "Test League Oct", "Season 2026", "Div A/B/C", "Team Alpha" … "Team Lima", "Capt …", "Play…". | Unchanged. |

**How we ran it:**

- A script drove the same API calls the apps make, as the real roles:
  - the org admin set up the league;
  - captains and players used the public funnel;
  - the org admin approved registrations;
  - a scorekeeper role entered the games.
- Then a browser check signed in as a player, a captain and the org admin on their own apps, to confirm the results show where people look for them.
- Payments use the mock card processor (PPHL's choice for now). No real money moved.

---

## 2. End-to-end steps and results

### 2.1 Setup: 11 of 11 passed
- **League and season:** the org admin created league **Test League Oct** and **Season 2026** (starts 27 Oct 2026, America/New_York).
- **Divisions:** created **Div A** (roster limit set to 5, to test the limit), **Div B** and **Div C**.
- **Registration form:** the org admin created and published it (copied from the org's current season form, with waivers).
- **Prices:** "Team fee" $1,200 and "Player fee" $150, both active on all three divisions.
- **Season status:** Draft → Registration open.

### 2.2 Team registration: 24 of 24 passed
- 12 captains each did: account → team name and division → 2 waivers signed → team fee paid (mock card).
- The org admin accepted each registration. For all 12 teams this created:
  - the team;
  - its division entry;
  - the captain role;
  - the captain's roster spot.

### 2.3 Player registration and rosters: 47 of 49 passed
- **Players:** 46 players registered from their team's link (account, profile, 2 waivers, $150 fee, approval) and were put on the roster.
- **Two steps failed with a server error.** Cause: the test computer's connection to the staging database pool was full, because other test jobs were running at the same time.
  - The failed approval rolled back cleanly: that player stayed "pending review", with no half-done state.
  - This is not a product defect, but see finding F-8.
- **Jersey numbers:** no two players on a team share one. In fact nobody received a number at all (finding F-3).

### 2.4 Rules and edge cases: 15 of 15 passed
| Check | Result |
|---|---|
| Roster limit: Div A allows 5; a 6th player registering for a full Team Alpha | Refused before payment: "The Team Alpha roster is full (5 of 5)" |
| A player who already registered tries again | Refused: "You already submitted this registration (Approved)" |
| A second captain registers a team called "Team Alpha" | Refused before payment: "A team named "Team Alpha" already plays in this organization" (this was a defect earlier the same day, fixed; see F-1) |
| Roster lock set, then a new player registers for Team Bravo | Refused: "Rosters for Season 2026 are locked" |
| Roster lock set, then the captain invites a player | Refused: "Roster is locked for this season" |
| Generating Div A's schedule again after publishing | No duplicates: 12 games kept, 0 created |
| A goal entered before the game started | Refused |
| A goal whose assist is the scorer | Refused |
| A 3-minute penalty (only 2/4/5/10 exist) | Refused |
| A goal credited to a player from another team | Refused |
| Finalizing the same game twice | Refused: "already final"; standings not double counted |
| A goal after the game is final | Refused |
| A captain picks the **player** price for a **team** registration | **Accepted.** This is a defect (F-2) |

### 2.5 Schedule: 14 of 14 passed
- **Generated:** a double round robin per division, 12 games each, 36 games in all. Every pair of teams in a division meets exactly twice. Home/away is balanced (gap 0).
- **Published:** all 36 games.
- **Conflict checks** (read from the stored games):
  - no ice slot holds two games;
  - no surface has two overlapping games;
  - no team plays twice at the same time;
  - no team plays itself.

### 2.6 Game day: 25 of 25 passed
Six games, two per division. Each one: start, then goals with one or two assists, a tripping minor, and finalize.

| Game | Score | Ended |
|---|---|---|
| 1 | 3–1 | regulation |
| 2 | 3–2 | overtime |
| 3 | 4–2 | regulation |
| 4 | 1–0 | regulation |
| 5 | 2–3 | shootout |
| 6 | 5–1 | regulation |

- **Score:** it updated from the goal events after every goal.
- **Shootout:** the tied goals are entered as events, and the shootout winner's goal is added to the score. The product refuses to finalize when the two don't add up, and says so clearly.

### 2.7 Standings and leaders: 6 of 6 passed
- **Standings:** for every team that played, GP, W, L, OTL, GF and GA match the six results exactly. They updated automatically on finalize.
- **Leaders:** the leaders list names the top point scorer from the events.
- **Player stat lines:** goals and assists match the events for all 36 players who scored or assisted.

### 2.8 Browser destination checks: 8 of 8 passed
| Signed in as | App | Saw |
|---|---|---|
| Play2 Alpha (player) | Player app → Team | Team Alpha, 5 active players, "You" marked |
| Play2 Alpha | Player app → Schedule | Team Alpha's games against its division |
| Play2 Alpha | Player app → Stats | Own goals and assists (2 G, 2 A) |
| Capt Alpha (captain) | Captain app → Roster | All 5 players, captain included |
| Capt Alpha | Captain app → Schedule | The published games |
| Org admin | Org admin app → Season | Season 2026 with Div A, B, C, "In progress" |
| Org admin | Org admin app → Schedule | Loads, lists seasons |

Screenshots: `D:/tmp/e2e-season/shots/`.

---

## 3. Findings and bug report

Severity: **Blocker** (wrong money or data, or a broken core flow) · **Major** (a real user hits it) · **Minor** (wrong but has a workaround) · **UX** (works, but confusing).

| # | Severity | Area | Finding | Status |
|---|---|---|---|---|
| F-1 | Blocker | Team registration | **A team registration with a name already used in the organization was approved and paid, but no team was created, and nobody was told.** Team names are unique per organization, so the second insert failed and the error was swallowed. Every *returning* team (same name, next season) would have hit this. | **Fixed today** (commit cdd3aff). The captain's own returning team is now re-entered for the new season. Another captain's name is refused before payment. Any remaining failure is recorded on the registration and shown to the admin. Verified 8/8 on staging data. Deploys to staging with tonight's build. |
| F-2 | Major | Fees | **A captain can register a team on the $150 player price instead of the $1,200 team fee.** Prices have no "team" or "player" audience, so the funnel offers every price to everyone. | **Fixed the same evening** (7a7b4e62): each price now has an audience (team, player, free agent, any); the funnel lists only the path's prices and the server refuses a mismatch when the price is picked and again at payment. Verified on staging data. |
| F-3 | Major | Rosters | **Nobody gets a jersey number.** 58 active roster spots have none after approval (FR-3.4.2 asks for auto-assigned numbers). Rosters, lineups and scoresheets show "—". | **Fixed the same evening** (bf6ab9a9): the requested number if free, else the lowest free 1–99, captains included; simultaneous approvals cannot get the same number. Verified on staging data. |
| F-4 | Minor | Standings | **Teams that have not played yet are missing from the standings.** Div A shows 2 of its 4 teams. SportsEngine lists every team from day one at 0-0-0. | **Fixed the same evening** (ebabfbbc): every entered team shows from day one at 0, after the teams that played. Verified on staging data. |
| F-5 | UX | Schedules | **The player and captain schedules list the furthest game first** (30 Jan above 19 Jan). Players expect the next game at the top. | **Fixed the same evening** (bbb37900): Upcoming nearest first by default, Completed most recent first, on both the player and captain apps. Verified in a browser. |
| F-6 | Minor | Season setup | **Registration dates followed different rules on create and edit.** Correction after re-checking: create already accepted "today" (opens now). The real gap was that edit accepted any past date, even a newly typed one. Re-testing also found that saving the edit dialog without touching a date moved the stored time. | **Fixed 27 Oct** (400334bb, eaeb5e24): one rule on create and edit, in the dialog and the API. A date you set or change must be today or later; a date already saved stays. The fields show the rule. Untouched dates are no longer resent. Verified in a browser on staging. |
| F-7 | UX | Game day | **Shootout entry needs guidance on screen.** The tied goals are logged as goals, and the shootout winner's extra goal goes only on the score. The rule is correct and the error message is clear, but a scorekeeper will try to log the shootout goal as a goal first. | **Fixed 27 Oct** (8e9c0114): Finalize always offers Shootout, explains how shootout goals are entered, and on a tied score asks who won. The server adds that goal in the finalize transaction. Verified in a browser on staging: a 1–1 game finalized 2–1, ended "shootout". |
| F-8 | Minor (environment) | Infrastructure | **The staging database pool allows 15 clients in session mode.** With several test jobs running, two requests failed with a server error. The failed approval rolled back cleanly. Production traffic should be checked against the same limit. | **Checked 27 Oct, no change needed:** the production API connects through the transaction-mode pooler (port 6543), 4 connections per API instance; the database allows 60. The 15-client limit is the session pooler, used only by the test machine. Not load-tested on production. |

### Found by the same day's staging runs (other flows, already fixed)
- **Signed-in players were signed out everywhere when they registered.** The registration funnel's password check ended every session the person had. Fixed (06d3f0a) and proven against staging auth.
- **Schedule generation failed (500) on a real-size season.** It sent hundreds of ids in one request. Fixed with batching (36c7d75); live on staging.
- **Bracket generation could double-book ice** when a read failed. It now stops instead (36c7d75); live on staging.

---

## 4. Corrections needed (for the development team)

Items 1 to 4 were done the same evening. Items 5 to 8 were done on 27 Oct.

1. **F-2, team vs player prices.** Give each price an audience (team, player, free agent). The funnel then shows only the prices for the path chosen, and the server refuses a mismatched one at the pay step.
2. **F-3, jersey numbers.**
   - On approval, take the number the player asked for if it's free on that team.
   - Otherwise assign the lowest free number from 1 to 99.
   - Captains can change it (the inline edit exists).
   - Show "—" only when the team is out of numbers.
3. **F-4, standings.** Build each division's standings from its entered teams, not only from finalized games. Teams with no games show 0 in every column, ranked last by the tiebreak order.
4. **F-5, schedule order.** Default to upcoming games, nearest first. Completed games go on their own tab, most recent first.
5. **F-6, season dates.** Allow "opens now" on create, or use the same today-or-later rule on edit. Show the rule next to the field.
6. **F-7, shootout.** When "Shootout" is picked on finalize, show one line: "Log regulation and overtime goals as goals. The shootout winner gets one goal on the score." Offer a "Shootout winner" picker that adds that goal.
7. **F-8, database pool.** Confirm the production API connects through the transaction-mode pooler. Size the pool for peak registration traffic, such as the night registration opens.
8. **Keep this run as a regression test.** The script (`D:/tmp/e2e-season/run-season.mjs`) creates a full season under one tag. It should move into the repository's end-to-end suite, so every release repeats it.

---

## 5. Evidence

| Item | Where |
|---|---|
| Step-by-step log, part 1 (setup, teams, rosters, locks) | `D:/tmp/e2e-season/run-SMVPHKJ4E-part1.log` |
| Step-by-step log, part 2 (schedule, game day, standings) | `D:/tmp/e2e-season/run2.log` |
| All steps, findings and record ids (JSON) | `D:/tmp/e2e-season/run.json` |
| Standings and leaders as returned by the API | `D:/tmp/e2e-season/standings-api.json`, `leaders-api.json` |
| Browser checks | `D:/tmp/e2e-season/browser.json`, screenshots in `D:/tmp/e2e-season/shots/` |
| The earlier run that found F-1 | `D:/tmp/e2e-season/run-SMVPCNET9.log` |

**Staging records:**
- League `f10aa88b-5a8d-4ee1-8b07-35b2dd9908cb`
- Season `555c9260-f17b-4705-9636-2bdae848782f`

**How the run was executed:**
- **Part 1** (setup to roster lock) ran against an API build that has every fix, connected to the staging database.
- **Part 2** (schedule to standings) ran against the deployed staging API. Part 1's sign-in had expired after a 41-minute registration stage, so part 2 signed in again.

**Leftovers on staging:** earlier, interrupted runs of this test were renamed rather than deleted, so they can be inspected:
- "Test League Oct (run …)" leagues;
- "Team … (SMVP…)" teams.

---

## 6. Re-run on 27 October, after every fix

The whole season was run again on staging, in one pass against the deployed staging API, with the checks updated to expect the fixed behaviour (F-1 to F-7).

**Result:** 161 of 161 steps passed, 0 findings (run tag `SMVQXN672`, 372 s). 8 of 8 browser checks passed, each signed in as the real role on its own app.

The re-run found two new problems before it passed. Both are fixed:

| # | Severity | Finding | Status |
|---|---|---|---|
| F-9 | Blocker | **A new player was registered as another player with the same name.** A new account with no person record was matched by first and last name alone, in any organization, and the registration used that record even when another account owned it. In the re-run, 60 new players were rostered as the previous day's players; their own player app said "Not on a roster yet". | **Fixed 27 Oct** (24808dc8). A record owned by another account is never used. An unclaimed record (for example an imported roster) is claimed only when the name matches and the birth date matches where both are known. The re-run checks that every registration is for the registering account's own person: 0 mismatches. Production had no affected registrations (checked read-only). |
| F-10 | Minor | **Two leagues with the same name could exist in one organization.** Production already has 4 such sets. | **Fixed 27 Oct** (adeca2f5). Create and rename refuse a name a live league in the org already uses (409). The setup wizard flags it on the league step. Verified in a browser on staging. Existing duplicates are left as they are and can still be edited. |

**Evidence:** `D:/tmp/e2e-season/run-v2.log`, `run-SMVQXN672.json`, `run-SMVQXN672-browser.json`. The updated script is `D:/tmp/e2e-season/run-season-v2.mjs`. Team names now carry the run tag, because team names are unique per organization (F-1).

**Item 8 closed (27 Oct, 7fba1b4e):** the season run is in the repo as `pnpm test:season` (`tests/e2e/season/`). Run from the repo: 161 of 161 steps, 0 findings, 9 of 9 browser checks (run `SMVQZ58UM`). Output goes to `test-results-season/`.

**Also closed on 27 Oct:**
- **Push, end to end on staging:** the staging player turned push on in a browser, an org announcement went out, Mozilla's push service accepted it (201) and the browser showed the notification. Push was turned off again afterwards.
- **Licence checks:** `ID_CHECK_HASH_KEY` is set on sp-api (production and staging). A staging check returned 201 and stored a 64-character hash.
- **Staging leftovers:** the 9 "Test League Oct…" leagues and their seasons from these runs are archived, not deleted.

---

## 7. Production run, 27–28 October

The owner approved testing on production. Everything ran in **Smoke Test Org** (never PPHL's org), as the smoke-test users, through the production API. Every database query was read-only (a probe write was refused). Test accounts use `sportspulse.smoketest+…@gmail.com`, so no production mail bounced. The test leagues and seasons were archived afterwards through the API.

**Full season:** 160 of 160 steps passed, 0 findings (run `SMVR0173X`). Browser checks: 10 of 10, signed in as player, captain and org admin on the production apps.

**One new bug, fixed:**

| # | Severity | Finding | Status |
|---|---|---|---|
| F-11 | Major | **An org admin who runs two orgs got "This page is not here" for a season in their other org.** 14 record pages in the org app (season, league, division, form, game, 9 scheduling pages) treated anything outside the active org as missing, so links from emails or colleagues dead-ended. | **Fixed 28 Oct** (3d12a17e): a record in another org the admin manages switches the active org and opens. A record in an org they don't manage still shows "not found". Both verified in a browser on production. |

**Registration-night load (production):** two waves of players registering and paying at the same moment.

| Wave | Paid | Errors | Slowest step (p95) | Wall time |
|---|---|---|---|---|
| 20 at once | 20 / 20 | 0 | pay 1.7 s | 6.2 s |
| 40 at once | 40 / 40 | 0 | pay 5.3 s, start 2.6 s | 10.6 s |

Database connections peaked at 37 of 60 (16 active). Not tested: more than 40 at once. At 40, pay and account creation slow down noticeably, so a much bigger burst should be tested before a larger league opens registration.

**Repeat it:** `SEASON_TARGET=production pnpm test:season` and `SEASON_TARGET=production node tests/e2e/season/load.mjs` (see `tests/e2e/README.md`).
