import assert from 'node:assert/strict';
import { ScoringSystem } from '../src/gameplay/ScoringSystem.js';
import { LevelLoader } from '../src/levels/LevelLoader.js';
import { SlagStates } from '../src/gameplay/SlagSystem.js';

const OPT_SEC = {
  1: 12.52,
  2: 11.42,
  3: 21.93,
  4: 28.92,
  5: 44.62,
  6: 46.35,
  7: 59.62,
  8: 68.42,
  9: 76.25,
  10: 87.45
};

const loader = new LevelLoader();
const matrix = [];

// 1. Verify all 5 performance tiers across all 10 halls
for (let id = 1; id <= 10; id++) {
  const cfg = loader.loadLevel(id);
  const opt = OPT_SEC[id];
  const spare = cfg.timeLimitSec - opt;
  const realStab = id <= 3 ? 80 : id <= 6 ? 45 : 4;
  const budget = cfg.slag.length * 2 + 8;
  const slag = cfg.slag.map((s) => ({ id: s.id, state: SlagStates.CLEARED }));

  const runTier = (elapsedSec, extraActions, stability) => {
    const sc = new ScoringSystem();
    for (let k = 0; k < budget + extraActions; k += 1) sc.recordSwitchToggle();
    return sc.evaluateCompletion({
      levelId: id,
      timeLimitSec: cfg.timeLimitSec,
      elapsedSec,
      remainingSec: Math.max(0, cfg.timeLimitSec - elapsedSec),
      slagItems: slag,
      circuitState: { validDcDuration: elapsedSec * 0.35, stability }
    });
  };

  const min = runTier(cfg.timeLimitSec - 2, 16, Math.min(realStab, 15));
  const slow = runTier(opt + spare * 0.72, 10, Math.min(realStab, 25));
  const avg = runTier(opt + spare * 0.45, 4, realStab);
  const eff = runTier(opt + spare * 0.16, 1, realStab);
  const excel = runTier(opt, 0, realStab);

  assert.equal(min.stars, 1, `L${id} Min should earn 1 star (got ${min.stars})`);
  assert.equal(slow.stars, 1, `L${id} Slow should earn 1 star (got ${slow.stars})`);
  assert.equal(avg.stars, 2, `L${id} Avg should earn 2 stars (got ${avg.stars}, perf=${avg.performancePct})`);
  assert.equal(eff.stars, 3, `L${id} Eff should earn 3 stars without perfection (got ${eff.stars}, perf=${eff.performancePct})`);
  assert.equal(excel.stars, 3, `L${id} Excel should earn 3 stars (got ${excel.stars})`);

  assert.ok(min.score < slow.score);
  assert.ok(slow.score < avg.score);
  assert.ok(avg.score < eff.score);
  assert.ok(eff.score < excel.score, `L${id} Excel (${excel.score}) must beat Eff (${eff.score})`);

  matrix.push({
    id,
    min: `${min.stars}★/${min.score}`,
    slow: `${slow.stars}★/${slow.score}`,
    avg: `${avg.stars}★/${avg.score}`,
    eff: `${eff.stars}★/${eff.score}`,
    excel: `${excel.stars}★/${excel.score}`
  });
}

// 2. Score exploit checks: waiting/stalling & excess switching never increase score
{
  const slag = [{ id: 'slag-1', state: SlagStates.CLEARED }];
  const fast = new ScoringSystem().evaluateCompletion({
    levelId: 1, timeLimitSec: 120, elapsedSec: 15, remainingSec: 105,
    slagItems: slag, circuitState: { validDcDuration: 15, stability: 90 }
  });
  // Stalling 25s even at 100% DC duty cycle (+25s validDc)
  const stalled = new ScoringSystem().evaluateCompletion({
    levelId: 1, timeLimitSec: 120, elapsedSec: 40, remainingSec: 80,
    slagItems: slag, circuitState: { validDcDuration: 40, stability: 90 }
  });
  assert.ok(stalled.score < fast.score, 'Stalling for DC points must strictly reduce total score');

  const cleanInputs = new ScoringSystem();
  cleanInputs.recordSwitchToggle();
  const cleanEval = cleanInputs.evaluateCompletion({
    levelId: 1, timeLimitSec: 120, elapsedSec: 15, remainingSec: 105,
    slagItems: slag, circuitState: { validDcDuration: 10, stability: 85 }
  });

  const spamInputs = new ScoringSystem();
  for (let i = 0; i < 40; i += 1) spamInputs.recordSwitchToggle();
  const spamEval = spamInputs.evaluateCompletion({
    levelId: 1, timeLimitSec: 120, elapsedSec: 15, remainingSec: 105,
    slagItems: slag, circuitState: { validDcDuration: 10, stability: 85 }
  });
  assert.ok(spamEval.score < cleanEval.score, 'Repeated unnecessary switching must reduce efficiency bonus');
  assert.ok(spamEval.performancePct <= cleanEval.performancePct);
}

console.log(JSON.stringify({ status: 'PASS', matrix }, null, 2));
