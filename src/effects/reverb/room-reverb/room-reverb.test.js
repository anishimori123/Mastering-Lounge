/*
 * Tests for effects/reverb/room-reverb
 */
MLTest.add('Room Reverb', async (t) => {
  const { SR } = MLTest;
  const ML = window.MasteringLounge;
  const RV = ML.effects.roomReverb;

  // Reverb time (RT60) of an impulse response in one band, measured like acousticians do:
  // band-pass it, Schroeder backward integration, slope from -5 to -25 dB (T20), times 3.
  async function rt60(ir, freq) {
    const ctx = new OfflineAudioContext(1, ir.length, SR);
    const src = ctx.createBufferSource(); src.buffer = ir;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 1.4;
    src.connect(bp).connect(ctx.destination); src.start();
    const d = (await ctx.startRendering()).getChannelData(0);
    const edc = new Float64Array(d.length); let acc = 0;
    for (let i = d.length - 1; i >= 0; i--) { acc += d[i] * d[i]; edc[i] = acc; }
    const db = (i) => 10 * Math.log10(edc[i] / edc[0]);
    let i5 = 0; while (i5 < d.length && db(i5) > -5) i5++;
    let i25 = i5; while (i25 < d.length && db(i25) > -25) i25++;
    return 3 * (i25 - i5) / SR;
  }
  const ctx = new OfflineAudioContext(2, SR, SR);
  const hall = ML.PRESETS.hall;
  const ir = RV.makeImpulse(ctx, hall.ir, 37);

  // 1) Lows ring longer than highs (air and furnishings soak up the highs).
  {
    const lo = await rt60(ir, 150), mid = await rt60(ir, 1000), hi = await rt60(ir, 6000);
    t.check('Hall: lows ring longer than highs', hi < 0.75 * lo && mid <= lo * 1.05,
      `RT60: 150 Hz ${lo.toFixed(2)} s, 1 kHz ${mid.toFixed(2)} s, 6 kHz ${hi.toFixed(2)} s`);
    t.check('Hall: about the reverb time it promises (mid band within 25% of 0.85 x 3.2 s)',
      Math.abs(mid - 0.85 * hall.ir.seconds) < 0.25 * 0.85 * hall.ir.seconds, `1 kHz RT60 ${mid.toFixed(2)} s, aimed ${(0.85 * hall.ir.seconds).toFixed(2)} s`);
  }

  // 2) The tail builds up over a few milliseconds (no instant "wall" of noise).
  {
    const noEarly = RV.makeImpulse(ctx, Object.assign({}, hall.ir, { early: 0 }), 37).getChannelData(0);
    const e = (a, b) => { let s = 0; for (let i = Math.floor(a * SR); i < Math.floor(b * SR); i++) s += noEarly[i] * noEarly[i]; return s / ((b - a) * SR); };
    const first = e(0.001, 0.003), later = e(0.025, 0.035);
    t.check('Tail builds up instead of starting at full strength', later > first * 10,
      `energy 1-3 ms vs 25-35 ms: ${(10 * Math.log10(later / first)).toFixed(1)} dB more later`);
  }

  // 3) Same room every time (generated from a fixed seed).
  {
    const a = RV.makeImpulse(ctx, hall.ir, 37).getChannelData(1), b = RV.makeImpulse(ctx, hall.ir, 37).getChannelData(1);
    let same = true; for (let i = 0; i < a.length; i += 97) if (a[i] !== b[i]) { same = false; break; }
    t.check('Same room every time', same, same ? 'identical' : 'different');
  }

  // 4) In the engine: after a short click, the Hall rings on much longer than the Studio.
  async function tailAfterClick(preset) {
    const c = new OfflineAudioContext(2, SR * 3, SR);
    const b = c.createBuffer(2, SR * 3, SR);
    for (let ch = 0; ch < 2; ch++) for (let i = 0; i < 480; i++) b.getChannelData(ch)[i] = 0.5 * Math.sin(2 * Math.PI * 1000 * i / SR);
    const src = c.createBufferSource(); src.buffer = b;
    const input = c.createGain(); src.connect(input);
    const eng = new ML.LoungeEngine(c, input, c.destination);
    await eng.ready;
    eng.setSettings({ enabled: true, preset, mix: 100, match: false, respect: false, punchOn: false });
    eng.currentPreset = null; eng.applyPreset(preset, true);
    src.start();
    const d = (await c.startRendering()).getChannelData(0);
    let s = 0; for (let i = SR; i < 2 * SR; i++) s += d[i] * d[i];
    return 10 * Math.log10(s / SR + 1e-20);
  }
  {
    const st = await tailAfterClick('studio'), ha = await tailAfterClick('hall');
    t.check('Hall rings on longer than Studio (1-2 s after a click)', ha > st + 20, `tail level: studio ${st.toFixed(1)} dB, hall ${ha.toFixed(1)} dB`);
  }
});
