import assert from 'node:assert/strict';
import { AudioSystem } from '../src/audio/AudioSystem.js';
import { CanvasRenderer } from '../src/render/CanvasRenderer.js';
import { SaveManager, DEFAULT_SETTINGS } from '../src/storage/SaveManager.js';

if (!globalThis.window) {
  const store = new Map();
  globalThis.window = {
    addEventListener: () => {},
    removeEventListener: () => {},
    devicePixelRatio: 1,
    innerWidth: 1280,
    innerHeight: 720,
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
      clear: () => store.clear()
    }
  };
}

// 1. AudioSystem safe fallback + settings muting + cooldown + loop non-duplication
{
  const createdOscs = [];
  let createdLoopSources = 0;
  class FakeParam {
    constructor(v = 1) { this.value = v; }
    setTargetAtTime(t) { this.value = t; }
    setValueAtTime(v) { this.value = v; }
    linearRampToValueAtTime() {}
    exponentialRampToValueAtTime() {}
  }
  class FakeAudioContext {
    constructor() {
      this.currentTime = 0;
      this.sampleRate = 44100;
      this.state = 'suspended';
      this.destination = {};
    }
    resume() { this.state = 'running'; return Promise.resolve(); }
    createGain() { return { gain: new FakeParam(1), connect() {} }; }
    createBiquadFilter() { return { type: 'lowpass', frequency: new FakeParam(165), connect() {} }; }
    createBuffer(ch, len, sr) { return { getChannelData: () => new Float32Array(len) }; }
    createBufferSource() { createdLoopSources += 1; return { buffer: null, loop: false, connect() {}, start() {}, stop() {} }; }
    createOscillator() {
      const osc = { type: 'sine', frequency: new FakeParam(440), connect() {}, start() {}, stop() {} };
      createdOscs.push(osc);
      return osc;
    }
    close() {}
  }

  window.AudioContext = FakeAudioContext;
  const audio = new AudioSystem({ masterVolume: 80, sfxVolume: 90, ambientVolume: 50 });

  assert.equal(audio.getState().unlocked, false);
  audio.setGameplayActive(true);
  assert.equal(audio.getState().ambientAudible, false);

  audio.unlock();
  assert.equal(audio.getState().unlocked, true);
  assert.equal(audio.getState().ambientLoopCount, 1);
  assert.equal(audio.getState().ambientAudible, true);

  // Volume changes & toggles must never duplicate ambient loop sources
  audio.applySettings({ masterVolume: 50, sfxVolume: 0, ambientVolume: 100 });
  assert.equal(audio.getState().gains.sfx, 0);
  assert.ok(audio.getState().gains.ambient > 0);
  assert.equal(createdLoopSources, 1);

  audio.applySettings({ masterVolume: 80, sfxVolume: 90, ambientVolume: 0 });
  assert.equal(audio.getState().ambientAudible, false);
  assert.equal(audio.getState().ambientLoopCount, 1);

  audio.applySettings({ ambientVolume: 50 });
  audio.setGameplayActive(false);
  assert.equal(audio.getState().ambientAudible, false);
  audio.setGameplayActive(true);
  assert.equal(createdLoopSources, 1);
  assert.equal(audio.getState().ambientLoopCount, 1);

  // Muting master silences all channels
  audio.applySettings({ masterVolume: 0 });
  const beforeMutedOscCount = createdOscs.length;
  audio.playBrushToggle(true);
  assert.equal(createdOscs.length, beforeMutedOscCount, 'Muted master should not schedule tone oscillators');

  // Unmute and test SFX + heating cooldown gating
  audio.applySettings({ masterVolume: 100, sfxVolume: 100 });
  for (let i = 0; i < 20; i += 1) {
    audio.playSlagHeating();
  }
  assert.equal(audio.getState().sfxTriggerCounts.slagHeating, 1, 'Heating SFX must be throttled across rapid ticks');

  audio.playMenuClick();
  audio.playMirrorSwitch();
  audio.playSlagCleared();
  audio.playPause(true);
  audio.playWin(true);
  audio.playLose();
  assert.ok(createdOscs.length > beforeMutedOscCount);
  audio.destroy();
  delete window.AudioContext;
}

// 2. AudioSystem resilience when AudioContext is missing or throws
{
  window.AudioContext = function BrokenCtx() { throw new Error('Audio blocked'); };
  const brokenAudio = new AudioSystem();
  assert.equal(brokenAudio.unlock(), false);
  brokenAudio.setGameplayActive(true);
  brokenAudio.playWin(false);
  brokenAudio.destroy();
  delete window.AudioContext;
}

// 3. CanvasRenderer Screen Shake behavior (enabled/disabled, non-accumulation, decay, reset)
{
  const translates = [];
  const stubCtx = {
    setTransform() {},
    clearRect() {},
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    fillRect() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    roundRect() {},
    fill() {},
    stroke() {},
    fillText() {},
    setLineDash() {},
    save() {},
    restore() {},
    translate(x, y) { translates.push({ x, y }); }
  };
  const stubCanvas = {
    width: 1280,
    height: 720,
    getContext: () => stubCtx,
    getBoundingClientRect: () => ({ width: 1280, height: 720 })
  };

  const renderer = new CanvasRenderer(stubCanvas);
  renderer.setScreenShake(true);
  renderer.triggerScreenShake(6, 0.2);
  renderer.triggerScreenShake(4, 0.2); // must not stack additively beyond max clamp
  renderer.updateShake(1 / 60);
  const sActive = renderer.getShakeState();
  assert.equal(sActive.active, true);
  assert.ok(Math.hypot(sActive.offsetX, sActive.offsetY) <= 10);

  // Disabled screen shake keeps offsets zero
  renderer.setScreenShake(false);
  renderer.triggerScreenShake(8, 0.2);
  renderer.updateShake(1 / 60);
  const sDisabled = renderer.getShakeState();
  assert.equal(sDisabled.enabled, false);
  assert.equal(sDisabled.active, false);
  assert.equal(sDisabled.offsetX, 0);
  assert.equal(sDisabled.offsetY, 0);

  // Decay to zero & reset on gameplay clear
  renderer.setScreenShake(true);
  renderer.triggerScreenShake(5, 0.15);
  for (let i = 0; i < 20; i += 1) renderer.updateShake(1 / 60);
  assert.equal(renderer.getShakeState().active, false);
  assert.equal(renderer.getShakeState().offsetX, 0);
  assert.equal(renderer.getShakeState().offsetY, 0);

  renderer.triggerScreenShake(5, 0.2);
  renderer.resetGameplayEffects();
  assert.equal(renderer.getShakeState().active, false);
  renderer.destroy();
}

// 4. SaveManager audio + screenShake defaults & persistence
{
  window.localStorage.clear();
  const sm = new SaveManager();
  sm.updateSettings({ masterVolume: 15, sfxVolume: 0, ambientVolume: 25, screenShake: false });
  assert.equal(sm.getSettings().screenShake, false);
  assert.equal(sm.getSettings().sfxVolume, 0);
  const defaults = sm.resetSettings();
  assert.deepEqual(defaults, DEFAULT_SETTINGS);
}

console.log(JSON.stringify({ status: 'PASS', suite: 'feedback_regression' }));
