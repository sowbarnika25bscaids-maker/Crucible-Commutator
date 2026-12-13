import assert from 'node:assert/strict';
import { ScoringSystem, MAX_LEVEL_SCORE, STAR_THRESHOLDS } from '../src/gameplay/ScoringSystem.js';
import { SaveManager } from '../src/storage/SaveManager.js';
import { LevelLoader, LevelLoadError } from '../src/levels/LevelLoader.js';
import { CommutatorRotor } from '../src/gameplay/CommutatorRotor.js';
import { BrushSystem } from '../src/gameplay/BrushSystem.js';
import { MirrorSystem } from '../src/gameplay/MirrorSystem.js';
import { CircuitSimulator } from '../src/gameplay/CircuitSimulator.js';
import { BeamSystem } from '../src/gameplay/BeamSystem.js';
import { SlagSystem, SlagStates } from '../src/gameplay/SlagSystem.js';
import { ObjectiveSystem } from '../src/gameplay/ObjectiveSystem.js';
import { LevelTimer } from '../src/gameplay/LevelTimer.js';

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

// 1. Live score, reset, clamping, and duplicate-completion protection
{
  const scoring = new ScoringSystem();
  assert.equal(scoring.getLiveScore(), 0);
  scoring.recordBrushToggle();
  scoring.recordSwitchToggle();

  const live = scoring.computeLiveScore({
    slagItems: [{ id: 's1', state: SlagStates.CLEARED }, { id: 's2', state: SlagStates.CRUSTED }],
    circuitState: { validDcDuration: 10, stability: 85 }
  });
  assert.equal(live, 150 + 100);

  const huge = scoring.computeLiveScore({
    slagItems: Array.from({ length: 1000 }, (_, i) => ({ id: `s${i}`, state: SlagStates.CLEARED })),
    circuitState: { validDcDuration: 999999 }
  });
  assert.equal(huge, MAX_LEVEL_SCORE);

  const eval1 = scoring.evaluateCompletion({
    levelId: 1,
    timeLimitSec: 120,
    elapsedSec: 20,
    remainingSec: 100,
    slagItems: [{ id: 's1', state: SlagStates.CLEARED }],
    circuitState: { validDcDuration: 14, stability: 90 }
  });
  // Duplicate call must return identical latched snapshot without re-computing changes
  scoring.recordBrushToggle();
  const evalDup = scoring.evaluateCompletion({
    levelId: 1,
    timeLimitSec: 120,
    elapsedSec: 119,
    remainingSec: 1,
    slagItems: [],
    circuitState: { validDcDuration: 0, stability: 0 }
  });
  assert.deepEqual(evalDup, eval1);

  scoring.reset();
  assert.equal(scoring.getLiveScore(), 0);
  assert.deepEqual(scoring.getActionCounts(), { brushRepositions: 0, switchesToggled: 0 });
}

// 2. Three-star threshold verification (3 stars, 2 stars, 1 star, and no perfection needed)
{
  const s3 = new ScoringSystem();
  const res3 = s3.evaluateCompletion({
    levelId: 10,
    timeLimitSec: 175,
    elapsedSec: 95,
    remainingSec: 80, // ~45.7% left (well above ~35.8% par, NOT perfection)
    slagItems: Array.from({ length: 10 }, () => ({ state: SlagStates.CLEARED })),
    circuitState: { validDcDuration: 35, stability: 70 }
  });
  assert.equal(res3.stars, 3, `Expected 3 stars, got perf=${res3.performancePct}`);
  assert.ok(res3.performancePct >= STAR_THRESHOLDS.THREE_STARS);

  const s2 = new ScoringSystem();
  const res2 = s2.evaluateCompletion({
    levelId: 10,
    timeLimitSec: 175,
    elapsedSec: 135,
    remainingSec: 40, // ~22.9% left
    slagItems: Array.from({ length: 10 }, () => ({ state: SlagStates.CLEARED })),
    circuitState: { validDcDuration: 35, stability: 60 }
  });
  assert.equal(res2.stars, 2, `Expected 2 stars, got perf=${res2.performancePct}`);

  const s1 = new ScoringSystem();
  const res1 = s1.evaluateCompletion({
    levelId: 10,
    timeLimitSec: 175,
    elapsedSec: 172,
    remainingSec: 3, // ~1.7% left
    slagItems: Array.from({ length: 10 }, () => ({ state: SlagStates.CLEARED })),
    circuitState: { validDcDuration: 30, stability: 40 }
  });
  assert.equal(res1.stars, 1, `Expected 1 star, got perf=${res1.performancePct}`);
}

