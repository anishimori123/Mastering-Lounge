/*
 * Mastering Lounge - content script (runs inside YouTube pages)
 *
 * Finds the <video> on the page, routes its sound through the engine,
 * and listens for setting changes from the popup.
 */
(function () {
  'use strict';
  const ML = window.MasteringLounge;
  if (!ML || window.__masteringLoungeLoaded) return;
  window.__masteringLoungeLoaded = true;

  let settings = Object.assign({}, ML.DEFAULT_SETTINGS);
  let ctx = null;
  let inputBus = null;
  let engine = null;
  let tickTimer = null;
  const attached = new WeakSet();
  let attachedCount = 0;

  function ensureContext() {
    if (!ctx) {
      ctx = new AudioContext();
      inputBus = ctx.createGain();
      engine = new ML.LoungeEngine(ctx, inputBus, ctx.destination);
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
    tickTimer = setInterval(() => { if (engine) engine.tick(); }, 50);
  }

  // YouTube is a single-page app: videos appear without a full page load.
  new MutationObserver(() => attachAll()).observe(document.documentElement, { childList: true, subtree: true });

  // Media events do not bubble, so listen in the capture phase.
  document.addEventListener('play', (e) => {
    if (e.target instanceof HTMLMediaElement) { if (ctx) ctx.resume().catch(() => {}); attach(e.target); }
  }, true);
  // A click or key press lets Chrome start audio, so try again then.
  ['pointerdown', 'keydown'].forEach((type) => {
    document.addEventListener(type, () => {
      if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
      attachAll();
    }, true);
  });

  chrome.storage.local.get(ML.DEFAULT_SETTINGS, (stored) => {
    settings = Object.assign({}, ML.DEFAULT_SETTINGS, stored);
    if (engine) engine.setSettings(settings);
    attachAll();
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    for (const key of Object.keys(changes)) settings[key] = changes[key].newValue;
    if (engine) engine.setSettings(settings);
    if (settings.enabled) attachAll();
  });

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg || msg.type !== 'ml:status') return;
    sendResponse({
      ok: true,
      hasVideo: !!document.querySelector('video'),
      attached: attachedCount > 0,
      audioState: ctx ? ctx.state : 'not-started',
      meters: engine ? engine.getMeters() : null
    });
  });
})();
