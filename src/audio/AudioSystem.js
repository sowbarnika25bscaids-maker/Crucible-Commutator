import { clamp } from '../core/MathUtils.js';

/**
 * Lightweight Web Audio API sound-effect and foundry ambient system.
 * Lazily unlocks on user gesture, honors Master/SFX/Ambient gain channels,
 * deduplicates ambient loops, and degrades gracefully if Web Audio is unavailable.
 */
export class AudioSystem {
  /**
   * @param {Object} [initialSettings]
   */
  constructor(initialSettings = {}) {
    this._settings = {
      masterVolume: this._normalizeVol(initialSettings.masterVolume, 80),
      sfxVolume: this._normalizeVol(initialSettings.sfxVolume, 90),
      ambientVolume: this._normalizeVol(initialSettings.ambientVolume, 50)
    };

    this._ctx = null;
    this._masterGain = null;
    this._sfxGain = null;
    this._ambientGain = null;

    this._unlocked = false;
    this._audioSupported = true;
    this._ambientCreated = false;
    this._ambientSources = [];
    this._gameplayActive = false;

    /** @type {Map<string, number>} */
    this._lastPlayedMs = new Map();

    // Telemetry snapshot for deterministic diagnostics and automated verification
    this.telemetry = {
      unlockAttempts: 0,
      ambientLoopCount: 0,
      lastSfx: null,
      sfxTriggerCounts: {}
    };

    this._onFirstGesture = this._onFirstGesture.bind(this);
    this._attachUnlockListeners();
  }

  _normalizeVol(val, fallback) {
    const n = Number(val);
    return Number.isFinite(n) ? clamp(n, 0, 100) : fallback;
  }

  _attachUnlockListeners() {
    if (typeof window === 'undefined' || !window.addEventListener) return;
    window.addEventListener('pointerdown', this._onFirstGesture, { passive: true });
    window.addEventListener('keydown', this._onFirstGesture, { passive: true });
  }

  _onFirstGesture() {
    this.unlock();
  }

