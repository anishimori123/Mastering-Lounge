/*
 * Tests for effects/bass/bass-enhancer
 */
MLTest.add('Bass Enhancer', async (t) => {
  const { SR, goertzel } = MLTest;
  const ML = window.MasteringLounge;

  // A 50 Hz note through the whole Car room gains a strong 100 Hz harmonic, so small speakers can "play" it.
  async function sine50(preset) {
    const ctx = new OfflineAudioContext(2, SR * 2, SR);
    const osc = ctx.createOscillator(); osc.frequency.value = 50;
    const amp = ctx.createGain(); amp.gain.value = 0.3;
    const input = ctx.createGain(); osc.connect(amp).connect(input);
    const eng = new ML.LoungeEngine(ctx, input, ctx.destination);
    await eng.ready;
    eng.setSettings({ enabled: true, preset, mix: 100, match: false, respect: false, punchOn: false });
    eng.currentPreset = null; eng.applyPreset(preset, true);
    osc.start();
    const r = (await ctx.startRendering()).getChannelData(0);
    return goertzel(r, 100, SR) / goertzel(r, 50, SR);
  }
  const studio = await sine50('studio'), car = await sine50('car');
  const db = (v) => (20 * Math.log10(v)).toFixed(1);
  t.check('Car room adds bass harmonics (100 Hz from a 50 Hz note)', car > studio * 10 && car > 0.3,
    `100 Hz vs 50 Hz: studio ${db(studio)} dB, car ${db(car)} dB`);

  // The effect on its own: removes the deep sub under 40 Hz (cheap speakers only distort on it).
  {
    const ctx = new OfflineAudioContext(1, SR * 2, SR);
    const osc = ctx.createOscillator(); osc.frequency.value = 25;
    const amp = ctx.createGain(); amp.gain.value = 0.3;
    const be = ML.effects.bassEnhancer.create(ctx);
    osc.connect(amp).connect(be.input); be.output.connect(ctx.destination); osc.start();
    const r = (await ctx.startRendering()).getChannelData(0);
    const ratio = goertzel(r, 25, SR) / (0.3 * (r.length - SR) / 2);
    t.check('Removes deep sub under 40 Hz (25 Hz note)', ratio < 0.25, `25 Hz left: ${db(ratio)} dB`);
  }
});
