/*
 * Tests for effects/bass/bass-enhancer
 */
MLTest.add('Bass Enhancer', async (t) => {
  const { SR, goertzel, render } = MLTest;
  const ML = window.MasteringLounge;
  const dB = (v) => (20 * Math.log10(v)).toFixed(1);

  // Play tones through the effect on its own. Returns the output (left channel) and the effect.
  async function through(opts, tones, seconds) {
    const ctx = new OfflineAudioContext(2, SR * (seconds || 2), SR);
    const be = ML.effects.bassEnhancer.create(ctx, opts);
    await be.ready;
    for (const [f, a] of tones) {
      const osc = ctx.createOscillator(); osc.frequency.value = f;
      const g = ctx.createGain(); g.gain.value = a;
      osc.connect(g).connect(be.input); osc.start();
    }
    be.output.connect(ctx.destination);
    const r = (await ctx.startRendering()).getChannelData(0);
    return { r, be };
  }
  const from = SR; // measure the second half (after everything has settled)

  // 1) A 50 Hz note gets the full overtone series (2x, 3x, 4x), not only the even ones.
  {
    const pro = await through({ cutoff: 100, sub: 50 }, [[50, 0.3]]);
    const basic = await through({ cutoff: 100, sub: 50, pro: false }, [[50, 0.3]]);
    const h = (r, f) => goertzel(r, f, from) / goertzel(r, 50, from);
    t.check('Pro engine is running', pro.be.mode === 'pro', `mode ${pro.be.mode}`);
    t.check('50 Hz note gets 2x, 3x and 4x overtones (100, 150, 200 Hz)',
      h(pro.r, 100) > 0.2 && h(pro.r, 150) > 0.15 && h(pro.r, 200) > 0.08,
      `pro: 100 Hz ${dB(h(pro.r, 100))} dB, 150 Hz ${dB(h(pro.r, 150))} dB, 200 Hz ${dB(h(pro.r, 200))} dB · ` +
      `old basic: 150 Hz ${dB(h(basic.r, 150))} dB (odd overtones missing)`);
  }

  // 2) The overtones follow the bass level: the same recipe for a soft and a loud note (no extra fizz when loud).
  {
    const soft = await through({ cutoff: 100, sub: 50 }, [[50, 0.03]]);
    const loud = await through({ cutoff: 100, sub: 50 }, [[50, 0.6]]);
    const rs = goertzel(soft.r, 100, from) / goertzel(soft.r, 50, from);
    const rl = goertzel(loud.r, 100, from) / goertzel(loud.r, 50, from);
    t.check('Overtones follow the bass level (soft and loud notes, same balance)', Math.abs(20 * Math.log10(rl / rs)) < 0.5,
      `100 Hz vs 50 Hz: soft ${dB(rs)} dB, loud ${dB(rl)} dB`);
  }

  // 3) Clean: two bass notes together make no fizz above 1 kHz.
  {
    const { r } = await through({ cutoff: 120, sub: 100 }, [[45, 0.3], [62, 0.3]]);
    let hi = 0;
    for (let f = 1200; f <= 6000; f += 150) hi = Math.max(hi, goertzel(r, f, from));
    const fund = goertzel(r, 45, from);
    t.check('No fizz above 1 kHz with two bass notes', 20 * Math.log10(hi / fund) < -50, `loudest above 1 kHz: ${dB(hi / fund)} dB`);
  }

  // 4) Speaker size: the overtones start where the speaker runs out of bass.
  {
    const tiny = await through({ cutoff: 180, sub: 50 }, [[60, 0.3]]);
    const small = await through({ cutoff: 120, sub: 50 }, [[60, 0.3]]);
    const r120 = (r) => goertzel(r, 120, from) / goertzel(r, 60, from);
    t.check('Tiny speakers: the 2x overtone under 180 Hz is left out (it would not play anyway)', r120(tiny.r) < r120(small.r) / 3,
      `120 Hz overtone: tiny ${dB(r120(tiny.r))} dB, small ${dB(r120(small.r))} dB`);
  }

  // 5) Off = untouched (in the whole engine, with the BASS tab off).
  {
    const off = await render({ enabled: true, mix: 0, match: false, respect: false, punchOn: false, bassOn: false }, { gain: 0.3 }, 1);
    const ref = await render({ enabled: true, mix: 0, match: false, respect: false, punchOn: false, bassOn: true, bassSub: 0 }, { gain: 0.3 }, 1);
    let d = 0; const a = off.rendered.getChannelData(0), b = ref.rendered.getChannelData(0);
    for (let i = 0; i < a.length; i++) d = Math.max(d, Math.abs(a[i] - b[i]));
    t.check('BASS off (or Sub 0%) changes nothing', d === 0, `max difference ${d.toExponential(2)}`);
  }

  // 6) The Car room still adds its bass overtones (100 Hz from a 50 Hz note), with the deep sub removed.
  async function sine(preset, f, extra) {
    const ctx = new OfflineAudioContext(2, SR * 2, SR);
    const osc = ctx.createOscillator(); osc.frequency.value = f;
    const amp = ctx.createGain(); amp.gain.value = 0.3;
    const input = ctx.createGain(); osc.connect(amp).connect(input);
    const eng = new ML.LoungeEngine(ctx, input, ctx.destination);
    await eng.ready;
    eng.setSettings(Object.assign({ enabled: true, preset, mix: 100, match: false, respect: false, punchOn: false }, extra || {}));
    eng.currentPreset = null; eng.applyPreset(preset, true); eng.applyGains(true);
    osc.start();
    return (await ctx.startRendering()).getChannelData(0);
  }
  {
    const studio = await sine('studio', 50), car = await sine('car', 50);
    const rs = goertzel(studio, 100, SR) / goertzel(studio, 50, SR), rc = goertzel(car, 100, SR) / goertzel(car, 50, SR);
    t.check('Car room adds bass overtones (100 Hz from a 50 Hz note)', rc > rs * 10 && rc > 0.3,
      `100 Hz vs 50 Hz: studio ${dB(rs)} dB, car ${dB(rc)} dB`);
  }

  // 7) BASS tab in any room: Sub 100% on small speakers makes a 50 Hz note clearly "audible" at 100-150 Hz.
  {
    const off = await sine('studio', 50), on = await sine('studio', 50, { bassOn: true, bassSub: 100, bassSize: 'small' });
    const h = (r) => (goertzel(r, 150, SR) + goertzel(r, 200, SR)) / goertzel(r, 50, SR);
    t.check('BASS tab adds overtones in any room', h(on) > 0.3 && h(on) > h(off) * 100, `150+200 Hz vs 50 Hz: off ${dB(h(off))} dB, on ${dB(h(on))} dB`);
  }
});