// 3. Deterministic 1/60s simulation across all 10 levels -> scores & 3 stars achievable
{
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

  window.localStorage.clear();
  const sm = new SaveManager();
  const loader = new LevelLoader();
  const dt = 1 / 60;
  const evalSummary = [];

  for (let id = 1; id <= 10; id++) {
    const cfg = loader.loadLevel(id);
    const rotor = new CommutatorRotor(cfg.rotor);
    const brush = new BrushSystem(cfg.brushes);
    const mirror = new MirrorSystem({ mirrors: cfg.mirrors, switches: cfg.switches, animationDuration: cfg.mirrorAnimationDuration });
    const circuit = new CircuitSimulator(cfg.circuit);
    const beam = new BeamSystem(cfg.beam);
    const slag = new SlagSystem(cfg.slag);
    const objective = new ObjectiveSystem({ objectives: cfg.objectives });
    const scoring = new ScoringSystem();
    const timer = new LevelTimer({ durationSec: cfg.timeLimitSec, lowTimeThresholdSec: cfg.lowTimeThresholdSec });

    sm.recordRunStarted();
    const route = [...ROUTES[id]];
    let stop = route.shift();
    for (let s = 0; s < stop.steps; s++) {
      mirror.toggleSwitch(cfg.switches[0].id);
      scoring.recordSwitchToggle();
    }

    let wonEval = null;
    while (!timer.expired) {
      rotor.update(dt);
      brush.update(rotor, dt);
      mirror.update(dt);
      circuit.update(brush, dt);
      beam.update(mirror, circuit.getCircuitState());
      slag.update(dt, beam.getBeamState(), circuit.getCircuitState());
      objective.update({ circuitState: circuit.getCircuitState(), slagItems: slag.getAllSlag() });

      if (objective.isComplete()) {
        wonEval = scoring.evaluateCompletion({
          levelId: id,
          timeLimitSec: cfg.timeLimitSec,
          elapsedSec: timer.elapsedSec,
          remainingSec: timer.remainingSec,
          slagItems: slag.getAllSlag(),
          circuitState: circuit.getCircuitState()
        });
        break;
      }
      const doneSet = new Set(slag.getAllSlag().filter((x) => x.state === 'CLEARED').map((x) => x.id));
      if (stop && stop.targets.every((tid) => doneSet.has(tid)) && route.length > 0) {
        stop = route.shift();
        for (let s = 0; s < stop.steps; s++) {
          mirror.toggleSwitch(cfg.switches[0].id);
          scoring.recordSwitchToggle();
        }
      }
      timer.update(dt, 'PLAYING');
    }

    assert.ok(wonEval && wonEval.score > 0 && wonEval.stars === 3);
    sm.recordRunWin({ levelId: id, evaluation: wonEval });
    evalSummary.push({ id, score: wonEval.score, stars: wonEval.stars, perf: wonEval.performancePct });
  }

  assert.equal(sm.isCampaignCompleted(), true);
  assert.equal(sm.getDashboardSummary().totalStars, 30);
  assert.equal(sm.isLevelUnlocked(11), false);
  assert.equal(sm.unlockLevel(11), false);
  assert.throws(() => loader.loadLevel(11), LevelLoadError);

  // 4. Failed run + lower replay preservation + upgrade replay
  const prevTotalScore = sm.getStats().totalScore;
  const prevL1Best = sm.getLevelRecord(1).bestScore;
  const prevL1Stars = sm.getLevelRecord(1).stars;

  sm.recordRunStarted();
  sm.recordRunLoss({ slagCleared: 1, validDcDuration: 4, brushRepositions: 2, switchesToggled: 3 });
  assert.equal(sm.getStats().totalFailedRuns, 1);
  assert.equal(sm.getStats().totalScore, prevTotalScore, 'Failed run must award 0 score');
  assert.equal(sm.getStats().latestRunScore, 0);

  // Worse replay on Hall 1 must not downgrade bestScore or stars
  const lowerWin = sm.recordRunWin({
    levelId: 1,
    evaluation: { levelId: 1, score: 650, stars: 1, performancePct: 20, elapsedSec: 118, clearedSlagCount: 1, validDcDuration: 4, brushRepositions: 1, switchesToggled: 6 }
  });
  assert.equal(lowerWin.isNewBest, false);
  assert.equal(sm.getLevelRecord(1).bestScore, prevL1Best);
  assert.equal(sm.getLevelRecord(1).stars, prevL1Stars);
  assert.equal(sm.getLevelRecord(1).lastScore, 650);

  console.log(JSON.stringify({ status: 'PASS', evalSummary }, null, 2));
}

