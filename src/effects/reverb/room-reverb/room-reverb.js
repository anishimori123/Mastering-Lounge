/*
 * Effect: Room Reverb (Studio, Club, Hall, Car rooms)
 * Category: Reverb
 *
 *   in ─ pre-delay ─ convolution (room made in code) ─ high-pass ─ low-pass ─ send ─ out
 *
 * The "impulse response" (the sound of the room) is generated from scratch:
 * early reflections + decaying noise that gets darker over time. No recorded files.
 */
(function (ML) {
  'use strict';
  const { clamp, makeRandom, gain, biquad } = ML.core.dsp;

  const SEEDS = { studio: 11, club: 23, hall: 37, car: 53 };

  /** @param ir {seconds, preDelay, damping, early, earlySpread, width} */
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

  function create(ctx) {
    const preDelay = ctx.createDelay(0.2);
    const conv = ctx.createConvolver();
    conv.normalize = true;
    const hp = biquad(ctx, 'highpass', 350, 0.7);
    const lp = biquad(ctx, 'lowpass', 350, 0.5);
    const send = gain(ctx, 0);
    preDelay.connect(conv).connect(hp).connect(lp).connect(send);
    const cache = {};
    const impulse = (name, preset) => {
      if (!cache[name]) cache[name] = makeImpulse(ctx, preset.ir, SEEDS[name] || 5);
      return cache[name];
    };

    return {
      input: preDelay,
      output: send,
      /** Switch room. When not instant, the reverb ducks out, swaps, and fades back (no click). */
      setRoom(name, preset, instant) {
        const now = ctx.currentTime;
        const s = (param, v) => { if (instant) param.value = v; else param.setTargetAtTime(v, now, 0.05); };
        s(hp.frequency, preset.revHighpass); s(lp.frequency, preset.revLowpass);
        s(preDelay.delayTime, preset.ir.preDelay);
        if (instant) {
          conv.buffer = impulse(name, preset);
          send.gain.value = preset.send;
        } else {
          send.gain.setTargetAtTime(0, now, 0.02);
          setTimeout(() => {
            conv.buffer = impulse(name, preset);
            send.gain.setTargetAtTime(preset.send, ctx.currentTime, 0.08);
          }, 120);
        }
      },
      nodes: { preDelay, conv, hp, lp, send }
    };
  }

  ML.effects.roomReverb = { create, makeImpulse, SEEDS };
  ML.makeImpulse = makeImpulse;
})((typeof window !== 'undefined' ? window : globalThis).MasteringLounge);
