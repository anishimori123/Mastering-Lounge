/* Mastering Lounge - Copyright © 2026 Atsushi Alex Nishimori. All rights reserved. See LICENSE. */
/*
 * Mastering Lounge - your own presets ("save the setup you liked")
 *
 * A preset is a copy of every sound setting (room, Mix, EQ, Punch, BASS, Auto Match, Car check...),
 * but not Bypass. Presets live in chrome.storage.sync (one entry per preset, so they follow you to
 * other computers where you are signed in to Chrome/Edge), or in chrome.storage.local when sync is
 * not available. They can be exported to a .json file and imported again, as a backup.
 *
 * The pure helpers (capture, sanitize, cleanName, toExport, fromImport) have no browser storage in
 * them, so the tests can check them directly.
 */
(function (ML) {
  'use strict';

  const PREFIX = 'up:';          // storage key of one preset: "up:<name>"
  const MAX_NAME = 40;
  const FORMAT = 1;              // export file format
  const SKIP = { version: true, enabled: true }; // never stored in a preset (Bypass is not a sound setting)

  /** The setting names a preset stores. */
  function keys() {
    return Object.keys(ML.DEFAULT_SETTINGS).filter((k) => !SKIP[k]);
  }

  /** A clean copy of the sound settings, ready to store. */
  function capture(settings) {
    const out = {};
    for (const k of keys()) out[k] = settings[k] === undefined ? ML.DEFAULT_SETTINGS[k] : settings[k];
    return out;
  }

  /** Allowed text values, for settings that are a choice. */
  function choices(k) {
    if (k === 'preset') return Object.keys(ML.PRESETS || {});
    if (k === 'bassSize') return Object.keys(ML.BASS_SIZES || { tiny: 1, small: 1, medium: 1, large: 1 });
    if (k === 'output') return Object.keys(ML.OUTPUTS || { speaker: 1, car: 1 });
    return null;
  }

  /** Number ranges, so a broken or edited file can never set a crazy value. */
  function range(k) {
    if (ML.COMP_RANGES && ML.COMP_RANGES[k]) return ML.COMP_RANGES[k];
    if (k === 'mix' || k === 'punch' || k === 'bassSub') return { min: 0, max: 100 };
    if (/^eq(LF|LMF|HMF|HF)$/.test(k)) return { min: -(ML.EQ_RANGE || 12), max: ML.EQ_RANGE || 12 };
    return null;
  }

  /**
   * Takes anything (for example a preset read from an imported file) and returns only valid settings:
   * known names, the right type, numbers inside their range. Missing values get the default.
   */
  function sanitize(obj) {
    const src = obj && typeof obj === 'object' ? obj : {};
    const out = {};
    for (const k of keys()) {
      const def = ML.DEFAULT_SETTINGS[k];
      let v = src[k];
      if (typeof def === 'boolean') v = typeof v === 'boolean' ? v : def;
      else if (typeof def === 'number') {
        v = typeof v === 'number' && isFinite(v) ? v : def;
        const r = range(k);
        if (r) v = Math.min(r.max, Math.max(r.min, v));
      } else if (typeof def === 'string') {
        const ok = choices(k);
        v = typeof v === 'string' && (!ok || ok.indexOf(v) >= 0) ? v : def;
      }
      out[k] = v;
    }
    return out;
  }

  /** A tidy preset name: trimmed, single spaces, at most 40 characters. Empty if nothing is left. */
  function cleanName(name) {
    return String(name || '').replace(/[\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
  }

  /** Are these settings the same as the preset (ignoring Bypass)? */
  function same(settings, presetSettings) {
    const a = capture(settings), b = sanitize(presetSettings);
    return keys().every((k) => a[k] === b[k]);
  }

  /** The text of an export file. */
  function toExport(list) {
    return JSON.stringify({
      app: 'Mastering Lounge', format: FORMAT, exported: new Date().toISOString(),
      presets: list.map((p) => ({ name: p.name, settings: capture(p.settings) }))
    }, null, 2);
  }

  /** Reads an export file. Returns [{name, settings}] with every value checked, or throws a friendly error. */
  function fromImport(text) {
    let data;
    try { data = JSON.parse(text); } catch (_) { throw new Error('This file is not a Mastering Lounge preset file.'); }
    const list = data && Array.isArray(data.presets) ? data.presets : null;
    if (!list || data.app !== 'Mastering Lounge') throw new Error('This file is not a Mastering Lounge preset file.');
    const out = [];
    for (const p of list) {
      const name = cleanName(p && p.name);
      if (name) out.push({ name, settings: sanitize(p.settings) });
    }
    if (!out.length) throw new Error('No presets found in this file.');
    return out;
  }

  // ---------- storage (browser only) ----------
  function area() {
    const c = typeof chrome !== 'undefined' ? chrome : null;
    return c && c.storage ? (c.storage.sync || c.storage.local) : null;
  }

  /** All saved presets, sorted by name: [{name, settings, savedAt}]. */
  function list() {
    return new Promise((resolve) => {
      const a = area(); if (!a) { resolve([]); return; }
      a.get(null, (all) => {
        const out = [];
        for (const k of Object.keys(all || {})) {
          if (k.indexOf(PREFIX) !== 0) continue;
          const v = all[k] || {};
          out.push({ name: k.slice(PREFIX.length), settings: sanitize(v.settings), savedAt: v.savedAt || 0 });
        }
        out.sort((x, y) => x.name.localeCompare(y.name, undefined, { sensitivity: 'base' }));
        resolve(out);
      });
    });
  }

  function write(name, settings) {
    return new Promise((resolve, reject) => {
      const a = area(); const n = cleanName(name);
      if (!a || !n) { reject(new Error('Please type a name.')); return; }
      a.set({ [PREFIX + n]: { settings: capture(settings), savedAt: Date.now() } }, () => {
        const err = typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.lastError;
        if (err) reject(new Error('Could not save: ' + err.message)); else resolve(n);
      });
    });
  }

  function remove(name) {
    return new Promise((resolve) => { const a = area(); if (!a) { resolve(); return; } a.remove(PREFIX + name, () => resolve()); });
  }

  async function rename(oldName, newName) {
    const n = cleanName(newName);
    if (!n) throw new Error('Please type a name.');
    const all = await list();
    const p = all.find((x) => x.name === oldName);
    if (!p) throw new Error('That preset is gone.');
    if (n === oldName) return n;
    await write(n, p.settings);
    await remove(oldName);
    return n;
  }

  ML.core.userPresets = { keys, capture, sanitize, cleanName, same, toExport, fromImport, list, write, remove, rename, PREFIX, MAX_NAME };
})((typeof window !== 'undefined' ? window : globalThis).MasteringLounge);
