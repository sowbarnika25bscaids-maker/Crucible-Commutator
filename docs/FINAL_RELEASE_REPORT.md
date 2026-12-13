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
- **Loop & Events:** Fixed 60 Hz simulation timestep (`src/core/GameLoop.js`), centralized `EventBus` (`src/core/EventBus.js`), and application `StateMachine` (`src/core/StateMachine.js`)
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

---

## 4. Campaign Overview (Levels 1–10)

| Hall | Code | Name | Difficulty | Timer | Slag Targets | Objectives | Initial `M1` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `HALL 01` | Crucible Bay Alpha | Standard | 120s | 1 | 2 | 0° |
| 2 | `HALL 02` | Copper Pour No. 2 | Standard+ | 150s | 2 | 3 | 270° |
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

## 8. Phase 30 Verification Summary

- **Syntax & Static Integrity:** `node --check` passed on all 40 files under `src/`; static ES import scan verified 109 imports with zero unused imports and zero debug `console.log` statements; `git diff --check` passed cleanly.
- **Deterministic Node Campaign Suite (`1/60s` fixed timestep):** All 10 levels loaded cleanly through `LevelLoader`, passed `LevelSchema` validation, had verified `BeamSystem` reflection intersections for every target, completed all objectives cleanly ahead of their timers (`12.52s` on Hall 1 through `87.50s` on Hall 10), and rejected `loadLevel(11)` with `LevelLoadError`.
- **Live Browser Verification (Headless Chrome):**
  - Fresh-boot metadata check, 6-screen navigation check, real keyboard `Space` completion of Hall 1 to `WIN` (`00:12.5`), and post-reload persistence (`HALL 02` unlocked, `1 / 10`).
  - Full 10-level × 3-viewport layout matrix (`1280×720`, `1440×900`, `390×844`) with real `Digit1` / `Space` inputs confirmed zero horizontal overflow, clean top/bottom bar clearance, readable objective lists, and non-overlapping HUD/canvas regions.
  - 30-cycle `launch -> restart -> exit` stress test passed in `41ms` with flat EventBus listener counts and zero console errors, zero uncaught page exceptions, and zero failed network requests.
  - Verified `TIME EXPIRED` LOSE modal, Hall 10 `CAMPAIGN COMPLETE` WIN modal, and `390×844` mobile modal card containment (`350×375`).
  - **Note on Coverage Scope:** Real-time interactive play in Chrome was completed for Hall 1 (`WIN`) and input-tested across all 10 halls; Halls 2–10 full win routes and LOSE/Level 10 modal states used deterministic `1/60s` simulation and injected `localStorage`/method hooks alongside live DOM inspection.

---

## 9. Known Limitations & Incomplete / Future-Scope Features

The following items visible in settings/UI menus or broader roadmap specs are **not** implemented in this release candidate and remain future enhancements:

1. **Audio & Web Audio Synthesis:** `masterVolume`, `sfxVolume`, and `ambientVolume` settings persist in `localStorage`, but no Web Audio synthesizer or sound-effect/music playback engine exists.
2. **Screen Shake Effect:** The `screenShake` toggle persists in `localStorage`, but `CanvasRenderer` does not apply runtime camera-shake offsets.
3. **Scoring, Stars & Lifetime Stats:** `session.score` stays `0`, and dashboard/statistics fields (`bestScore`, `stars`, `bestPerformance`, `totalRuns`, `totalWins`, `totalBlackouts`, `totalScore`, `totalDcDelivered`, `totalSwitchesToggled`, `totalBrushRepositions`) remain display/storage placeholders; only campaign progression (`unlockedLevel`, `levels[id].completed`, `campaignCompleted`) updates on victory.
4. **Achievements, Multi-Rotor/Multi-Mirror & Blackout Failure:** Achievements/rewards, custom keybind remapping UI, multi-rotor/multi-mirror configurations, and zero-stability blackout loss mechanics are outside the current 10-hall release scope.
