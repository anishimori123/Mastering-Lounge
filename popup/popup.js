/* Mastering Lounge - Copyright © 2026 Atsushi Alex Nishimori. All rights reserved. See LICENSE. */
/* Mastering Lounge - popup (the plug-in window) */
(function () {
  'use strict';
  const ML = window.MasteringLounge;
  const $ = (id) => document.getElementById(id);
  let settings = Object.assign({}, ML.DEFAULT_SETTINGS);
  let UP_READY = false; // the preset menu is set up further down
  // Version number comes straight from manifest.json, so it updates by itself.
  $('version').textContent = 'v' + chrome.runtime.getManifest().version;
  const IN_PANEL = new URLSearchParams(location.search).has('panel');
  if (IN_PANEL) {
    document.body.classList.add('in-panel');
    // Tell the floating window how tall we are, so it fits exactly.
    const report = () => parent.postMessage({ mlHeight: Math.ceil(document.querySelector('.plugin').getBoundingClientRect().height) }, '*');
    new ResizeObserver(report).observe(document.querySelector(".plugin"));
    report();
  }

  // ---------- saving settings ----------
  function save(patch) {
    Object.assign(settings, patch);
    chrome.storage.local.set(patch);
    render();
  }

  // ---------- the Mix knob ----------
  const MIN_ANGLE = -135, MAX_ANGLE = 135;
  const knob = $('knob');
  function polar(angleDeg, r) {
    const a = (angleDeg - 90) * Math.PI / 180;
    return [60 + r * Math.cos(a), 60 + r * Math.sin(a)];
  }
  // Printed 0-10 scale around the knob, and the ridged (knurled) edge of the black cap.
  const SVGNS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs) => { const el = document.createElementNS(SVGNS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); return el; };
  for (let i = 0; i <= 20; i++) {
    const angle = MIN_ANGLE + (MAX_ANGLE - MIN_ANGLE) * i / 20, major = i % 2 === 0;
    const [x1, y1] = polar(angle, 37), [x2, y2] = polar(angle, major ? 42 : 40);
    $('knobScale').appendChild(svgEl('line', { x1, y1, x2, y2, class: major ? '' : 'minor' }));
    if (major) {
      const [tx, ty] = polar(angle, 50);
      const t = svgEl('text', { x: tx, y: ty }); t.textContent = String(i / 2);
      $('knobScale').appendChild(t);
    }
  }
  $('knobRidges').appendChild(svgEl('circle', { cx: 60, cy: 60, r: 33.5 }));
  for (let i = 0; i < 40; i++) {
    const [x1, y1] = polar(i * 9, 29.5), [x2, y2] = polar(i * 9, 33.5);
    $('knobRidges').appendChild(svgEl('line', { x1, y1, x2, y2 }));
  }
  function drawKnob(mix) {
    const angle = MIN_ANGLE + (MAX_ANGLE - MIN_ANGLE) * (mix / 100);
    $('knobRot').setAttribute('transform', `rotate(${angle} 60 60)`);
    $('mixVal').textContent = Math.round(mix) + '%';
    knob.setAttribute('aria-valuenow', Math.round(mix));
  }
  function setMix(v) { save({ mix: Math.round(Math.min(100, Math.max(0, v))) }); }

  // Drag up/down like a Pro Tools knob. Hold Ctrl for fine control. Alt+click resets.
  let drag = null;
  knob.addEventListener('pointerdown', (e) => {
    if (e.altKey) { setMix(ML.DEFAULT_SETTINGS.mix); return; }
    drag = { y: e.clientY, start: settings.mix };
    knob.setPointerCapture(e.pointerId);
  });
  knob.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const speed = e.ctrlKey ? 0.1 : 0.5;
    setMix(drag.start + (drag.y - e.clientY) * speed);
  });
  const endDrag = () => { drag = null; };
  knob.addEventListener('pointerup', endDrag);
  knob.addEventListener('pointercancel', endDrag);
  knob.addEventListener('dblclick', () => setMix(ML.DEFAULT_SETTINGS.mix));
  knob.addEventListener('wheel', (e) => { e.preventDefault(); setMix(settings.mix + (e.deltaY < 0 ? 2 : -2)); }, { passive: false });
  knob.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 10 : 1;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { setMix(settings.mix + step); e.preventDefault(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { setMix(settings.mix - step); e.preventDefault(); }
    if (e.key === 'Home') setMix(0);
    if (e.key === 'End') setMix(100);
  });

  // ---------- buttons ----------
  document.querySelectorAll('.room').forEach((btn) => {
    btn.addEventListener('click', () => save({ preset: btn.dataset.preset }));
  });
  $('bypass').addEventListener('click', () => save({ enabled: !settings.enabled }));
  $('float').addEventListener('click', () => {
    if (tabId === null) return;
    chrome.tabs.sendMessage(tabId, { type: 'ml:panel', show: true }, (res) => {
      if (!chrome.runtime.lastError && res && res.ok) window.close();
    });
  });
  $('match').addEventListener('click', () => save({ match: !settings.match }));
  $('respect').addEventListener('click', () => save({ respect: !settings.respect }));
  $('carCheck').addEventListener('click', () => save({ carCheck: !settings.carCheck }));
  $('roadNoise').addEventListener('click', () => { if (settings.carCheck) save({ roadNoise: !settings.roadNoise }); });

  // ---------- EQ faders ----------
  const faders = {};
  ML.EQ_BANDS.forEach((b) => {
    const wrap = document.createElement('div');
    wrap.className = 'band';
    const freq = b.freq >= 1000 ? (b.freq / 1000) + ' kHz' : b.freq + ' Hz';
    wrap.innerHTML =
      `<span class="band-db" id="db-${b.key}">0.0</span>` +
      `<input type="range" min="${-ML.EQ_RANGE}" max="${ML.EQ_RANGE}" step="0.5" value="0" aria-label="${b.name} (${freq})">` +
      `<span class="band-name">${b.name}</span><span class="band-freq">${b.label} &middot; ${freq}</span>`;
    const input = wrap.querySelector('input');
    input.addEventListener('input', () => save({ [b.key]: Number(input.value) }));
    input.addEventListener('dblclick', () => save({ [b.key]: 0 }));
    faders[b.key] = input;
    $('eqBands').appendChild(wrap);
  });
  $('eqOn').addEventListener('click', () => save({ eqOn: !settings.eqOn }));
  $('eqReset').addEventListener('click', () => {
    const flat = {}; ML.EQ_BANDS.forEach((b) => { flat[b.key] = 0; }); save(flat);
  });

  // ---------- tabs ----------
  function showTab(which) {
    for (const [tab, sec] of [['tabEq', 'eq'], ['tabPunch', 'punch'], ['tabBass', 'bass'], ['tabAuto', 'auto']]) {
      $(tab).setAttribute('aria-selected', String(which === sec));
      document.querySelector('.' + sec).hidden = which !== sec;
    }
  }
  $('tabEq').addEventListener('click', () => showTab('eq'));
  $('tabPunch').addEventListener('click', () => showTab('punch'));
  $('tabBass').addEventListener('click', () => showTab('bass'));
  $('tabAuto').addEventListener('click', () => showTab('auto'));

  // ---------- Auto Match + Output ----------
  $('autoMatch').addEventListener('click', () => save({ autoMatch: !settings.autoMatch }));
  $('amOn').addEventListener('click', () => save({ autoMatch: !settings.autoMatch }));
  $('amAgain').addEventListener('click', () => {
    if (tabId !== null) chrome.tabs.sendMessage(tabId, { type: 'ml:relisten' }, () => void chrome.runtime.lastError);
  });
  document.querySelectorAll('.out').forEach((btn) => {
    btn.addEventListener('click', () => save({ output: btn.dataset.output }));
  });
  function renderAuto(r) {
    const sgn = (v) => (v > 0 ? '+' : '') + v.toFixed(1);
    if (!r || r.state === 'off') { $('amState').textContent = settings.autoMatch ? 'Waiting for music…' : 'Off. Click AUTO MATCH to turn it on.'; }
    else if (r.state === 'listening') $('amState').textContent = `Listening… ${Math.round(r.progress * 100)}%`;
    else $('amState').textContent = `Matched for ${r.output === 'car' ? 'CAR' : 'SPEAKER'}. Still listening, gently.`;
    const eq = r && r.state !== 'off' ? r.eq : { low: 0, mud: 0, presence: 0, air: 0 };
    for (const [k, id] of [['low', 'Low'], ['mud', 'Mud'], ['presence', 'Presence'], ['air', 'Air']]) {
      const v = eq[k] || 0;
      $('am' + id).textContent = sgn(v);
      const bar = $('amBar' + id);
      const h = Math.min(50, Math.abs(v) / 4 * 50);
      bar.style.height = h + '%';
      bar.style.top = v >= 0 ? (50 - h) + '%' : '50%';
      bar.className = v >= 0 ? 'up' : 'down';
    }
    const ready = r && r.state === 'matched';
    $('amTop').textContent = !ready || !r.cutoffHz ? '–' : r.limited ? `cut at ${(r.cutoffHz / 1000).toFixed(1)} kHz (old or low-quality upload)` : `full (${(r.cutoffHz / 1000).toFixed(1)} kHz)`;
    $('amDyn').textContent = !ready || r.plr === null ? '–' : r.ratio > 1.01 ? `very uneven (PLR ${r.plr.toFixed(1)} dB): gentle ${r.ratio.toFixed(1)}:1` : `fine (PLR ${r.plr.toFixed(1)} dB)`;
    $('amLevel').textContent = !ready ? '–' : r.levelDb > 0.05 ? `${sgn(r.levelDb)} dB (quiet song lifted)` : 'no change';
  }

  // ---------- Bass ("woofer without a woofer") ----------
  $('bassOn').addEventListener('click', () => save({ bassOn: !settings.bassOn }));
  $('bassSub').addEventListener('input', () => save({ bassSub: Number($('bassSub').value), bassOn: true }));
  $('bassSub').addEventListener('dblclick', () => save({ bassSub: ML.DEFAULT_SETTINGS.bassSub }));
  document.querySelectorAll('.size').forEach((btn) => {
    btn.addEventListener('click', () => save({ bassSize: btn.dataset.size }));
  });

  // ---------- Punch GR: vintage backlit needle meter ----------
  // The needle rests at 0 on the right and swings left as the compressor squeezes (0 to 20 dB).
  // The scale is spread like a classic VU meter: small amounts of GR get more room.
  let vuTarget = 0, vuNeedle = 0, vuLast = 0;
  const VU_MAX = 20, VU_A0 = -Math.PI * 0.79, VU_A1 = -Math.PI * 0.21;
  const vuPos = (gr) => 1 - Math.log10(1 + Math.min(VU_MAX, Math.max(0, gr))) / Math.log10(1 + VU_MAX); // 0 = left, 1 = right
  function drawVu(ts) {
    requestAnimationFrame(drawVu);
    const c = $('punchVu');
    if (!c || c.closest('section').hidden) { vuLast = 0; return; }
    const dt = vuLast ? Math.min(0.1, (ts - vuLast) / 1000) : 0.016; vuLast = ts;
    // Ballistics: grabs in about 0.1 s, lets go in about 0.35 s, like a real meter's needle.
    const tau = vuTarget > vuNeedle ? 0.1 : 0.35;
    vuNeedle += (vuTarget - vuNeedle) * (1 - Math.exp(-dt / tau));
    const g = c.getContext('2d'), W = c.width, H = c.height, s = W / 220;
    g.setTransform(s, 0, 0, s, 0, 0);
    const w = 220, h = H / s;
    // Backlit cream face
    const face = g.createRadialGradient(w / 2, h * 0.75, 6, w / 2, h * 0.55, w * 0.62);
    face.addColorStop(0, '#fff4d6'); face.addColorStop(0.6, '#f1dca8'); face.addColorStop(1, '#cfae6e');
    g.fillStyle = face; g.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h + 30, R = 112;
    const at = (gr) => VU_A0 + (VU_A1 - VU_A0) * vuPos(gr);
    // Scale arc: black, with a red zone for heavy squeezing (10 to 20 dB)
    g.lineWidth = 1.3; g.strokeStyle = '#1d150b';
    g.beginPath(); g.arc(cx, cy, R - 30, at(10), VU_A1); g.stroke();
    g.lineWidth = 4; g.strokeStyle = '#c3311d';
    g.beginPath(); g.arc(cx, cy, R - 28, VU_A0, at(10)); g.stroke();
    g.font = '600 10px "Segoe UI", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const v of [20, 15, 10, 7, 5, 3, 2, 1, 0]) {
      const a = at(v), red = v >= 10, major = [20, 10, 5, 3, 2, 1, 0].includes(v);
      g.strokeStyle = red ? '#c3311d' : '#1d150b'; g.lineWidth = major ? 1.5 : 1;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * (R - 30), cy + Math.sin(a) * (R - 30));
      g.lineTo(cx + Math.cos(a) * (R - (major ? 21 : 24)), cy + Math.sin(a) * (R - (major ? 21 : 24))); g.stroke();
      if (major) { g.fillStyle = red ? '#c3311d' : '#1d150b'; g.fillText(String(v), cx + Math.cos(a) * (R - 12), cy + Math.sin(a) * (R - 12)); }
    }
    for (let v = 0.5; v < 1; v += 0.5) { const a = at(v); g.lineWidth = 1; g.strokeStyle = '#1d150b'; g.beginPath(); g.moveTo(cx + Math.cos(a) * (R - 30), cy + Math.sin(a) * (R - 30)); g.lineTo(cx + Math.cos(a) * (R - 26), cy + Math.sin(a) * (R - 26)); g.stroke(); }
    // Printed words
    g.fillStyle = '#3a2c17'; g.font = 'italic 600 9px Georgia, "Times New Roman", serif'; g.fillText('Mastering Lounge', cx, h * 0.62);
    g.fillStyle = '#1d150b'; g.font = 'italic 700 13px Georgia, "Times New Roman", serif'; g.textAlign = 'right'; g.fillText('GR', w - 10, h - 11);
    g.font = '600 7px "Segoe UI", system-ui, sans-serif'; g.textAlign = 'left'; g.fillText('dB', 10, h - 10);
    // Needle (thin black) with a soft shadow on the face
    const a = at(vuNeedle), x2 = cx + Math.cos(a) * (R - 19), y2 = cy + Math.sin(a) * (R - 19);
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(60,40,10,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx + 3, cy); g.lineTo(x2 + 3, y2 + 2); g.stroke();
    g.strokeStyle = '#111'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(cx, cy); g.lineTo(x2, y2); g.stroke();
    // Glass shine on top
    const glass = g.createLinearGradient(0, 0, 0, h); glass.addColorStop(0, 'rgba(255,255,255,.28)'); glass.addColorStop(0.35, 'rgba(255,255,255,0)');
    g.fillStyle = glass; g.fillRect(0, 0, w, h);
    // Inner shadow at the edges of the window
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3);
  }
  requestAnimationFrame(drawVu);

  // ---------- BASS: vintage needle for the added overtone layer ----------
  // Rests on the left at -40 dB and swings right as BASS adds more. Same face as the Punch needle,
  // with green (gentle, up to -18 dB), amber (clearly heard, to -10 dB) and red (very loud) zones.
  let bvTarget = -40, bvNeedle = -40, bvLast = 0;
  const BV_MIN = -40;
  const bvPos = (db) => (Math.min(0, Math.max(BV_MIN, db)) - BV_MIN) / -BV_MIN; // 0 = left, 1 = right
  function drawBassVu(ts) {
    requestAnimationFrame(drawBassVu);
    const c = $('bassVu');
    if (!c || c.closest('section').hidden) { bvLast = 0; return; }
    const dt = bvLast ? Math.min(0.1, (ts - bvLast) / 1000) : 0.016; bvLast = ts;
    const tau = bvTarget > bvNeedle ? 0.15 : 0.5; // a little slower than Punch: bass notes are long
    bvNeedle += (bvTarget - bvNeedle) * (1 - Math.exp(-dt / tau));
    const g = c.getContext('2d'), W = c.width, H = c.height, s = W / 220;
    g.setTransform(s, 0, 0, s, 0, 0);
    const w = 220, h = H / s;
    const face = g.createRadialGradient(w / 2, h * 0.75, 6, w / 2, h * 0.55, w * 0.62);
    face.addColorStop(0, '#fff4d6'); face.addColorStop(0.6, '#f1dca8'); face.addColorStop(1, '#cfae6e');
    g.fillStyle = face; g.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h + 30, R = 112;
    const at = (db) => VU_A0 + (VU_A1 - VU_A0) * bvPos(db);
    // Zones: thin black line for the whole scale, colour bands under it
    g.lineWidth = 1.3; g.strokeStyle = '#1d150b';
    g.beginPath(); g.arc(cx, cy, R - 30, VU_A0, VU_A1); g.stroke();
    for (const [from, to, col] of [[-40, -18, '#2f8a57'], [-18, -10, '#c98a12'], [-10, 0, '#c3311d']]) {
      g.lineWidth = 4; g.strokeStyle = col; g.beginPath(); g.arc(cx, cy, R - 27, at(from), at(to)); g.stroke();
    }
    g.font = '600 10px "Segoe UI", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const v of [-40, -35, -30, -25, -20, -15, -10, -5, 0]) {
      const a = at(v), major = v % 10 === 0, col = v > -10 ? '#c3311d' : v > -18 ? '#a86f0a' : '#1d150b';
      g.strokeStyle = v >= -10 ? '#c3311d' : '#1d150b'; g.lineWidth = major ? 1.5 : 1;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * (R - 30), cy + Math.sin(a) * (R - 30));
      g.lineTo(cx + Math.cos(a) * (R - (major ? 21 : 25)), cy + Math.sin(a) * (R - (major ? 21 : 25))); g.stroke();
      if (major) { g.fillStyle = v >= -10 ? '#c3311d' : col; g.fillText(String(-v), cx + Math.cos(a) * (R - 12), cy + Math.sin(a) * (R - 12)); }
    }
    g.fillStyle = '#3a2c17'; g.font = 'italic 600 9px Georgia, "Times New Roman", serif'; g.fillText('Mastering Lounge', cx, h * 0.62);
    g.fillStyle = '#1d150b'; g.font = 'italic 700 12px Georgia, "Times New Roman", serif'; g.textAlign = 'right'; g.fillText('BASS', w - 10, h - 11);
    g.font = '600 7px "Segoe UI", system-ui, sans-serif'; g.textAlign = 'left'; g.fillText('-dB', 10, h - 10);
    const a = at(bvNeedle), x2 = cx + Math.cos(a) * (R - 19), y2 = cy + Math.sin(a) * (R - 19);
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(60,40,10,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx + 3, cy); g.lineTo(x2 + 3, y2 + 2); g.stroke();
    g.strokeStyle = '#111'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(cx, cy); g.lineTo(x2, y2); g.stroke();
    const glass = g.createLinearGradient(0, 0, 0, h); glass.addColorStop(0, 'rgba(255,255,255,.28)'); glass.addColorStop(0.35, 'rgba(255,255,255,0)');
    g.fillStyle = glass; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3);
  }
  requestAnimationFrame(drawBassVu);

  // ---------- Smart hints: is a meter in the red too often? ----------
  // Looks at the last 10 seconds (200 readings, one every 50 ms). If the GR needle sat in the red
  // (10 dB or more) for over half of that time, or the Pro Limiter had to pull the output down by
  // 3 dB or more for over a third of it (the OUT meter is held at the ceiling then), a small dot appears and the hover text says what to change.
  const RED_WINDOW = 200;
  const redHist = { gr: [], out: [] };
  const HINT_NORMAL = {};
  function redShare(list, on) { list.push(on ? 1 : 0); if (list.length > RED_WINDOW) list.shift(); return list.reduce((a, b) => a + b, 0) / RED_WINDOW; }
  function setHint(el, dot, warn, text) {
    if (!el) return;
    if (!(el.id in HINT_NORMAL)) HINT_NORMAL[el.id] = el.title;
    el.title = warn ? text + '\n\n' + HINT_NORMAL[el.id] : HINT_NORMAL[el.id];
    if (dot) dot.hidden = !warn;
  }
  function watchRed(grRed, outRed, s) {
    const g = redShare(redHist.gr, grRed), o = redShare(redHist.out, outRed);
    const secs = (x) => Math.round(x * 10);
    const grWarn = g > 0.5;
    const grText = `\u26A0 Squeezing hard most of the time: the GR needle was in the red for ${secs(g)} of the last 10 seconds.\n` +
      `Try one of these, then listen with COMP IN on and off:\n` +
      `\u2022 Raise Threshold (now ${Math.round(s.compThreshold)} dB, try ${Math.min(0, Math.round(s.compThreshold) + 6)} dB): it squeezes less often.\n` +
      `\u2022 Lower Ratio (now ${Number(s.compRatio).toFixed(1)}:1, try ${Math.max(1.5, s.compRatio - 1.5).toFixed(1)}:1): a softer squeeze.\n` +
      `\u2022 Lower Punch (now ${Math.round(s.punch)}%): less of the squeezed copy.\n` +
      `A quick red flash on big hits is fine. Staying red can sound flat and pumpy.`;
    setHint($('punchGrBox'), $('grWarn'), grWarn, grText);
    setHint($('punchBarBox'), null, grWarn, grText); // one dot (on the needle) is enough
    const outWarn = o > 0.35;
    const outText = `\u26A0 Hitting the ceiling a lot: the Pro Limiter pulled the output down 3 dB or more for ${secs(o)} of the last 10 seconds.\n` +
      `Nothing clips (the Pro Limiter catches it), but it can sound flatter. Try one of these:\n` +
      `\u2022 Lower Makeup on the PUNCH tab (now ${Number(s.compMakeup).toFixed(1)} dB)\n` +
      `\u2022 Lower Punch (now ${Math.round(s.punch)}%) or BASS Sub${s.bassOn ? ' (now ' + Math.round(s.bassSub) + '%)' : ''}\n` +
      `\u2022 Turn down an EQ boost${s.match ? '' : ', or turn Loudness Match back on'}`;
    setHint($('outBox'), $('outWarn'), outWarn, outText);
  }
  function clearRed() { for (const k of Object.keys(redHist)) redHist[k].length = 0; }

  // ---------- BASS tab: overtone meter, the song's own bass, and a hint when BASS is too much ----------
  // ADDED meter: the overtone layer BASS adds, compared with the song (-40..0 dB).
  // Green up to -18 dB, amber to -10 dB, red above (can sound buzzy or like cracking).
  redHist.bassLoud = []; redHist.bassFull = [];
  function watchBass(m, s) {
    const layer = m && s.bassOn && typeof m.bassLayerDb === 'number' ? m.bassLayerDb : null;
    const fill = $('mBassLayer');
    if (layer === null) {
      fill.style.width = '0%'; fill.className = 'bm-fill';
      $('rBassLayer').textContent = s.bassOn ? '\u2013' : 'off';
    } else {
      fill.style.width = Math.max(0, Math.min(100, (layer + 40) / 40 * 100)) + '%';
      fill.className = 'bm-fill' + (layer > -10 ? ' red' : layer > -18 ? ' amber' : '');
      $('rBassLayer').textContent = Math.round(layer) + ' dB';
    }
    bvTarget = layer === null ? BV_MIN : layer;
    $('rBassVu').textContent = layer === null ? (s.bassOn ? '\u2013' : 'off') : Math.round(layer) + ' dB';
    const f = m && typeof m.bassFull === 'number' ? m.bassFull : null;
    const own = $('rBassOwn');
    own.textContent = f === null ? 'listening\u2026' : (f > 1 ? 'Full' : f < -3 ? 'Thin' : 'Normal');
    own.className = f !== null && f > 1 ? 'full' : '';

    const loud = redShare(redHist.bassLoud, layer !== null && layer > -10);
    const full = redShare(redHist.bassFull, layer !== null && layer > -18 && f !== null && f > 1);
    const warn = loud > 0.5 || full > 0.5;
    const secs = (x) => Math.round(x * 10);
    const sub = Math.round(Number(s.bassSub) || 0);
    const text = (loud > 0.5
      ? `\u26A0 The BASS layer is very loud (red) for ${secs(loud)} of the last 10 seconds. It can sound buzzy or like cracking, and the Pro Limiter has to work harder.\n`
      : `\u26A0 This song already has full bass, and BASS is adding a clearly heard layer on top (${secs(full)} of the last 10 seconds). On a well-mastered song this can sound like a second, buzzy bass.\n`) +
      `Try one of these:\n` +
      `\u2022 Lower Sub (now ${sub}%, try ${Math.max(10, sub - 20)}%) until ADDED is green\n` +
      `\u2022 If your speakers have real bass, pick a bigger Speakers size (fewer overtones)\n` +
      `\u2022 Turn BASS IN off for this song` +
      (s.preset === 'car' ? `\n\u2022 The Car room adds bass overtones too: try Studio, or lower Mix` : '');
    setHint($('bassMeter'), $('bassWarn'), warn, text);
    setHint($('tabBass'), $('bassTabWarn'), warn, text);
  }

  // The fast GR bar above the needle: it jumps with every hit, and a white line holds the biggest
  // squeeze for 1 second, then slides back.
  let pbPeak = 0, pbPeakT = 0;
  function punchBar(gr) {
    const now = performance.now();
    if (gr >= pbPeak) { pbPeak = gr; pbPeakT = now; }
    else if (now - pbPeakT > 1000) pbPeak = Math.max(gr, pbPeak - 0.4);
    const pct = (v) => Math.min(100, (v / VU_MAX) * 100);
    $('mPunchGr').style.width = pct(gr) + '%';
    const p = $('pPunchGr');
    p.style.right = 'calc(' + pct(pbPeak) + '% - 2px)';
    p.style.opacity = pbPeak > 0.2 ? '1' : '0';
  }

  // ---------- Punch compressor ----------
  $('punch').addEventListener('input', () => save({ punch: Number($('punch').value) }));
  $('punch').addEventListener('dblclick', () => save({ punch: ML.DEFAULT_SETTINGS.punch }));
  $('punchOn').addEventListener('click', () => save({ punchOn: !settings.punchOn }));
  const compInputs = {};
  // Hover help: a simple line first, then the engineer's detail.
  const COMP_TIPS = {
    compThreshold: 'Threshold: the line the sound must cross before squeezing starts. Lower = squeezes more often.\nDetail: peak detection, hard knee. Lower it until the GR bar shows about 6 to 15 dB on drum hits. Start: -24 dB.',
    compRatio: 'Ratio: how hard it squeezes once over the line. 2:1 = a gentle hug, 10:1 = a strong squeeze.\nDetail: at 4:1, 8 dB over becomes 2 dB over (6 dB GR). For parallel use 4:1 to 10:1. Start: 4:1.',
    compAttack: 'Attack (ms = milliseconds): how fast it grabs a hit. More ms = slower grab, so the drum\'s "click" gets through (more snap). Fewer ms = faster grab, which flattens the hit (smoother).\nDetail: 10 to 30 ms keeps kick and snare transients, then squeezes the tail. Under 5 ms sounds thicker and smoother. Start: 25 ms.',
    compRelease: 'Release (ms = milliseconds): how long it keeps squeezing after a hit. More ms = holds on longer (smooth, but too long never lets go). Fewer ms = lets go sooner (bouncy, but too short can wobble the bass).\nDetail: let GR fall back just before the next hit (100 to 250 ms at 120 BPM). Too fast can distort bass; too slow never lets go. Start: 150 ms.',
    compMakeup: 'Makeup (dB): a volume knob for the squeezed copy only. +dB = louder, -dB = quieter, 0 = no change. +6 dB is about twice the signal. Tip: set it near the number the GR needle usually shows.\nDetail: gain on the parallel path, works together with Punch. Loudness Match keeps A/B fair and the Pro Limiter catches overs. Start: 0 dB.'
  };
  Object.keys(ML.COMP_RANGES).forEach((key) => {
    const r = ML.COMP_RANGES[key];
    const label = document.createElement('span'); label.textContent = r.label;
    label.title = COMP_TIPS[key] || '';
    const input = document.createElement('input');
    Object.assign(input, { type: 'range', min: r.min, max: r.max, step: r.step });
    input.setAttribute('aria-label', r.label);
    input.title = COMP_TIPS[key] || '';
    const val = document.createElement('b'); val.id = 'cv-' + key;
    input.addEventListener('input', () => save({ [key]: Number(input.value) }));
    input.addEventListener('dblclick', () => save({ [key]: ML.DEFAULT_SETTINGS[key] }));
    compInputs[key] = input;
    $('compControls').append(label, input, val);
  });
  $('compReset').addEventListener('click', () => {
    const d = { punch: ML.DEFAULT_SETTINGS.punch };
    Object.keys(ML.COMP_RANGES).forEach((k) => { d[k] = ML.DEFAULT_SETTINGS[k]; });
    save(d);
  });
  function fmtComp(key, v) {
    const r = ML.COMP_RANGES[key];
    if (r.unit === ':1') return v.toFixed(1) + ':1';
    if (r.unit === 'dB') return (v > 0 ? '+' : '') + v.toFixed(1) + ' dB';
    return Math.round(v) + ' ms';
  }

  // The blue EQ curve: ask Web Audio how these 4 filters respond, without playing anything.
  const curveCtx = new OfflineAudioContext(1, 1, 48000);
  const curveFilters = ML.EQ_BANDS.map((b) => {
    const f = curveCtx.createBiquadFilter();
    f.type = b.type; f.frequency.value = b.freq; f.Q.value = b.q;
    return f;
  });
  const CURVE_POINTS = 140;
  const curveFreqs = new Float32Array(CURVE_POINTS);
  for (let i = 0; i < CURVE_POINTS; i++) curveFreqs[i] = Math.exp(Math.log(30) + (Math.log(16000) - Math.log(30)) * i / (CURVE_POINTS - 1));
  function eqCurveDb() {
    const total = new Float32Array(CURVE_POINTS);
    const mag = new Float32Array(CURVE_POINTS), ph = new Float32Array(CURVE_POINTS);
    curveFilters.forEach((f, i) => {
      const db = settings.eqOn ? Number(settings[ML.EQ_BANDS[i].key]) || 0 : 0;
      f.gain.value = db; f.Q.value = ML.effects.userEq.bellQ(ML.EQ_BANDS[i], db);
      f.getFrequencyResponse(curveFreqs, mag, ph);
      for (let k = 0; k < CURVE_POINTS; k++) total[k] += 20 * Math.log10(mag[k]);
    });
    return total;
  }

  function render() {
    if (typeof renderPresets === 'function' && UP_READY) renderPresets();
    document.querySelectorAll('.room').forEach((btn) => {
      btn.setAttribute('aria-checked', String(btn.dataset.preset === settings.preset));
    });
    $('blurb').textContent = (ML.PRESETS[settings.preset] || ML.PRESETS.studio).blurb;
    $('bypass').setAttribute('aria-pressed', String(!settings.enabled));
    $('match').setAttribute('aria-pressed', String(!!settings.match));
    $('respect').setAttribute('aria-pressed', String(!!settings.respect));
    $('carCheck').setAttribute('aria-pressed', String(!!settings.carCheck));
    $('roadNoise').setAttribute('aria-pressed', String(!!(settings.carCheck && settings.roadNoise)));
    $('roadNoise').disabled = !settings.carCheck;
    $('eqOn').setAttribute('aria-pressed', String(!!settings.eqOn));
    document.querySelector('.eq').classList.toggle('off', !settings.eqOn);
    document.querySelector('.plugin').classList.toggle('bypassed', !settings.enabled);
    ML.EQ_BANDS.forEach((b) => {
      const v = Number(settings[b.key]) || 0;
      if (document.activeElement !== faders[b.key]) faders[b.key].value = v;
      $('db-' + b.key).textContent = (v > 0 ? '+' : '') + v.toFixed(1);
    });
    $('punchOn').setAttribute('aria-pressed', String(!!settings.punchOn));
    document.querySelector('.punch').classList.toggle('off', !settings.punchOn);
    if (document.activeElement !== $('punch')) $('punch').value = settings.punch;
    $('punchVal').textContent = Math.round(settings.punch) + '%';
    Object.keys(compInputs).forEach((k) => {
      if (document.activeElement !== compInputs[k]) compInputs[k].value = settings[k];
      $('cv-' + k).textContent = fmtComp(k, Number(settings[k]));
    });
    $('autoMatch').setAttribute('aria-pressed', String(!!settings.autoMatch));
    $('amOn').setAttribute('aria-pressed', String(!!settings.autoMatch));
    document.querySelectorAll('.out').forEach((btn) => btn.setAttribute('aria-checked', String(btn.dataset.output === settings.output)));
    document.querySelector('.auto').classList.toggle('off', !settings.autoMatch);
    $('bassOn').setAttribute('aria-pressed', String(!!settings.bassOn));
    document.querySelector('.bass').classList.toggle('off', !settings.bassOn);
    if (document.activeElement !== $('bassSub')) $('bassSub').value = settings.bassSub;
    $('bassSubVal').textContent = Math.round(settings.bassSub) + '%';
    const sizes = ML.BASS_SIZES || {};
    document.querySelectorAll('.size').forEach((btn) => btn.setAttribute('aria-checked', String(btn.dataset.size === settings.bassSize)));
    const sz = sizes[settings.bassSize];
    $('sizeHint').textContent = sz ? `${sz.label} (${sz.hint}): overtones start at ${sz.cutoff} Hz.` : '';
    drawKnob(settings.mix);
    drawSpectrum();
  }

  // ---------- analyzer ----------
  const canvas = $('spectrum');
  const g = canvas.getContext('2d');
  let lastSpectrum = null;
  const DB_TOP = -20, DB_BOTTOM = -100;
  function drawSpectrum() {
    const W = canvas.width, H = canvas.height;
    g.clearRect(0, 0, W, H);
    // grid: frequency lines
    g.strokeStyle = '#262320'; g.lineWidth = 1;
    g.fillStyle = '#5d564c'; g.font = '18px Segoe UI, sans-serif';
    const fx = (f) => (Math.log(f) - Math.log(30)) / (Math.log(16000) - Math.log(30)) * W;
    [[100, '100'], [1000, '1k'], [10000, '10k']].forEach(([f, t]) => {
      g.beginPath(); g.moveTo(fx(f), 0); g.lineTo(fx(f), H); g.stroke();
      g.fillText(t, fx(f) + 4, H - 6);
    });
    g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();

    if (lastSpectrum) {
      const n = lastSpectrum.before.length;
      const y = (db) => H - (Math.max(DB_BOTTOM, Math.min(DB_TOP, db)) - DB_BOTTOM) / (DB_TOP - DB_BOTTOM) * H;
      const x = (i) => (i + 0.5) / n * W;
      // After: teal filled area (what you hear), the same colour as the IN/OUT meters
      if (settings.enabled) {
        g.beginPath(); g.moveTo(0, H);
        lastSpectrum.after.forEach((db, i) => g.lineTo(x(i), y(db)));
        g.lineTo(W, H); g.closePath();
        const grad = g.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, 'rgba(70,195,174,0.85)'); grad.addColorStop(1, 'rgba(47,156,140,0.12)');
        g.fillStyle = grad; g.fill();
      }
      // Before: grey line (the original)
      g.beginPath();
      lastSpectrum.before.forEach((db, i) => (i ? g.lineTo(x(i), y(db)) : g.moveTo(x(i), y(db))));
      g.strokeStyle = '#a8a39b'; g.lineWidth = 2.5; g.stroke();
    }

    // Your EQ: blue curve, centre line = 0 dB, top/bottom = +/- 15 dB
    const curve = eqCurveDb();
    g.beginPath();
    for (let k = 0; k < CURVE_POINTS; k++) {
      const yy = H / 2 - (curve[k] / 15) * (H / 2);
      const xx = fx(curveFreqs[k]);
      k ? g.lineTo(xx, yy) : g.moveTo(xx, yy);
    }
    g.strokeStyle = settings.eqOn ? '#6aa6e8' : '#3b4c60'; g.lineWidth = 3; g.stroke();
  }

  // ---------- meters ----------
  const shown = { inn: 0, out: 0 };
  function dbToPct(db) {
    if (db === null || db === undefined) return 0;
    return Math.max(0, Math.min(100, ((db + 60) / 60) * 100));
  }
  function fmtDb(v, unit) {
    if (v === null || v === undefined) return '–';
    return (v > 0 ? '+' : '') + v.toFixed(1) + (unit ? ' ' + unit : '');
  }
  // The printed dB scale next to the bars: 0 to -60, a tick every 5 dB, a number every 10 dB.
  for (let d = 0; d >= -60; d -= 5) {
    const y = (-d / 60 * 100) + '%';
    const tick = document.createElement('i');
    tick.className = d % 10 === 0 ? 'major' : 'minor'; tick.style.top = y;
    $('mScale').appendChild(tick);
    if (d % 10 === 0) { const n = document.createElement('span'); n.textContent = String(d); n.style.top = y; $('mScale').appendChild(n); }
  }
  const peakHold = {};
  function meter(fillId, valId, key, db) {
    const pct = dbToPct(db);
    // Fast up, slow down - like a real peak meter.
    shown[key] = pct > shown[key] ? pct : shown[key] * 0.85 + pct * 0.15;
    $(fillId).style.height = shown[key] + '%';
    $(valId).textContent = db === null || db === undefined || db < -60 ? '-inf' : db.toFixed(1);
    // Peak hold line: stays at the highest point for 1.5 s, then falls slowly.
    const ph = peakHold[key] || (peakHold[key] = { pct: 0, until: 0 });
    const now = performance.now();
    if (pct >= ph.pct) { ph.pct = pct; ph.until = now + 1500; }
    else if (now > ph.until) ph.pct = Math.max(pct, ph.pct - 1.5);
    const peakEl = $(fillId === 'mIn' ? 'pIn' : 'pOut');
    peakEl.style.bottom = 'calc(' + ph.pct + '% - 1px)';
    peakEl.style.opacity = ph.pct > 0.5 ? '1' : '0';
  }
  function setStatus(text, cls) {
    const el = $('status');
    el.textContent = text;
    el.className = 'status' + (cls ? ' ' + cls : '');
  }
  function setLed(state, text) {
    $('led').className = 'led' + (state ? ' ' + state : '');
    $('ledText').textContent = text;
    document.querySelector('.led-wrap').classList.toggle('on', state === 'on');
  }
  function banner(text, showReload) {
    $('banner').hidden = !text;
    $('bannerText').textContent = text || '';
    $('bannerBtn').hidden = !showReload;
  }
  $('bannerBtn').addEventListener('click', () => {
    if (tabId !== null) chrome.tabs.reload(tabId);
    banner('Reloading YouTube… press play, then open the Lounge again.', false);
  });

  let tabId = null;
  let tabIsYouTube = false; // we can only see the address of YouTube tabs, which is all we need
  let busy = false;
  function poll() {
    if (tabId === null || busy) return;
    busy = true;
    chrome.tabs.sendMessage(tabId, { type: 'ml:status', spectrum: true }, (res) => {
      busy = false;
      if (chrome.runtime.lastError || !res) {
        setLed('', 'NO SIGNAL');
        if (tabIsYouTube) banner('The Lounge is not connected to this YouTube tab yet. Click the button to reload it.', true);
        else banner('Open a YouTube video in this tab, then click the bow tie again.', false);
        setStatus('Not connected to this tab.', 'warn');
        return;
      }
      if (res.needsReload) {
        setLed('', 'NO SIGNAL');
        banner('The Lounge was just updated. Reload this YouTube tab once to use the new version.', true);
        setStatus('Needs one reload of the YouTube tab.', 'warn');
        return;
      }
      $('engine').hidden = !res.phone;
      const m = res.meters;
      if (m && !settings.enabled) {
        // Bypassed: the plug-in is out of the signal path, so its meters stop.
        shown.inn = 0; shown.out = 0;
        meter('mIn', 'vIn', 'inn', null);
        meter('mOut', 'vOut', 'out', null);
        $('mGr').style.width = '0%'; $('rGr').textContent = '0.0 dB';
        vuTarget = 0; $('rPunchGr').textContent = '0.0 dB'; punchBar(0);
        clearRed(); watchRed(false, false, settings); watchBass(null, settings);
        $('effMix').textContent = '';
      } else if (m) {
        meter('mIn', 'vIn', 'inn', m.inPeakDb);
        meter('mOut', 'vOut', 'out', m.outPeakDb);
        $('rLufs').textContent = fmtDb(m.lufsIn, 'LUFS');
        $('rPlr').textContent = m.plr === null ? '–' : m.plr.toFixed(1) + ' dB';
        $('rBack').textContent = settings.respect ? '-' + m.backoff + '%' : 'off';
        $('rMatch').textContent = settings.match ? fmtDb(m.matchDb, 'dB') : 'off';
        const gr = Math.min(0, m.limiterGr || 0);
        $('rGr').textContent = gr.toFixed(1) + ' dB';
        $('mGr').style.width = Math.min(100, (-gr / 12) * 100) + '%';
        renderAuto(m.autoMatch);
        const bm = $('bassMode');
        if (bm && m.bassMode && bm.dataset.mode !== m.bassMode) {
          bm.dataset.mode = m.bassMode;
          bm.textContent = m.bassMode === 'pro' ? 'PRO' : m.bassMode === 'basic' ? 'BASIC' : '...';
          bm.title = m.bassMode === 'pro' ? 'Pro bass engine: level-following overtones 2x to 5x' : 'Basic bass engine (this page did not allow the pro one)';
        }
        // Which limiter is running: PRO (true-peak, -1 dBTP) or BASIC (fallback if this page blocks it)
        const lm = $('limMode');
        if (lm && m.limiterMode && lm.dataset.mode !== m.limiterMode) {
          lm.dataset.mode = m.limiterMode;
          lm.textContent = m.limiterMode === 'pro' ? 'PRO' : m.limiterMode === 'basic' ? 'BASIC' : '...';
          lm.title = m.limiterMode === 'pro'
            ? 'Pro Limiter: true-peak, look-ahead, ceiling -1 dBTP'
            : m.limiterMode === 'basic' ? 'Basic limiter (this page did not allow the Pro Limiter)' : 'Loading the Pro Limiter';
        }
        const pgr = Math.min(0, m.punchGr || 0);
        $('rPunchGr').textContent = pgr.toFixed(1) + ' dB';
        vuTarget = settings.punchOn ? -pgr : 0;
        punchBar(settings.punchOn ? -pgr : 0);
        watchRed(settings.punchOn && vuNeedle >= 10, gr <= -3, settings);
        watchBass(m, settings);
        $('effMix').textContent = settings.respect && m.backoff > 0 ? 'actual mix ' + m.effectiveMix + '%' : '';
      } else {
        meter('mIn', 'vIn', 'inn', null);
        meter('mOut', 'vOut', 'out', null);
      }
      if (res.spectrum) lastSpectrum = res.spectrum;
      drawSpectrum();

      const connected = res.attached && res.audioState === 'running';
      const signal = connected && m && m.signal;
      if (!res.hasVideo) {
        setLed('', 'NO SIGNAL'); banner('', false);
        setStatus('Waiting for a video on this page…', 'warn');
      } else if (!connected) {
        setLed('wait', 'WAITING');
        banner('Click once on the YouTube video (anywhere on the picture) to switch the Lounge on.', false);
        setStatus('Waiting for one click on the YouTube page.', 'warn');
      } else if (!signal) {
        setLed('wait', 'NO SOUND'); banner('', false);
        setStatus(res.playing ? 'Connected. The video is very quiet or muted.' : 'Connected. Press play on the video.', 'warn');
      } else if (!settings.enabled) {
        setLed('', 'BYPASSED'); banner('', false);
        setStatus('Bypassed: you are hearing the original sound' + (settings.carCheck ? ', through the car speakers.' : '.'), '');
      } else {
        setLed('on', 'IN THE LOUNGE'); banner('', false);
        setStatus('Working: you are hearing the ' + (ML.PRESETS[settings.preset] || ML.PRESETS.studio).label + ' room' +
          (settings.carCheck && !(m && m.light) ? ' through the car speakers' : '') +
          (m && m.light ? ' (LIGHT engine for phones: no reverb or Auto Match)' : '') + '. Press Bypass to compare.', 'ok');
      }
    });
  }

  // ---------- your presets (save the setup you liked) ----------
  UP_READY = true;
  const UP = ML.core.userPresets;
  let upList = [];        // [{name, settings}]
  let upCurrent = '';     // name of the preset that was loaded or saved last
  let dialogMode = null;  // 'save' or 'rename'

  function upFind(name) { return upList.find((p) => p.name === name); }
  function renderPresets() {
    const sel = $('upSelect');
    const cur = upFind(upCurrent);
    const changed = cur && !UP.same(settings, cur.settings);
    sel.textContent = '';
    const first = document.createElement('option');
    first.value = ''; first.textContent = upList.length ? '— Your presets —' : '— No presets yet —';
    sel.appendChild(first);
    for (const p of upList) {
      const o = document.createElement('option');
      o.value = p.name; o.textContent = p.name + (p.name === upCurrent && changed ? '  (changed)' : '');
      sel.appendChild(o);
    }
    sel.value = cur ? upCurrent : '';
    sel.title = cur ? (changed ? `"${upCurrent}" — you changed something since loading it. Press SAVE to keep the changes.` : `"${upCurrent}" is loaded.`) : 'Your saved setups: pick one to load it';
    $('upRename').disabled = $('upDelete').disabled = !cur;
    $('upExport').disabled = !upList.length;
  }
  async function refreshPresets() {
    upList = await UP.list();
    renderPresets();
  }
  function setCurrent(name) {
    upCurrent = name || '';
    chrome.storage.local.set({ upCurrent });
    renderPresets();
  }
  function closePops() {
    $('upMenu').hidden = true; $('upDialog').hidden = true; dialogMode = null;
    $('upMenuBtn').setAttribute('aria-expanded', 'false');
  }
  function openDialog(mode) {
    closePops();
    dialogMode = mode;
    $('upDialogLabel').textContent = mode === 'rename' ? `Rename "${upCurrent}" to` : 'Save this setup as';
    $('upName').value = upCurrent || '';
    $('upDialog').hidden = false;
    updateDialog();
    $('upName').focus(); $('upName').select();
  }
  function updateDialog() {
    const n = UP.cleanName($('upName').value);
    const exists = !!upFind(n) && !(dialogMode === 'rename' && n === upCurrent);
    $('upOk').textContent = dialogMode === 'rename' ? 'RENAME' : exists ? 'REPLACE' : 'SAVE';
    $('upDialogNote').textContent = !n ? '' : exists ? `"${n}" already exists and will be replaced.` : '';
    $('upOk').disabled = !n;
  }

  // Load: pick a preset from the list. Bypass stays as it is.
  $('upSelect').addEventListener('change', () => {
    const p = upFind($('upSelect').value);
    if (!p) { setCurrent(''); return; }
    save(Object.assign({}, UP.sanitize(p.settings)));
    setCurrent(p.name);
  });
  $('upSave').addEventListener('click', () => ($('upDialog').hidden ? openDialog('save') : closePops()));
  $('upMenuBtn').addEventListener('click', () => {
    const open = $('upMenu').hidden;
    closePops();
    $('upMenu').hidden = !open;
    $('upMenuBtn').setAttribute('aria-expanded', String(open));
  });
  $('upName').addEventListener('input', updateDialog);
  $('upCancel').addEventListener('click', closePops);
  $('upDialog').addEventListener('submit', async (e) => {
    e.preventDefault();
    const n = UP.cleanName($('upName').value);
    if (!n) return;
    try {
      if (dialogMode === 'rename') {
        if (upFind(n) && n !== upCurrent) await UP.remove(n);
        await UP.rename(upCurrent, n);
      } else await UP.write(n, settings);
      closePops();
      await refreshPresets();
      setCurrent(n);
      setStatus(dialogMode === 'rename' ? `Renamed to "${n}".` : `Saved "${n}". Pick it from the list any time to get this sound back.`, 'ok');
    } catch (err) { $('upDialogNote').textContent = err.message; }
  });
  $('upRename').addEventListener('click', () => openDialog('rename'));
  $('upDelete').addEventListener('click', async () => {
    const name = upCurrent; closePops();
    if (!upFind(name)) return;
    // Two-step delete without a browser pop-up: the menu item asks once more.
    const btn = $('upDelete');
    if (btn.dataset.armed !== name) {
      btn.dataset.armed = name; btn.textContent = `Click again to delete "${name}"`;
      $('upMenu').hidden = false; $('upMenuBtn').setAttribute('aria-expanded', 'true');
      return;
    }
    delete btn.dataset.armed; btn.textContent = 'Delete this preset';
    await UP.remove(name);
    await refreshPresets();
    setCurrent('');
    setStatus(`Deleted "${name}". Your current sound did not change.`, 'ok');
  });
  $('upExport').addEventListener('click', () => {
    closePops();
    const blob = new Blob([UP.toExport(upList)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'mastering-lounge-presets.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    setStatus(`Exported ${upList.length} preset${upList.length === 1 ? '' : 's'} to mastering-lounge-presets.json (in your Downloads).`, 'ok');
  });
  $('upImport').addEventListener('click', () => { closePops(); $('upFile').value = ''; $('upFile').click(); });
  $('upFile').addEventListener('change', async () => {
    const f = $('upFile').files && $('upFile').files[0];
    if (!f) return;
    try {
      const list = UP.fromImport(await f.text());
      for (const p of list) await UP.write(p.name, p.settings);
      await refreshPresets();
      setStatus(`Imported ${list.length} preset${list.length === 1 ? '' : 's'}. Pick one from the list to load it.`, 'ok');
    } catch (err) { setStatus(err.message, 'warn'); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePops(); });
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.presetbar')) { closePops(); const b = $('upDelete'); delete b.dataset.armed; b.textContent = 'Delete this preset'; }
  });

  chrome.storage.local.get(null, (stored) => {
    const m = ML.migrateSettings(stored);
    settings = m.settings;
    if (m.changed) chrome.storage.local.set(settings);
    upCurrent = typeof stored.upCurrent === 'string' ? stored.upCurrent : '';
    render();
    refreshPresets();
  });
  const YT_RE = /^https:\/\/(www|music|m)\.youtube\.com\//;
  const YT_URLS = ['https://www.youtube.com/*', 'https://music.youtube.com/*', 'https://m.youtube.com/*'];
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const start = () => { poll(); setInterval(poll, 50); };
    const t = tabs && tabs[0];
    tabId = t ? t.id : null;
    tabIsYouTube = !!(t && YT_RE.test(t.url || ''));
    // Firefox on Android opens this window as its own tab, so the "active tab" is this window itself.
    // Then use the YouTube tab that was used most recently.
    if (!tabIsYouTube && !IN_PANEL && t && /^(moz|chrome)-extension:/.test(t.url || '')) {
      chrome.tabs.query({ url: YT_URLS }, (yt) => {
        if (yt && yt.length) {
          yt.sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0));
          tabId = yt[0].id; tabIsYouTube = true;
        }
        start();
      });
      return;
    }
    start();
  });

  // ---------- phone engine (LIGHT / FULL) ----------
  let phoneEngine = 'light';
  chrome.storage.local.get('phoneEngine', (r) => {
    phoneEngine = r && r.phoneEngine === 'full' ? 'full' : 'light';
    $('engine').textContent = phoneEngine === 'full' ? 'FULL' : 'LIGHT';
  });
  $('engine').addEventListener('click', () => {
    phoneEngine = phoneEngine === 'full' ? 'light' : 'full';
    chrome.storage.local.set({ phoneEngine });
    $('engine').textContent = phoneEngine === 'full' ? 'FULL' : 'LIGHT';
    if (tabId !== null) chrome.tabs.reload(tabId);
    banner('Switching to the ' + phoneEngine.toUpperCase() + ' engine: YouTube reloads. Press play again.', false);
  });

  // ---------- Firefox: the user must allow the Lounge on YouTube ----------
  if (chrome.permissions && chrome.permissions.contains) {
    const want = { origins: YT_URLS };
    const check = () => chrome.permissions.contains(want, (ok) => { $('permBanner').hidden = !!ok; });
    check();
    $('permBtn').addEventListener('click', () => {
      // Must be called straight from the tap, or the browser refuses.
      chrome.permissions.request(want, (ok) => {
        $('permBanner').hidden = !!ok;
        if (ok && tabId !== null) chrome.tabs.reload(tabId);
      });
    });
  }
  render();
})();
