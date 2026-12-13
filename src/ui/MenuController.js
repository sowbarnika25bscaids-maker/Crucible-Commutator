import { AppStates } from '../core/StateMachine.js';
import { CAMPAIGN_LEVELS, getLevelMeta } from '../levels/CampaignRegistry.js';

/**
 * Manages Main Menu actions, Operations Dashboard metrics & preview,
 * and the 10-card Level Selection grid with lock enforcement.
 */
export class MenuController {
  /**
   * @param {import('../core/StateMachine.js').StateMachine} stateMachine
   * @param {import('../core/EventBus.js').EventBus} eventBus
   * @param {import('../storage/SaveManager.js').SaveManager} saveManager
   * @param {(levelId: number) => void} onLaunchLevel
   */
  constructor(stateMachine, eventBus, saveManager, onLaunchLevel) {
    this.stateMachine = stateMachine;
    this.eventBus = eventBus;
    this.saveManager = saveManager;
    this.onLaunchLevel = onLaunchLevel;

    this._toastTimer = null;

    this._bindMainMenu();
    this._bindDashboard();
    this._bindEvents();
    this.refresh();
  }

  _bindMainMenu() {
    document.getElementById('menu-btn-play')?.addEventListener('click', () => {
      this.stateMachine.transition(AppStates.DASHBOARD);
    });
    document.getElementById('menu-btn-levels')?.addEventListener('click', () => {
      this.stateMachine.transition(AppStates.LEVEL_SELECT);
    });
    document.getElementById('menu-btn-stats')?.addEventListener('click', () => {
      this.stateMachine.transition(AppStates.STATS);
    });
    document.getElementById('menu-btn-settings')?.addEventListener('click', () => {
      this.stateMachine.transition(AppStates.SETTINGS);
    });
    document.getElementById('menu-btn-howto')?.addEventListener('click', () => {
      this.stateMachine.transition(AppStates.HOW_TO_PLAY);
    });
    document.getElementById('menu-btn-credits')?.addEventListener('click', () => {
      this.stateMachine.transition(AppStates.CREDITS);
    });
  }

  _bindDashboard() {
    document.getElementById('dash-btn-continue')?.addEventListener('click', () => {
      const summary = this.saveManager.getDashboardSummary();
      this.onLaunchLevel(summary.unlockedLevel);
    });
    document.getElementById('dash-btn-all-levels')?.addEventListener('click', () => {
      this.stateMachine.transition(AppStates.LEVEL_SELECT);
    });
    document.getElementById('dash-btn-preview-more')?.addEventListener('click', () => {
      this.stateMachine.transition(AppStates.LEVEL_SELECT);
    });
  }

  _bindEvents() {
    this.eventBus.on('state:changed', ({ nextState }) => {
      if (nextState === AppStates.DASHBOARD || nextState === AppStates.LEVEL_SELECT) {
        this.refresh();
      }
    });
    this.eventBus.on('save:updated', () => this.refresh());
  }

  /** Re-render Dashboard KPIs, preview list, and all 10 Level Selection cards. */
  refresh() {
    this._renderDashboard();
    this._renderLevelGrid();
  }

  _renderDashboard() {
    const summary = this.saveManager.getDashboardSummary();
    const unlockedMeta = getLevelMeta(summary.unlockedLevel);

    const progressText = document.getElementById('dash-progress-text');
    const progressFill = document.getElementById('dash-progress-fill');
    const progressWrap = document.getElementById('dash-progress-bar-wrap');
    const completedEl = document.getElementById('dash-levels-completed');
    const totalStarsEl = document.getElementById('dash-total-stars');
    const totalScoreEl = document.getElementById('dash-total-score');
    const campaignStatusEl = document.getElementById('dash-campaign-status');
    const bestPerfEl = document.getElementById('dash-best-performance');
    const unlockedEl = document.getElementById('dash-unlocked-level');
    const continueSub = document.getElementById('dash-continue-sub');

    if (progressText) {
      progressText.textContent = `${summary.completedCount} / ${summary.totalLevels} (${summary.completionPct}%)`;
    }
    if (progressFill) {
      progressFill.style.width = `${summary.completionPct}%`;
    }
    if (progressWrap) {
      progressWrap.setAttribute('aria-valuenow', String(summary.completedCount));
    }
    if (completedEl) completedEl.textContent = `${summary.completedCount} / ${summary.totalLevels}`;
    if (totalStarsEl) totalStarsEl.textContent = `${summary.totalStars} / ${summary.maxStars}`;
    if (totalScoreEl) totalScoreEl.textContent = summary.totalCampaignScore.toLocaleString();
    if (campaignStatusEl) {
      campaignStatusEl.textContent = summary.campaignCompleted
        ? 'COMPLETE'
        : summary.completedCount > 0
          ? 'IN PROGRESS'
          : 'NOT STARTED';
      campaignStatusEl.className = `kpi-value ${summary.campaignCompleted ? 'cyan' : ''}`.trim();
    }
    if (bestPerfEl) {
      bestPerfEl.textContent = summary.bestPerformance > 0 ? `${summary.bestPerformance}%` : '—';
    }
    if (unlockedEl) {
      unlockedEl.textContent = `${unlockedMeta.code} — ${unlockedMeta.name}`;
    }
    if (continueSub) {
      continueSub.textContent = `LAUNCH ${unlockedMeta.code} — ${unlockedMeta.name.toUpperCase()}`;
    }

    // Preview next 4 halls around the current unlocked level
    const previewContainer = document.getElementById('dash-level-preview-list');
    if (!previewContainer) return;
    previewContainer.innerHTML = '';

    const startIdx = Math.max(0, Math.min(CAMPAIGN_LEVELS.length - 4, summary.unlockedLevel - 1));
    const previewLevels = CAMPAIGN_LEVELS.slice(startIdx, startIdx + 4);

    for (const lvl of previewLevels) {
      const unlocked = this.saveManager.isLevelUnlocked(lvl.id);
      const record = this.saveManager.getLevelRecord(lvl.id);
      const row = document.createElement('div');
      row.className = `preview-item ${unlocked ? 'unlocked' : 'locked'}`;

      const info = document.createElement('div');
      const title = document.createElement('div');
      title.className = 'preview-item-title';
      title.textContent = `${lvl.code} // ${lvl.name}`;

      const meta = document.createElement('div');
      meta.className = 'preview-item-meta';
      const starStr = `${'★'.repeat(record.stars)}${'☆'.repeat(3 - record.stars)}`;
      meta.textContent = `${lvl.difficulty} • ${starStr} • Best: ${record.bestScore > 0 ? record.bestScore.toLocaleString() : '—'}`;
      info.append(title, meta);

      const badge = document.createElement('span');
      const statusClass = record.completed ? 'completed' : unlocked ? 'unlocked' : 'locked';
      badge.className = `level-badge ${statusClass}`;
      badge.textContent = record.completed ? 'CLEARED' : unlocked ? 'OPEN' : 'LOCKED';

      row.append(info, badge);

      if (unlocked) {
        row.addEventListener('click', () => this.onLaunchLevel(lvl.id));
      }
      previewContainer.appendChild(row);
    }
  }

