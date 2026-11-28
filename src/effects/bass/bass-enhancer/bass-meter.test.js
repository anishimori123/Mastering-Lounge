/*
 * Tests for the BASS tab meters (measured in the engine):
 *   bassLayerDb: how loud the overtone layer BASS adds is, compared with the song
 *   bassFull:    how full the song's own bass already is, compared with a good master
 */
MLTest.add('Bass meters', async (t) => {
  const SR = MLTest.SR, secs = 7;
  // Pink-ish noise, optionally with a strong bass line and kick (a bass-heavy master).
  function sig(ctx, heavy) {
    const len = SR * secs, buf = ctx.createBuffer(2, len, SR);
    let s = 7; const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 * 2 - 1; };
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = rnd();
        b0 = 0.99765 * b0 + w * 0.0990460; b1 = 0.96300 * b1 + w * 0.2965164; b2 = 0.57000 * b2 + w * 1.0526913;
        let x = (b0 + b1 + b2 + w * 0.1848) * 0.05;
        const tt = i / SR, beat = tt % 0.5;
        if (heavy) x += 0.35 * Math.sin(2 * Math.PI * 55 * tt) + 0.5 * Math.exp(-beat * 12) * Math.sin(2 * Math.PI * 50 * beat);
        d[i] = x;
      }
    }
    return buf;
  }
  async function run(heavy, settings) {
    const ctx = new OfflineAudioContext(2, SR * secs, SR);
    const src = ctx.createBufferSource(); src.buffer = sig(ctx, heavy);
    const input = ctx.createGain(); src.connect(input);
    const eng = new window.MasteringLounge.LoungeEngine(ctx, input, ctx.destination);
    await eng.ready; await eng.bass.ready;
    eng.setSettings(Object.assign({ enabled: true, mix: 0, match: false, respect: false, punchOn: false, bassSize: 'small' }, settings));
    for (let x = 0.05; x < secs - 0.05; x += 0.05) ctx.suspend(x).then(() => { eng.tick(0.05); ctx.resume(); });
    src.start(); await ctx.startRendering();
    return eng.getMeters();
  }

  const thin = await run(false, { bassOn: false });
  const full = await run(true, { bassOn: false });
  t.check("Song's own bass: plain noise reads thinner than a good master", thin.bassFull !== null && thin.bassFull < -3, `bassFull ${thin.bassFull} dB`);
  t.check("Song's own bass: a bass-heavy song reads as full", full.bassFull !== null && full.bassFull > 1, `bassFull ${full.bassFull} dB`);
  t.check('ADDED meter is empty with BASS off', full.bassLayerDb === null, `bassLayerDb ${full.bassLayerDb}`);

  const layers = [];
  for (const sub of [25, 50, 100]) layers.push((await run(true, { bassOn: true, bassSub: sub })).bassLayerDb);
  t.check('ADDED meter rises with Sub', layers[0] < layers[1] && layers[1] < layers[2], 'Sub 25/50/100%: ' + layers.join(' / ') + ' dB');
  t.check('...gentle at low Sub (green), red at Sub 100% on a bass-heavy song', layers[0] <= -18 && layers[2] > -10, layers.join(' / ') + ' dB');
});
