import { AppStates } from '../core/StateMachine.js';
import { CAMPAIGN_LEVELS } from '../levels/CampaignRegistry.js';

/**
 * Renders lifetime operator telemetry and per-hall records on the Statistics screen.
 */
export class StatsController {
  /**
   * @param {import('../core/EventBus.js').EventBus} eventBus
   * @param {import('../storage/SaveManager.js').SaveManager} saveManager
   */
  constructor(eventBus, saveManager) {
    this.eventBus = eventBus;
    this.saveManager = saveManager;

    this.kpiGrid = document.getElementById('stats-kpi-grid');
    this.campaignGrid = document.getElementById('stats-campaign-grid');
    this.hallList = document.getElementById('stats-hall-list');

    document.getElementById('stats-btn-reset')?.addEventListener('click', () => {
      this.saveManager.resetStats();
      this.render();
      this.eventBus.emit('save:updated');
    });

    this.eventBus.on('state:changed', ({ nextState }) => {
      if (nextState === AppStates.STATS) {
        this.render();
      }
    });
    this.eventBus.on('save:updated', () => this.render());

    this.render();
  }

  render() {
    const stats = this.saveManager.getStats();

    if (this.kpiGrid) {
      const lifetimeKpis = [
        { label: 'TOTAL SHIFTS RUN', value: stats.totalRuns.toLocaleString() },
        { label: 'SHIFTS WON', value: stats.totalWins.toLocaleString(), accent: 'cyan' },
        { label: 'FAILED RUNS', value: stats.totalFailedRuns.toLocaleString() },
        { label: 'SLAG TARGETS CLEARED', value: stats.totalSlagCleared.toLocaleString() },
        { label: 'LIFETIME SCORE EARNED', value: stats.totalScore.toLocaleString(), accent: 'cyan' },
        { label: 'MIRROR SWITCHES', value: stats.totalSwitchesToggled.toLocaleString() },
        { label: 'BRUSH REPOSITIONS', value: stats.totalBrushRepositions.toLocaleString() },
        { label: 'VALID DC DELIVERED', value: `${stats.totalDcDeliveredSec.toFixed(1)}s` }
      ];

      this._renderKpiGrid(this.kpiGrid, lifetimeKpis);
    }

    if (this.campaignGrid) {
      const campaignStatus = stats.campaignCompleted
        ? `COMPLETE (${stats.completedCount}/${stats.totalLevels})`
        : stats.completedCount > 0
          ? `IN PROGRESS (${stats.completedCount}/${stats.totalLevels})`
          : 'NOT STARTED';

      const bestLevelScoreLabel = stats.bestIndividualScore > 0
        ? `${stats.bestIndividualScore.toLocaleString()} (${stats.bestScoreHallCode})`
        : '0';

      const bestPerfLevelLabel = stats.bestPerfHallCode
        ? `${stats.bestPerfHallCode} (${stats.bestPerformingPct}%)`
        : '—';

      const campaignKpis = [
        { label: 'TOTAL STARS', value: `${stats.totalStars} / ${stats.maxStars}`, accent: 'amber' },
        { label: 'CAMPAIGN BEST SCORE', value: stats.totalCampaignScore.toLocaleString(), accent: 'cyan' },
        { label: 'BEST PERFORMING HALL', value: bestPerfLevelLabel, accent: 'amber' },
        { label: 'BEST LEVEL SCORE', value: bestLevelScoreLabel, accent: 'cyan' },
        { label: 'CAMPAIGN STATUS', value: campaignStatus, accent: stats.campaignCompleted ? 'cyan' : '' }
      ];

      this._renderKpiGrid(this.campaignGrid, campaignKpis);
    }

    if (this.hallList) {
      this.hallList.innerHTML = '';
      for (const lvl of CAMPAIGN_LEVELS) {
        const rec = this.saveManager.getLevelRecord(lvl.id);
        const unlocked = this.saveManager.isLevelUnlocked(lvl.id);
        const row = document.createElement('div');
        row.className = 'hall-stat-row';

        const leftWrap = document.createElement('div');
        leftWrap.className = 'hall-stat-left';

        const badge = document.createElement('span');
        const stateKey = rec.completed ? 'completed' : unlocked ? 'unlocked' : 'locked';
        badge.className = `level-badge ${stateKey}`;
        badge.textContent = rec.completed ? 'CLEARED' : unlocked ? 'OPEN' : 'LOCKED';

        const leftTitle = document.createElement('span');
        leftTitle.textContent = `${lvl.code} — ${lvl.name}`;
        leftWrap.append(badge, leftTitle);

        const right = document.createElement('span');
        right.className = 'mono hall-stat-metrics';
        const bestStr = rec.bestScore > 0 ? rec.bestScore.toLocaleString() : '0';
        const lastStr = rec.lastScore > 0 ? rec.lastScore.toLocaleString() : '0';
        const perfStr = rec.bestPerformance > 0 ? `${rec.bestPerformance}%` : '—';
        const starStr = `${'★'.repeat(rec.stars)}${'☆'.repeat(3 - rec.stars)}`;

        const textNode = document.createTextNode(`BEST ${bestStr} • LAST ${lastStr} • ${perfStr} • `);
        const starSpan = document.createElement('span');
        starSpan.className = 'hall-stat-stars';
        starSpan.textContent = starStr;

        right.append(textNode, starSpan);
        row.append(leftWrap, right);
        this.hallList.appendChild(row);
      }
    }
  }

  _renderKpiGrid(container, kpis) {
    container.innerHTML = '';
    for (const item of kpis) {
      const card = document.createElement('div');
      card.className = 'kpi-card';

      const label = document.createElement('span');
      label.className = 'kpi-label';
      label.textContent = item.label;

      const value = document.createElement('strong');
      value.className = `kpi-value mono ${item.accent ?? ''}`.trim();
      value.textContent = item.value;

      card.append(label, value);
      container.appendChild(card);
    }
  }
}
