/* Mastering Lounge - popup (the plug-in window) */
(function () {
  'use strict';
  const ML = window.MasteringLounge;
  const $ = (id) => document.getElementById(id);
  let settings = Object.assign({}, ML.DEFAULT_SETTINGS);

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
  function arcPath(from, to, r) {
    const [x1, y1] = polar(from, r), [x2, y2] = polar(to, r);
    const large = to - from > 180 ? 1 : 0;
    return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`;
  }
  $('knobTrack').setAttribute('d', arcPath(MIN_ANGLE, MAX_ANGLE, 50));
  function drawKnob(mix) {
    const angle = MIN_ANGLE + (MAX_ANGLE - MIN_ANGLE) * (mix / 100);
    $('knobArc').setAttribute('d', mix > 0 ? arcPath(MIN_ANGLE, angle, 50) : '');
    const [x, y] = polar(angle, 30);
    $('knobPointer').setAttribute('x2', x);
    $('knobPointer').setAttribute('y2', y);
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
  $('match').addEventListener('click', () => save({ match: !settings.match }));
  $('respect').addEventListener('click', () => save({ respect: !settings.respect }));

  function render() {
    document.querySelectorAll('.room').forEach((btn) => {
      btn.setAttribute('aria-checked', String(btn.dataset.preset === settings.preset));
    });
    $('blurb').textContent = (ML.PRESETS[settings.preset] || ML.PRESETS.studio).blurb;
    $('bypass').setAttribute('aria-pressed', String(!settings.enabled));
    $('match').setAttribute('aria-pressed', String(!!settings.match));
    $('respect').setAttribute('aria-pressed', String(!!settings.respect));
    document.querySelector('.plugin').classList.toggle('bypassed', !settings.enabled);
    drawKnob(settings.mix);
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
  function meter(fillId, valId, key, db) {
    const pct = dbToPct(db);
    // Fast up, slow down - like a real peak meter.
    shown[key] = pct > shown[key] ? pct : shown[key] * 0.85 + pct * 0.15;
    $(fillId).style.height = shown[key] + '%';
    $(valId).textContent = db === null || db === undefined || db < -60 ? '-inf' : db.toFixed(1);
  }
  function setStatus(text, cls) {
    const el = $('status');
    el.textContent = text;
    el.className = 'status' + (cls ? ' ' + cls : '');
  }

  let tabId = null;
  function poll() {
    if (tabId === null) return;
    chrome.tabs.sendMessage(tabId, { type: 'ml:status' }, (res) => {
      if (chrome.runtime.lastError || !res) {
        setStatus('Open a YouTube video in this tab to use the Lounge. (Already open? Reload the page once.)', 'warn');
        return;
      }
      const m = res.meters;
      if (m) {
        meter('mIn', 'vIn', 'inn', m.inPeakDb);
        meter('mOut', 'vOut', 'out', settings.enabled ? m.outPeakDb : m.inPeakDb);
        $('rLufs').textContent = fmtDb(m.lufsIn, 'LUFS');
        $('rPlr').textContent = m.plr === null ? '–' : m.plr.toFixed(1) + ' dB';
        $('rBack').textContent = settings.respect ? '-' + m.backoff + '%' : 'off';
        $('rMatch').textContent = settings.match ? fmtDb(m.matchDb, 'dB') : 'off';
        const gr = Math.min(0, m.limiterGr || 0);
        $('rGr').textContent = gr.toFixed(1) + ' dB';
        $('mGr').style.width = Math.min(100, (-gr / 12) * 100) + '%';
        $('effMix').textContent = settings.respect && m.backoff > 0 ? 'actual mix ' + m.effectiveMix + '%' : '';
      }
      if (!settings.enabled) setStatus('Bypassed: you are hearing the original sound.', '');
      else if (!res.hasVideo) setStatus('Waiting for a video on this page…', 'warn');
      else if (!res.attached || res.audioState !== 'running') setStatus('Press play (or click the video once) to open the Lounge.', 'warn');
      else setStatus('In the Lounge: processing this video.', 'ok');
    });
  }

  chrome.storage.local.get(ML.DEFAULT_SETTINGS, (stored) => {
    settings = Object.assign({}, ML.DEFAULT_SETTINGS, stored);
    render();
  });
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    tabId = tabs && tabs[0] ? tabs[0].id : null;
    poll();
    setInterval(poll, 100);
  });
  render();
})();