// 5. Save v1 migration + malformed/negative/NaN normalization
{
  window.localStorage.setItem('molten_slag_commutator_save_v1', JSON.stringify({
    version: 1,
    unlockedLevel: 4,
    campaignCompleted: false,
    stats: {
      totalRuns: 2, // deliberately lower than wins+blackouts to test consistency clamp
      totalWins: 5,
      totalBlackouts: 2,
      totalScore: -999,
      bestPerformance: 150,
      totalDcDelivered: 'bad',
      totalSwitchesToggled: 18,
      totalBrushRepositions: -5
    },
    levels: {
      1: { completed: true, bestScore: 2100, stars: 3, bestTime: 13.5, bestPerformance: 91 },
      2: { completed: true, bestScore: 2250, stars: 2, bestTime: 14.0, bestPerformance: 72 },
      3: { completed: true, bestScore: 9999999, stars: 9, bestTime: -5, bestPerformance: 85 },
      99: { completed: true, bestScore: 5000, stars: 3 }
    }
  }));

  const smMigrated = new SaveManager();
  assert.equal(smMigrated.data.version, 2);
  assert.equal(smMigrated.isLevelUnlocked(4), true);
  assert.equal(smMigrated.isLevelUnlocked(5), false);
  assert.equal(smMigrated.isLevelUnlocked(11), false);
  assert.equal(smMigrated.getLevelRecord(1).bestScore, 2100);
  assert.equal(smMigrated.getLevelRecord(2).stars, 2);
  assert.equal(smMigrated.getLevelRecord(3).bestScore, MAX_LEVEL_SCORE);
  assert.equal(smMigrated.getLevelRecord(3).stars, 3);
  assert.equal(smMigrated.getLevelRecord(3).bestTime, null);
  assert.equal(smMigrated.getStats().totalFailedRuns, 2);
  assert.equal(smMigrated.getStats().totalRuns, 7); // clamped >= wins(5) + fails(2)
  assert.equal(smMigrated.getStats().totalScore, 0);
  assert.equal(smMigrated.getStats().totalBrushRepositions, 0);
  assert.equal(smMigrated.getStats().totalSwitchesToggled, 18);
  assert.equal(smMigrated.getDashboardSummary().totalStars, 8);

  // Corrupt JSON safety
  window.localStorage.setItem('molten_slag_commutator_save_v1', '{invalid json!!!');
  const smCorrupt = new SaveManager();
  assert.equal(smCorrupt.isLevelUnlocked(1), true);
  assert.equal(smCorrupt.getDashboardSummary().totalScore, 0);
  assert.equal(smCorrupt.getDashboardSummary().totalStars, 0);

  // Campaign completion with 1-star clears stays independent from 30-star total
  window.localStorage.clear();
  const smOneStar = new SaveManager();
  for (let id = 1; id <= 10; id++) {
    smOneStar.recordRunStarted();
    smOneStar.recordRunWin({
      levelId: id,
      evaluation: { levelId: id, score: 900, stars: 1, performancePct: 35, elapsedSec: 110, clearedSlagCount: 1, validDcDuration: 5, brushRepositions: 0, switchesToggled: 4 }
    });
  }
  assert.equal(smOneStar.isCampaignCompleted(), true);
  assert.equal(smOneStar.getDashboardSummary().totalStars, 10);
}
