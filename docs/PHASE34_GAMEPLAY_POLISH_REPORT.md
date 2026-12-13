# Phase 34 — Scoring Balance, Gameplay Polish & Progression UX Report

**Project:** Molten-Slag Commutator  
**Workspace:** `D:\Crucible-Commutator`  
**Date:** 2026-12-13  

---

## 1. Scoring Calibration Findings

Benchmarking [ScoringSystem.js](file:///d:/Crucible-Commutator/src/gameplay/ScoringSystem.js) across 5 realistic performance tiers (`Min`, `Slow`, `Avg`, `Eff`, `Excel`) on all 10 halls exposed two calibration imbalances from Phase 33:

1. **Stalling / DC Yield Ratio:** `PER_VALID_DC_SEC` (`12`) equaled `PER_SECOND_REMAINING` (`12`), and on Halls 8–10 `Eff` briefly outscored `Excel` in synthetic stability probes before capping `dcScore`.
2. **Saturated `parRemainingRatio`:** Setting `parRemainingRatio(levelId) = 0.70 - (id - 1) × 0.038` pushed `Avg` runs on Hall 6 to `81%` (one point below `82%`) while saturating `Eff` at `98%`.

### Performance Tiers & Calibrated Outputs (`calibration_regression.mjs`)

After tuning weights to `PER_VALID_DC_SEC = 10` (`MAX_VALID_DC_SCORE = 600`), `PER_SECOND_REMAINING = 15`, and `parRemainingRatio(id) = clamp(0.78 - (id - 1) × 0.036, 0.45, 0.78)`:

| Hall | Min (`2s` left) | Slow (`72%` spare used) | Avg (`45%` spare used) | Eff (`16%` spare used, 1 extra) | Excel (optimal) |
| --- | --- | --- | --- | --- | --- |
| 1 | `1★ / 1,282` | `1★ / 1,665` | `2★ / 2,176` (`68%`) | `3★ / 2,550` (`96%`) | `3★ / 2,754` (`99%`) |
| 2 | `1★ / 1,637` | `1★ / 2,120` | `2★ / 2,727` (`72%`) | `3★ / 3,206` (`98%`) | `3★ / 3,467` (`99%`) |
| 3 | `1★ / 2,119` | `1★ / 2,688` | `2★ / 3,356` (`71%`) | `3★ / 3,899` (`98%`) | `3★ / 4,196` (`99%`) |
| 4 | `1★ / 2,669` | `1★ / 3,418` | `2★ / 4,065` (`72%`) | `3★ / 4,686` (`97%`) | `3★ / 5,024` (`97%`) |
| 5 | `1★ / 2,919` | `1★ / 3,550` | `2★ / 4,118` (`69%`) | `3★ / 4,652` (`97%`) | `3★ / 4,944` (`97%`) |
| 6 | `1★ / 3,169` | `1★ / 3,760` | `2★ / 4,307` (`71%`) | `3★ / 4,819` (`97%`) | `3★ / 5,099` (`97%`) |
| 7 | `1★ / 3,260` | `1★ / 3,662` | `2★ / 4,069` (`65%`) | `3★ / 4,488` (`94%`) | `3★ / 4,715` (`95%`) |
| 8 | `1★ / 3,348` | `1★ / 3,666` | `2★ / 4,015` (`63%`) | `3★ / 4,371` (`91%`) | `3★ / 4,563` (`95%`) |
| 9 | `1★ / 3,413` | `1★ / 3,674` | `2★ / 3,968` (`60%`) | `3★ / 4,264` (`86%`) | `3★ / 4,423` (`95%`) |
| 10 | `1★ / 3,710` | `1★ / 3,989` | `2★ / 4,294` (`62%`) | `3★ / 4,603` (`88%`) | `3★ / 4,769` (`95%`) |

- Note on optimal deterministic campaign runs (`scoring_regression.mjs`): Deterministic bots still earn `3★` across all 10 halls (`2,840–5,110`) because they run the exact shortest angle routes in zero hesitation time; human `Avg` (`60%–72%`) now reliably lands in `2★`, `Slow` (`34%–39%`) and `Min` (`8%–9%`) land in `1★`, and `Eff` (`86%–98%`) earns `3★` without requiring perfection.

---

## 2. Final Star-Rating Formula & Score Exploit Checks

- **Final Score Formula (`ScoringSystem.js`):**
  - `totalScore = clamp(completionBonus + slagScore + dcScore + timeBonus + efficiencyBonus, 0, 99999)`
  - `completionBonus = 500 + levelId × 100`, `slagScore = cleared × 150`, `dcScore = min(600, round(validDcDuration × 10))`, `timeBonus = round(remainingSec × 15)`, `efficiencyBonus = round(clamp(stabilityRatio × 0.65 + controlRatio × 0.35, 0.2, 1) × 400)`.
- **Thresholds:** `1★` (`< 55%`), `2★` (`>= 55%`), `3★` (`>= 82%`).
- **Verified Exploit Protections:**
  - *Waiting/Stalling:* Because `PER_SECOND_REMAINING = 15 > PER_VALID_DC_SEC = 10`, stalling loses at least `5 pts/sec` even at `100%` DC duty cycle (verified in `calibration_regression.mjs`).
  - *Control Spamming:* Actions beyond `totalSlag × 2 + 8` reduce `controlRatio` (`-0.04` per extra toggle, floor `0.25`), lowering both score and performance percentage.
  - *Pause / Restart / Duplicate / Abandon / Replay:* Score freezes during `PAUSED`, resets to `0` on `restartLevel()`, latches once via `_completionEvaluated` & `_runOutcomeRecorded`, awards `0` on failed/abandoned attempts, and never downgrades prior `bestScore` or `stars` on lower replays.

---

## 3. Win Screen Navigation (`Next Level`)

- Added `#win-btn-next` to `#screen-win` in [index.html](file:///d:/Crucible-Commutator/index.html), wired to `MoltenSlagApp.nextLevel()` ([main.js](file:///d:/Crucible-Commutator/src/main.js)) and [UIManager.js](file:///d:/Crucible-Commutator/src/ui/UIManager.js).
- For Halls `1–9` (when unlocked), displays `Next Level (HALL 02)`..`Next Level (HALL 10)` and launches cleanly with fresh timer, mirror state, zero paused/shake leaks, and non-duplicated ambient audio (`ambientLoopCount === 1`).
- For Hall `10`, `#win-btn-next` stays strictly hidden while keeping `CAMPAIGN COMPLETE`, `Restart Level`, and `Return to Dashboard`.

---

## 4. Dashboard, Level Selection & Statistics Polish

- **Dashboard ([MenuController.js](file:///d:/Crucible-Commutator/src/ui/MenuController.js), [index.html](file:///d:/Crucible-Commutator/index.html)):** Replaced duplicate `COMPLETION RATE` card with `CAMPAIGN STATUS` (`NOT STARTED` / `IN PROGRESS` / `COMPLETE`) since `.progress-block` already displays `X / 10 (XX%)`. Preview items now display distinct `CLEARED` (green), `OPEN` (cyan), and `LOCKED` pills plus stars.
- **Level Selection ([MenuController.js](file:///d:/Crucible-Commutator/src/ui/MenuController.js), [menus.css](file:///d:/Crucible-Commutator/css/menus.css)):** Clearly distinguishes three states across all 10 cards: `COMPLETED` (green highlight/badge), `UNLOCKED` (amber/cyan active border), and `LOCKED` (muted).
- **Statistics Screen ([StatsController.js](file:///d:/Crucible-Commutator/src/ui/StatsController.js), [index.html](file:///d:/Crucible-Commutator/index.html), [menus.css](file:///d:/Crucible-Commutator/css/menus.css)):** Divided cleanly into **Lifetime Operator Telemetry** (8 cumulative cards), **Campaign Standings & Bests** (5 cards including `TOTAL STARS / 30`, `CAMPAIGN BEST SCORE`, `BEST PERFORMING HALL`, `BEST LEVEL SCORE`, `CAMPAIGN STATUS`), and **Per-Hall Records** (`CLEARED` / `OPEN` / `LOCKED` badge + clean flex spacing).

---

## 5. Responsive & Live Chrome Verification (`task-1315`)

- **Real-Time Browser Flow (`1280×720`):** Played Hall 1 (`2,840`, `3★`) → clicked `#win-btn-next` (`Next Level (HALL 02)`) → verified clean Hall 2 launch (`02:29.8`, `m1Deg: 0`, `ambientLoopCount: 1`, `shakeActive: false`) → played Hall 2 (`3,544`, `3★`) → verified Level Select cards `1–2` `COMPLETED`, `3` `UNLOCKED`, `4–10` `LOCKED`, and split Stats cards (`6 / 30` stars, `6,384` lifetime/campaign score).
- **Responsive Viewport Matrix (`1280×720`, `1440×900`, `390×844` emulation):** Confirmed `noOverflowX: true` on all 7 menu screens (`MENU`..`CREDITS`) plus Hall 10 `WIN` modal (`nextBtnHidden: true`, `fitsViewport: true`), zero console errors, zero page exceptions, and zero failed network requests. *(Hall 10 `WIN` modal check used an unlocked test state override strictly for viewport/visibility verification.)*

---

## 6. Automated Regression Results

- `node tests/campaign_regression.mjs`: **PASS**
- `node tests/feedback_regression.mjs`: **PASS**
- `node tests/scoring_regression.mjs`: **PASS**
- `node tests/calibration_regression.mjs`: **PASS**
- Static `node --check` + ES import check + `git diff --check`: **PASS**

---

## 7. Remaining Limitations

- Achievements, online leaderboards/accounts, custom keybind remapping UI, multi-rotor/multi-mirror configurations, and zero-stability blackout loss remain outside current scope.
- Physical mobile handheld testing was not conducted (`390×844` used Chrome DevTools emulation).

---

## 8. Modified & Added Files

- Added: [calibration_regression.mjs](file:///d:/Crucible-Commutator/tests/calibration_regression.mjs), [PHASE34_GAMEPLAY_POLISH_REPORT.md](file:///d:/Crucible-Commutator/docs/PHASE34_GAMEPLAY_POLISH_REPORT.md)
- Modified: [ScoringSystem.js](file:///d:/Crucible-Commutator/src/gameplay/ScoringSystem.js), [scoring_regression.mjs](file:///d:/Crucible-Commutator/tests/scoring_regression.mjs), [main.js](file:///d:/Crucible-Commutator/src/main.js), [UIManager.js](file:///d:/Crucible-Commutator/src/ui/UIManager.js), [MenuController.js](file:///d:/Crucible-Commutator/src/ui/MenuController.js), [StatsController.js](file:///d:/Crucible-Commutator/src/ui/StatsController.js), [index.html](file:///d:/Crucible-Commutator/index.html), [css/menus.css](file:///d:/Crucible-Commutator/css/menus.css), [FINAL_RELEASE_REPORT.md](file:///d:/Crucible-Commutator/docs/FINAL_RELEASE_REPORT.md)