  /**
   * Initialize or resume the AudioContext cleanly after user interaction.
   * Safe against browser autoplay blocks and headless environments.
   */
  unlock() {
    this.telemetry.unlockAttempts += 1;
    if (!this._audioSupported || typeof window === 'undefined') return false;

    try {
      if (!this._ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) {
          this._audioSupported = false;
          return false;
        }
        this._ctx = new AudioCtx();
        this._masterGain = this._ctx.createGain();
        this._sfxGain = this._ctx.createGain();
        this._ambientGain = this._ctx.createGain();

        this._sfxGain.connect(this._masterGain);
        this._ambientGain.connect(this._masterGain);
        this._masterGain.connect(this._ctx.destination);

        this._applyGainValues();
      }

      if (this._ctx.state === 'suspended' && typeof this._ctx.resume === 'function') {
        Promise.resolve(this._ctx.resume()).catch(() => {});
      }

      this._unlocked = true;

      if (this._gameplayActive && !this._ambientCreated) {
        this._ensureAmbientLoop();
      }
      this._applyGainValues();
      return true;
    } catch {
      this._audioSupported = false;
      return false;
    }
  }

  /**
   * Apply updated Master / SFX / Ambient volume percentages (0..100).
   * Never restarts or duplicates ambient loops.
   * @param {Object} settings
   */
  applySettings(settings = {}) {
    if ('masterVolume' in settings) {
      this._settings.masterVolume = this._normalizeVol(settings.masterVolume, this._settings.masterVolume);
    }
    if ('sfxVolume' in settings) {
      this._settings.sfxVolume = this._normalizeVol(settings.sfxVolume, this._settings.sfxVolume);
    }
    if ('ambientVolume' in settings) {
      this._settings.ambientVolume = this._normalizeVol(settings.ambientVolume, this._settings.ambientVolume);
    }
    this._applyGainValues();
  }

  /**
   * Control whether active gameplay ambient audio should run (PLAYING only).
   * Suspended/muted immediately on PAUSED, WIN, LOSE, or menu screens.
   * @param {boolean} active
   */
  setGameplayActive(active) {
    this._gameplayActive = Boolean(active);
    if (this._gameplayActive && this._unlocked && !this._ambientCreated) {
      this._ensureAmbientLoop();
    }
    this._applyGainValues();
  }

  /** Return computed effective gain levels and live loop state for verification. */
  getState() {
    const master = this._settings.masterVolume / 100;
    const sfx = this._settings.sfxVolume / 100;
    const ambient = this._settings.ambientVolume / 100;
    const effectiveAmbient = this._gameplayActive && this._unlocked ? master * ambient : 0;
    return {
      unlocked: this._unlocked,
      supported: this._audioSupported,
      gameplayActive: this._gameplayActive,
      ambientLoopCount: this.telemetry.ambientLoopCount,
      ambientAudible: effectiveAmbient > 0,
      volumes: { ...this._settings },
      gains: {
        master,
        sfx: master * sfx,
        ambient: effectiveAmbient
      },
      lastSfx: this.telemetry.lastSfx,
      sfxTriggerCounts: { ...this.telemetry.sfxTriggerCounts }
    };
  }

  _applyGainValues() {
    if (!this._ctx || !this._masterGain || !this._sfxGain || !this._ambientGain) return;
    try {
      const now = this._ctx.currentTime ?? 0;
      const master = this._settings.masterVolume / 100;
      const sfx = this._settings.sfxVolume / 100;
      const ambient = (this._gameplayActive ? 1 : 0) * (this._settings.ambientVolume / 100) * 0.16;

      this._setParamSmooth(this._masterGain.gain, master, now, 0.03);
      this._setParamSmooth(this._sfxGain.gain, sfx, now, 0.03);
      this._setParamSmooth(this._ambientGain.gain, ambient, now, 0.08);
    } catch {
      // Ignore transient AudioParam errors in restricted environments
    }
  }

  _setParamSmooth(param, target, now, tau) {
    if (!param) return;
    if (typeof param.setTargetAtTime === 'function') {
      param.setTargetAtTime(target, now, tau);
    } else {
      param.value = target;
    }
  }

  _ensureAmbientLoop() {
    if (this._ambientCreated || !this._ctx || !this._ambientGain) return;
    try {
      const sampleRate = this._ctx.sampleRate || 44100;
      const length = sampleRate * 2;
      const buffer = this._ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);

      // Filtered brown-style rumble noise with gentle crossfade wrap
      let lastOut = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.025 * white) / 1.025;
        data[i] = lastOut * 2.4;
      }

      const noiseSrc = this._ctx.createBufferSource();
      noiseSrc.buffer = buffer;
      noiseSrc.loop = true;

      const lowpass = this._ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 165;

      const noiseGain = this._ctx.createGain();
      noiseGain.gain.value = 0.72;

      noiseSrc.connect(lowpass);
      lowpass.connect(noiseGain);
      noiseGain.connect(this._ambientGain);
      noiseSrc.start();

      // Subtle 55 Hz industrial transformer bus hum
      const humOsc = this._ctx.createOscillator();
      humOsc.type = 'triangle';
      humOsc.frequency.value = 55;
      const humGain = this._ctx.createGain();
      humGain.gain.value = 0.18;
      humOsc.connect(humGain);
      humGain.connect(this._ambientGain);
      humOsc.start();

      this._ambientSources.push(noiseSrc, humOsc);
      this._ambientCreated = true;
      this.telemetry.ambientLoopCount = 1;
    } catch {
      // Fail safely without impacting gameplay
    }
  }

  _canPlaySfx(key, cooldownMs = 0) {
    const now = performance.now();
    if (cooldownMs > 0) {
      const prev = this._lastPlayedMs.get(key) ?? -Infinity;
      if (now - prev < cooldownMs) return false;
    }
    this._lastPlayedMs.set(key, now);
    this.telemetry.lastSfx = key;
    this.telemetry.sfxTriggerCounts[key] = (this.telemetry.sfxTriggerCounts[key] || 0) + 1;

    if (!this._audioSupported) return false;
    if (this._settings.masterVolume <= 0 || this._settings.sfxVolume <= 0) return false;
    if (!this._ctx || !this._sfxGain) return false;
    return true;
  }

  _playTone({
    freq = 440,
    endFreq = null,
    type = 'sine',
    duration = 0.09,
    gain = 0.14,
    delay = 0
  }) {
    if (!this._ctx || !this._sfxGain) return;
    try {
      const now = (this._ctx.currentTime ?? 0) + delay;
      const osc = this._ctx.createOscillator();
      const g = this._ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gain, now + Math.min(0.012, duration * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(g);
      g.connect(this._sfxGain);
      osc.start(now);
      osc.stop(now + duration + 0.015);
    } catch {
      // Safe no-op on Web Audio error
    }
  }

  playMenuClick() {
    this.unlock();
    if (!this._canPlaySfx('menuClick', 45)) return;
    this._playTone({ freq: 520, endFreq: 340, type: 'triangle', duration: 0.055, gain: 0.09 });
  }

  playBrushToggle(engaged) {
    this.unlock();
    if (!this._canPlaySfx('brushToggle', 35)) return;
    if (engaged) {
      this._playTone({ freq: 190, endFreq: 310, type: 'sawtooth', duration: 0.075, gain: 0.11 });
      this._playTone({ freq: 720, endFreq: 960, type: 'sine', duration: 0.04, gain: 0.05, delay: 0.01 });
    } else {
      this._playTone({ freq: 340, endFreq: 165, type: 'triangle', duration: 0.07, gain: 0.1 });
    }
  }

  playMirrorSwitch() {
    this.unlock();
    if (!this._canPlaySfx('mirrorSwitch', 40)) return;
    this._playTone({ freq: 440, endFreq: 660, type: 'square', duration: 0.055, gain: 0.07 });
    this._playTone({ freq: 880, endFreq: 1120, type: 'triangle', duration: 0.045, gain: 0.06, delay: 0.015 });
  }

  playCircuitValid() {
    if (!this._canPlaySfx('circuitValid', 320)) return;
    this._playTone({ freq: 480, endFreq: 720, type: 'sine', duration: 0.09, gain: 0.07 });
  }

  playSlagHeating() {
    if (!this._canPlaySfx('slagHeating', 380)) return;
    this._playTone({ freq: 240, endFreq: 285, type: 'sawtooth', duration: 0.12, gain: 0.045 });
  }

  playSlagCleared() {
    if (!this._canPlaySfx('slagCleared', 120)) return;
    this._playTone({ freq: 523.25, endFreq: 783.99, type: 'triangle', duration: 0.14, gain: 0.14 });
    this._playTone({ freq: 1046.5, endFreq: 1318.5, type: 'sine', duration: 0.18, gain: 0.1, delay: 0.04 });
  }

  playPause(isPaused) {
    this.unlock();
    if (!this._canPlaySfx('pauseToggle', 60)) return;
    if (isPaused) {
      this._playTone({ freq: 420, endFreq: 220, type: 'triangle', duration: 0.1, gain: 0.1 });
    } else {
      this._playTone({ freq: 260, endFreq: 480, type: 'triangle', duration: 0.1, gain: 0.1 });
    }
  }

  playWin(isCampaignComplete = false) {
    if (!this._canPlaySfx('win', 250)) return;
    if (isCampaignComplete) {
      this._playTone({ freq: 392, type: 'triangle', duration: 0.16, gain: 0.12, delay: 0 });
      this._playTone({ freq: 493.88, type: 'triangle', duration: 0.16, gain: 0.12, delay: 0.09 });
      this._playTone({ freq: 587.33, type: 'triangle', duration: 0.18, gain: 0.13, delay: 0.18 });
      this._playTone({ freq: 783.99, type: 'sine', duration: 0.34, gain: 0.14, delay: 0.27 });
    } else {
      this._playTone({ freq: 440, type: 'triangle', duration: 0.13, gain: 0.11, delay: 0 });
      this._playTone({ freq: 554.37, type: 'triangle', duration: 0.13, gain: 0.11, delay: 0.08 });
      this._playTone({ freq: 659.25, type: 'sine', duration: 0.24, gain: 0.12, delay: 0.16 });
    }
  }

  playLose() {
    if (!this._canPlaySfx('lose', 250)) return;
    this._playTone({ freq: 293.66, endFreq: 220, type: 'sawtooth', duration: 0.18, gain: 0.1, delay: 0 });
    this._playTone({ freq: 220, endFreq: 146.83, type: 'sawtooth', duration: 0.28, gain: 0.11, delay: 0.15 });
  }

  destroy() {
    if (typeof window !== 'undefined' && window.removeEventListener) {
      window.removeEventListener('pointerdown', this._onFirstGesture);
      window.removeEventListener('keydown', this._onFirstGesture);
    }
    for (const src of this._ambientSources) {
      try { src.stop?.(); } catch {}
    }
    this._ambientSources = [];
    this._ambientCreated = false;
    this.telemetry.ambientLoopCount = 0;
    try { this._ctx?.close?.(); } catch {}
    this._ctx = null;
  }
}
