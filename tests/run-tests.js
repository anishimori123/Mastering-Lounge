/*
 * Runs every test (optional, for developers).
 *
 * Loads the extension's audio files in the same order as manifest.json, then every
 * test file: tests/engine.test.js, tests/user-presets.test.js and one *.test.js inside each effect folder.
 * Audio is rendered in a headless Chromium with an OfflineAudioContext
 * (faster than real time, no speakers needed).
 *
 *   npm install playwright   (one time)
 *   node tests/run-tests.js             all tests
 *   node tests/run-tests.js limiter     only test files whose path contains "limiter"
 */
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');

function findTests(dir) {
  let found = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) found = found.concat(findTests(p));
    else if (e.name.endsWith('.test.js')) found.push(p);
  }
  return found.sort();
}

async function main() {
  const filter = process.argv[2];
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
  // Everything the content script loads, except content.js (it needs a real YouTube page).
  const audioFiles = manifest.content_scripts[0].js.filter((f) => !f.endsWith('content.js'));
  let tests = [path.join(__dirname, 'engine.test.js'), path.join(__dirname, 'light-engine.test.js'), path.join(__dirname, 'user-presets.test.js')].concat(findTests(path.join(ROOT, 'src', 'effects')));
  if (filter) tests = tests.filter((t) => t.includes(filter));

  const browser = await chromium.launch();
  const page = await browser.newPage();
  // AudioWorklet needs a secure (https) page, like YouTube.
  await page.route('https://ml.test/**', (route) => route.fulfill({ contentType: 'text/html', body: '<html><body></body></html>' }));
  await page.goto('https://ml.test/');
  for (const f of audioFiles) await page.addScriptTag({ path: path.join(ROOT, f) });
  // The popup's preset helpers (save the setup you liked) have no audio in them, but they are tested here too.
  await page.addScriptTag({ path: path.join(ROOT, 'src/core/user-presets.js') });
  // AudioWorklet files: hand their code to the page directly (the test browser does not route worklet requests).
  const workletFiles = {};
  for (const e of fs.readdirSync(path.join(ROOT, 'src'), { recursive: true })) {
    if (String(e).endsWith('-worklet.js')) {
      const rel = 'src/' + String(e).split(path.sep).join('/');
      workletFiles[rel] = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    }
  }
  await page.evaluate((files) => {
    for (const [p, code] of Object.entries(files)) {
      window.MasteringLounge.core.worklet.files[p] = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
    }
  }, workletFiles);
  await page.addScriptTag({ path: path.join(__dirname, 'helpers.js') });
  for (const t of tests) await page.addScriptTag({ path: t });

  const results = await page.evaluate(() => window.MLTest.runAll());

  let failed = 0, suite = null;
  for (const r of results) {
    if (r.suite !== suite) { suite = r.suite; console.log(`\n[${suite}]`); }
    if (!r.pass) failed++;
    console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.name}  (${r.detail})`);
  }
  await browser.close();
  console.log(failed ? `\n${failed} of ${results.length} test(s) failed` : `\nAll ${results.length} tests passed`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
