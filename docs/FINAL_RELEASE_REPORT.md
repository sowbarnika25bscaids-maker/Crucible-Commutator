# Molten-Slag Commutator — Final Release Report

**Release Candidate:** 10-Hall Campaign Release Candidate (`Phase 30`)  
**Workspace:** `D:\Crucible-Commutator`  
**Target Platform:** Modern Desktop and Mobile Web Browsers (Chrome / Edge / Firefox via HTTP)

---

## 1. Project Overview

**Molten-Slag Commutator** is a single-screen 2D industrial action-puzzle browser game set inside foundry smelting halls. Each level challenges the player to keep a rotating commutator delivering valid Direct Current (`VALID_DC`), rotate an angled mirror panel (`M1`) in 45° increments, and route the active energy beam onto cooling slag crusts until every required hazard transitions from `CRUSTED` to `CLEARED` before the hall countdown timer expires.

The project delivers all **10 campaign halls** driven by a schema-validated data layer, persisted campaign progression, responsive desktop and mobile HUD layouts, and a modular ES module codebase with zero external runtime dependencies.

---

## 2. Architecture & Technology Stack

- **Rendering:** HTML5 Canvas 2D (`1280×720` logical coordinate space, DPR-aware scaling in `src/render/CanvasRenderer.js`)
- **Application Logic:** Vanilla JavaScript (`ES2022` native ES modules across 40 source files under `src/`, zero frameworks or bundler dependencies)
- **UI & Styling:** Semantic HTML5 (`index.html`) and modular CSS3 (`css/tokens.css`, `css/layout.css`, `css/menus.css`, `css/hud.css`)
- **Loop, Events & Audio:** Fixed 60 Hz simulation timestep (`src/core/GameLoop.js`), centralized `EventBus` (`src/core/EventBus.js`), application `StateMachine` (`src/core/StateMachine.js`), and procedural Web Audio synthesizer/ambient engine (`src/audio/AudioSystem.js`)
- **Level Data Layer:** `LevelSchema.js`, `LevelLoader.js`, `CampaignRegistry.js`, and individual hall definitions `src/levels/data/level01.js` – `src/levels/data/level10.js`
- **Persistence:** `localStorage`-backed campaign save data and settings via `src/storage/SaveManager.js`

---

## 3. Core Gameplay Systems

1. **Commutator Rotor (`CommutatorRotor.js` / `RotorRenderer.js`):** Rotating segmented copper/negative/insulator/vent wheel running continuously clockwise or counterclockwise.
2. **Brush Contacts (`BrushSystem.js` / `BrushRenderer.js`):** Two interactive brush stations (`BRUSH-1`, `BRUSH-2`) that detect underlying rotor segment polarity when engaged.
3. **DC Circuit Simulation (`CircuitSimulator.js`):** Evaluates brush contacts into `DISCONNECTED`, `POSITIVE_ONLY`, `NEGATIVE_ONLY`, `VALID_DC`, or `SHORT_CIRCUIT`, tracking circuit power output and stability (`0–100`).
4. **45° Mirror Panels (`MirrorSystem.js` / `MirrorRenderer.js`):** Switch-linked (`SW-1` -> `M1`) octagonal/angled reflector cycling clockwise across 8 discrete angles (`0°`, `45°`, `90°`, `135°`, `180°`, `225°`, `270°`, `315°`).
5. **Beam Routing (`BeamSystem.js` / `BeamRenderer.js`):** Raycasts from the emitter toward `M1` while the circuit state is `VALID_DC`, computing real vector reflection (`r = d - 2 * dot(d, n) * n`) and stage-boundary termination.
6. **Slag Lifecycle & Heating (`SlagSystem.js` / `SlagRenderer.js`):** Slag nodes transition through `TELEGRAPH -> MOLTEN -> COOLING -> CRUSTED`. Intersecting an active beam with `CRUSTED` slag accumulates heat until the hazard becomes `CLEARED`.
7. **Objectives & Countdown (`ObjectiveSystem.js`, `LevelTimer.js`):** Evaluates `VALID_DC` and required `CLEARED` slag targets; triggers `WIN` on full completion or `LOSE` (`TIME EXPIRED`) when the timer reaches `0`.
8. **Guided Tutorial (`TutorialSystem.js`):** Non-blocking step-by-step foundry banner shown on Level 1 when tutorial hints are enabled.
9. **Audio & Visual Feedback (`AudioSystem.js`, `CanvasRenderer.js`):** Procedural Web Audio SFX (menu clicks, brush toggle, mirror rotation, circuit lock-in, throttled slag heating, slag clearing, pause/resume, win/campaign complete, lose), state-gated ambient foundry rumble/hum, and bounded camera Screen Shake feedback driven by `Settings`.
10. **Scoring, Star Ratings & Lifetime Statistics (`ScoringSystem.js`, `SaveManager.js`):** Calibrated telemetry-based live HUD score and win evaluation (`completionBonus`, `slagScore`, capped `10/s` DC delivery, `15/s` remaining-time bonus so stalling never pays, stability/control efficiency), fair 1–3 star performance ratings (`<55%`, `>=55%`, `>=82%`), Hall 1–9 **Next Level** WIN progression, 3-state Dashboard/Level Select cards, and separated Lifetime vs. Campaign/Per-Hall Statistics with v1→v2 save migration.

---

## 4. Campaign Overview (Levels 1–10)

