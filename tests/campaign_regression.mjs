import assert from 'node:assert/strict';
import { LevelLoader, LevelLoadError } from '../src/levels/LevelLoader.js';
import { CommutatorRotor } from '../src/gameplay/CommutatorRotor.js';
import { BrushSystem } from '../src/gameplay/BrushSystem.js';
import { MirrorSystem } from '../src/gameplay/MirrorSystem.js';
import { CircuitSimulator } from '../src/gameplay/CircuitSimulator.js';
import { BeamSystem } from '../src/gameplay/BeamSystem.js';
import { SlagSystem } from '../src/gameplay/SlagSystem.js';
import { ObjectiveSystem } from '../src/gameplay/ObjectiveSystem.js';
import { LevelTimer } from '../src/gameplay/LevelTimer.js';
import { SaveManager } from '../src/storage/SaveManager.js';

// Node-safe localStorage shim for SaveManager testing
if (!globalThis.window) {
  const store = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
      clear: () => store.clear()
    }
  };
}

const ROUTES = {
  1: [{ steps: 6, targets: ['slag-1'] }],
  2: [{ steps: 6, targets: ['h2-slag-1', 'h2-slag-2'] }],
  3: [{ steps: 0, targets: ['h3-slag-1'] }, { steps: 1, targets: ['h3-slag-4'] }, { steps: 5, targets: ['h3-slag-2', 'h3-slag-3'] }],
  4: [{ steps: 0, targets: ['h4-slag-1', 'h4-slag-2'] }, { steps: 1, targets: ['h4-slag-3', 'h4-slag-4'] }, { steps: 5, targets: ['h4-slag-5', 'h4-slag-6', 'h4-slag-7'] }],
  5: [{ steps: 0, targets: ['h5-slag-1', 'h5-slag-2', 'h5-slag-7'] }, { steps: 1, targets: ['h5-slag-3', 'h5-slag-4'] }, { steps: 5, targets: ['h5-slag-5', 'h5-slag-6'] }, { steps: 1, targets: ['h5-slag-8'] }],
  6: [{ steps: 4, targets: ['h6-slag-4', 'h6-slag-5', 'h6-slag-6'] }, { steps: 1, targets: ['h6-slag-7'] }, { steps: 1, targets: ['h6-slag-8', 'h6-slag-9'] }, { steps: 1, targets: ['h6-slag-1', 'h6-slag-2', 'h6-slag-3'] }],
  7: [{ steps: 2, targets: ['h7-slag-1', 'h7-slag-2', 'h7-slag-3'] }, { steps: 1, targets: ['h7-slag-4', 'h7-slag-5', 'h7-slag-6'] }, { steps: 1, targets: ['h7-slag-7'] }, { steps: 1, targets: ['h7-slag-8', 'h7-slag-9'] }],
  8: [{ steps: 1, targets: ['h8-slag-1', 'h8-slag-2', 'h8-slag-3'] }, { steps: 1, targets: ['h8-slag-4', 'h8-slag-5'] }, { steps: 1, targets: ['h8-slag-6'] }, { steps: 1, targets: ['h8-slag-7', 'h8-slag-8', 'h8-slag-9'] }],
  9: [{ steps: 1, targets: ['h9-slag-1', 'h9-slag-2', 'h9-slag-3'] }, { steps: 1, targets: ['h9-slag-4', 'h9-slag-5'] }, { steps: 1, targets: ['h9-slag-6'] }, { steps: 1, targets: ['h9-slag-7', 'h9-slag-8', 'h9-slag-9'] }],
  10: [{ steps: 3, targets: ['h10-slag-8', 'h10-slag-9', 'h10-slag-10'] }, { steps: 1, targets: ['h10-slag-1', 'h10-slag-2', 'h10-slag-3', 'h10-slag-4'] }, { steps: 1, targets: ['h10-slag-5', 'h10-slag-6'] }, { steps: 1, targets: ['h10-slag-7'] }]
};

const loader = new LevelLoader();
const dt = 1 / 60;

// 1. Unknown Level 11 must throw LevelLoadError
assert.throws(() => loader.loadLevel(11), LevelLoadError);

