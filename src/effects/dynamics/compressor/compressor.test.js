/*
 * Tests for effects/dynamics/compressor
 */
MLTest.add('Compressor', async (t) => {
  const { SR, goertzel } = MLTest;
  const ML = window.MasteringLounge;
  const dB = (v) => 20 * Math.log10(v);

  // Play tones (or a buffer filler) through one compressor; returns its output and the compressor.
  async function through(opts, fill, seconds) {
    const ctx = new OfflineAudioContext(2, Math.floor(SR * (seconds || 1)), SR);
    const buf = ctx.createBuffer(2, ctx.length, SR);
    for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = fill(i, ch); }
    const src = ctx.createBufferSource(); src.buffer = buf;
    const c = ML.effects.compressor.create(ctx, opts);
    await c.ready;
    src.connect(c.input); c.output.connect(ctx.destination); src.start();
    return { out: await ctx.startRendering(), c };
  }
  const sine = (f, a) => (i) => a * Math.sin(2 * Math.PI * f * i / SR);
  const level = (out, f) => dB(goertzel(out.getChannelData(0), f, SR / 2) / (SR / 4)); // sine amplitude in dBFS

  // 1) Chrome's compressor look-ahead (6 ms) is what the dry paths wait for.
  {
    const ctx = new OfflineAudioContext(1, SR, SR);
    const b = ctx.createBuffer(1, SR, SR); b.getChannelData(0)[100] = 0.1;
    const src = ctx.createBufferSource(); src.buffer = b;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = 0;
    src.connect(comp).connect(ctx.destination); src.start();
    const r = (await ctx.startRendering()).getChannelData(0);
    let idx = 0; for (let i = 0; i < r.length; i++) if (Math.abs(r[i]) > Math.abs(r[idx])) idx = i;
    const delay = (idx - 100) / SR;
    t.check('Look-ahead equals dry-path delay (6 ms)', Math.abs(delay - ML.COMPRESSOR_LOOKAHEAD) < 0.0005, `measured ${(delay * 1000).toFixed(2)} ms`);
  }

  // 2) The PRO compressor has exactly the same delay, so it is a drop-in replacement.
  {
    const { out, c } = await through({ threshold: 0, ratio: 1 }, (i) => (i === 100 ? 0.5 : 0), 0.2);
    const r = out.getChannelData(0);
    let idx = 0; for (let i = 0; i < r.length; i++) if (Math.abs(r[i]) > Math.abs(r[idx])) idx = i;
    t.check('PRO compressor: same 6 ms delay', c.mode === 'pro' && idx - 100 === Math.round(ML.COMPRESSOR_LOOKAHEAD * SR),
      `mode ${c.mode}, delay ${idx - 100} samples (${((idx - 100) / SR * 1000).toFixed(2)} ms)`);
  }

  // 3) Below the threshold: exactly unity gain.
  {
    const { out } = await through({ threshold: -20, ratio: 3, attack: 0.01, release: 0.1, knee: 0 }, sine(1000, 0.004));
    const g = level(out, 1000) - dB(0.004);
    t.check('Unity gain below the threshold', Math.abs(g) < 0.05, `gain ${g.toFixed(3)} dB`);
  }

  // 4) Accurate ratio: a -10 dBFS tone, threshold -20, ratio 4:1 -> -17.5 dBFS (10 dB over becomes 2.5 dB over).
  {
    const { out } = await through({ threshold: -20, ratio: 4, attack: 0.005, release: 0.1, knee: 0 }, sine(1000, Math.pow(10, -10 / 20)));
    const lv = level(out, 1000);
    t.check('Accurate ratio (-10 dBFS in, 4:1 at -20 -> -17.5 dBFS)', Math.abs(lv - -17.5) < 0.3, `out ${lv.toFixed(2)} dBFS`);
  }

  // 5) Soft knee: right at the threshold, a 12 dB knee already compresses a little (a hard knee would not).
  {
    const at = sine(1000, Math.pow(10, -20 / 20));
    const soft = await through({ threshold: -20, ratio: 4, attack: 0.005, release: 0.1, knee: 12 }, at);
    const hard = await through({ threshold: -20, ratio: 4, attack: 0.005, release: 0.1, knee: 0 }, at);
    const s = level(soft.out, 1000) + 20, h = level(hard.out, 1000) + 20;
    t.check('Smooth knee: gentle start at the threshold', s < -0.8 && s > -1.5 && Math.abs(h) < 0.1,
      `gain at threshold: soft knee ${s.toFixed(2)} dB (theory -1.13), hard knee ${h.toFixed(2)} dB`);
  }

  // 6) Sidechain high-pass: a loud 50 Hz bass note no longer squashes the vocal range.
  {
    const mix = (i) => 0.5 * Math.sin(2 * Math.PI * 50 * i / SR) + 0.05 * Math.sin(2 * Math.PI * 1000 * i / SR);
    const opts = { threshold: -20, ratio: 4, attack: 0.01, release: 0.1, knee: 6 };
    const off = await through(opts, mix);
    const on = await through(Object.assign({ scHpf: 150 }, opts), mix);
    const ref = dB(0.05);
    const gOff = level(off.out, 1000) - ref, gOn = level(on.out, 1000) - ref;
    t.check('Sidechain high-pass: bass does not pump the mix', gOn > gOff + 6, `1 kHz tone pushed down by: ${gOff.toFixed(1)} dB without, ${gOn.toFixed(1)} dB with the 150 Hz sidechain filter`);
  }

  // 7) RMS detector (bus glue) reacts to the average level, PEAK to the tips: on a spiky signal RMS compresses less.
  {
    const spiky = (i) => ((i % 4800) < 48 ? 0.8 : 0.05) * Math.sin(2 * Math.PI * 1000 * i / SR);
    const opts = { threshold: -24, ratio: 4, attack: 0.001, release: 0.2, knee: 0 };
    const pk = await through(Object.assign({ detector: 'peak' }, opts), spiky);
    const rm = await through(Object.assign({ detector: 'rms' }, opts), spiky);
    t.check('RMS detector is smoother than PEAK on short spikes', rm.c.grDb > pk.c.grDb + 3,
      `deepest gain reduction: peak ${pk.c.grDb.toFixed(1)} dB, rms ${rm.c.grDb.toFixed(1)} dB`);
  }
});
