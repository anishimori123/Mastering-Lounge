/* Mastering Lounge - Copyright © 2026 Atsushi Alex Nishimori. All rights reserved. See LICENSE. */
/*
 * Mastering Lounge - content script (runs inside YouTube pages)
 *
 * Finds the <video> on the page, routes its sound through the engine,
 * and listens for setting changes from the popup.
 */
(function () {
  'use strict';
  const ML = window.MasteringLounge;
  if (!ML) return;
  if (window.__masteringLoungeLoaded) {
    // An older copy of the Lounge (from before an update) already owns this video's sound.
    // A video can only be connected once, so the page needs one reload to use the new version.
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (msg && msg.type === 'ml:status') sendResponse({ ok: true, needsReload: true });
    });
    return;
  }
  window.__masteringLoungeLoaded = true;

  let settings = Object.assign({}, ML.DEFAULT_SETTINGS);
  let ctx = null;
  let inputBus = null;
  let engine = null;
  let tickTimer = null;
  const attached = new WeakSet();
  let attachedCount = 0;
  let lastVideo = null; // the video that played most recently

  // Phones get the LIGHT engine (src/light-engine.js): the full one makes the sound choppy there.
  // Saved as "phoneEngine": 'light' (default) or 'full'. It is read once, when the sound starts,
  // so changing it needs one reload of the YouTube page.
  const PHONE = ML.isPhone && ML.isPhone();
  let phoneEngine = 'light';
  const useLight = () => PHONE && phoneEngine !== 'full' && !!ML.LightEngine;

  function ensureContext() {
    if (!ctx) {
      ctx = new AudioContext();
      inputBus = ctx.createGain();
      engine = useLight()
        ? new ML.LightEngine(ctx, inputBus, ctx.destination)
        : new ML.LoungeEngine(ctx, inputBus, ctx.destination);
      engine.setSettings(settings);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    return ctx;
  }

  // Important: once a video is connected to Web Audio, its sound ONLY comes out
  // through Web Audio. So we only connect when the audio engine is actually running,
  // otherwise the video would go silent.
  function attach(video) {
    if (attached.has(video)) return;
    if (!settings.enabled) return; // do not touch the page until the user wants the effect
    ensureContext();
    if (ctx.state !== 'running') {
      ctx.resume().then(() => { if (ctx.state === 'running') attach(video); }).catch(() => {});
      return;
    }
    try {
      const src = ctx.createMediaElementSource(video);
      src.connect(inputBus);
      attached.add(video);
      attachedCount++;
      if (!lastVideo) lastVideo = video;
      startTicking();
    } catch (err) {
      // Another extension may already own this video's audio.
      console.warn('[Mastering Lounge] could not attach to video:', err);
      attached.add(video);
    }
  }

  function attachAll() {
    document.querySelectorAll('video').forEach(attach);
  }

  function startTicking() {
    if (tickTimer) return;
    tickTimer = setInterval(() => {
      if (!engine) return;
      // Undo the video's volume slider so loudness readings describe the track itself.
      if (lastVideo) engine.setInputVolume(lastVideo.muted ? 0 : lastVideo.volume);
      engine.tick();
    }, 50);
  }

  // YouTube is a single-page app: videos appear without a full page load.
  new MutationObserver(() => attachAll()).observe(document.documentElement, { childList: true, subtree: true });

  // Media events do not bubble, so listen in the capture phase.
  document.addEventListener('play', (e) => {
    if (e.target instanceof HTMLMediaElement) {
      lastVideo = e.target;
      if (ctx) ctx.resume().catch(() => {});
      attach(e.target);
    }
  }, true);
  // A new video started loading (YouTube reuses the same player): Auto Match listens again.
  document.addEventListener('loadstart', (e) => {
    if (e.target instanceof HTMLMediaElement && engine) engine.resetAutoMatch();
  }, true);
  // A click or key press lets Chrome start audio, so try again then.
  ['pointerdown', 'keydown'].forEach((type) => {
    document.addEventListener(type, () => {
      if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
      attachAll();
    }, true);
  });

  chrome.storage.local.get(null, (stored) => {
    if (stored && stored.phoneEngine === 'full') phoneEngine = 'full';
    const m = ML.migrateSettings(stored);
    settings = m.settings;
    if (m.changed) chrome.storage.local.set(settings);
    if (engine) engine.setSettings(settings);
    attachAll();
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    for (const key of Object.keys(changes)) settings[key] = changes[key].newValue;
    if (engine) engine.setSettings(settings);
    if (settings.enabled) attachAll();
  });

  // ---------- floating plug-in window (drag it anywhere on the page) ----------
  const PANEL_W = 640;
  let panel = null; // { host, frame, iframe, body }
  let panelState = { open: false, min: false, x: null, y: null };

  // On a phone the window is wider than the screen, so shrink it to fit (touches still work).
  function fitPanel() {
    const scale = Math.min(1, (window.innerWidth - 8) / PANEL_W);
    panel.frame.style.transform = scale < 1 ? `scale(${scale})` : '';
    panel.frame.style.transformOrigin = 'top left';
    panel.scale = scale;
  }

  function clampPos() {
    fitPanel();
    const r = panel.frame.getBoundingClientRect();
    const maxX = Math.max(0, window.innerWidth - Math.min(r.width, window.innerWidth));
    const maxY = Math.max(0, window.innerHeight - 32);
    panelState.x = Math.min(Math.max(0, panelState.x), maxX);
    panelState.y = Math.min(Math.max(0, panelState.y), maxY);
    panel.frame.style.left = panelState.x + 'px';
    panel.frame.style.top = panelState.y + 'px';
  }
  function savePanel() { chrome.storage.local.set({ panelState }); }

  function buildPanel() {
    const host = document.createElement('div');
    host.id = 'mastering-lounge-panel';
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        .frame { position: fixed; z-index: 2147483647; width: ${PANEL_W}px; background: #1b1a18;
          border: 1px solid #000; border-radius: 6px; overflow: hidden;
          box-shadow: 0 12px 40px rgba(0,0,0,.6), 0 0 0 1px #5a4526; font: 12px "Segoe UI", system-ui, sans-serif; }
        .bar { display: flex; align-items: center; gap: 8px; height: 28px; padding: 0 6px 0 10px;
          background: linear-gradient(#4a4036, #2e2924); color: #e8c987; cursor: move; user-select: none;
          touch-action: none; letter-spacing: .04em; }
        .bar .title { flex: 1; font: 600 12px Georgia, serif; }
        .bar .hint { color: #9a9183; font-size: 10px; }
        .bar button { width: 22px; height: 20px; border: 1px solid #111; border-radius: 3px; cursor: pointer;
          background: linear-gradient(#4a4a4a, #383838); color: #ddd; font: 12px/1 sans-serif; padding: 0; }
        .bar button:hover { filter: brightness(1.25); }
        iframe { display: block; width: ${PANEL_W}px; height: 560px; border: 0; background: #1b1a18; }
        .frame.min iframe { display: none; }
        .frame.dragging iframe { pointer-events: none; }
      </style>
      <div class="frame">
        <div class="bar" title="Drag to move">
          <span class="title">&#9670; Mastering Lounge</span><span class="hint">drag to move</span>
          <button class="min" title="Minimize / restore">&#8211;</button>
          <button class="close" title="Close (the sound keeps working)">&#10005;</button>
        </div>
        <iframe src="${chrome.runtime.getURL('popup/popup.html')}?panel=1" title="Mastering Lounge"></iframe>
      </div>`;
    const frame = root.querySelector('.frame');
    const bar = root.querySelector('.bar');
    const iframe = root.querySelector('iframe');
    root.querySelector('.close').addEventListener('click', () => showPanel(false));
    root.querySelector('.min').addEventListener('click', () => {
      panelState.min = !panelState.min;
      frame.classList.toggle('min', panelState.min);
      savePanel();
    });
    let drag = null;
    bar.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      drag = { dx: e.clientX - panelState.x, dy: e.clientY - panelState.y };
      bar.setPointerCapture(e.pointerId);
      frame.classList.add('dragging');
    });
    bar.addEventListener('pointermove', (e) => {
      if (!drag) return;
      panelState.x = e.clientX - drag.dx;
      panelState.y = e.clientY - drag.dy;
      clampPos();
    });
    const end = () => { if (!drag) return; drag = null; frame.classList.remove('dragging'); savePanel(); };
    bar.addEventListener('pointerup', end);
    bar.addEventListener('pointercancel', end);
    // The plug-in page inside tells us how tall it is.
    window.addEventListener('message', (e) => {
      if (e.source === iframe.contentWindow && e.data && typeof e.data.mlHeight === 'number') {
        iframe.style.height = Math.min(e.data.mlHeight, (window.innerHeight - 40) / (panel.scale || 1)) + 'px';
      }
    });
    window.addEventListener('resize', () => { if (panel && panelState.open) clampPos(); });
    (document.body || document.documentElement).appendChild(host);
    panel = { host, frame, iframe };
  }

  function showPanel(show) {
    if (show === 'toggle') show = !panelState.open;
    panelState.open = !!show;
    if (show) {
      if (!panel) buildPanel();
      panel.host.style.display = '';
      if (panelState.x === null) { panelState.x = Math.max(4, window.innerWidth - PANEL_W - 24); panelState.y = 80; }
      panel.frame.classList.toggle('min', !!panelState.min);
      clampPos();
    } else if (panel) {
      panel.host.style.display = 'none';
    }
    savePanel();
  }

  chrome.storage.local.get('panelState', (r) => {
    if (r && r.panelState) panelState = Object.assign(panelState, r.panelState);
    if (panelState.open) {
      const go = () => showPanel(true);
      if (document.body) go(); else document.addEventListener('DOMContentLoaded', go, { once: true });
    }
  });

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg && msg.type === 'ml:panel') {
      try { showPanel(msg.show); sendResponse({ ok: true, open: panelState.open }); } catch (err) {
        console.warn('[Mastering Lounge] floating window failed:', err);
        sendResponse({ ok: false, error: String(err) });
      }
      return;
    }
    if (msg && msg.type === 'ml:relisten') {
      if (engine) engine.resetAutoMatch();
      sendResponse({ ok: true });
      return;
    }
    if (!msg || msg.type !== 'ml:status') return;
    const video = lastVideo || document.querySelector('video');
    sendResponse({
      ok: true,
      panelOpen: panelState.open,
      hasVideo: !!document.querySelector('video'),
      playing: !!(video && !video.paused && !video.ended),
      attached: attachedCount > 0,
      phone: PHONE,
      engine: engine ? (engine.light ? 'light' : 'full') : (useLight() ? 'light' : 'full'),
      audioState: ctx ? ctx.state : 'not-started',
      meters: engine && attachedCount > 0 ? engine.getMeters() : null,
      spectrum: msg.spectrum && engine && attachedCount > 0 ? engine.getSpectrum(48) : null
    });
  });
})();
