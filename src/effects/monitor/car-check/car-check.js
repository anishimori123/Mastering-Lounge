/*
 * Effect: Car Check (a monitor, like switching to the car speakers in a studio)
 * Category: Monitor
 *
 *   in ─┬─ (off) ───────────────────────────────────────────────────────────────────── out
 *       └─ (on) Width 0.55 ─ speaker/cabin EQ ─ -3 dB ─ Limiter ─┬─ direct ─────────── out
 *                                                                └─ tiny cabin reverb ┘
 *   + optional road noise
 *
 * Sits after everything, so it also works while bypassed (car-test the original song).
 * When off, sound passes straight through untouched.
 */
(function (ML) {
  'use strict';
  const { gain, biquad, dbToGain, makeRandom, fadeExact } = ML.core.dsp;
  const E = ML.effects;

  function makeRoadNoise(ctx) {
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
    return nb;
  }

  function create(ctx, destination) {
    const bus = gain(ctx, 1);
    const dry = gain(ctx, 1);
    const wet = gain(ctx, 0);
    bus.connect(dry).connect(destination);

    // Narrower stereo: the speakers are close together and you sit off to one side.
    const narrow = E.stereo.width(ctx, 0.55);
    bus.connect(narrow.input);

    const f = (type, freq, g, q) => biquad(ctx, type, freq, q || null, g || 0);
    const chain = [
      f('highpass', 30, 0, 0.7),     // small speakers stop here
      f('lowshelf', 70, 6),          // cabin gain: a closed car pushes up the deep bass
      f('peaking', 125, 3, 1.2),     // door-panel boom
      f('peaking', 500, -3, 0.9),    // hollow mids from the door speakers
      f('peaking', 3000, 2, 1.0),    // harsh-ish tweeter area
      f('highshelf', 9000, -5)       // tweeters point at your knees, seats soak up the top
    ];
    let node = narrow.output;
    for (const n of chain) { node.connect(n); node = n; }
    const level = gain(ctx, dbToGain(-3)); // leaves room for the extra bass
    node.connect(level);
    // Its own safety limiter, because the cabin bass boost comes after the main limiter.
    const lim = E.limiter.create(ctx, { clip: false });
    const carOut = gain(ctx, 1);
    level.connect(lim.input);
    lim.output.connect(carOut);

    // Tiny cabin: the glass is about a metre away.
    const cabin = ctx.createConvolver();
    cabin.buffer = E.roomReverb.makeImpulse(ctx, { seconds: 0.12, preDelay: 0, damping: 0.8, early: 12, earlySpread: 0.006, width: 0.4 }, 71);
    const cabinGain = gain(ctx, dbToGain(-12));
    carOut.connect(cabin).connect(cabinGain).connect(wet);
    carOut.connect(wet);
    wet.connect(destination);

    // Road noise: rumbly noise, made in code, looped.
    const noiseBuffer = makeRoadNoise(ctx);
    const noiseFilter = f('lowpass', 350, 0, 0.7);
    const noiseGain = gain(ctx, 0);
    noiseFilter.connect(noiseGain).connect(destination);
    let noiseSrc = null;

    return {
      input: bus,
      /** @param s settings: carCheck, roadNoise */
      set(s, instant) {
        fadeExact(ctx, dry.gain, s.carCheck ? 0 : 1, instant, 0.05);
        fadeExact(ctx, wet.gain, s.carCheck ? 1 : 0, instant, 0.05);
        const wantNoise = !!(s.carCheck && s.roadNoise);
        if (wantNoise && !noiseSrc) {
          noiseSrc = ctx.createBufferSource();
          noiseSrc.buffer = noiseBuffer;
          noiseSrc.loop = true;
          noiseSrc.connect(noiseFilter);
          noiseSrc.start();
        }
        // About 30 dB under a normal YouTube song: you notice it, like on the highway.
        fadeExact(ctx, noiseGain.gain, wantNoise ? dbToGain(-24) : 0, instant, 0.05);
      }
    };
  }

  ML.effects.carCheck = { create };
})((typeof window !== 'undefined' ? window : globalThis).MasteringLounge);