  _renderLevelGrid() {
    const grid = document.getElementById('level-grid');
    const unlockedCountEl = document.getElementById('levels-unlocked-count');
    if (!grid) return;

    const summary = this.saveManager.getDashboardSummary();
    if (unlockedCountEl) {
      unlockedCountEl.textContent = `${summary.unlockedLevel} / ${summary.totalLevels}`;
    }

    grid.innerHTML = '';

    for (const lvl of CAMPAIGN_LEVELS) {
      const unlocked = this.saveManager.isLevelUnlocked(lvl.id);
      const record = this.saveManager.getLevelRecord(lvl.id);
      const isCompleted = Boolean(record.completed);

      const card = document.createElement('button');
      card.type = 'button';
      const cardClasses = isCompleted
        ? 'level-card unlocked completed'
        : unlocked
          ? 'level-card unlocked'
          : 'level-card locked';
      card.className = cardClasses;
      card.setAttribute('data-level-id', String(lvl.id));
      card.setAttribute('aria-disabled', String(!unlocked));

      const top = document.createElement('div');
      top.className = 'level-card-top';

      const numSpan = document.createElement('span');
      numSpan.className = 'level-num';
      numSpan.textContent = lvl.code;

      const statusBadge = document.createElement('span');
      statusBadge.className = `level-badge ${isCompleted ? 'completed' : unlocked ? 'unlocked' : 'locked'}`;
      statusBadge.textContent = isCompleted ? 'COMPLETED' : unlocked ? 'UNLOCKED' : 'LOCKED';

      top.append(numSpan, statusBadge);

      const nameEl = document.createElement('h3');
      nameEl.className = 'level-name';
      nameEl.textContent = lvl.name;

      const diffEl = document.createElement('div');
      diffEl.className = 'level-diff';
      diffEl.textContent = `Difficulty: ${lvl.difficulty}`;

      const bottom = document.createElement('div');
      bottom.className = 'level-card-bottom';

      const scoreSpan = document.createElement('span');
      scoreSpan.textContent = record.bestScore > 0 ? `BEST ${record.bestScore.toLocaleString()}` : 'BEST —';

      const starsSpan = document.createElement('span');
      starsSpan.className = 'level-stars';
      starsSpan.textContent = '★'.repeat(record.stars) + '☆'.repeat(3 - record.stars);

      bottom.append(scoreSpan, starsSpan);
      card.append(top, nameEl, diffEl, bottom);

      card.addEventListener('click', () => {
        if (!unlocked) {
          this._handleLockedClick(card, lvl);
          return;
        }
        this.onLaunchLevel(lvl.id);
      });

      grid.appendChild(card);
    }
  }

  _handleLockedClick(card, lvl) {
    card.classList.remove('shake');
    // Force reflow so repeat clicks retrigger animation
    void card.offsetWidth;
    card.classList.add('shake');

    const toast = document.getElementById('level-locked-toast');
    if (!toast) return;

    toast.textContent = `${lvl.code} (${lvl.name}) is locked. Complete Hall ${String(lvl.id - 1).padStart(2, '0')} to unlock.`;
    toast.classList.remove('hidden');

    if (this._toastTimer) clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      toast.classList.add('hidden');
    }, 2800);
  }
}
