# Phase 33 — Scoring System, Star Ratings & Lifetime Statistics Report

**Project:** Molten-Slag Commutator  
**Workspace:** `D:\Crucible-Commutator`  
**Date:** 2026-12-13  

---

## 1. Scoring Formula

Implemented [ScoringSystem.js](file:///d:/Crucible-Commutator/src/gameplay/ScoringSystem.js) (`MAX_LEVEL_SCORE = 99,999`) wired into [main.js](file:///d:/Crucible-Commutator/src/main.js). Every score component comes directly from active gameplay telemetry (`SlagSystem`, `CircuitSimulator`, `LevelTimer`, brush/switch inputs):

- **Live Run Score (HUD `OUTPUT SCORE` during `PLAYING`):**
  - `clearedSlagCount × 150 + min(800, round(validDcDurationSec × 12))`
  - Frozen while `PAUSED`, resets to `0` on `restartLevel()` or `exitLevel()`.
- **Final Completed Run Score (computed once via latched `evaluateCompletion()` on `WIN`):**
  1. **Completion Base (`completionBonus`):** `500 + levelId × 100` (`600` on Hall 1 up to `1,500` on Hall 10), rewarding hall difficulty consistently.
  2. **Slag Cleared (`slagScore`):** `clearedSlagCount × 150`.
  3. **Valid DC Delivery (`dcScore`):** `min(800, round(validDcDurationSec × 12))` (capped at `800` so stalling cannot beat faster clears).
  4. **Time Remaining Bonus (`timeBonus`):** `round(remainingSec × 12)`, directly rewarding quicker clears.
  5. **Efficiency Bonus (`efficiencyBonus`):** `round(clamp(stabilityRatio × 0.65 + controlRatio × 0.35, 0.2, 1) × 400)` where `controlRatio` grants full marks within a generous `totalSlag × 2 + 8` input budget and gently penalizes excessive spam (`0.04` per extra input, floor `0.25`).
- **Failed / Abandoned Rules:** `LOSE` (`_handleLevelLose`) and mid-run `exitLevel()` / `restartLevel()` award **0 score** and **0 stars**. Duplicate completion calls are ignored via `_runOutcomeRecorded` and `ScoringSystem._completionEvaluated`.

---

## 2. Three-Star Rating Thresholds & Performance Logic

- **Performance Percentage (`1–100%`):**
  - `parRemainingRatio(levelId) = clamp(0.70 - (levelId - 1) × 0.038, 0.34, 0.72)` (calibrated from measured optimal Level 1–10 timings so players have generous room for 3 stars without requiring perfection).
  - `paceScore = clamp(remainingRatio / parRemainingRatio, 0, 1) × 78`
  - `controlScore = controlRatio × 17`
  - `stabilityScore = stabilityRatio × 5` (weighted lightly so high-gap/vent rotors on Halls 7–10 remain 3-star achievable cleanly).
  - `performancePct = clamp(round(paceScore + controlScore + stabilityScore), 1, 100)`
- **Thresholds (`STAR_THRESHOLDS`):**
  - **1 Star (`★☆☆`):** Complete the level (`performancePct < 55`).
  - **2 Stars (`★★☆`):** `performancePct >= 55`.
  - **3 Stars (`★★★`):** `performancePct >= 82`.
- **Preservation:** Replaying can improve a hall's `bestScore` and `stars`, while lower scores/stars never overwrite higher records. Campaign completion (`campaignCompleted`) stays independent of earning all `30` stars.

---

## 3. Save Schema Changes & Migration Behavior

Extended [SaveManager.js](file:///d:/Crucible-Commutator/src/storage/SaveManager.js) (`SAVE_VERSION = 2` on existing key `molten_slag_commutator_save_v1`):

- **Per-Level Record (`levels[1..10]`):** Added `lastScore` alongside `completed`, `bestScore` (`0..99,999`), `stars` (`0..3`), `bestTime`, and `bestPerformance` (`0..100`).
- **Lifetime `stats`:** Added `totalFailedRuns` (migrating cleanly from legacy `totalBlackouts` while keeping `totalBlackouts` synced), `latestRunScore`, `totalSlagCleared`, and `totalDcDeliveredSec` alongside `totalRuns`, `totalWins`, `totalScore`, `bestPerformance`, `totalDcDelivered`, `totalSwitchesToggled`, and `totalBrushRepositions`.
- **Migration & Clamping (`_normalize()`):** Safely migrates v1 saves without dropping unlocks/completions/records, ignores out-of-range level keys (`> 10`), enforces `unlockedLevel` bounds (`1–10`, never Level 11), clamps all numeric fields against negative/NaN/overflow values (`MAX_STAT_VALUE = 99,999,999`), guarantees `totalRuns >= totalWins + totalFailedRuns`, and falls back gracefully on malformed JSON.

---

## 4. UI Updates (`WIN`, `Dashboard`, `Statistics`)

- **Win Modal ([index.html](file:///d:/Crucible-Commutator/index.html), [UIManager.js](file:///d:/Crucible-Commutator/src/ui/UIManager.js), [hud.css](file:///d:/Crucible-Commutator/css/hud.css)):** Now displays **Level Score**, **Stars Earned**, **Previous Best**, conditional **NEW PERSONAL BEST** badge, **Time Taken**, **Time Remaining**, and **Objectives**, while preserving Hall 10's `CAMPAIGN COMPLETE` messaging, **Restart Level**, and **Return to Dashboard**.
- **Dashboard ([index.html](file:///d:/Crucible-Commutator/index.html), [MenuController.js](file:///d:/Crucible-Commutator/src/ui/MenuController.js)):** Displays **Campaign Progress** (`X / 10 (XX%)`), **Levels Completed (`X / 10`)**, **Total Stars (`X / 30`)**, **Campaign Score**, **Completion Rate**, **Best Performance**, and **Current Unlocked Level**, plus stars and best scores in the preview list and 10-hall Level Selection grid.
- **Statistics Screen ([StatsController.js](file:///d:/Crucible-Commutator/src/ui/StatsController.js), [menus.css](file:///d:/Crucible-Commutator/css/menus.css)):** Displays **Total Runs**, **Total Wins**, **Failed Runs**, **Slag Cleared**, **Lifetime Score**, **Total Stars (`X / 30`)**, **Best Performing Hall**, **Best Level Score**, **Mirror Switches**, **Brush Repositions**, **Valid DC Delivered**, and **Campaign Status**, plus per-hall `BEST` / `LAST` / `bestPerformance%` / star rows and `0`/`—` empty states on fresh saves.

---

## 5. Testing & UI Verification Results

- **`node tests/scoring_regression.mjs`:** **PASS** — verified live scoring, `MAX_LEVEL_SCORE` clamp, restart reset, duplicate-win latching, 1★/2★/3★ thresholds, full 10-hall `1/60s` simulation (all 10 halls achieve 3★ cleanly: `2,534` on Hall 1 through `4,680` on Hall 6 and `4,461` on Hall 10), failed-run 0-score behavior, replay preservation, v1 migration, malformed JSON/overflow recovery, independent 10-star campaign completion, and Level 11 rejection.
- **`node tests/campaign_regression.mjs` & `node tests/feedback_regression.mjs`:** **PASS**.
- **Live Chrome QA (`task-1268`):**
  - Verified fresh empty states on `Stats` & `Dashboard`, HUD score reset on restart (`18 → 1`), freeze on pause, genuine Level 1 completion in real time (`2,534`, `★★★ (3/3)`, `NEW PERSONAL BEST`, `00:12.5` taken / `01:47.5` left), immediate Dashboard/Stats updates, and `Page.reload()` persistence (`consoleErrors: []`, `pageExceptions: []`, `failedRequests: []`).
  - Verified `Dashboard`, `Stats`, and `WIN` modal (including `999,990` campaign score / `99,999,999` lifetime score stress probe) across `1280×720`, `1440×900`, and `390×844` emulation with `noOverflowX: true`, `kpiOverflow: false`, and full button visibility.
- **Static Checks:** `node --check` & ES import check across `45` `.js`/`.mjs` files (`brokenImports: []`); `git diff --check` exited `0`.

---

## 6. Known Limitations

- Achievements, online leaderboards/accounts, keybind remapping UI, multi-rotor/multi-mirror configurations, and zero-stability blackout loss remain outside current scope.
- `390×844` mobile verification used Chrome DevTools viewport emulation rather than physical mobile hardware.

---

## 7. Modified & Added Files

- Added: [ScoringSystem.js](file:///d:/Crucible-Commutator/src/gameplay/ScoringSystem.js), [scoring_regression.mjs](file:///d:/Crucible-Commutator/tests/scoring_regression.mjs), [PHASE33_SCORING_STATISTICS_REPORT.md](file:///d:/Crucible-Commutator/docs/PHASE33_SCORING_STATISTICS_REPORT.md)
- Modified: [SaveManager.js](file:///d:/Crucible-Commutator/src/storage/SaveManager.js), [main.js](file:///d:/Crucible-Commutator/src/main.js), [UIManager.js](file:///d:/Crucible-Commutator/src/ui/UIManager.js), [MenuController.js](file:///d:/Crucible-Commutator/src/ui/MenuController.js), [StatsController.js](file:///d:/Crucible-Commutator/src/ui/StatsController.js), [index.html](file:///d:/Crucible-Commutator/index.html), [css/hud.css](file:///d:/Crucible-Commutator/css/hud.css), [css/menus.css](file:///d:/Crucible-Commutator/css/menus.css), [FINAL_RELEASE_REPORT.md](file:///d:/Crucible-Commutator/docs/FINAL_RELEASE_REPORT.md)
