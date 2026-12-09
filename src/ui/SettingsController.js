/**
 * Controls Settings screen inputs, synchronizes with SaveManager,
 * and broadcasts live updates via EventBus.
 */
export class SettingsController {
  /**
   * @param {import('../core/EventBus.js').EventBus} eventBus
   * @param {import('../storage/SaveManager.js').SaveManager} saveManager
   */
  constructor(eventBus, saveManager) {
    this.eventBus = eventBus;
    this.saveManager = saveManager;

    this.controls = {
      masterVolume: document.getElementById('setting-master-vol'),
      masterVal: document.getElementById('setting-master-vol-val'),
      sfxVolume: document.getElementById('setting-sfx-vol'),
      sfxVal: document.getElementById('setting-sfx-vol-val'),
      ambientVolume: document.getElementById('setting-ambient-vol'),
      ambientVal: document.getElementById('setting-ambient-vol-val'),
      screenShake: document.getElementById('setting-screen-shake'),
      reducedParticles: document.getElementById('setting-reduced-particles'),
      showControlHints: document.getElementById('setting-control-hints'),
      savedBadge: document.getElementById('settings-saved-badge')
    };

    this._badgeTimer = null;

    this._bindControls();
    this.syncFromSave();
  }

  _bindControls() {
    const bindRange = (inputEl, valEl, key) => {
      inputEl?.addEventListener('input', () => {
        const numeric = Number(inputEl.value);
        if (valEl) valEl.textContent = `${numeric}%`;
        this._commit({ [key]: numeric });
      });
    };

    const bindToggle = (inputEl, key) => {
      inputEl?.addEventListener('change', () => {
        this._commit({ [key]: Boolean(inputEl.checked) });
      });
    };

    bindRange(this.controls.masterVolume, this.controls.masterVal, 'masterVolume');
    bindRange(this.controls.sfxVolume, this.controls.sfxVal, 'sfxVolume');
    bindRange(this.controls.ambientVolume, this.controls.ambientVal, 'ambientVolume');

    bindToggle(this.controls.screenShake, 'screenShake');
    bindToggle(this.controls.reducedParticles, 'reducedParticles');
    bindToggle(this.controls.showControlHints, 'showControlHints');

    document.getElementById('settings-btn-defaults')?.addEventListener('click', () => {
      const defaults = this.saveManager.resetSettings();
      this.syncFromSave();
      this._flashSaved();
      this.eventBus.emit('settings:changed', defaults);
    });
  }

  _commit(partial) {
    const updated = this.saveManager.updateSettings(partial);
    this._flashSaved();
    this.eventBus.emit('settings:changed', updated);
  }

  _flashSaved() {
    const badge = this.controls.savedBadge;
    if (!badge) return;
    badge.textContent = 'SAVED';
    badge.classList.remove('hidden');
    if (this._badgeTimer) clearTimeout(this._badgeTimer);
    this._badgeTimer = setTimeout(() => {
      badge.textContent = 'SYNCED';
    }, 900);
  }

  /** Populate all UI inputs from persisted settings. */
  syncFromSave() {
    const s = this.saveManager.getSettings();

    if (this.controls.masterVolume) this.controls.masterVolume.value = String(s.masterVolume);
    if (this.controls.masterVal) this.controls.masterVal.textContent = `${s.masterVolume}%`;

    if (this.controls.sfxVolume) this.controls.sfxVolume.value = String(s.sfxVolume);
    if (this.controls.sfxVal) this.controls.sfxVal.textContent = `${s.sfxVolume}%`;

    if (this.controls.ambientVolume) this.controls.ambientVolume.value = String(s.ambientVolume);
    if (this.controls.ambientVal) this.controls.ambientVal.textContent = `${s.ambientVolume}%`;

    if (this.controls.screenShake) this.controls.screenShake.checked = s.screenShake;
    if (this.controls.reducedParticles) this.controls.reducedParticles.checked = s.reducedParticles;
    if (this.controls.showControlHints) this.controls.showControlHints.checked = s.showControlHints;
  }
}