// 2. Phase 31 regression check: NO level (including Level 2) should auto-win with zero player input
for (let id = 1; id <= 10; id++) {
  const cfg = loader.loadLevel(id);
  const rotor = new CommutatorRotor(cfg.rotor);
  const brush = new BrushSystem(cfg.brushes);
  const mirror = new MirrorSystem({ mirrors: cfg.mirrors, switches: cfg.switches, animationDuration: cfg.mirrorAnimationDuration });
  const circuit = new CircuitSimulator(cfg.circuit);
  const beam = new BeamSystem(cfg.beam);
  const slag = new SlagSystem(cfg.slag);
  const objective = new ObjectiveSystem({ objectives: cfg.objectives });
  const timer = new LevelTimer({ durationSec: cfg.timeLimitSec, lowTimeThresholdSec: cfg.lowTimeThresholdSec });

  let zeroInputWon = false;
  while (!timer.expired) {
    rotor.update(dt);
    brush.update(rotor, dt);
    mirror.update(dt);
    circuit.update(brush, dt);
    beam.update(mirror, circuit.getCircuitState());
    slag.update(dt, beam.getBeamState(), circuit.getCircuitState());
    objective.update({ circuitState: circuit.getCircuitState(), slagItems: slag.getAllSlag() });
    if (objective.isComplete()) {
      zeroInputWon = true;
      break;
    }
    timer.update(dt, 'PLAYING');
  }
  assert.equal(zeroInputWon, false, `Level ${id} must require player input rather than auto-winning`);
}

// 3. All 10 levels must complete cleanly before timer expiration along valid routes
const simResults = [];
for (let id = 1; id <= 10; id++) {
  const cfg = loader.loadLevel(id);
  const rotor = new CommutatorRotor(cfg.rotor);
  const brush = new BrushSystem(cfg.brushes);
  const mirror = new MirrorSystem({ mirrors: cfg.mirrors, switches: cfg.switches, animationDuration: cfg.mirrorAnimationDuration });
  const circuit = new CircuitSimulator(cfg.circuit);
  const beam = new BeamSystem(cfg.beam);
  const slag = new SlagSystem(cfg.slag);
  const objective = new ObjectiveSystem({ objectives: cfg.objectives });
  const timer = new LevelTimer({ durationSec: cfg.timeLimitSec, lowTimeThresholdSec: cfg.lowTimeThresholdSec });

  const route = [...ROUTES[id]];
  let stop = route.shift();
  for (let s = 0; s < stop.steps; s++) {
    mirror.toggleSwitch(cfg.switches[0].id);
  }

  let wonSec = null;
  while (!timer.expired) {
    rotor.update(dt);
    brush.update(rotor, dt);
    mirror.update(dt);
    circuit.update(brush, dt);
    beam.update(mirror, circuit.getCircuitState());
    slag.update(dt, beam.getBeamState(), circuit.getCircuitState());
    objective.update({ circuitState: circuit.getCircuitState(), slagItems: slag.getAllSlag() });

    if (objective.isComplete()) {
      wonSec = +timer.elapsedSec.toFixed(2);
      break;
    }
    const doneSet = new Set(slag.getAllSlag().filter((x) => x.state === 'CLEARED').map((x) => x.id));
    if (stop && stop.targets.every((tid) => doneSet.has(tid)) && route.length > 0) {
      stop = route.shift();
      for (let s = 0; s < stop.steps; s++) {
        mirror.toggleSwitch(cfg.switches[0].id);
      }
    }
    timer.update(dt, 'PLAYING');
  }

  assert.notEqual(wonSec, null, `Level ${id} failed to reach WIN within ${cfg.timeLimitSec}s`);
  assert.ok(wonSec < cfg.timeLimitSec, `Level ${id} exceeded timer`);
  simResults.push({ id, wonSec, limitSec: cfg.timeLimitSec });
}

// 4. SaveManager sequential progression + bounds + malformed recovery
window.localStorage.clear();
const sm = new SaveManager();
assert.equal(sm.isLevelUnlocked(1), true);
assert.equal(sm.isLevelUnlocked(2), false);
for (let id = 1; id <= 9; id++) {
  sm.markLevelCompleted(id);
  assert.equal(sm.unlockNextLevel(id), true);
  assert.equal(sm.isLevelUnlocked(id + 1), true);
}
assert.equal(sm.unlockNextLevel(10), false);
assert.equal(sm.markLevelCompleted(10), true);
assert.equal(sm.isCampaignCompleted(), true);
assert.equal(sm.isLevelUnlocked(11), false);
assert.equal(sm.getDashboardSummary().completedCount, 10);

console.log(JSON.stringify({ status: 'PASS', simResults }, null, 2));
