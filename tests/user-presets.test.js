/* Mastering Lounge - Copyright © 2026 Atsushi Alex Nishimori. All rights reserved. See LICENSE. */
/*
 * Tests for your own presets ("save the setup you liked"): what gets stored, and that a broken or
 * edited preset file can never set a crazy value.
 */
MLTest.add('Your presets', async (t) => {
  const ML = window.MasteringLounge, UP = ML.core.userPresets, D = ML.DEFAULT_SETTINGS;

  // A preset stores every sound setting, but not Bypass.
  {
    const p = UP.capture(Object.assign({}, D, { enabled: false, preset: 'hall', mix: 70 }));
    t.check('Preset keeps the sound settings', p.preset === 'hall' && p.mix === 70, `room ${p.preset}, mix ${p.mix}`);
    t.check('Preset never stores Bypass', !('enabled' in p) && !('version' in p), Object.keys(p).length + ' settings stored');
  }

  // Bad values from a file are fixed: unknown room, wrong types, numbers far out of range.
  {
    const s = UP.sanitize({ preset: 'spaceship', mix: 9999, eqLF: -80, punch: 'loud', match: 'yes', hacker: 1 });
    const ok = s.preset === D.preset && s.mix === 100 && s.eqLF === -(ML.EQ_RANGE || 12) && s.punch === D.punch && s.match === D.match && !('hacker' in s);
    t.check('Broken values are made safe', ok, `room ${s.preset}, mix ${s.mix}, bass EQ ${s.eqLF}, punch ${s.punch}`);
  }

  // Names are tidied.
  t.check('Names are tidied', UP.cleanName('  Late   night\u0007 hall ') === 'Late night hall' && UP.cleanName('x'.repeat(60)).length === UP.MAX_NAME, `"${UP.cleanName('  Late   night\u0007 hall ')}"`);

  // "(changed)" check: same settings = same, one knob moved = changed, Bypass does not count.
  {
    const base = UP.capture(Object.assign({}, D, { preset: 'club' }));
    const same = UP.same(Object.assign({}, D, { preset: 'club', enabled: false }), base);
    const changed = !UP.same(Object.assign({}, D, { preset: 'club', mix: D.mix + 1 }), base);
    t.check('Spots when you changed something', same && changed, `same ${same}, changed ${changed}`);
  }

  // Export, then import, gives back the same presets; a wrong file gives a friendly message.
  {
    const list = [{ name: 'Car night', settings: Object.assign({}, D, { preset: 'car', bassOn: true }) }, { name: 'Hall', settings: D }];
    const back = UP.fromImport(UP.toExport(list));
    const ok = back.length === 2 && back[0].name === 'Car night' && back[0].settings.preset === 'car' && back[0].settings.bassOn === true;
    let msg = '';
    try { UP.fromImport('{"hello": 1}'); } catch (e) { msg = e.message; }
    t.check('Export and import round trip', ok, `${back.length} presets back`);
    t.check('Wrong file gives a friendly message', /not a Mastering Lounge preset file/.test(msg), msg || 'no error');
  }
});
