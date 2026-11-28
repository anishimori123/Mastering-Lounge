/*
 * Tests for effects/dynamics/compressor
 */
MLTest.add('Compressor', async (t) => {
  const { SR } = MLTest;
  const ML = window.MasteringLounge;

  // Chrome's compressor delay matches the dry-path compensation.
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

  // Below the threshold, our compressor is exactly unity gain (Chrome's hidden make-up is removed).
  {
    const ctx = new OfflineAudioContext(1, SR, SR);
    const osc = ctx.createOscillator(); osc.frequency.value = 1000;
    const amp = ctx.createGain(); amp.gain.value = 0.004; // about -48 dBFS
    const c = ML.effects.compressor.create(ctx, { threshold: -20, ratio: 3, attack: 0.01, release: 0.1, knee: 0 });
    osc.connect(amp).connect(c.input); c.output.connect(ctx.destination); osc.start();
    const r = (await ctx.startRendering()).getChannelData(0);
    let peak = 0; for (let i = SR / 2; i < r.length; i++) peak = Math.max(peak, Math.abs(r[i]));
    const db = 20 * Math.log10(peak / 0.004);
    t.check('Unity gain below the threshold', Math.abs(db) < 0.1, `gain ${db.toFixed(3)} dB`);
  }
});
