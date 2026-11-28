/*
 * Mastering Lounge - audio engine
 *
 * This file only uses the Web Audio API (no Chrome extension APIs),
 * so it can be tested on any normal web page.
 *
 * Signal chain (think of it as Pro Tools inserts):
 *
 *   input ─┬──────────────────────────────────────────────────── bypass (true bypass) ──┐
 *          ├─ dry (delay-compensated) ─────────────────────┐                            │
 *          └─ EQ ─ Glue Comp ─┬─ direct ───────────────────┤                            │
 *                             └─ pre-delay ─ Room ─ filters┘                            │
 *                                    Mix bus (dry/wet)                                  │
 *     ─ Your EQ (4 bands) ─ Punch (parallel compressor) ─ Loudness Match ─ Limiter ─ Clip ─ out
 *
 *   Meters read the input (before anything) and the signal before Loudness Match, so the engine can:
 *     - match loudness (effect on and off sound equally loud, a fair A/B)
 *     - "Respect the Master": use less room and punch on tracks that are already loud and dense.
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
      send: 1.5, // reverb about 8 dB under the direct sound at 100% wet
      revHighpass: 250,
      revLowpass: 9000,
      eq: { lowFreq: 110, lowGain: 1.0, midFreq: 3200, midGain: 0.8, midQ: 0.8, highFreq: 11000, highGain: 1.5 },
      comp: { threshold: -20, ratio: 1.6, attack: 0.03, release: 0.25, knee: 10 }
    },
    club: {
      label: 'Club',
      blurb: 'Warm low end, a bit of room. Late night at the bar.',
      ir: { seconds: 1.5, preDelay: 0.015, damping: 0.55, early: 14, earlySpread: 0.06, width: 0.8 },
      send: 1.35, // about 7 dB under
      revHighpass: 180,
      revLowpass: 6500,
      eq: { lowFreq: 70, lowGain: 3.0, midFreq: 450, midGain: -1.2, midQ: 0.9, highFreq: 10000, highGain: 0.8 },
      comp: { threshold: -22, ratio: 2.0, attack: 0.02, release: 0.18, knee: 8 }
    },
    hall: {
      label: 'Hall',
      blurb: 'A big concert hall. Long, smooth, open.',
      ir: { seconds: 3.2, preDelay: 0.028, damping: 0.4, early: 18, earlySpread: 0.09, width: 1.0 },
      send: 1.15, // about 5 dB under: big and obvious
      revHighpass: 300,
      revLowpass: 7500,
      eq: { lowFreq: 120, lowGain: 0.0, midFreq: 2500, midGain: 0.5, midQ: 0.7, highFreq: 12000, highGain: 1.0 },
      comp: { threshold: -24, ratio: 1.4, attack: 0.04, release: 0.35, knee: 12 }
    },
    car: {
      label: 'Car',
      blurb: 'Makes small car speakers sound big: bass you feel, clear vocals, wide top.',
      ir: { seconds: 0.35, preDelay: 0.002, damping: 0.7, early: 16, earlySpread: 0.008, width: 0.45 },
      send: 0.9, // short, close cabin reflections (about 9 dB under the direct sound)
      revHighpass: 200,
      revLowpass: 5000,
      // Tight sub: clean up rumble under 28 Hz, boost 40-70 Hz, take mud out at 250 Hz, lift vocals at 3 kHz.
      eq: { hpFreq: 28, lowFreq: 65, lowGain: 5.0, midFreq: 250, midGain: -2.5, midQ: 1.0,
        mid2Freq: 3000, mid2Gain: 1.5, mid2Q: 0.9, highFreq: 10000, highGain: 0.5 },
      comp: { threshold: -22, ratio: 3, attack: 0.02, release: 0.15, knee: 6 },
      enhancer: true // bass harmonics, 3-band compression, exciter, mono bass + wider stereo
    }
  };

  // The 4-band EQ (like Pro Tools EQ III): fixed frequencies, you set the gain.
  const EQ_BANDS = [
    { key: 'eqLF', label: 'LF', type: 'lowshelf', freq: 100, q: 0.7, name: 'Bass' },
    { key: 'eqLMF', label: 'LMF', type: 'peaking', freq: 400, q: 1.0, name: 'Warmth' },
    { key: 'eqHMF', label: 'HMF', type: 'peaking', freq: 2500, q: 1.0, name: 'Presence' },
    { key: 'eqHF', label: 'HF', type: 'highshelf', freq: 8000, q: 0.7, name: 'Air' }
  ];
  const EQ_RANGE = 12; // dB, up or down

  const SETTINGS_VERSION = 3;
  const DEFAULT_SETTINGS = {
    version: SETTINGS_VERSION,
    enabled: true, preset: 'studio', mix: 50, match: true, respect: true,
    eqOn: true, eqLF: 0, eqLMF: 0, eqHMF: 0, eqHF: 0,
    // Punch: a parallel ("New York") compressor. The original stays, a squeezed copy is added on top.
    punchOn: true, punch: 30,
    compThreshold: -24, compRatio: 4, compAttack: 25, compRelease: 150, compMakeup: 0,
    // Car check: hear the sound the way car speakers in a closed cabin play it.
    carCheck: false, roadNoise: false
  };
  // Ranges for the Punch compressor controls (used by the popup sliders too).
  const COMP_RANGES = {
    compThreshold: { min: -48, max: 0, step: 1, unit: 'dB', label: 'Threshold' },
    compRatio: { min: 1, max: 20, step: 0.5, unit: ':1', label: 'Ratio' },
    compAttack: { min: 1, max: 100, step: 1, unit: 'ms', label: 'Attack' },
    compRelease: { min: 30, max: 1000, step: 10, unit: 'ms', label: 'Release' },
    compMakeup: { min: -6, max: 12, step: 0.5, unit: 'dB', label: 'Makeup' }
  };
  // Chrome adds hidden "make-up gain" to every compressor: (1 / gain at 0 dBFS) ^ 0.6.
  // This works it out (hard-knee estimate) so we can take it back out.
  function autoMakeupDb(threshold, ratio) {
    const t = Math.min(0, threshold);
    return 0.6 * (-t) * (1 - 1 / Math.max(1, ratio));
  }
  // Back-off never takes away more than half of the effect, so the room is always audible.
  const MAX_BACKOFF = 0.5;

  /** Fill in missing settings; settings saved by v0.1 get the new, stronger default mix. */
  function migrateSettings(stored) {
    const out = Object.assign({}, DEFAULT_SETTINGS, stored || {});
    let changed = false;
    if (!stored || stored.version !== SETTINGS_VERSION) {
      // v0.1 settings were too gentle: give them the new default mix once.
      if (!stored || !stored.version || stored.version < 2) out.mix = DEFAULT_SETTINGS.mix;
      out.version = SETTINGS_VERSION;
      changed = true;
    }
    return { settings: out, changed };
  }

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

  // Safety clipper curve: perfectly clean below -1.9 dBFS, then rounds off to a hard ceiling.
  function makeClipCurve() {
    const n = 4096, curve = new Float32Array(n);
    const knee = 0.8, room = 0.091; // ceiling = 0.891 (-1.0 dBFS), a little headroom for MP3/AAC and cheap DACs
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
      // Everything you hear goes through the monitor bus, where "Car check" can sit.
      this.monitor = this.buildCarCheck(destination);

      this.bypassGain = g(0);
      input.connect(this.bypassGain).connect(this.monitor);

      // --- dry path ---
      this.dryDelay = ctx.createDelay(0.05);
      this.dryDelay.delayTime.value = COMPRESSOR_LOOKAHEAD;
      this.dryGain = g(1);
      input.connect(this.dryDelay).connect(this.dryGain);

      // --- wet path: EQ -> glue compressor ---
      this.eqHP = ctx.createBiquadFilter(); this.eqHP.type = 'highpass'; this.eqHP.Q.value = 0.7;
      this.eqMid2 = ctx.createBiquadFilter(); this.eqMid2.type = 'peaking';
      this.eqLow = ctx.createBiquadFilter(); this.eqLow.type = 'lowshelf';
      this.eqMid = ctx.createBiquadFilter(); this.eqMid.type = 'peaking';
      this.eqHigh = ctx.createBiquadFilter(); this.eqHigh.type = 'highshelf';
      this.comp = ctx.createDynamicsCompressor();
      input.connect(this.eqHP).connect(this.eqLow).connect(this.eqMid).connect(this.eqMid2).connect(this.eqHigh)
        .connect(this.comp);

      // --- Car "wow" enhancer (only for the Car room) ---
      this.enhStraight = g(1);
      this.enhOn = g(0);
      this.postComp = g(1);
      // Undo Chrome's hidden compressor make-up gain, so the room colour is not just "louder".
      this.compTrim = g(1);
      this.comp.connect(this.compTrim);
      this.compTrim.connect(this.enhStraight).connect(this.postComp);
      const enh = this.buildCarEnhancer();
      this.compTrim.connect(enh.input);
      enh.output.connect(this.enhOn).connect(this.postComp);

      this.wetBus = g(1);
      this.postComp.connect(this.wetBus); // direct sound

      // --- the room (convolution reverb) ---
      this.preDelay = ctx.createDelay(0.2);
      this.room = ctx.createConvolver();
      this.room.normalize = true;
      this.revHP = ctx.createBiquadFilter(); this.revHP.type = 'highpass'; this.revHP.Q.value = 0.7;
      this.revLP = ctx.createBiquadFilter(); this.revLP.type = 'lowpass'; this.revLP.Q.value = 0.5;
      this.sendGain = g(0);
      this.postComp.connect(this.preDelay).connect(this.room).connect(this.revHP).connect(this.revLP)
        .connect(this.sendGain).connect(this.wetBus);

      this.wetGain = g(0);
      this.wetBus.connect(this.wetGain);

      // --- mix bus -> loudness match -> limiter -> safety clip -> out ---
      this.mixBus = g(1);
      this.dryGain.connect(this.mixBus);
      this.wetGain.connect(this.mixBus);

      // --- your EQ (on the whole sound, after the mix) ---
      this.userEq = EQ_BANDS.map((b) => {
        const f = ctx.createBiquadFilter();
        f.type = b.type; f.frequency.value = b.freq; f.Q.value = b.q; f.gain.value = 0;
        return f;
      });
      let eqNode = this.mixBus;
      for (const f of this.userEq) { eqNode.connect(f); eqNode = f; }
      this.eqOut = eqNode;

      // --- Punch: parallel compressor ---
      //   eqOut ─┬─ (6 ms delay to line up) ───────────────────────┬─ punchBus
      //          └─ Compressor ─ undo auto-makeup ─ Makeup ─ Punch ┘
      this.punchDryDelay = ctx.createDelay(0.05);
      this.punchDryDelay.delayTime.value = COMPRESSOR_LOOKAHEAD;
      this.punchComp = ctx.createDynamicsCompressor();
      this.punchComp.knee.value = 0;
      this.punchTrim = g(1);
      this.punchMakeup = g(1);
      this.punchWet = g(0);
      this.punchBus = g(1);
      this.eqOut.connect(this.punchDryDelay).connect(this.punchBus);
      this.eqOut.connect(this.punchComp).connect(this.punchTrim).connect(this.punchMakeup)
        .connect(this.punchWet).connect(this.punchBus);

      this.matchGain = g(1);
      this.limiter = ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -2.5;
      this.limiter.knee.value = 0;
      this.limiter.ratio.value = 20;
      this.limiter.attack.value = 0.001;
      this.limiter.release.value = 0.12;
      // Chrome adds automatic "make-up gain" to every compressor: (1 / gain at 0 dBFS) ^ 0.6.
      // For this limiter that is 0.6 * (1.5 - 1.5 / 20) dB = +0.855 dB. Undo it, so the
      // limiter only ever turns things down.
      this.limiterTrim = g(dbToGain(-autoMakeupDb(-2.5, 20)));
      this.clipper = ctx.createWaveShaper();
      this.clipper.curve = makeClipCurve();
      // No oversampling on purpose: its filters can overshoot past the ceiling.
      // The clipper is only a last-resort safety net, so this is the safer choice.
      this.clipper.oversample = 'none';
      this.chainOut = g(1);
      this.punchBus.connect(this.matchGain).connect(this.limiter).connect(this.limiterTrim).connect(this.clipper)
        .connect(this.chainOut)
        .connect(this.monitor);

      // --- meters ---
      const fft = 2048;
      this.tapInK = makeStereoTap(ctx, kWeight(ctx, input), fft);    // input loudness
      this.tapIn = makeStereoTap(ctx, input, fft);                   // input peak level
      this.tapMixK = makeStereoTap(ctx, kWeight(ctx, this.punchBus), fft); // loudness after effect + EQ + punch

      // Spectrum analysers for the before / after visualizer
      this.specIn = ctx.createAnalyser(); this.specIn.fftSize = 4096; this.specIn.smoothingTimeConstant = 0.8;
      this.specOut = ctx.createAnalyser(); this.specOut.fftSize = 4096; this.specOut.smoothingTimeConstant = 0.8;
      input.connect(this.specIn);
      this.chainOut.connect(this.specOut);
      this.specBufIn = new Float32Array(this.specIn.frequencyBinCount);
      this.specBufOut = new Float32Array(this.specOut.frequencyBinCount);
      this.volumeDb = 0; // the video's own volume slider, so we can measure the track itself
      this.tapOut = makeStereoTap(ctx, this.chainOut, fft);          // final output level
      // ~3 s of history when tick() runs every 50 ms
      this.winIn = new Window(60);
      this.winMix = new Window(60);
      this.inPeakDb = -Infinity;
      this.outPeakDb = -Infinity;

      this.applyPreset(this.settings.preset, true);
      this.applyGains(true);
      this.applyCarCheck(true);
    }

    /**
     * Car "wow" enhancer: makes small, cheap car speakers sound bigger. Our own simple version of
     * the ideas behind expensive plug-ins (bass harmonics like MaxxBass, multiband compression,
     * exciter, stereo widening with mono bass).
     *
     *   in ─┬─ high-pass 40 Hz (cheap speakers can't play deeper; it only makes them distort) ─┐
     *       └─ 40-120 Hz ─ drive ─ harmonics ─ keep 100-400 Hz ─────────────────────────────────┤
     *                                                                                          sum
     *   sum ─┬─ LOW  (<150 Hz)   ─ comp ─ MONO ─────────────────────────────┐
     *        ├─ MID  (150-4k Hz) ─ comp ─┬─ width ───────────────────────────┤ out
     *        └─ HIGH (>4 kHz)    ─ comp ─┘  + exciter (3 kHz+ sparkle) ──────┘
     */
    buildCarEnhancer() {
      const ctx = this.ctx;
      const g = (v) => { const n = ctx.createGain(); n.gain.value = v; return n; };
      const f = (type, freq, q) => {
        const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = freq; n.Q.value = q || 0.7071; return n;
      };
      // Linkwitz-Riley crossover filter (two Butterworth filters in a row): bands add back up flat.
      const lr = (type, freq, from) => { const a = f(type, freq), b = f(type, freq); from.connect(a).connect(b); return b; };
      const shaper = (fn) => {
        const n = 2048, c = new Float32Array(n);
        for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = fn(x); }
        const w = ctx.createWaveShaper(); w.curve = c; return w;
      };
      const band = (from, thr, ratio, attack, release, makeupDb) => {
        const c = ctx.createDynamicsCompressor();
        c.threshold.value = thr; c.ratio.value = ratio; c.attack.value = attack; c.release.value = release; c.knee.value = 6;
        const trim = g(dbToGain(-autoMakeupDb(thr, ratio) + makeupDb));
        from.connect(c).connect(trim);
        return trim;
      };

      const inp = g(1), out = g(1);

      // 1) Psychoacoustic bass: your ear "hears" the deep note from its harmonics.
      const deep = lr('highpass', 40, inp);
      const bassBand = lr('lowpass', 120, lr('highpass', 40, inp));
      const drive = g(2);
      // Full-wave "rectifier" |x|: turns a 50 Hz note into 100, 200, 300 Hz... with NO 50 Hz left in it,
      // so it adds harmonics without simply boosting the bass. (Its offset is removed by the 100 Hz filter.)
      const harmonics = shaper((x) => Math.abs(x));
      bassBand.connect(drive).connect(harmonics);
      const harmBand = lr('lowpass', 400, lr('highpass', 100, harmonics));
      this.harmGain = g(dbToGain(-6)); // harmonics about as loud as the bass note itself
      harmBand.connect(this.harmGain);
      const sum = g(1);
      deep.connect(sum); this.harmGain.connect(sum);

      // 2) Three bands, each with its own compressor: bass hits without burying the vocal.
      const low = band(lr('lowpass', 150, sum), -20, 3, 0.03, 0.12, 1.5);
      const midHigh = lr('highpass', 150, sum);
      const mid = band(lr('lowpass', 4000, midHigh), -18, 2, 0.015, 0.15, 0);
      const high = band(lr('highpass', 4000, midHigh), -24, 2, 0.005, 0.1, 0.5);

      // 3) Bass in mono: stays solid and centred (cheap speakers and the cabin smear stereo bass).
      const lowMono = g(1);
      lowMono.channelCount = 1; lowMono.channelCountMode = 'explicit'; lowMono.channelInterpretation = 'speakers';
      low.connect(lowMono).connect(out);

      // 4) Mids and highs a bit wider (mid/side: width 1.25).
      const mh = g(1);
      mid.connect(mh); high.connect(mh);
      const split = ctx.createChannelSplitter(2), merge = ctx.createChannelMerger(2);
      const w = 1.25, a = (1 + w) / 2, b = (1 - w) / 2;
      mh.connect(split);
      const lL = g(a), rL = g(b), rR = g(a), lR = g(b);
      split.connect(lL, 0).connect(merge, 0, 0); split.connect(rL, 1).connect(merge, 0, 0);
      split.connect(rR, 1).connect(merge, 0, 1); split.connect(lR, 0).connect(merge, 0, 1);
      merge.connect(out);

      // 5) Exciter: a little gentle saturation above 3 kHz adds presence and sparkle.
      const exDrive = g(2);
      lr('highpass', 3000, mh).connect(exDrive);
      const excite = shaper((x) => Math.tanh(3 * x));
      exDrive.connect(excite);
      const exGain = g(dbToGain(-18));
      lr('highpass', 3000, excite).connect(exGain).connect(out); // keep only the new top sparkle

      return { input: inp, output: out };
    }

    /**
     * Car check (a monitor, like switching to the car speakers in a studio):
     *   narrower stereo ─ cabin bass build-up ─ door-speaker colour ─ dull tweeters
     *   + tiny cabin reflections + optional road noise.
     * When off, the sound passes straight through untouched.
     */
    buildCarCheck(destination) {
      const ctx = this.ctx;
      const g = (v) => { const n = ctx.createGain(); n.gain.value = v; return n; };
      const bus = g(1);
      this.carDry = g(1);
      this.carWet = g(0);
      bus.connect(this.carDry).connect(destination);

      // Narrower stereo: the speakers are close together and you sit off to one side.
      const split = ctx.createChannelSplitter(2);
      const merge = ctx.createChannelMerger(2);
      const w = 0.55; // 1 = normal stereo, 0 = mono
      const same = g((1 + w) / 2), cross = g((1 - w) / 2), same2 = g((1 + w) / 2), cross2 = g((1 - w) / 2);
      bus.connect(split);
      split.connect(same, 0).connect(merge, 0, 0);
      split.connect(cross, 1).connect(merge, 0, 0);
      split.connect(same2, 1).connect(merge, 0, 1);
      split.connect(cross2, 0).connect(merge, 0, 1);

      const f = (type, freq, gain, q) => {
        const n = ctx.createBiquadFilter();
        n.type = type; n.frequency.value = freq; n.gain.value = gain || 0; if (q) n.Q.value = q;
        return n;
      };
      const chain = [
        f('highpass', 30, 0, 0.7),     // small speakers stop here
        f('lowshelf', 70, 6),          // cabin gain: a closed car pushes up the deep bass
        f('peaking', 125, 3, 1.2),     // door-panel boom
        f('peaking', 500, -3, 0.9),    // hollow mids from the door speakers
        f('peaking', 3000, 2, 1.0),    // harsh-ish tweeter area
        f('highshelf', 9000, -5)       // tweeters point at your knees, seats soak up the top
      ];
      let node = merge;
      for (const n of chain) { node.connect(n); node = n; }
      this.carLevel = g(dbToGain(-3)); // leaves room for the extra bass
      node.connect(this.carLevel);
      // Its own safety limiter, because the cabin bass boost comes after the main limiter.
      const carLim = ctx.createDynamicsCompressor();
      carLim.threshold.value = -2.5; carLim.knee.value = 0; carLim.ratio.value = 20;
      carLim.attack.value = 0.001; carLim.release.value = 0.12;
      const carTrim = g(dbToGain(-autoMakeupDb(-2.5, 20)));
      const carOut = g(1);
      this.carLevel.connect(carLim).connect(carTrim).connect(carOut);

      // Tiny cabin: the glass is about a metre away.
      const cabin = ctx.createConvolver();
      cabin.buffer = makeImpulse(ctx, { seconds: 0.12, preDelay: 0, damping: 0.8, early: 12, earlySpread: 0.006, width: 0.4 }, 71);
      const cabinGain = g(dbToGain(-12));
      carOut.connect(cabin).connect(cabinGain).connect(this.carWet);
      carOut.connect(this.carWet);
      this.carWet.connect(destination);

      // Road noise: rumbly noise, made in code, looped.
      const len = ctx.sampleRate * 4;
      const nb = ctx.createBuffer(2, len, ctx.sampleRate);
      const rand = makeRandom(97);
      for (let ch = 0; ch < 2; ch++) {
        const d = nb.getChannelData(ch);
        let b = 0;
        for (let i = 0; i < len; i++) { b = 0.995 * b + 0.05 * rand(); d[i] = b; }
        // crossfade the loop point so it doesn't click
        const xf = Math.floor(ctx.sampleRate * 0.05);
        for (let i = 0; i < xf; i++) { const t = i / xf; d[i] = d[i] * t + d[len - xf + i] * (1 - t); }
      }
      this.noiseSrc = null;
      this.noiseBuffer = nb;
      this.noiseFilter = f('lowpass', 350, 0, 0.7);
      this.noiseGain = g(0);
      this.noiseFilter.connect(this.noiseGain).connect(destination);
      return bus;
    }

    applyCarCheck(instant) {
      const s = this.settings;
      const now = this.ctx.currentTime;
      const fade = (param, v) => {
        if (instant) { param.value = v; return; }
        if (param.value === v) return;
        param.cancelScheduledValues(now);
        param.setValueAtTime(param.value, now);
        param.linearRampToValueAtTime(v, now + 0.05);
      };
      fade(this.carDry.gain, s.carCheck ? 0 : 1);
      fade(this.carWet.gain, s.carCheck ? 1 : 0);
      const wantNoise = !!(s.carCheck && s.roadNoise);
      if (wantNoise && !this.noiseSrc) {
        this.noiseSrc = this.ctx.createBufferSource();
        this.noiseSrc.buffer = this.noiseBuffer;
        this.noiseSrc.loop = true;
        this.noiseSrc.connect(this.noiseFilter);
        this.noiseSrc.start();
      }
      // About 30 dB under a normal YouTube song: you notice it, like on the highway.
      fade(this.noiseGain.gain, wantNoise ? dbToGain(-24) : 0);
    }

    getImpulse(name) {
      if (!this.irCache[name]) {
        const seeds = { studio: 11, club: 23, hall: 37, car: 53 };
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
      // The Car room adds the "wow" enhancer. Its band compressors look ahead another 6 ms,
      // so the dry path waits 6 ms longer to stay lined up.
      const enh = !!p.enhancer;
      set(this.enhOn.gain, enh ? 1 : 0);
      set(this.enhStraight.gain, enh ? 0 : 1);
      set(this.dryDelay.delayTime, COMPRESSOR_LOOKAHEAD * (enh ? 2 : 1));
      // Optional extras (only the Car room uses them; 10 Hz high-pass and 0 dB = off)
      set(this.eqHP.frequency, p.eq.hpFreq || 10);
      set(this.eqMid2.frequency, p.eq.mid2Freq || 1000); set(this.eqMid2.Q, p.eq.mid2Q || 1);
      set(this.eqMid2.gain, p.eq.mid2Gain || 0);
      set(this.comp.threshold, p.comp.threshold); set(this.comp.ratio, p.comp.ratio);
      set(this.comp.attack, p.comp.attack); set(this.comp.release, p.comp.release); set(this.comp.knee, p.comp.knee);
      set(this.compTrim.gain, dbToGain(-autoMakeupDb(p.comp.threshold, p.comp.ratio)));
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
      EQ_BANDS.forEach((b, i) => {
        const db = s.eqOn ? clamp(Number(s[b.key]) || 0, -EQ_RANGE, EQ_RANGE) : 0;
        set(this.userEq[i].gain, db, 0.03);
      });

      // Punch compressor. "Respect the Master" also gives loud, dense tracks less punch.
      const num = (k) => clamp(Number(s[k]), COMP_RANGES[k].min, COMP_RANGES[k].max);
      const thr = num('compThreshold'), ratio = num('compRatio');
      set(this.punchComp.threshold, thr, 0.03);
      set(this.punchComp.ratio, ratio, 0.03);
      set(this.punchComp.attack, num('compAttack') / 1000, 0.03);
      set(this.punchComp.release, num('compRelease') / 1000, 0.03);
      set(this.punchTrim.gain, dbToGain(-autoMakeupDb(thr, ratio)), 0.03);
      set(this.punchMakeup.gain, dbToGain(num('compMakeup')), 0.03);
      const p = s.punchOn ? clamp(Number(s.punch) || 0, 0, 100) / 100 * (1 - (s.respect ? this.backoff : 0)) : 0;
      this.effectivePunch = p;
      set(this.punchWet.gain, p, 0.06);
    }

    /**
     * The video's volume (0..1) is applied BEFORE we get the sound. Telling the engine about it
     * lets "Respect the Master" judge the track itself, not your volume slider.
     */
    setInputVolume(v) {
      this.volumeDb = v > 0.001 ? 20 * Math.log10(v) : null;
    }

    setSettings(next) {
      const before = this.settings;
      this.settings = Object.assign({}, before, next);
      this.settings.mix = clamp(Number(this.settings.mix) || 0, 0, 100);
      this.applyPreset(this.settings.preset, false);
      this.applyGains(false);
      this.applyCarCheck(false);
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
      const trackLufs = this.trackLufs();

      if (isFinite(lufsIn) && lufsIn > -50 && trackLufs !== null) {
        // Respect the Master: loud (> -16 LUFS) and dense (PLR < 13 dB) tracks get less effect.
        const loud = clamp((trackLufs - -16) / (-8 - -16), 0, 1);
        const dense = clamp((13 - plr) / (13 - 7), 0, 1);
        // Loudness is the gate (quiet tracks are never backed off); density decides how much.
        const target = MAX_BACKOFF * loud * (0.4 + 0.6 * dense);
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

    /** Loudness of the track itself (measured loudness with the video's volume slider undone). */
    trackLufs() {
      const l = this.winIn.lufs();
      if (!isFinite(l) || this.volumeDb === null) return null;
      return l - this.volumeDb;
    }

    /**
     * Before/after spectrum in `bands` steps from 30 Hz to 16 kHz (log spaced), in dB.
     */
    getSpectrum(bands) {
      bands = bands || 48;
      this.specIn.getFloatFrequencyData(this.specBufIn);
      this.specOut.getFloatFrequencyData(this.specBufOut);
      const binHz = this.ctx.sampleRate / this.specIn.fftSize;
      const lo = Math.log(30), hi = Math.log(16000);
      const pick = (buf) => {
        const out = [];
        for (let b = 0; b < bands; b++) {
          const f1 = Math.exp(lo + (hi - lo) * (b / bands));
          const f2 = Math.exp(lo + (hi - lo) * ((b + 1) / bands));
          const i1 = Math.max(1, Math.floor(f1 / binHz));
          const i2 = Math.max(i1 + 1, Math.ceil(f2 / binHz));
          let e = 0, n = 0;
          for (let i = i1; i < i2 && i < buf.length; i++) { e += Math.pow(10, buf[i] / 10); n++; }
          const db = n && e > 0 ? 10 * Math.log10(e / n) : -140;
          out.push(Math.round(Math.max(-140, db)));
        }
        return out;
      };
      return { before: pick(this.specBufIn), after: pick(this.specBufOut) };
    }

    getMeters() {
      const fin = (v) => (isFinite(v) ? Math.round(v * 10) / 10 : null);
      const lufsIn = this.winIn.lufs();
      const t = this.trackLufs();
      return {
        inPeakDb: fin(this.inPeakDb),
        outPeakDb: fin(this.outPeakDb),
        lufsIn: t === null ? null : fin(t),
        plr: fin(this.winIn.peakDb() - lufsIn),
        backoff: Math.round((this.settings.respect ? this.backoff : 0) * 100),
        matchDb: fin(this.settings.match ? this.matchDb : 0),
        limiterGr: fin(this.limiter.reduction),
        effectiveMix: Math.round(this.effectiveMix * 100),
        punchGr: fin(this.punchComp.reduction),
        effectivePunch: Math.round((this.effectivePunch || 0) * 100),
        signal: isFinite(this.inPeakDb) && this.inPeakDb > -60
      };
    }
  }

  global.MasteringLounge = {
    LoungeEngine, PRESETS, DEFAULT_SETTINGS, EQ_BANDS, EQ_RANGE, MAX_BACKOFF, COMP_RANGES, autoMakeupDb,
    migrateSettings, makeImpulse, COMPRESSOR_LOOKAHEAD
  };
})(typeof window !== 'undefined' ? window : globalThis);
