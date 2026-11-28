/*
 * Tests for effects/mastering/auto-match
 */
MLTest.add('Auto Match', async (t) => {
  const { SR } = MLTest;
  const ML = window.MasteringLounge;
  const AM = ML.effects.autoMatch;
  const f1 = (v) => (v >= 0 ? '+' : '') + v.toFixed(1);

  // A test "song" with a known tone balance: 360 tones, evenly spread per octave (40 Hz - 19 kHz),
  // loud as the target curve says, plus an optional change shape(f) in dB.
  function makeSong(ctx, seconds, opts) {
    const len = Math.floor(SR * seconds), buf = ctx.createBuffer(2, len, SR);
    const N = 360, lo = Math.log2(40), hi = Math.log2(opts.top || 19000);
    const tg = AM.target('speaker'), cs = AM.CENTERS;
    const curve = (f) => { // target, interpolated between octave centres
      const x = Math.log2(f / 63);
      const i = Math.max(0, Math.min(cs.length - 2, Math.floor(x)));
      const fr = Math.max(0, Math.min(1, x - i));
      return tg[cs[i]] * (1 - fr) + tg[cs[i + 1]] * fr;
    };
    let s = 11;
    const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    const tones = [];
    for (let k = 0; k < N; k++) {
      const f = Math.pow(2, lo + (hi - lo) * (k + 0.5) / N);
      tones.push({ w: 2 * Math.PI * f / SR, a: Math.pow(10, (curve(f) + (opts.shape ? opts.shape(f) : 0)) / 20), p: rnd() * 2 * Math.PI, q: rnd() * 2 * Math.PI });
    }
    const L = buf.getChannelData(0), R = buf.getChannelData(1);
    for (const tn of tones) for (let i = 0; i < len; i++) { L[i] += tn.a * Math.sin(tn.w * i + tn.p); R[i] += tn.a * Math.sin(tn.w * i + tn.q); }
    let e = 0; for (let i = 0; i < len; i++) e += L[i] * L[i];
    const g = Math.pow(10, (opts.rmsDb || -20) / 20) / Math.sqrt(e / len);
    for (let i = 0; i < len; i++) {
      let env = 1;
      if (opts.burst) env = (i % Math.floor(SR * 0.5)) < SR * 0.05 ? 1 : 0.15; // short loud hits, quiet in between: very uneven
      L[i] *= g * env; R[i] *= g * env;
    }
    return buf;
  }

  async function listen(opts, settings) {
    const seconds = opts.seconds || 7;
    const ctx = new OfflineAudioContext(2, SR * seconds, SR);
    const src = ctx.createBufferSource(); src.buffer = makeSong(ctx, seconds, opts);
    const input = ctx.createGain(); src.connect(input);
    const eng = new ML.LoungeEngine(ctx, input, ctx.destination);
    await eng.ready;
    eng.setSettings(Object.assign({ enabled: true, autoMatch: true, output: 'speaker', respect: false }, settings || {}));
    for (let tt = 0.05; tt < seconds - 0.05; tt += 0.05) ctx.suspend(tt).then(() => { eng.tick(0.05); ctx.resume(); });
    src.start();
    await ctx.startRendering();
    return eng.getMeters().autoMatch;
  }
  const eqText = (r) => `bass ${f1(r.eq.low)}, mud ${f1(r.eq.mud)}, presence ${f1(r.eq.presence)}, air ${f1(r.eq.air)} dB`;

  // 1) A well-balanced, normally loud song is left (almost) alone.
  {
    const r = await listen({ rmsDb: -12 });
    const maxEq = Math.max(...Object.values(r.eq).map(Math.abs));
    t.check('Well-balanced song: (almost) no changes', r.state === 'matched' && maxEq < 0.5 && r.ratio === 1 && r.levelDb === 0,
      `${eqText(r)}, comp ${r.ratio.toFixed(2)}:1, level ${f1(r.levelDb)} dB, top end ${r.cutoffHz} Hz`);
  }

  // 2) A dull song (top end 6 dB too low) gets presence and air.
  {
    const r = await listen({ shape: (f) => -6 * Math.max(0, Math.min(1, Math.log2(f / 2000))) });
    t.check('Dull song: presence and air go up', r.eq.presence > 1 && r.eq.air > 1 && Math.abs(r.eq.mud) < 0.5, eqText(r));
  }

  // 3) A boomy song (bass 6 dB too loud) gets less bass.
  {
    const r = await listen({ shape: (f) => (f < 160 ? 6 : f < 320 ? 6 * (1 - Math.log2(f / 160)) : 0) });
    t.check('Boomy song: bass comes down', r.eq.low < -1 && r.eq.presence <= 0.5, eqText(r));
  }

  // 4) An old / low-quality upload with nothing above 12 kHz: detected, and air is boosted only a little.
  {
    const r = await listen({ top: 12000 });
    t.check('Cut-off top end is detected (no big air boost)', r.limited && r.cutoffHz > 11000 && r.cutoffHz < 13000 && r.eq.air <= 1.5,
      `top end ${r.cutoffHz} Hz, air ${f1(r.eq.air)} dB`);
  }

  // 5) A quiet, very uneven song: lifted toward -14 LUFS and gently compressed.
  {
    const r = await listen({ rmsDb: -28, burst: true, seconds: 9 });
    t.check('Quiet, uneven song: level lift and gentle compression', r.levelDb > 3 && r.levelDb <= 6 && r.ratio > 1.2 && r.ratio <= 2,
      `loudness ${r.lufs.toFixed(1)} LUFS, PLR ${r.plr.toFixed(1)} dB, comp ${r.ratio.toFixed(2)}:1, level ${f1(r.levelDb)} dB`);
  }

  // 6) A loud song is never turned down.
  {
    const r = await listen({ rmsDb: -9 });
    t.check('Loud song: never turned down', r.levelDb === 0, `level ${f1(r.levelDb)} dB`);
  }

  // 7) CAR output wants less deep bass and more air than SPEAKER (the cabin adds bass, seats soak up the top).
  {
    const sp = await listen({ shape: (f) => (f < 200 ? 3 : 0) }, { output: 'speaker' });
    const car = await listen({ shape: (f) => (f < 200 ? 3 : 0) }, { output: 'car' });
    t.check('CAR output: less bass than SPEAKER', car.eq.low < sp.eq.low - 0.5, `bass: speaker ${f1(sp.eq.low)} dB, car ${f1(car.eq.low)} dB`);
  }

  // 8) Off = untouched (the effect on its own).
  {
    const ctx = new OfflineAudioContext(2, SR, SR);
    const src = ctx.createBufferSource(); src.buffer = makeSong(ctx, 1, {});
    const am = AM.create(ctx); am.set({ on: false }, true);
    src.connect(am.input); am.output.connect(ctx.destination); src.start();
    const out = await ctx.startRendering();
    let d = 0; const a = src.buffer.getChannelData(0), b = out.getChannelData(0);
    for (let i = 0; i < a.length; i++) d = Math.max(d, Math.abs(a[i] - b[i]));
    t.check('AUTO MATCH off changes nothing', d === 0, `max difference ${d.toExponential(2)}`);
  }

  // 9) A new song starts over.
  {
    const ctx = new OfflineAudioContext(2, SR, SR);
    const am = AM.create(ctx); am.set({ on: true }, true);
    am.update({ bins: new Float32Array(2048).fill(-60), binHz: 11.72, gated: true, kMs: 0.01, peak: 0.3, dt: 5, volumeDb: 0 });
    const before = am.state; am.reset();
    t.check('New song: listens again', before === 'matched' && am.state === 'listening', `${before} -> ${am.state}`);
  }
});
