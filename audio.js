// audio.js — Cheerful Web Audio Procedural Soundtrack & SFX for TerraKin

(function (global) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.sfxEnabled = true;
      this.musicEnabled = true;
      this.mode = 'town'; // town | explore | battle | catch
      this.step = 0;
      this.timer = null;
    }

    ensure() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    playTone(freq, dur = 0.14, type = 'triangle', gainVal = 0.12, delay = 0, slideTo = null) {
      if (!this.sfxEnabled) return;
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    playClick() { this.playTone(620, 0.07, 'sine', 0.08, 0, 820); }
    playCheer() {
      this.playTone(523.25, 0.1, 'triangle', 0.1, 0);
      this.playTone(659.25, 0.1, 'triangle', 0.1, 0.07);
      this.playTone(783.99, 0.16, 'sine', 0.11, 0.14);
    }
    playHeal() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => this.playTone(n, 0.22, 'sine', 0.11, i * 0.09));
    }
    playThrow() { this.playTone(340, 0.2, 'sine', 0.11, 0, 760); }
    playWobble() { this.playTone(260, 0.12, 'triangle', 0.09, 0, 340); }
    playBreakFree() { this.playTone(420, 0.18, 'sawtooth', 0.08, 0, 170); }
    playCatchFanfare() {
      const seq = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
      const times = [0, 0.1, 0.2, 0.32, 0.48, 0.6];
      seq.forEach((n, i) => this.playTone(n, 0.22, 'triangle', 0.13, times[i]));
    }
    playEncounter() {
      const seq = [392, 493.88, 587.33, 783.99];
      seq.forEach((n, i) => this.playTone(n, 0.12, 'square', 0.07, i * 0.065));
    }
    playHit(superEff = false) {
      if (superEff) {
        this.playTone(220, 0.15, 'sawtooth', 0.12, 0, 110);
        this.playTone(660, 0.16, 'triangle', 0.12, 0.05, 880);
      } else {
        this.playTone(190, 0.14, 'triangle', 0.13, 0, 95);
      }
    }
    playAttack(vfxType) {
      if (vfxType === 'electric') {
        this.playTone(880, 0.08, 'sawtooth', 0.08, 0, 440);
        this.playTone(1120, 0.1, 'square', 0.07, 0.06, 520);
      } else if (vfxType === 'fire') {
        this.playTone(260, 0.22, 'sawtooth', 0.09, 0, 480);
      } else if (vfxType === 'water') {
        this.playTone(420, 0.18, 'sine', 0.11, 0, 680);
      } else if (vfxType === 'ice') {
        this.playTone(980, 0.14, 'sine', 0.09, 0, 1320);
      } else if (vfxType === 'spirit' || vfxType === 'heal') {
        this.playTone(660, 0.14, 'sine', 0.09, 0, 990);
        this.playTone(880, 0.18, 'triangle', 0.09, 0.08, 1320);
      } else {
        this.playTone(360, 0.16, 'triangle', 0.1, 0, 520);
      }
    }
    playVictory() {
      const seq = [523.25, 659.25, 783.99, 659.25, 783.99, 1046.5];
      const ts = [0, 0.11, 0.22, 0.34, 0.45, 0.58];
      seq.forEach((n, i) => this.playTone(n, 0.24, 'triangle', 0.13, ts[i]));
    }
    playLevelUp() {
      const seq = [587.33, 739.99, 880, 1174.66];
      seq.forEach((n, i) => this.playTone(n, 0.18, 'sine', 0.12, i * 0.08));
    }

    setMusicMode(mode) {
      if (this.mode === mode && this.timer) return;
      this.mode = mode;
      this.step = 0;
      this._restartMusicLoop();
    }

    startMusic() {
      this._restartMusicLoop();
    }

    _restartMusicLoop() {
      if (this.timer) { clearInterval(this.timer); this.timer = null; }
      const tempoMs = this.mode === 'battle' ? 195 : this.mode === 'catch' ? 230 : 275;
      this.timer = setInterval(() => this._tickMusic(), tempoMs);
    }

    _tickMusic() {
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;

      const melodies = {
        town:    [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33, 523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 0],
        explore: [587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 739.99, 587.33, 659.25, 783.99, 987.77, 880.0, 783.99, 659.25, 587.33, 0],
        catch:   [523.25, 0, 659.25, 587.33, 659.25, 0, 783.99, 659.25, 880.0, 0, 783.99, 659.25, 587.33, 659.25, 523.25, 0],
        battle:  [440, 523.25, 587.33, 659.25, 587.33, 523.25, 659.25, 783.99, 880, 783.99, 659.25, 587.33, 659.25, 523.25, 493.88, 440]
      };
      const basses = {
        town:    [261.63, 261.63, 220.0, 220.0, 174.61, 174.61, 196.0, 196.0],
        explore: [293.66, 293.66, 246.94, 246.94, 196.0, 196.0, 220.0, 220.0],
        catch:   [261.63, 196.0, 220.0, 196.0, 174.61, 196.0, 261.63, 196.0],
        battle:  [220.0, 220.0, 174.61, 174.61, 196.0, 196.0, 164.81, 196.0]
      };

      const mel = melodies[this.mode] || melodies.town;
      const bas = basses[this.mode] || basses.town;
      const note = mel[this.step % mel.length];
      const bass = bas[Math.floor(this.step / 2) % bas.length];

      const ctx = this.ctx;
      const now = ctx.currentTime;

      const playSoft = (f, vol, wave, dur) => {
        if (!f) return;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = wave;
        o.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(vol, now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now);
        o.stop(now + dur + 0.02);
      };

      if (note) playSoft(note, this.mode === 'battle' ? 0.036 : 0.032, this.mode === 'battle' ? 'square' : 'triangle', 0.21);
      if (this.step % 2 === 0 && bass) playSoft(bass, 0.028, 'sine', 0.34);

      this.step++;
    }
  }

  global.SoundEngine = SoundEngine;
})(window);
