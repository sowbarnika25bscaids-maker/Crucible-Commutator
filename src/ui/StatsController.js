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

    this.render();
  }

  render() {
    const stats = this.saveManager.getStats();

    if (this.kpiGrid) {
      const kpis = [
        { label: 'TOTAL SHIFTS RUN', value: stats.totalRuns.toLocaleString() },
        { label: 'HALLS CLEARED', value: stats.totalWins.toLocaleString() },
        { label: 'DC BLACKOUTS', value: stats.totalBlackouts.toLocaleString() },
        { label: 'CUMULATIVE SCORE', value: stats.totalScore.toLocaleString(), accent: 'cyan' },
        { label: 'BEST PERFORMANCE', value: stats.bestPerformance > 0 ? `${stats.bestPerformance}%` : '—', accent: 'amber' },
        { label: 'TOTAL DC DELIVERED', value: `${stats.totalDcDelivered.toLocaleString()} kAh` },
        { label: 'SWITCHES TOGGLED', value: stats.totalSwitchesToggled.toLocaleString() },
        { label: 'BRUSH REPOSITIONS', value: stats.totalBrushRepositions.toLocaleString() }
      ];

      this.kpiGrid.innerHTML = '';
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
        this.kpiGrid.appendChild(card);
      }
    }

    if (this.hallList) {
      this.hallList.innerHTML = '';
      for (const lvl of CAMPAIGN_LEVELS) {
        const rec = this.saveManager.getLevelRecord(lvl.id);
        const row = document.createElement('div');
        row.className = 'hall-stat-row';

        const left = document.createElement('span');
        left.textContent = `${lvl.code} — ${lvl.name}`;

        const right = document.createElement('span');
        right.className = 'mono';
        const scoreStr = rec.bestScore > 0 ? rec.bestScore.toLocaleString() : '0';
        const starStr = `${rec.stars}/3 ★`;
        right.textContent = `${scoreStr} • ${starStr}`;

        row.append(left, right);
        this.hallList.appendChild(row);
      }
    }
  }
}
