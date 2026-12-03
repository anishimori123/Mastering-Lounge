/* Mastering Lounge - Copyright © 2026 Atsushi Alex Nishimori. All rights reserved. See LICENSE. */
/*
 * Builds the Firefox version (desktop and Android) of Mastering Lounge.
 *
 *   node tools/build-firefox.js
 *
 * Makes:  dist/firefox/                                  (a folder you can load for testing)
 *         dist/mastering-lounge-firefox-<version>.zip    (the file you upload to Mozilla for signing)
 *
 * The Chrome version (manifest.json in the main folder) is not changed. Only the manifest differs:
 *   - Firefox runs the background helper as a normal script, not a "service worker"
 *   - Firefox needs an add-on ID and says it works on Android
 *   - Chrome's "key" (its fixed extension ID) is removed
 * No extra programs are needed, only Node.js.
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'dist', 'firefox');
const ADDON_ID = 'mastering-lounge@anishimori123.github.io';

const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
delete manifest.key;
manifest.background = { scripts: [manifest.background.service_worker] };
manifest.browser_specific_settings = {
  gecko: {
    id: ADDON_ID,
    strict_min_version: '128.0',
    // Mozilla asks every new add-on to say what data it collects. The Lounge collects nothing.
    data_collection_permissions: { required: ['none'] }
  },
  gecko_android: { strict_min_version: '128.0' }
};

// Copy the files the add-on needs (no tests, no website, no stats).
const KEEP = ['src', 'popup', 'icons', 'LICENSE'];
const skip = (name) => name.endsWith('.test.js') || name === '.DS_Store';
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
function copy(from, to) {
  if (fs.statSync(from).isDirectory()) {
    fs.mkdirSync(to, { recursive: true });
    for (const name of fs.readdirSync(from)) if (!skip(name)) copy(path.join(from, name), path.join(to, name));
  } else fs.copyFileSync(from, to);
}
for (const k of KEEP) copy(path.join(ROOT, k), path.join(OUT, k));
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

// ---------- a small ZIP writer (Mozilla wants forward slashes in the paths, which this guarantees) ----------
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = (buf) => { let c = -1; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function files(dir, base = '') {
  let out = [];
  for (const name of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, name), rel = base ? base + '/' + name : name;
    if (fs.statSync(p).isDirectory()) out = out.concat(files(p, rel)); else out.push({ p, rel });
  }
  return out;
}
const local = [], central = [];
let offset = 0;
for (const { p, rel } of files(OUT)) {
  const data = fs.readFileSync(p);
  const comp = zlib.deflateRawSync(data, { level: 9 });
  const name = Buffer.from(rel, 'utf8');
  const crc = crc32(data);
  const h = Buffer.alloc(30);
  h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(8, 8);
  h.writeUInt16LE(0, 10); h.writeUInt16LE(0x21, 12); // fixed date (1980-01-01): same files = same zip
  h.writeUInt32LE(crc, 14); h.writeUInt32LE(comp.length, 18); h.writeUInt32LE(data.length, 22);
  h.writeUInt16LE(name.length, 26); h.writeUInt16LE(0, 28);
  local.push(h, name, comp);
  const c = Buffer.alloc(46);
  c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(8, 10);
  c.writeUInt16LE(0, 12); c.writeUInt16LE(0x21, 14); c.writeUInt32LE(crc, 16); c.writeUInt32LE(comp.length, 20);
  c.writeUInt32LE(data.length, 24); c.writeUInt16LE(name.length, 28); c.writeUInt32LE(offset, 42);
  central.push(c, name);
  offset += 30 + name.length + comp.length;
}
const cd = Buffer.concat(central);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(central.length / 2, 8); end.writeUInt16LE(central.length / 2, 10);
end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
const zipPath = path.join(ROOT, 'dist', `mastering-lounge-firefox-${manifest.version}.zip`);
fs.writeFileSync(zipPath, Buffer.concat([...local, cd, end]));

console.log('Firefox build ready:');
console.log('  folder: ' + path.relative(ROOT, OUT));
console.log('  zip:    ' + path.relative(ROOT, zipPath) + ' (upload this to Mozilla to get it signed)');
