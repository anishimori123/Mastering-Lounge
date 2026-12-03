/* Mastering Lounge - Copyright © 2026 Atsushi Alex Nishimori. All rights reserved. See LICENSE. */
/*
 * Mastering Lounge - LIGHT engine (for phones)
 *
 * The full engine (src/engine.js) uses about a quarter of a fast PC's processor. A phone
 * can't keep up, and the sound gets choppy. This engine builds the same rooms only from the
 * browser's own fast building blocks (filters and compressors written in C++ inside the
 * browser): no add-on audio code (AudioWorklets), no reverb, no Auto Match, no spectrum.
 * About 1/20 of the work.
 *
 *   input ─┬─ bypass (OFF) ──────────────────────────────────────────────────────────────┐
 *          └─ Room EQ ─ Glue comp ─┬─ User EQ ─┬──────────────── makeup ─ limiter ─ on ─┤─ out
 *             (+ Car bass overtones)│           ├─ BASS overtones ┘
 *                                   │           └─ PUNCH (parallel comp) ┘
 *
 * "Mix" scales how strong the room's EQ is (50% = the room's recipe, 100% = 1.6x).
 * It has the same methods as LoungeEngine, so content.js can use either one.
 */
(function (ML) {
  'use strict';
  const { clamp, dbToGain, fadeExact } = ML.core.dsp;
  const { DEFAULT_SETTINGS, COMP_RANGES } = ML.core.settings;
  const PRESETS = ML.core.presets;

  function isPhone(ua) {
    return /Android|iPhone|iPad|Mobile/i.test(ua || (typeof navigator !== 'undefined' ? navigator.userAgent : ''));
  }

  class LightEngine {
    constructor(ctx, input, destination) {
      this.ctx = ctx;
      this.light = true;
      this.settings = Object.assign({}, DEFAULT_SETTINGS);
      destination = destination || ctx.destination;
      const f = (type, freq, q) => {
        const n = ctx.createBiquadFilter();
        n.type = type; n.frequency.value = freq; n.Q.value = q || 0.707; n.gain.value = 0;
        return n;
      };
      const g = (v) => { const n = ctx.createGain(); n.gain.value = v; return n; };
      const comp = () => ctx.createDynamicsCompressor();
      const shaperCurve = (drive) => {
        const c = new Float32Array(1024);
        for (let i = 0; i < c.length; i++) { const x = (i / 511.5) - 1; c[i] = Math.tanh(drive * x) / Math.tanh(drive); }
        return c;
      };

      // Peak meter for the input (cheap: 256 samples, read every 50 ms).
      this.inMeter = ctx.createAnalyser(); this.inMeter.fftSize = 256;
      this.outMeter = ctx.createAnalyser(); this.outMeter.fftSize = 256;
      this.buf = new Float32Array(256);
      input.connect(this.inMeter);

      // True bypass.
      this.bypass = g(0);
      input.connect(this.bypass).connect(destination);

      // Room EQ: rumble cut, low shelf, mid, second mid (Car), high shelf.
      this.roomEq = {
        hp: f('highpass', 10), low: f('lowshelf', 100), mid: f('peaking', 1000), mid2: f('peaking', 3000), high: f('highshelf', 10000)
      };
      const r = this.roomEq;
      input.connect(r.hp).connect(r.low).connect(r.mid).connect(r.mid2).connect(r.high);

      // Car room: bass overtones, so small speakers "play" deep bass.
      this.carBass = g(0);
      input.connect(f('lowpass', 110)).connect(Object.assign(ctx.createWaveShaper(), { curve: shaperCurve(2.5) }))
        .connect(f('bandpass', 180, 0.8)).connect(this.carBass);

      // Glue compressor (the room's).
      this.glue = comp();
      r.high.connect(this.glue);
      this.carBass.connect(this.glue);

      // User EQ (the 4 faders).
      this.userEq = [f('lowshelf', 100), f('peaking', 400), f('peaking', 2500), f('highshelf', 8000)];
      this.glue.connect(this.userEq[0]);
      for (let i = 1; i < 4; i++) this.userEq[i - 1].connect(this.userEq[i]);
      const eqOut = this.userEq[3];

      this.sum = g(1);
      eqOut.connect(this.sum);

      // BASS tab: overtones of the bass, added in parallel.
      this.bassLp = f('lowpass', 120);
      this.bassBp = f('bandpass', 200, 0.8);
      this.bassAmt = g(0);
      eqOut.connect(this.bassLp).connect(Object.assign(ctx.createWaveShaper(), { curve: shaperCurve(3) }))
        .connect(this.bassBp).connect(this.bassAmt).connect(this.sum);

      // PUNCH: a squeezed copy added on top of the original.
      this.punch = comp();
      this.punchAmt = g(0);
      eqOut.connect(this.punch).connect(this.punchAmt).connect(this.sum);

      // Safety limiter, a little under full scale so Bluetooth never clips.
      this.makeup = g(1);
      this.limiter = comp();
      this.limiter.threshold.value = -2; this.limiter.ratio.value = 20; this.limiter.knee.value = 0;
      this.limiter.attack.value = 0.002; this.limiter.release.value = 0.1;
      this.ceiling = g(0.89); // -1 dB
      this.on = g(1);
      this.sum.connect(this.makeup).connect(this.limiter).connect(this.ceiling).connect(this.on);
      this.on.connect(destination);
      this.on.connect(this.outMeter);
      this.bypass.connect(this.outMeter);

      this.inPeakDb = -Infinity;
      this.outPeakDb = -Infinity;
      this.setSettings(this.settings, true);
    }

    set(param, v, instant) {
      if (instant) { param.value = v; return; }
      param.setTargetAtTime(v, this.ctx.currentTime, 0.05);
    }

    setSettings(next, instant) {
      const s = this.settings = Object.assign({}, this.settings, next);
      const set = (p, v) => this.set(p, v, instant);
      const p = PRESETS[s.preset] || PRESETS.studio;
      const strength = clamp((Number(s.mix) || 0) / 50, 0, 1.6);
      const e = p.eq, r = this.roomEq;

      set(r.hp.frequency, e.hpFreq || 10);
      set(r.low.frequency, e.lowFreq); set(r.low.gain, (e.lowGain || 0) * strength);
      set(r.mid.frequency, e.midFreq); set(r.mid.Q, e.midQ || 0.7); set(r.mid.gain, (e.midGain || 0) * strength);
      set(r.mid2.frequency, e.mid2Freq || 3000); set(r.mid2.Q, e.mid2Q || 0.9); set(r.mid2.gain, (e.mid2Gain || 0) * strength);
      set(r.high.frequency, e.highFreq); set(r.high.gain, (e.highGain || 0) * strength);
      set(this.carBass.gain, p.enhancer ? 0.35 * Math.min(1, strength) : 0);

      const c = p.comp;
      set(this.glue.threshold, c.threshold); set(this.glue.ratio, c.ratio); set(this.glue.knee, c.knee);
      set(this.glue.attack, c.attack); set(this.glue.release, c.release);
      // The glue compressor turns things down a little; give back about half of it.
      set(this.makeup.gain, dbToGain(Math.min(4, (-c.threshold) * (1 - 1 / c.ratio) * 0.15)));

      const eqKeys = ['eqLF', 'eqLMF', 'eqHMF', 'eqHF'];
      this.userEq.forEach((b, i) => set(b.gain, s.eqOn ? clamp(Number(s[eqKeys[i]]) || 0, -12, 12) : 0));

      set(this.bassAmt.gain, s.bassOn ? clamp(Number(s.bassSub) || 0, 0, 100) / 100 * 0.6 : 0);
      const size = { small: 120, medium: 90, large: 70 }[s.bassSize] || 120;
      set(this.bassLp.frequency, size); set(this.bassBp.frequency, size * 1.7);

      const num = (k) => clamp(Number(s[k]), COMP_RANGES[k].min, COMP_RANGES[k].max);
      set(this.punch.threshold, num('compThreshold')); set(this.punch.ratio, num('compRatio'));
      set(this.punch.attack, num('compAttack') / 1000); set(this.punch.release, num('compRelease') / 1000);
      const punch = s.punchOn ? clamp(Number(s.punch) || 0, 0, 100) / 100 : 0;
      set(this.punchAmt.gain, punch * dbToGain(num('compMakeup')));

      // Bypass lands exactly on 0 or 1, so "bypassed" really is the untouched original.
      fadeExact(this.ctx, this.bypass.gain, s.enabled ? 0 : 1, instant, 0.04);
      fadeExact(this.ctx, this.on.gain, s.enabled ? 1 : 0, instant, 0.04);
    }

    peak(an) {
      an.getFloatTimeDomainData(this.buf);
      let pk = 0;
      for (let i = 0; i < this.buf.length; i++) { const v = Math.abs(this.buf[i]); if (v > pk) pk = v; }
      return pk > 0 ? 20 * Math.log10(pk) : -Infinity;
    }

    setInputVolume() {}
    resetAutoMatch() {}
    tick() {
      this.inPeakDb = this.peak(this.inMeter);
      this.outPeakDb = this.peak(this.outMeter);
    }
    getSpectrum() { return null; }

    getMeters() {
      const fin = (v) => (isFinite(v) ? Math.round(v * 10) / 10 : null);
      const s = this.settings;
      return {
        light: true,
        inPeakDb: fin(this.inPeakDb),
        outPeakDb: fin(this.outPeakDb),
        lufsIn: null, plr: null, backoff: 0, matchDb: 0,
        limiterGr: fin(this.limiter.reduction),
        limiterMode: 'basic', bassMode: 'basic', compMode: 'basic',
        autoMatch: null,
        effectiveMix: Math.round(clamp((Number(s.mix) || 0), 0, 100)),
        punchGr: s.punchOn ? fin(this.punch.reduction) : 0,
        effectivePunch: s.punchOn ? Math.round(clamp(Number(s.punch) || 0, 0, 100)) : 0,
        bassLayerDb: null, bassFull: null,
        signal: isFinite(this.inPeakDb) && this.inPeakDb > -60
      };
    }
  }

  ML.LightEngine = LightEngine;
  ML.isPhone = isPhone;
})((typeof window !== 'undefined' ? window : globalThis).MasteringLounge);
