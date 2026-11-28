/*
 * Engine tests (optional, for developers).
 * Runs the audio engine in a headless Chromium using an OfflineAudioContext
 * (renders audio faster than real time, no speakers needed).
 *
 *   npm install playwright   (one time)
 *   node tests/run-engine-tests.js
 */
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const engineSrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'engine.js'), 'utf8');

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent('<html><body></body></html>');
  await page.addScriptTag({ content: engineSrc });

  const results = await page.evaluate(async () => {
    const { LoungeEngine, COMPRESSOR_LOOKAHEAD } = window.MasteringLounge;
    const SR = 48000;
    const out = [];
    const check = (name, pass, detail) => out.push({ name, pass, detail });

    // Repeatable noise, optionally "squashed" to sound like a loud modern master.
    function makeSignal(ctx, seconds, opts) {
      const len = Math.floor(SR * seconds);
      const buf = ctx.createBuffer(2, len, SR);
      let s = 7;
      const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 * 2 - 1; };
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          lp += 0.2 * (rnd() - lp); // darker noise, a bit more music-like
          let x = lp * opts.gain;
          if (opts.burst) x *= (Math.floor(i / (SR * 0.25)) % 2 === 0) ? 1 : 0.15; // dynamic
          if (opts.squash) x = Math.tanh(x * 4) * 0.89;                           // dense
          d[i] = x;
        }
      }
      return buf;
    }

    function stats(buf, from) {
      let sum = 0, peak = 0, n = 0;
      for (let ch = 0; ch < buf.numberOfChannels; ch++) {
        const d = buf.getChannelData(ch);
        for (let i = Math.floor(from * SR); i < d.length; i++) {
          sum += d[i] * d[i]; n++;
          if (Math.abs(d[i]) > peak) peak = Math.abs(d[i]);
        }
      }
      return { rmsDb: 10 * Math.log10(sum / n), peak };
    }

    // Render a signal through the engine, calling tick() every 50 ms of audio time.
    async function render(settings, sigOpts, seconds) {
      const ctx = new OfflineAudioContext(2, Math.floor(SR * seconds), SR);
      const src = ctx.createBufferSource();
      src.buffer = makeSignal(ctx, seconds, sigOpts);
      const input = ctx.createGain();
      src.connect(input);
      const eng = new LoungeEngine(ctx, input, ctx.destination);
      eng.setSettings(settings);
      const step = 0.05;
      for (let t = step; t < seconds - step; t += step) {
        ctx.suspend(t).then(() => { eng.tick(step); ctx.resume(); });
      }
      src.start();
      const rendered = await ctx.startRendering();
      return { rendered, input: src.buffer, eng };
    }

    // 1) Chrome's compressor delay matches the dry-path compensation.
    {
      const ctx = new OfflineAudioContext(1, SR, SR);
      const b = ctx.createBuffer(1, SR, SR); b.getChannelData(0)[100] = 0.1;
      const src = ctx.createBufferSource(); src.buffer = b;
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = 0;
      src.connect(comp).connect(ctx.destination); src.start();
      const r = (await ctx.startRendering()).getChannelData(0);
      let idx = 0; for (let i = 0; i < r.length; i++) if (Math.abs(r[i]) > Math.abs(r[idx])) idx = i;
      const delay = (idx - 100) / SR;
      check('Compressor look-ahead equals dry-path delay (6 ms)', Math.abs(delay - COMPRESSOR_LOOKAHEAD) < 0.0005, `measured ${(delay * 1000).toFixed(2)} ms`);
    }

    // 2) Bypass is bit-for-bit the original.
    {
      const { rendered, input } = await render({ enabled: false, mix: 80 }, { gain: 0.5 }, 1);
      let maxDiff = 0;
      for (let i = Math.floor(0.3 * SR); i < rendered.length; i++) maxDiff = Math.max(maxDiff, Math.abs(rendered.getChannelData(0)[i] - input.getChannelData(0)[i]));
      check('Bypass = original sound', maxDiff < 1e-6, `max difference ${maxDiff.toExponential(2)}`);
    }

    // 3) Mix 0% keeps level (only the safety chain is in the way).
    {
      const { rendered, input } = await render({ enabled: true, mix: 0, match: false, respect: false, punchOn: false }, { gain: 0.3 }, 2);
      const a = stats(input, 0.5), b = stats(rendered, 0.5);
      check('Mix 0% keeps the same level', Math.abs(a.rmsDb - b.rmsDb) < 0.3, `in ${a.rmsDb.toFixed(2)} dB, out ${b.rmsDb.toFixed(2)} dB`);
    }

    // 3b) Punch below its threshold: the compressed copy equals the original, so the sum is +6 dB.
    //     This proves Chrome's hidden make-up gain is taken back out correctly.
    for (const [thr, ratio] of [[-24, 4], [-12, 8], [-36, 2]]) {
      const { rendered, input } = await render({ enabled: true, mix: 0, match: false, respect: false, punchOn: true, punch: 100,
        compThreshold: thr, compRatio: ratio, compMakeup: 0 }, { gain: 0.004 }, 2);
      const a = stats(input, 0.5), b = stats(rendered, 0.5);
      const diff = b.rmsDb - a.rmsDb;
      check(`Punch make-up correction (thr ${thr}, ${ratio}:1)`, Math.abs(diff - 6.02) < 0.5, `parallel sum ${diff.toFixed(2)} dB (expect +6.02)`);
    }

    // 3c) Punch on a loud signal really compresses (gain reduction shows up).
    {
      const { eng } = await render({ enabled: true, mix: 0, match: true, respect: false, punchOn: true, punch: 60 }, { gain: 0.5 }, 2);
      const gr = eng.getMeters().punchGr;
      check('Punch compressor reduces gain on loud audio', gr < -3, `gain reduction ${gr} dB`);
    }

    // 3d) Car check: changes the sound (even when bypassed), keeps it safe, and adds road noise only when asked.
    {
      const base = { enabled: false, mix: 50, match: false, respect: false };
      const off = await render(Object.assign({}, base, { carCheck: false }), { gain: 0.3 }, 2);
      const car = await render(Object.assign({}, base, { carCheck: true }), { gain: 0.3 }, 2);
      const noise = await render(Object.assign({}, base, { carCheck: true, roadNoise: true }), { gain: 0.0 }, 2);
      let diff = 0;
      const a = off.rendered.getChannelData(0), b = car.rendered.getChannelData(0);
      for (let i = SR; i < a.length; i++) diff = Math.max(diff, Math.abs(a[i] - b[i]));
      const sc = stats(car.rendered, 0.5), so = stats(off.rendered, 0.5), sn = stats(noise.rendered, 0.5);
      check('Car check changes the sound (also in Bypass)', diff > 0.01, `max difference ${diff.toFixed(3)}, level ${so.rmsDb.toFixed(1)} -> ${sc.rmsDb.toFixed(1)} dB`);
      check('Car check stays in a sensible level range', Math.abs(sc.rmsDb - so.rmsDb) < 6 && sc.peak < 1, `peak ${sc.peak.toFixed(3)}`);
      check('Road noise is audible but quiet', sn.rmsDb > -60 && sn.rmsDb < -30, `noise level ${sn.rmsDb.toFixed(1)} dBFS`);
    }

    // 3e) Car room "wow" bass: a 50 Hz note gains a strong 100 Hz harmonic, so small speakers can "play" it.
    {
      const goertzel = (d, f, from) => {
        const w = 2 * Math.PI * f / SR; let re = 0, im = 0;
        for (let i = from; i < d.length; i++) { re += d[i] * Math.cos(w * i); im += d[i] * Math.sin(w * i); }
        return Math.sqrt(re * re + im * im);
      };
      async function sine50(preset) {
        const ctx = new OfflineAudioContext(2, SR * 2, SR);
        const osc = ctx.createOscillator(); osc.frequency.value = 50;
        const amp = ctx.createGain(); amp.gain.value = 0.3;
        const input = ctx.createGain(); osc.connect(amp).connect(input);
        const eng = new LoungeEngine(ctx, input, ctx.destination);
        eng.setSettings({ enabled: true, preset, mix: 100, match: false, respect: false, punchOn: false });
        eng.currentPreset = null; eng.applyPreset(preset, true);
        osc.start();
        const r = (await ctx.startRendering()).getChannelData(0);
        return goertzel(r, 100, SR) / goertzel(r, 50, SR);
      }
      const studio = await sine50('studio'), car = await sine50('car');
      const db = (v) => (20 * Math.log10(v)).toFixed(1);
      check('Car room adds bass harmonics (100 Hz from a 50 Hz note)', car > studio * 10 && car > 0.3,
        `100 Hz vs 50 Hz: studio ${db(studio)} dB, car ${db(car)} dB`);
    }

    // 4) Limiter + clipper: a +6 dBFS signal never goes over 0 dBFS.
    {
      const { rendered } = await render({ enabled: true, preset: 'club', mix: 100, match: false, respect: false }, { gain: 4 }, 2);
      const s = stats(rendered, 0);
      check('Safety limiter: no clipping', s.peak <= 1.0, `output peak ${s.peak.toFixed(3)} (${(20 * Math.log10(s.peak)).toFixed(2)} dBFS)`);
    }
    {
      const { rendered } = await render({ enabled: true, preset: 'car', mix: 100, match: false, respect: false, carCheck: true, eqLF: 12 }, { gain: 4 }, 2);
      const s = stats(rendered, 0);
      check('No clipping with Car room + Car check + bass boost', s.peak <= 1.0, `output peak ${s.peak.toFixed(3)}`);
    }

    // 5) Loudness match: effect on, same loudness as the original.
    for (const preset of ['studio', 'club', 'hall', 'car']) {
      const { rendered, input, eng } = await render({ enabled: true, preset, mix: 100, match: true, respect: false }, { gain: 0.25, burst: true }, 10);
      const a = stats(input, 6), b = stats(rendered, 6);
      check(`Loudness match (${preset}, 100% wet)`, Math.abs(a.rmsDb - b.rmsDb) < 1.0, `in ${a.rmsDb.toFixed(2)} dB, out ${b.rmsDb.toFixed(2)} dB, match gain ${eng.matchDb.toFixed(2)} dB`);
    }

    // 6) Respect the Master: loud, dense track gets backed off; quiet dynamic track does not.
    {
      const loud = await render({ enabled: true, mix: 60, respect: true }, { gain: 1.0, squash: true }, 8);
      const quiet = await render({ enabled: true, mix: 60, respect: true }, { gain: 0.15, burst: true }, 8);
      const ml = loud.eng.getMeters(), mq = quiet.eng.getMeters();
      check('Respect the Master backs off on a loud, dense track', ml.backoff >= 40, `loudness ${ml.lufsIn} LUFS, PLR ${ml.plr} dB, back-off ${ml.backoff}%`);
      check('...and leaves a quiet, dynamic track alone', mq.backoff <= 10, `loudness ${mq.lufsIn} LUFS, PLR ${mq.plr} dB, back-off ${mq.backoff}%`);
    }

    return out;
  });

  let failed = 0;
  for (const r of results) {
    if (!r.pass) failed++;
    console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.name}  (${r.detail})`);
  }
  await browser.close();
  console.log(failed ? `\n${failed} test(s) failed` : '\nAll tests passed');
  process.exit(failed ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
