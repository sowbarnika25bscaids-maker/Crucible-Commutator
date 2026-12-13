# Phase 31 — Real Gameplay Validation & Player Experience Audit Report

**Project:** Molten-Slag Commutator  
**Workspace:** `D:\Crucible-Commutator`  
**Audit Date:** 2026-12-13  

---

## 1. Testing Environment

- **Runtime Engine:** Headless Google Chrome controlled over Chrome DevTools Protocol (`CDP`) against a local Node HTTP static server (`127.0.0.1`), using isolated temporary browser profiles (`--user-data-dir`) and cleared `localStorage` so existing user save data was untouched.
- **Node Runtime:** Node.js `v24.18.0` for syntax checks, static import checks, and deterministic `1/60s` regression simulation (`tests/campaign_regression.mjs`).
- **Viewports Tested:** Desktop `1280×720` (1:1 canvas), Desktop `1440×900`, and Chrome DevTools mobile viewport emulation `390×844` (`deviceScaleFactor: 2`, `mobile: true`). *No physical mobile hardware was tested.*

---

## 2. Actual Controls Verified

Verified directly from [main.js](file:///d:/Crucible-Commutator/src/main.js) and [InputManager.js](file:///d:/Crucible-Commutator/src/core/InputManager.js) and exercised via genuine CDP mouse/pointer and keyboard events:

- **Brush Toggling (`BRUSH-1` / `BRUSH-2`):** Clicking either brush station on the canvas (`left click`) and pressing keys `1` (`Digit1`) / `2` (`Digit2`) toggles engagement (`engaged ↔ lifted`), immediately updating `#hud-circuit-state-pill` and contact indicators.
- **Mirror Switch (`SW-1` → `M1`):** Clicking `SW-1` on the canvas (`left click`, debounced at `40ms`) and pressing `Space` rotates `M1` clockwise by `45°` across 8 discrete steps (`0°–315°`).
- **Pause / Resume:** `P` (`KeyP`), `Escape`, HUD `Pause`, and modal `#pause-btn-resume`.
- **Restart / Retry:** HUD `Restart`, `R` (`KeyR`), and `#lose-btn-retry` on the `TIME EXPIRED` modal.
- **UI Navigation:** Main Menu buttons, `Dashboard` (`#dash-btn-continue`, `#dash-btn-all-levels`), `Level Selection` cards (locked toast blocking + unlocked launch), `Settings` (`Restore Defaults`), `Statistics`, `How to Play`, `Credits`, and `← BACK` (`Pause → Settings → Back` returns cleanly to `PAUSED`). Note: `.nav-quick-links` header shortcuts intentionally hide below `640px` (`css/menus.css`), where mobile navigation uses `#dash-btn-all-levels` and `← BACK`.

---

## 3. Level-by-Level Real-Time Browser Gameplay Results (`1280×720`)

All **10 campaign levels (`HALL 01` → `HALL 10`)** were played sequentially from a fresh profile (`0 / 10` unlocked) in real wall-clock time (`8m12s` total, `0` console errors, `0` page exceptions, `0` failed requests) using genuine UI clicks, canvas brush/`SW-1` pointer clicks, and `Space`/`Digit2`/`KeyP`/`KeyR` keyboard events—without injected save states, direct gameplay method calls, or forced WIN states:

| Level | Launch Path | Genuine Completion Time | Wall Time | Brush Test (`B1` Click + `Digit2`) | Pause Freeze | Restart Verified | Mirror Ops (`SW-1`/`Space`) | Unlocked Progress After Exit |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **1 (`HALL 01`)** | Dashboard `Continue` (Tutorial skipped) | `00:12.5` (`2 / 2`) | `16.1s` | Pass (`NEGATIVE ONLY` / `DISCONNECTED`) | Pass | Pass (`#hud-btn-restart`: `01:58.1` → `01:59.8`) | `6` ops | `1 / 10` (`HALL 02` unlocked) |
| **2 (`HALL 02`)** | Level Select card `[data-level-id="2"]` | `00:11.4` (`3 / 3`) | `12.8s` | Pass (`NEGATIVE ONLY` / `DISCONNECTED`) | Pass | — | `6` ops *(after fix)* | `2 / 10` (`HALL 03` unlocked) |
| **3 (`HALL 03`)** | Dashboard `Continue` | `00:23.4` (`5 / 5`) | `24.4s` | Pass (`NEGATIVE ONLY` / `POSITIVE ONLY`) | Pass | — | `6` ops | `3 / 10` (`HALL 04` unlocked) |
| **4 (`HALL 04`)** | Level Select card `[data-level-id="4"]` | `00:29.1` (`8 / 8`) | `30.4s` | Pass (`DISCONNECTED` / `DISCONNECTED`) | Pass | — | `6` ops | `4 / 10` (`HALL 05` unlocked) |
| **5 (`HALL 05`)** | Dashboard `Continue` | `00:46.3` (`9 / 9`) | `48.7s` | Pass (`NEGATIVE ONLY` / `POSITIVE ONLY`) | Pass | Pass (`KeyR`: `03:18.4` → `03:19.8`) | `7` ops | `5 / 10` (`HALL 06` unlocked) |
| **6 (`HALL 06`)** | Level Select card `[data-level-id="6"]` | `00:46.7` (`10 / 10`) | `47.6s` | Pass (`DISCONNECTED` / `NEGATIVE ONLY`) | Pass | — | `7` ops | `6 / 10` (`HALL 07` unlocked) |
| **7 (`HALL 07`)** | Dashboard `Continue` | `01:00.8` (`10 / 10`) | `61.9s` | Pass (`DISCONNECTED` / `DISCONNECTED`) | Pass | — | `5` ops | `7 / 10` (`HALL 08` unlocked) |
| **8 (`HALL 08`)** | Level Select card `[data-level-id="8"]` | `01:09.9` (`10 / 10`) | `71.4s` | Pass (`DISCONNECTED` / `NEGATIVE ONLY`) | Pass | — | `4` ops | `8 / 10` (`HALL 09` unlocked) |
| **9 (`HALL 09`)** | Dashboard `Continue` | `01:17.1` (`10 / 10`) | `78.0s` | Pass (`DISCONNECTED` / `DISCONNECTED`) | Pass | — | `4` ops | `9 / 10` (`HALL 10` unlocked) |
| **10 (`HALL 10`)** | Level Select card `[data-level-id="10"]` | `01:28.5` (`11 / 11`) | `91.2s` | Pass (`DISCONNECTED` / `DISCONNECTED`) | Pass | Pass (`#hud-btn-restart`: `02:53.4` → `02:54.8`) | `6` ops | `10 / 10` (`CAMPAIGN COMPLETE`) |

- **Campaign Completion & Persistence:** Level 10 triggered `CAMPAIGN COMPLETE` (`ALL 10 FOUNDRY HALLS CLEARED`), capped at `10` level cards (no Level 11), and persisted `10 / 10` after `Page.reload()`.
- **Pre-Campaign Lock Check:** Clicking locked `[data-level-id="2"]` from a fresh save displayed `"HALL 02 (Copper Pour No. 2) is locked. Complete Hall 01 to unlock."` and stayed in `LEVEL_SELECT`.
- **Real-Time Timer Expiration (`LOSE` + `RETRY LEVEL`):** Tested Level 1 in a fresh Chrome session with Brush 1 lifted (`Digit1`). Low-time warning `.low-time` activated below `20s` (`00:19.8`), `#screen-lose` (`TIME EXPIRED`, `02:00.0`, `0 / 2`) appeared naturally at `120.2s` wall time, and `#lose-btn-retry` cleanly restored `PLAYING` (`01:59.9`) without unlocking Hall 2.

---

## 4. Genuine Real-Time Gameplay vs. Partial / Layout Probes

- **Genuinely completed via real-time inputs:** All **10 levels (`HALL 01`–`HALL 10`)** at `1280×720` WIN + Level 1 `120s` `LOSE` & `RETRY LEVEL`.
- **Partially tested / emulated layout checks (using explicit `unlockLevel(10)` test profile only for layout/input checks, not claimed as full playthroughs):** `1440×900` desktop Level 10 canvas pointer/key responsiveness + modal check, and `390×844` Chrome mobile viewport emulation Level 1 & Level 10 canvas pointer responsiveness + menu/modal layout checks.
- **Deterministic simulation (`1/60s`):** Full 10-level route timings & zero-input rejection checks in [campaign_regression.mjs](file:///d:/Crucible-Commutator/tests/campaign_regression.mjs).

---

## 5. Difficulty, Mechanics, and Usability Findings

1. **Difficulty Progression & Time Pressure:** Pacing scales cleanly from `00:12.5` / `120s` on Hall 1 up to `01:28.5` / `175s` on Hall 10 (`~50%` safety margin remaining in optimal play), driven by faster rotor speed (`0.78 -> 1.40 rad/s`), narrower conductive windows (`VALID_DC` duty cycle dropping from `60.8%` on Hall 1 to `24.5%` on Hall 10), moving mirror/switch coordinates in Halls 7–10, and multi-stop beam routing.
2. **Brush Switching Mechanic Note (Design Observation, Non-Blocking):** Static `VALID_DC` duty-cycle measurement shows `0%` `SHORT_CIRCUIT` occurrences across all 10 halls when both brushes remain engaged (`24.5%–60.8%` `VALID_DC` uptime). Lifting a brush cleanly interrupts polarity to `POSITIVE_ONLY`/`NEGATIVE_ONLY`/`DISCONNECTED` and lets players inspect controls, though keeping both brushes engaged maximizes power throughput without risking a short circuit.
3. **Top HUD Partial Overlap on `(774, 54)` in Halls 2, 3, and 4 at `1280×720`:** Measured DOM rects show `.hud-telemetry-cluster` covers `left: 456..852, top: 14..65`, while targets `h2-slag-2`, `h3-slag-3`, and `h4-slag-7` sit at `(774, 54)` (`top: 16..92`), meaning the upper portion of those hazards sits behind the `SCORE` HUD card on `1280×720` (with the lower edge, `'bottom'` badge, and beam path remaining visible). Left untouched to avoid altering calibrated level geometry (`beam.bounds.minY = 54`).
4. **Post-Win Flow Convenience:** `#screen-win` offers `Restart Level` and `Return to Dashboard` rather than a direct `Next Level` button (returning to Dashboard + `Play / Continue` works reliably across all 10 levels).
5. **Settings Scroll Fold at `1280×720`:** `#menu-shell` scrolls (`scrollHeight: 834` vs `720`) so `#settings-btn-defaults` starts slightly below the fold (`btnTop: 739`) and requires scrolling down to click.

---

## 6. Reproducible Defect Fixed

### Defect 1 — Level 2 (`HALL 02`) Zero-Input Auto-Win
- **Reproduction Steps:** Start a fresh save, clear Level 1 to unlock Level 2, launch `HALL 02 — Copper Pour No. 2`, and perform zero keyboard or pointer inputs.
- **Expected Behavior:** The player should have to operate at least Mirror `M1` (`Space` / `SW-1`) to route the reflected beam onto `h2-slag-1` and `h2-slag-2`, matching Hall 02's description (`"Route the reflected beam across two cooling slag crusts and maintain valid DC."`).
- **Actual Behavior:** Verified in Chrome (`repro_l2.mjs`) before the fix: `LEVEL 2 COMPLETE` triggered automatically at `00:11.4` (`11580ms` wall time) with zero inputs.
- **Root Cause:** [level02.js](file:///d:/Crucible-Commutator/src/levels/data/level02.js) initialized `h2-mirror-1` at `initialStep: 6` (`270°`), pointing directly along the `(-1, -1)` solution ray containing both `h2-slag-1` `(904, 184)` and `h2-slag-2` `(774, 54)`, while both brushes started engaged.
- **Smallest Safe Fix:** Changed `initialStep: 6` to `initialStep: 0` in [level02.js](file:///d:/Crucible-Commutator/src/levels/data/level02.js#L70) (matching Halls 1, 3, 4, and 5) and updated the Hall 2 `Initial M1` table cell in [FINAL_RELEASE_REPORT.md](file:///d:/Crucible-Commutator/docs/FINAL_RELEASE_REPORT.md#L46).
- **Regression Test Added:** Created [campaign_regression.mjs](file:///d:/Crucible-Commutator/tests/campaign_regression.mjs), asserting that zero inputs cannot complete any level `1..10`, verifying `1/60s` route completion for all 10 levels (`12.52s`–`87.45s`), `LevelLoadError` on Level 11, and `SaveManager` progression.
- **Retest:** Re-verified both Level 1 and fixed Level 2 in live Chrome (`00:12.5` and `00:11.4` after 6 `SW-1`/`Space` ops) and passed [campaign_regression.mjs](file:///d:/Crucible-Commutator/tests/campaign_regression.mjs).

---

## 7. Responsive Viewport Findings

- **Desktop `1440×900`:** Canvas scales to `1440×810` cleanly (`noOverflowX: true`), Level 10 canvas clicks (`SW-1` `135° → 180°`, `B1` lift → `DISCONNECTED`), `Escape` pause modal fits within viewport (`modalFits: true`).
- **Mobile Viewport Emulation `390×844` (Chrome DevTools emulation, not physical device):** Canvas sits cleanly (`bottom: 371`) above `#tutorial-panel` (`top: 381`, `overlapsCanvas: false`) and `.hud-left-stack` (`top: 381..739 < bsTop: 787`). Real pointer clicks on scaled `390×219` canvas reliably hit both `SW-1` (`0° → 45°`) and `BRUSH-1` (`engaged: true → false`). Pause modal (`350×346`) fits comfortably, Level 10's 11 objectives render cleanly (`objScrollH: 304`, `objClientH: 304`), and `How to Play`, `Stats`, and `Credits` have `noOverflowX: true`.

---

## 8. Regression & Static Check Results

- **`node tests/campaign_regression.mjs`:** **PASS** (`zeroInputWon === false` across Levels `1–10`; all 10 routes completed before timer limits; `loadLevel(11)` rejected; `SaveManager` progression `1..10` + `campaignCompleted` verified).
- **`node --check` & Import Scan:** **PASS** (`41` JS/MJS files across `src/` and `tests/`, `brokenImports: []`).
- **Chrome Telemetry:** `consoleErrors: []`, `pageExceptions: []`, `failedRequests: []` across walkthrough and responsive runs.
- **`git diff --check`:** **PASS** (exit code `0`).

---

## 9. Remaining Limitations

As previously documented in [FINAL_RELEASE_REPORT.md](file:///d:/Crucible-Commutator/docs/FINAL_RELEASE_REPORT.md), Web Audio playback, runtime camera screen shake, numeric scoring/stars/lifetime stats updates, achievements, custom keybinding remapping, multi-rotor/multi-mirror setups, and zero-stability blackout failure remain outside the current implementation scope. Physical mobile touchscreen hardware remains untested.

---

## 10. Final Recommendation

Approve the Phase 31 validation findings and the targeted Level 2 `initialStep: 0` defect fix (`M src/levels/data/level02.js`, `M docs/FINAL_RELEASE_REPORT.md`, plus `tests/campaign_regression.mjs` and `docs/PHASE31_REAL_GAMEPLAY_VALIDATION_REPORT.md`) for release commitment after user review.
