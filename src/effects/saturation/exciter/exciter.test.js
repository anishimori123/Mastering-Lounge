/*
 * Tests for effects/saturation/exciter
 */
MLTest.add('Exciter', async (t) => {
  const { SR, goertzel } = MLTest;
  const ML = window.MasteringLounge;
  const dB = (v) => 20 * Math.log10(v + 1e-30);

  async function through(freq, amp) {
    const ctx = new OfflineAudioContext(1, SR, SR);
    const b = ctx.createBuffer(1, SR, SR), d = b.getChannelData(0);
    for (let i = 0; i < SR; i++) d[i] = amp * Math.sin(2 * Math.PI * freq * i / SR);
    const src = ctx.createBufferSource(); src.buffer = b;
    const ex = ML.effects.exciter.create(ctx);
    src.connect(ex.input); ex.output.connect(ctx.destination); src.start();
    return (await ctx.startRendering()).getChannelData(0);
  }
  const from = SR / 2;

  // 1) No aliasing: a loud 7 kHz tone makes real overtones (14, 21 kHz) but almost no "folded back" whistles.
  //    At 48 kHz, 35 kHz folds to 13 kHz and 49 kHz folds to 1 kHz.
  {
    const r = await through(7000, 0.7);
    const fund = goertzel(r, 7000, from);
    const alias = Math.max(goertzel(r, 13000, from), goertzel(r, 1000, from), goertzel(r, 5000, from));
    t.check('No aliasing whistles (oversampled)', dB(alias / fund) < -50,
      `loudest folded-back tone: ${dB(alias / fund).toFixed(1)} dB under the note · real 14 kHz overtone: ${dB(goertzel(r, 14000, from) / fund).toFixed(1)} dB`);
  }

  // 2) Warm: it makes a soft 2x overtone too, not only the buzzy odd ones.
  {
    const r = await through(4000, 0.2);
    const fund = goertzel(r, 4000, from), h2 = goertzel(r, 8000, from), h3 = goertzel(r, 12000, from);
    t.check('Makes even (2x) and odd (3x) overtones', dB(h2 / fund) > -40 && dB(h3 / fund) > -40,
      `2x ${dB(h2 / fund).toFixed(1)} dB, 3x ${dB(h3 / fund).toFixed(1)} dB`);
  }

  // 3) Leaves the lows alone: a 200 Hz note gives (almost) nothing.
  {
    const r = await through(200, 0.5);
    let peak = 0; for (let i = from; i < r.length; i++) peak = Math.max(peak, Math.abs(r[i]));
    t.check('Only works on the highs (200 Hz gives nothing)', dB(peak / 0.5) < -60, `output ${dB(peak / 0.5).toFixed(1)} dB`);
  }
});