| Hall | Code | Name | Difficulty | Timer | Slag Targets | Objectives | Initial `M1` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `HALL 01` | Crucible Bay Alpha | Standard | 120s | 1 | 2 | 0° |
| 2 | `HALL 02` | Copper Pour No. 2 | Standard+ | 150s | 2 | 3 | 0° |
| 3 | `HALL 03` | The Molten Crossroads | Elevated | 180s | 4 | 5 | 0° |
| 4 | `HALL 04` | The Furnace Junction | Advanced | 210s | 7 | 8 | 0° |
| 5 | `HALL 05` | The Crucible's Edge | Hard | 200s | 8 | 9 | 0° |
| 6 | `HALL 06` | The Relentless Foundry | Hard | 195s | 9 | 10 | 90° |
| 7 | `HALL 07` | The Final Refinery | Advanced | 180s | 9 | 10 | 225° |
| 8 | `HALL 08` | The Advanced Furnace Gauntlet | Advanced | 170s | 9 | 10 | 0° |
| 9 | `HALL 09` | The Expert Furnace Trial | Expert | 160s | 9 | 10 | 90° |
| 10 | `HALL 10` | The Final Foundry | Master | 175s | 10 | 11 | 135° |

---

## 5. Controls

| Action | Mouse / Pointer | Keyboard |
| --- | --- | --- |
| Toggle Brush Station (`BRUSH-1` / `BRUSH-2`) | Click brush station on stage | `1` / `2` |
| Rotate Mirror `M1` (+45° clockwise) | Click switch `SW-1` on stage | `Space` |
| Pause / Resume | HUD `Pause` button | `Esc` or `P` |
| Instant Restart | HUD `Restart` button / Modal `Retry` | `R` |

---

## 6. Local Launch Instructions

Native ES modules (`<script type="module">`) require an HTTP server rather than `file://`. From `D:\Crucible-Commutator`:

```powershell
# Using Python 3:
python -m http.server 8080

# Or using Node.js:
npx http-server -p 8080
```

Open `http://127.0.0.1:8080` in Chrome, Edge, or Firefox.

---

## 7. Save & Progression Behavior

- **Initial State:** Only `HALL 01` is unlocked (`unlockedLevel: 1`); Halls `02–10` are locked and blocked from launching.
- **Sequential Unlocks:** Completing Hall `N` (`1–9`) records `levels[N].completed = true` and unlocks `unlockedLevel = N + 1`.
- **Campaign Completion:** Completing Hall `10` sets `campaignCompleted: true`, displays the `CAMPAIGN COMPLETE` (`ALL 10 FOUNDRY HALLS CLEARED`) WIN modal, and does not advance past Hall 10 (`unlockedLevel` caps at `10`, Level 11 is rejected).
- **Resilience & Migration:** `SaveManager._normalize()` safely falls back on malformed JSON, clamps `unlockedLevel` to `1–10`, ignores unknown out-of-range level keys, derives `highestCompleted` across `CAMPAIGN_LEVELS` (`1–10`) so `unlockedLevel` reaches at least `min(10, highestCompleted + 1)`, and reconciles `campaignCompleted` with `levels[10].completed` without erasing valid progress.

---

## 8. Phase 30–32 Verification Summary

- **Syntax & Static Integrity:** `node --check` passed on all source and test `.js`/`.mjs` files (`src/` and `tests/`); static ES import scan verified zero broken imports; `git diff --check` passed cleanly.
- **Deterministic Node Regression Suites (`1/60s` fixed timestep + mocks):** [campaign_regression.mjs](file:///d:/Crucible-Commutator/tests/campaign_regression.mjs), [feedback_regression.mjs](file:///d:/Crucible-Commutator/tests/feedback_regression.mjs), [scoring_regression.mjs](file:///d:/Crucible-Commutator/tests/scoring_regression.mjs), and [calibration_regression.mjs](file:///d:/Crucible-Commutator/tests/calibration_regression.mjs) verify all 10 levels, audio/shake systems, calibrated 5-tier star curves, anti-exploit invariants, lifetime statistics, v1→v2 save migration, malformed save recovery, and Level 11 rejection.
- **Live Browser Verification (Headless Chrome):**
  - Full genuine 10-hall real-time Chrome campaign walkthrough (`00:12.5` Hall 1 through `01:28.5` Hall 10) plus natural `120s` Level 1 `TIME EXPIRED` (`LOSE`) & `RETRY LEVEL` verification.
  - Full 10-level × 3-viewport layout matrix (`1280×720`, `1440×900`, `390×844` emulation) confirmed zero horizontal overflow, zero top-HUD overlap across all 10 halls (`clusterRight: 653–670px` clear of top targets), above-the-fold `Settings` controls at `1280×720`, and non-overlapping HUD/canvas regions.
  - Confirmed live Web Audio unlock, single ambient loop gating, volume persistence/`Restore Defaults`, and bounded Screen Shake decay (`0, 0` when inactive or disabled) with zero console errors, zero uncaught page exceptions, and zero failed network requests.

---

## 9. Known Limitations & Incomplete / Future-Scope Features

The following items visible in UI views or broader roadmap specs remain outside the current implementation scope:

1. **Achievements, Multi-Rotor/Multi-Mirror & Blackout Failure:** Achievements/rewards, custom keybind remapping UI, online accounts/leaderboards, multi-rotor/multi-mirror configurations, and zero-stability blackout loss mechanics remain outside current scope.
2. **Physical Mobile Hardware:** Mobile checks used Chrome DevTools `390×844` viewport emulation rather than physical handheld devices.
