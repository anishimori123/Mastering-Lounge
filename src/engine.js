/*
 * Mastering Lounge - audio engine
 *
 * This file only uses the Web Audio API (no Chrome extension APIs),
 * so it can be tested on any normal web page.
 *
 * Signal chain (think of it as a Pro Tools insert):
 *
 *   input ─┬─────────────────────────────────────────────── bypass ──────────────┐
 *          ├─ dry (delay-compensated) ─────────────────┐                         │
 *          └─ EQ ─ Glue Comp ─┬─ direct ───────────────┤                         │
 *                             └─ pre-delay ─ Room ─ HPF/LPF ─ send ─┘            │
 *                                        (wet bus)    │                          │
 *                         dry + wet  = Mix bus ─ Loudness Match ─ Limiter ─ Clip ─ out ─ speakers
 *
 *   Meters read the input (before anything) and the mix bus, so the engine can:
 *     - match loudness (effect on and off sound equally loud, a fair A/B)
 *     - "Respect the Master": back the effect off on tracks that are already loud and dense.
 */
(function (global) {
  'use strict';

  // Chrome's DynamicsCompressorNode looks ahead by a fixed 6 ms.
  // We delay the dry signal by the same amount so dry + wet line up (no comb filtering).
  const COMPRESSOR_LOOKAHEAD = 0.006;

  const PRESETS = {
    studio: {
      label: 'Studio',
      blurb: 'A tight, treated room. Polish and a touch of air.',
      ir: { seconds: 0.9, preDelay: 0.008, damping: 0.35, early: 10, earlySpread: 0.035, width: 0.6 },
      send: 0.16,
      revHighpass: 250,
      revLowpass: 9000,
      eq: { lowFreq: 110, lowGain: 1.0, midFreq: 3200, midGain: 0.8, midQ: 0.8, highFreq: 11000, highGain: 1.5 },
      comp: { threshold: -20, ratio: 1.6, attack: 0.03, release: 0.25, knee: 10 }
    },
    club: {
      label: 'Club',
      blurb: 'Warm low end, a bit of room. Late night at the bar.',
      ir: { seconds: 1.5, preDelay: 0.015, damping: 0.55, early: 14, earlySpread: 0.06, width: 0.8 },
      send: 0.2,
      revHighpass: 180,
      revLowpass: 6500,
      eq: { lowFreq: 70, lowGain: 3.0, midFreq: 450, midGain: -1.2, midQ: 0.9, highFreq: 10000, highGain: 0.8 },
      comp: { threshold: -22, ratio: 2.0, attack: 0.02, release: 0.18, knee: 8 }
    },
    hall: {
      label: 'Hall',
      blurb: 'A big concert hall. Long, smooth, open.',
      ir: { seconds: 3.2, preDelay: 0.028, damping: 0.4, early: 18, earlySpread: 0.09, width: 1.0 },
      send: 0.24,
      revHighpass: 300,
      revLowpass: 7500,
      eq: { lowFreq: 120, lowGain: 0.0, midFreq: 2500, midGain: 0.5, midQ: 0.7, highFreq: 12000, highGain: 1.0 },
      comp: { threshold: -24, ratio: 1.4, attack: 0.04, release: 0.35, knee: 12 }
    }
  };

  const DEFAULT_SETTINGS = { enabled: true, preset: 'studio', mix: 35, match: true, respect: true };

  // ---------- small helpers ----------
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const dbToGain = (db) => Math.pow(10, db / 20);
  const gainToDb = (g) => (g > 0 ? 20 * Math.log10(g) : -Infinity);

  // Deterministic random numbers, so every preset sounds the same every time.
  function makeRandom(seed) {
    let s = seed >>> 0;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return (s / 4294967296) * 2 - 1;
    };
  }

  /**
   * Build a stereo "impulse response" (the sound of a room) from scratch:
   * a few early reflections + decaying noise that gets darker over time.
   * No recorded files needed, so there are no third-party assets.
   */
  function makeImpulse(ctx, ir, seed) {
    const sr = ctx.sampleRate;
    const len = Math.max(1, Math.floor(sr * ir.seconds));
    const buf = ctx.createBuffer(2, len, sr);
    const rand = makeRandom(seed || 1);

    const noiseA = new Float32Array(len);
    const noiseB = new Float32Array(len);
    for (let i = 0; i < len; i++) { noiseA[i] = rand(); noiseB[i] = rand(); }

    for (let ch = 0; ch < 2; ch++) {
      const out = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        // Stereo width: right channel blends its own noise with the left channel's.
        const n = ch === 0 ? noiseA[i] : ir.width * noiseB[i] + (1 - ir.width) * noiseA[i];
        // Damping: a gentle low-pass that closes as the tail goes on (air absorbs highs).
        const a = clamp(ir.damping * Math.sqrt(t), 0, 0.97);
        lp += (1 - a) * (n - lp);
        // -60 dB by the end of the buffer, with a soft fade so it ends without a click.
        const env = Math.exp(-6.9 * t) * (1 - t);
        out[i] = lp * env;
      }
      // Early reflections: a handful of distinct echoes off nearby walls.
      for (let k = 0; k < ir.early; k++) {
        const when = Math.floor(sr * (0.002 + Math.abs(rand()) * ir.earlySpread));
        const amp = 0.9 * (1 - k / (ir.early + 1)) * (rand() > 0 ? 1 : -1);
        if (when < len) out[when] += amp;
      }
      // Short fade-in so the very first sample is not a hard click.
      const fade = Math.min(len, Math.floor(sr * 0.001));
      for (let i = 0; i < fade; i++) out[i] *= i / fade;
    }
    return buf;
  }

  // Rough K-weighting (the filter used by loudness meters / LUFS).
  function kWeight(ctx, input) {
    const shelf = ctx.createBiquadFilter();
    shelf.type = 'highshelf'; shelf.frequency.value = 1500; shelf.gain.value = 4;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 38; hp.Q.value = 0.5;
    input.connect(shelf); shelf.connect(hp);
    return hp;
  }

  // Two analysers (left + right), so loudness is measured like a real meter.
  function makeStereoTap(ctx, input, fftSize) {
    const split = ctx.createChannelSplitter(2);
    input.connect(split);
    const L = ctx.createAnalyser(); L.fftSize = fftSize;
    const R = ctx.createAnalyser(); R.fftSize = fftSize;
    split.connect(L, 0); split.connect(R, 1);
    return { L, R, bufL: new Float32Array(fftSize), bufR: new Float32Array(fftSize) };
  }

  function readTap(tap) {
    tap.L.getFloatTimeDomainData(tap.bufL);
    tap.R.getFloatTimeDomainData(tap.bufR);
    let sum = 0, peak = 0;
    const n = tap.bufL.length;
    for (let i = 0; i < n; i++) {
      const l = tap.bufL[i], r = tap.bufR[i];
      sum += l * l + r * r; // LUFS adds the channels' energy together
      const p = Math.max(Math.abs(l), Math.abs(r));
      if (p > peak) peak = p;
    }
    return { ms: sum / n, peak };
  }

  // Keeps about the last 3 seconds of measurements ("short-term" loudness).
  class Window {
    constructor(size) { this.size = size; this.ms = []; this.peaks = []; }
    push(ms, peak) {
      this.ms.push(ms); this.peaks.push(peak);
      if (this.ms.length > this.size) { this.ms.shift(); this.peaks.shift(); }
    }
    lufs() {
      if (!this.ms.length) return -Infinity;
      let s = 0; for (const v of this.ms) s += v;
      const m = s / this.ms.length;
      return m > 0 ? -0.691 + 10 * Math.log10(m) : -Infinity;
    }
    peakDb() {
      let p = 0; for (const v of this.peaks) if (v > p) p = v;
      return gainToDb(p);
    }
    reset() { this.ms = []; this.peaks = []; }
  }

  // Safety clipper curve: perfectly clean below -0.9 dBFS, then rounds off to a hard ceiling.
  function makeClipCurve() {
    const n = 4096, curve = new Float32Array(n);
    const knee = 0.9, room = 0.08; // ceiling = 0.98 (about -0.18 dBFS)
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      const ax = Math.abs(x);
      const y = ax <= knee ? ax : knee + room * Math.tanh((ax - knee) / room);
      curve[i] = Math.sign(x) * y;
    }
    return curve;
  }

  class LoungeEngine {
    /**
     * @param {BaseAudioContext} ctx
     * @param {AudioNode} input  what to process (e.g. a GainNode fed by the YouTube video)
     * @param {AudioNode} [destination]
     */
    constructor(ctx, input, destination) {
      this.ctx = ctx;
      this.settings = Object.assign({}, DEFAULT_SETTINGS);
      this.irCache = {};
      this.currentPreset = null;
      this.backoff = 0;      // 0..1, how much "Respect the Master" is pulling the effect back
      this.matchDb = 0;      // current loudness-match gain in dB
      this.effectiveMix = 0; // 0..1 after back-off
      this.lastTick = 0;
      destination = destination || ctx.destination;

      const g = (v) => { const n = ctx.createGain(); n.gain.value = v; return n; };

      // --- bypass path (true bypass: input straight to the speakers) ---
      this.bypassGain = g(0);
      input.connect(this.bypassGain).connect(destination);

      // --- dry path ---
      this.dryDelay = ctx.createDelay(0.05);
      this.dryDelay.delayTime.value = COMPRESSOR_LOOKAHEAD;
      this.dryGain = g(1);
      input.connect(this.dryDelay).connect(this.dryGain);

      // --- wet path: EQ -> glue compressor ---
      this.eqLow = ctx.createBiquadFilter(); this.eqLow.type = 'lowshelf';
      this.eqMid = ctx.createBiquadFilter(); this.eqMid.type = 'peaking';
      this.eqHigh = ctx.createBiquadFilter(); this.eqHigh.type = 'highshelf';
      this.comp = ctx.createDynamicsCompressor();
      input.connect(this.eqLow).connect(this.eqMid).connect(this.eqHigh).connect(this.comp);

      this.wetBus = g(1);
      this.comp.connect(this.wetBus); // direct sound

      // --- the room (convolution reverb) ---
      this.preDelay = ctx.createDelay(0.2);
      this.room = ctx.createConvolver();
      this.room.normalize = true;
      this.revHP = ctx.createBiquadFilter(); this.revHP.type = 'highpass'; this.revHP.Q.value = 0.7;
      this.revLP = ctx.createBiquadFilter(); this.revLP.type = 'lowpass'; this.revLP.Q.value = 0.5;
      this.sendGain = g(0);
      this.comp.connect(this.preDelay).connect(this.room).connect(this.revHP).connect(this.revLP)
        .connect(this.sendGain).connect(this.wetBus);

      this.wetGain = g(0);
      this.wetBus.connect(this.wetGain);

      // --- mix bus -> loudness match -> limiter -> safety clip -> out ---
      this.mixBus = g(1);
      this.dryGain.connect(this.mixBus);
      this.wetGain.connect(this.mixBus);

      this.matchGain = g(1);
      this.limiter = ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -1.5;
      this.limiter.knee.value = 0;
      this.limiter.ratio.value = 20;
      this.limiter.attack.value = 0.001;
      this.limiter.release.value = 0.12;
      // Chrome adds automatic "make-up gain" to every compressor: (1 / gain at 0 dBFS) ^ 0.6.
      // For this limiter that is 0.6 * (1.5 - 1.5 / 20) dB = +0.855 dB. Undo it, so the
      // limiter only ever turns things down.
      this.limiterTrim = g(dbToGain(-0.6 * (1.5 - 1.5 / 20)));
      this.clipper = ctx.createWaveShaper();
      this.clipper.curve = makeClipCurve();
      // No oversampling on purpose: its filters can overshoot past the ceiling.
      // The clipper is only a last-resort safety net, so this is the safer choice.
      this.clipper.oversample = 'none';
      this.chainOut = g(1);
      this.mixBus.connect(this.matchGain).connect(this.limiter).connect(this.limiterTrim).connect(this.clipper)
        .connect(this.chainOut)
        .connect(destination);

      // --- meters ---
      const fft = 2048;
      this.tapInK = makeStereoTap(ctx, kWeight(ctx, input), fft);    // input loudness
      this.tapIn = makeStereoTap(ctx, input, fft);                   // input peak level
      this.tapMixK = makeStereoTap(ctx, kWeight(ctx, this.mixBus), fft); // loudness after the effect
      this.tapOut = makeStereoTap(ctx, this.chainOut, fft);          // final output level
      // ~3 s of history when tick() runs every 50 ms
      this.winIn = new Window(60);
      this.winMix = new Window(60);
      this.inPeakDb = -Infinity;
      this.outPeakDb = -Infinity;

      this.applyPreset(this.settings.preset, true);
      this.applyGains(true);
    }

    getImpulse(name) {
      if (!this.irCache[name]) {
        const seeds = { studio: 11, club: 23, hall: 37 };
        this.irCache[name] = makeImpulse(this.ctx, PRESETS[name].ir, seeds[name] || 5);
      }
      return this.irCache[name];
    }

    applyPreset(name, instant) {
      if (!PRESETS[name]) name = 'studio';
      if (name === this.currentPreset) return;
      const p = PRESETS[name];
      const now = this.ctx.currentTime;
      const set = (param, v) => {
        if (instant) param.value = v; else param.setTargetAtTime(v, now, 0.05);
      };
      set(this.eqLow.frequency, p.eq.lowFreq); set(this.eqLow.gain, p.eq.lowGain);
      set(this.eqMid.frequency, p.eq.midFreq); set(this.eqMid.gain, p.eq.midGain); set(this.eqMid.Q, p.eq.midQ);
      set(this.eqHigh.frequency, p.eq.highFreq); set(this.eqHigh.gain, p.eq.highGain);
      set(this.comp.threshold, p.comp.threshold); set(this.comp.ratio, p.comp.ratio);
      set(this.comp.attack, p.comp.attack); set(this.comp.release, p.comp.release); set(this.comp.knee, p.comp.knee);
      set(this.revHP.frequency, p.revHighpass); set(this.revLP.frequency, p.revLowpass);
      set(this.preDelay.delayTime, p.ir.preDelay);

      const swap = () => {
        this.room.buffer = this.getImpulse(name);
        this.sendGain.gain.setTargetAtTime(p.send, this.ctx.currentTime, 0.08);
      };
      this.currentPreset = name;
      if (instant) {
        this.room.buffer = this.getImpulse(name);
        this.sendGain.gain.value = p.send;
      } else {
        // Duck the reverb, swap rooms, bring it back: avoids a click when changing presets.
        this.sendGain.gain.setTargetAtTime(0, now, 0.02);
        setTimeout(swap, 120);
      }
    }

    applyGains(instant) {
      const s = this.settings;
      const now = this.ctx.currentTime;
      const set = (param, v, tc) => {
        if (instant) param.value = v; else param.setTargetAtTime(v, now, tc || 0.03);
      };
      const m = clamp(s.mix / 100, 0, 1) * (1 - (s.respect ? this.backoff : 0));
      this.effectiveMix = m;
      // Linear crossfade: dry and wet are almost the same signal, so this keeps level steady.
      set(this.dryGain.gain, 1 - m, 0.06);
      set(this.wetGain.gain, m, 0.06);
      // Bypass uses a short straight-line fade that lands exactly on 0 or 1,
      // so "bypassed" really is the untouched original (true bypass).
      const fade = (param, v) => {
        if (instant) { param.value = v; return; }
        if (param.value === v) return;
        param.cancelScheduledValues(now);
        param.setValueAtTime(param.value, now);
        param.linearRampToValueAtTime(v, now + 0.04);
      };
      fade(this.bypassGain.gain, s.enabled ? 0 : 1);
      fade(this.chainOut.gain, s.enabled ? 1 : 0);
      set(this.matchGain.gain, dbToGain(s.match ? this.matchDb : 0), 0.3);
    }

    setSettings(next) {
      const before = this.settings;
      this.settings = Object.assign({}, before, next);
      this.settings.mix = clamp(Number(this.settings.mix) || 0, 0, 100);
      this.applyPreset(this.settings.preset, false);
      this.applyGains(false);
    }

    /**
     * Call about every 50 ms. Updates meters, back-off and loudness match.
     * @param {number} [dtOverride] seconds since the last call (used by the tests)
     */
    tick(dtOverride) {
      const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
      const dt = dtOverride || (this.lastTick ? clamp(now - this.lastTick, 0.01, 1) : 0.05);
      this.lastTick = now;

      const inK = readTap(this.tapInK);
      const inP = readTap(this.tapIn);
      const mixK = readTap(this.tapMixK);
      const outP = readTap(this.tapOut);

      this.inPeakDb = gainToDb(inP.peak);
      this.outPeakDb = gainToDb(outP.peak);

      // Silence (paused video, ad gap...) should not drag the measurements around.
      const blockLufs = inK.ms > 0 ? -0.691 + 10 * Math.log10(inK.ms) : -Infinity;
      if (blockLufs > -60) {
        this.winIn.push(inK.ms, inP.peak);
        this.winMix.push(mixK.ms, 0);
      }

      const lufsIn = this.winIn.lufs();
      const lufsMix = this.winMix.lufs();
      const plr = this.winIn.peakDb() - lufsIn; // peak-to-loudness ratio: low = dense, squashed

      if (isFinite(lufsIn) && lufsIn > -50) {
        // Respect the Master: loud (> -16 LUFS) and dense (PLR < 13 dB) tracks get less effect.
        const loud = clamp((lufsIn - -16) / (-8 - -16), 0, 1);
        const dense = clamp((13 - plr) / (13 - 7), 0, 1);
        // Loudness is the gate (quiet tracks are never backed off); density decides how much.
        const target = 0.75 * loud * (0.4 + 0.6 * dense);
        const a = 1 - Math.exp(-dt / 2.0); // ~2 s smoothing, no pumping
        this.backoff += (target - this.backoff) * a;

        if (isFinite(lufsMix) && lufsMix > -60) {
          const want = clamp(lufsIn - lufsMix, -9, 6);
          const b = 1 - Math.exp(-dt / 1.0);
          this.matchDb += (want - this.matchDb) * b;
        }
      }
      this.applyGains(false);
    }

    getMeters() {
      const fin = (v) => (isFinite(v) ? Math.round(v * 10) / 10 : null);
      const lufsIn = this.winIn.lufs();
      return {
        inPeakDb: fin(this.inPeakDb),
        outPeakDb: fin(this.outPeakDb),
        lufsIn: fin(lufsIn),
        plr: fin(this.winIn.peakDb() - lufsIn),
        backoff: Math.round((this.settings.respect ? this.backoff : 0) * 100),
        matchDb: fin(this.settings.match ? this.matchDb : 0),
        limiterGr: fin(this.limiter.reduction),
        effectiveMix: Math.round(this.effectiveMix * 100)
      };
    }
  }

  global.MasteringLounge = { LoungeEngine, PRESETS, DEFAULT_SETTINGS, makeImpulse, COMPRESSOR_LOOKAHEAD };
})(typeof window !== 'undefined' ? window : globalThis);
