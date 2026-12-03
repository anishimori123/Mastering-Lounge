# Mastering Lounge

*The Gentleman's Studio for your music.* · © 2026 Atsushi Alex Nishimori · [License](LICENSE)

[![Latest version](https://img.shields.io/github/v/release/anishimori123/Mastering-Lounge?label=latest%20version&color=46c3ae&style=flat-square)](https://github.com/anishimori123/Mastering-Lounge/releases/latest)

> ### 🌐 Website: **https://anishimori123.github.io/Mastering-Lounge/**
> The easiest place to start. On the website you can:
> - **Download the latest version** with one click (always the newest one).
> - Follow simple **install steps** for Chrome and Edge.
> - See **what every tool does**, explained like a mastering engineer and a producer would, with screenshots.

A free Chrome (and Edge) extension that gives YouTube audio a "room": **Studio**, **Club**, **Hall** or **Car**,
plus a 4-band **EQ** and a **Punch** compressor.
It works like a plug-in on an insert in Pro Tools: pick a room, turn the **Mix** knob, and
A/B it with **Bypass**. It is built to be polite to the original mastering.

![The Mastering Lounge plug-in window](docs/images/main-eq.png)

Click **FLOAT** and it becomes a window you can drag anywhere on the YouTube page, like a plug-in window:

![The floating plug-in window on a YouTube page](docs/images/floating-window.png)

**New here? Read the [User Guide](docs/USER-GUIDE.md): every button, knob, tab and meter explained in plain words.**

## What's inside (the signal chain)

```
YouTube video ─┬─ Bypass (untouched original) ──────────────────────────────────────┐
               ├─ Dry ──────────────────────────────────────────┐                   │
               └─ Room colour ─ Glue Comp ─┬─ direct ───────────┤                   │
                                           └─ Pre-delay ─ Room ─┘                   │
       Mix (dry/wet) ─ Your EQ ─ Bass ─ Punch ─ Loudness Match ─ Pro Limiter ─ speakers
```

| Control | What it does |
|---|---|
| **Studio / Club / Hall / Car** | Picks the room. Each one has its own EQ colour, gentle "glue" compression and reverb. The rooms are made by the extension itself (no downloaded sound files). |
| **AUTO MATCH** | Listens to the song for 4 seconds, then gently fixes what is clearly off: a dull or boomy sound, a cut-off top end (old uploads), very uneven loudness, or a song that is too quiet. Well-mastered songs get almost nothing. The **AUTO** tab shows what it heard and changed. A new video starts over. |
| **SPEAKER / CAR** | Tells Auto Match where you are listening. SPEAKER = laptop, Bluetooth speakers, headphones. CAR = in the car (a little less deep bass, a little more air, because the car cabin changes the sound). |
| **Car** (room) | Makes a cheap car (or laptop, or earbuds) sound "wow". Inside: **bass harmonics** (the trick behind plug-ins like Waves MaxxBass: your ear hears the deep note from its overtones, so small speakers seem to play bass they can't), the real deep sub under 40 Hz removed so cheap speakers don't distort, a **3-band compressor** so the bass hits without burying the vocal, bass kept in **mono** and mids/highs slightly **wider**, a light **exciter** for sparkle, vocal lift at 3 kHz, and a short cabin sound. |
| **Car check** | The producer's "drive around the block" test, without the car. It makes your speakers or headphones sound like car speakers in a closed car: cabin bass build-up, door-speaker colour, dull tweeters, narrower stereo. It also works with **Bypass**, so you can car-test the original song. It also puts you in the **driver's seat**: the far speaker arrives a little later and quieter, like in a real car. **Road noise** adds quiet highway rumble and tyre roar. A real car is still the final test, but this catches most problems early. |
| **Mix knob** | 0% = original sound, 100% = full room sound. Drag up/down. Hold **Ctrl** while dragging for fine moves. **Alt+click** or double-click resets it to 35%. Arrow keys and mouse wheel work too. |
| **Bypass** | Instantly hear the original, untouched sound. Click again to come back. While bypassed, the meters stop and a blue **BYPASSED** sign covers them. |
| **Pilot lamp** (top) | A vintage round lamp. Glowing amber **IN THE LOUNGE** = the effect is working. Dim = waiting (for a click or for sound). Dark = bypassed or not connected. |
| **Analyzer** | Live picture of the sound. Grey line = before (original). Teal area = after (what you hear), the same colour as the IN/OUT meters. Blue line = your EQ. |
| **EQ** (4 bands) | Bass (100 Hz), Warmth (400 Hz), Presence (2.5 kHz), Air (8 kHz). Drag a fader up to boost, down to cut (up to 12 dB). Double-click a fader to reset it. **FLAT** resets all. **EQ IN** turns it on/off. |
| **BASS** (tab) | "Woofer sound without a woofer". It adds the overtones of deep bass notes, so your ear hears the bass even on small speakers that can't play it (car doors, Bluetooth, laptop). Click **BASS IN**, set **Sub** (how much), and pick your **Speakers**: TINY (phone, laptop), SMALL (car doors, Bluetooth), MEDIUM (bookshelf, PC speakers) or LARGE (with a woofer or subwoofer). Start with Sub low (20-40%). Works in every room. A vintage **needle meter** and the fast **ADDED** bar show how loud the extra bass layer is (green = gentle, amber = clearly heard, red = can sound buzzy or like cracking), and **Song's own bass** says if the song is Thin, Normal or Full. If BASS is too much for the song, an orange dot appears on the BASS tab: hover over it for what to try. |
| **Punch** | A parallel ("New York") compressor: it adds a squeezed copy on top of the original, so drums hit harder. Start with the **Punch** slider. Pro Tools style controls are under it: Threshold, Ratio, Attack, Release, Makeup, with a fast **GR bar** (with a peak line) and a vintage backlit **GR needle meter** (gain reduction: the needle rests at 0 and swings left when it squeezes; 0 to 20 dB). **COMP IN** turns it on/off. |
| **Your presets** (top bar) | Save the setup you liked under a name, and get it back with one click. Press **SAVE**, type a name (for example *Car night drive*), press **SAVE** again. Pick it from the list to load it. If you change something after loading, the list shows **(changed)**: press SAVE to keep it. The **⋯** button has Rename, Delete (click twice to be sure), Export (a backup .json file in your Downloads) and Import. A preset keeps every sound setting except Bypass. Presets follow you to other computers where you are signed in to Chrome/Edge. |
| **FLOAT** | Opens the plug-in as a window on the YouTube page. Drag it by its top bar. **–** shrinks it, **✕** closes it (the sound keeps working). It remembers where you put it. |
| **Loudness Match** | Keeps the volume the same with the effect on or off, so you judge the *sound*, not "louder = better". |
| **Respect the Master** | Measures the track. If it is already loud and dense (a modern loud master), it uses less room and less punch (at most half less). You see how much as "Back-off" and "actual mix". Turn it off for the full effect. |
| **Limiter GR** | The **Pro Limiter** at the end stops clipping (distortion from going over the top). It also catches the hidden peaks *between* samples that distort in car stereos and cheap speakers. The bar shows how hard it is working. On most YouTube songs it only flickers between 0 and -2 dB: that is normal and means the song had room to spare. It moves more on very loud songs, with Loudness Match on, or with lots of BASS. The gold **PRO** badge means the Pro Limiter is running; a grey **BASIC** badge means this page didn't allow it, and the simpler backup limiter is protecting you instead. |
| **IN / OUT meters** | Peak level going in and coming out. |
| **Track loudness / PLR** | An estimate of loudness (LUFS) and dynamics (PLR = peak minus loudness; small number = squashed track). |

## Install it in Chrome (Windows, about 2 minutes, free)

You only do this once.

1. Open the website https://anishimori123.github.io/Mastering-Lounge/ and click **Download the latest version**.
   You should see `mastering-lounge.zip` in your **Downloads** folder.
   (No website yet? On the GitHub page click the green **Code** button, then **Download ZIP**.)
3. Open your **Downloads** folder. **Right-click** the ZIP file and choose **Extract All...**, then click **Extract**.
   You should now see a normal folder called `mastering-lounge` (or `mastering-lounge-main` from the Code button).
   Tip: move this folder somewhere it will stay (for example `Documents`). Chrome needs it to stay there.
4. Open Chrome. Click the address bar at the top, type `chrome://extensions` and press **Enter**.
5. In the top-right corner of that page, turn on the **Developer mode** switch.
   Three new buttons appear on the left.
6. Click **Load unpacked**.
7. Find the `mastering-lounge` folder, click it once (open it if there is a folder with the same name inside, so that you can see a file called `manifest.json`), then click **Select Folder**.
8. Success looks like this: a card called **Mastering Lounge** (version 0.17.7) with a gold bow tie appears on the page.
9. Pin it so it is easy to reach: click the **puzzle piece** icon to the right of the address bar, then click the **pin** next to **Mastering Lounge**. A gold bow tie appears in your toolbar.

### Using Microsoft Edge instead?

Same steps, with two small differences:

- In step 4, type `edge://extensions` instead.
- In step 5, the **Developer mode** switch is on the **left side** of the page (at the bottom of the menu).
- To pin it: click the **puzzle piece** next to the address bar, then the **eye** icon next to Mastering Lounge.

### Updating to a new version

Your saved presets and settings stay. Just follow these steps:

1. *(Optional backup)* In the plug-in window click **⋯** → **Export all presets to a file**.
2. Download the new ZIP and extract it.
3. Open the new folder, select everything inside it (Ctrl+A), copy it (Ctrl+C), then paste it (Ctrl+V) into your **existing** Mastering Lounge folder. When Windows asks, choose **Replace the files in the destination**.
4. On `chrome://extensions` (or `edge://extensions`), click the round **reload ↻** arrow on the Mastering Lounge card.
5. Your YouTube tabs connect by themselves. If the window says to reload, click its **Reload YouTube tab** button.

> **Never click Remove** on the Mastering Lounge card to update. Remove deletes the extension's saved presets and settings.
> From version 0.17.2 the extension has a fixed ID, so even loading it from a different folder keeps your settings, as long as you don't click Remove.
> If something is ever missing, use **⋯** → **Import presets from a file** with your backup.

## Use it

Every control is explained in the [User Guide](docs/USER-GUIDE.md).

1. Open any video on **youtube.com** (YouTube Music works too) and press play.
2. Click the **gold bow tie** in your toolbar. The plug-in window opens.
3. The round lamp at the top should glow amber and say **IN THE LOUNGE**.
4. Pick **Studio**, **Club** or **Hall**, and turn the **Mix** knob. **Hall** at 70% is the easiest one to hear.
5. Click **Bypass** now and then to compare with the original.
6. Want it to stay open while you watch? Click **FLOAT**.
7. Small speakers or car? Open the **BASS** tab, click **BASS IN**, pick your speaker size and raise **Sub** until the bass feels right.
8. Old or quiet uploads? Click **AUTO MATCH**, pick **SPEAKER** or **CAR**, and wait 4 seconds. The **AUTO** tab shows what changed.
9. Car test: click **CAR CHECK** (and **ROAD NOISE** if you like). Then press **Bypass** on and off. Do the vocals and the kick drum still come through? Then the song works in the car.

Your settings are remembered for next time.

## If something is not working

| What you see | What to do |
|---|---|
| Yellow banner "not connected to this YouTube tab" | Click the **Reload YouTube tab** button in the banner (or press **F5** on the YouTube tab). |
| Yellow banner "Click once on the YouTube video" | The browser only allows sound effects after you click on the page. Click once on the video picture. |
| "I can't hear much difference" | Choose **Hall**, turn **Mix** up to 70-100%, and turn **Respect the Master** off. Then try **Bypass**. Very loud pop songs get less effect on purpose while Respect the Master is on. |
| The video has no sound at all | Reload the page (**F5**). If it still happens, turn off other audio/equalizer extensions: only one extension can take a video's sound at a time. |
| The badge next to **Limiter GR** says **BASIC** (grey) | The sound is still protected, by the simpler backup limiter. Press **F5** on the YouTube tab once. If it still says BASIC, please tell us: this browser or page is blocking the Pro Limiter. |
| You changed the files | On `chrome://extensions`, click the round **reload arrow** on the Mastering Lounge card, then reload the YouTube tab. |

To remove it: on `chrome://extensions`, click **Remove** on the Mastering Lounge card.

## Good to know

- **Free.** No account, no internet calls, no tracking. Settings are stored only in your own Chrome.
- **Permissions:** it can only run on `youtube.com` pages, and it stores your settings. That's it. (Chrome may describe this as "read and change your data on youtube.com": that is how it reaches the video's sound.)
- It works in Chrome (and Chrome-based browsers like Edge or Brave) on Windows, Mac and Linux.
- The effect adds a tiny delay (a few milliseconds) to the sound. You should not notice it.

## Use it on your Android phone (Firefox, free)

Chrome on Android can't run extensions, but **Firefox for Android** can. The phone version uses a
**LIGHT engine** (the same rooms, EQ, BASS, PUNCH and limiter, but no reverb, no Auto Match and no analyzer),
because the full engine is too heavy for a phone and the sound gets choppy.

Good to know before you start:

- **Screen off:** YouTube stops playing in phone browsers when the screen locks, **unless you have YouTube Premium**
  (and even then, test it: nobody has confirmed it in Firefox yet). Don't use add-ons that trick YouTube into playing in the background: that goes around a Premium feature.
- **Driving:** set it up before you drive. Don't watch video while driving.
- **Cost:** everything here is free.

### Step A: get the add-on signed by Mozilla (on your Windows PC, one time per version)

Firefox only installs add-ons that Mozilla has checked and signed. "Signed" means Mozilla puts a stamp on the file.
"Unlisted" means only you get it; it does not appear in the public add-on store.

1. Get the file `mastering-lounge-firefox-0.18.0.zip` (from the release, or make it yourself: `node tools/build-firefox.js`, it lands in the `dist` folder).
2. Open [addons.mozilla.org/developers](https://addons.mozilla.org/developers/) and sign in (or make a free Mozilla account). Type your password only on Mozilla's page.
3. Click **Submit a New Add-on**.
4. Choose **On your own** (this is "unlisted"). Click **Continue**.
5. Click **Select a file…** and pick the zip. Tick both **Firefox** and **Firefox for Android**. Wait for the green "validated" message, then **Continue**.
6. When it asks about source code, choose **No** (our code is not minified or compiled). Click **Continue**, then **Submit Version**.
7. After a few minutes, refresh the page. Click the **.xpi** file link to download the signed add-on. Success: you have a file ending in `.xpi`.

> Every upload needs a **new version number** (Mozilla refuses the same number twice). Each new Lounge version has one.

### Step B: install it on the phone

1. Put the `.xpi` file on your phone (for example: upload it to Google Drive on the PC, then download it on the phone).
2. Install **Firefox** from the Play Store, then open it.
3. Tap **⋮** (top or bottom right) → **Settings** → **About Firefox**.
4. Tap the **Firefox logo 5 times quickly**. Success: a small message says the debug menu is enabled.
5. Go back to **Settings**. Tap **Install extension from file** and pick the `.xpi` file. Tap **Add**.
6. Open `m.youtube.com` in Firefox, sign in, play a video, and **tap the video once** (the browser only starts sound after a tap).
7. Tap **⋮** → **Extensions** → **Mastering Lounge**. If you see **Allow on YouTube**, tap it. Pick a room, for example **Car**.
8. Tap **FLOAT** to put the plug-in window on the YouTube page, so you can change it while you listen.

If the sound is choppy, close other apps. If it is perfectly smooth and you want the whole Lounge, tap **LIGHT** to switch to **FULL** (YouTube reloads once). If FULL is choppy, switch back.

## For developers

The code is organised like a plug-in maker's: **one folder per effect**, so each effect can be
upgraded on its own. Each effect folder has its own README, CHANGELOG and test.

```
manifest.json            the extension's ID card for Chrome (Manifest V3); also lists the files to load, in order
src/
  core/                  shared helpers: dB math, filters, settings, room presets, meters
  effects/               one folder per effect (see src/effects/README.md for the list and the rules)
    mastering/           auto-match (listens, then gently fixes tone, dynamics and level)
    eq/                  tone-eq (room colour), user-eq (your 4 faders)
    dynamics/            compressor, punch, limiter, multiband
    reverb/              room-reverb
    bass/                bass-enhancer ("woofer without a woofer")
    spatial/             stereo (width, mono)
    saturation/          exciter
    chains/              car-enhancer (the Car room's "wow")
    monitor/             car-check
  engine.js              the patch bay: connects the effects, runs Loudness Match and Respect the Master
  light-engine.js        the LIGHT engine for phones (only the browser's own fast parts)
  content.js             runs on YouTube, connects the video to the engine, draws the floating window
  background.js          connects YouTube tabs that were already open when you install or update
popup/                   the plug-in window (toolbar pop-up and floating window)
tests/                   test runner, shared helpers and engine tests
tools/build-firefox.js   makes the Firefox (desktop + Android) build and its zip in dist/
```

The final safety ceiling is -1 dBTP (true peak), a little headroom for compressed audio and cheap converters.
Effects that need their own audio-thread code (AudioWorklet, like the Pro Limiter) load it through `src/core/worklet.js`; those files must stay in `web_accessible_resources`.

Run the tests (needs [Node.js](https://nodejs.org), free):

```
npm install playwright
npx playwright install chromium
node tests/run-tests.js
```

Success looks like `All 86 tests passed` at the end. To test one effect only, add its name,
for example `node tests/run-tests.js limiter`.

Changelogs: the master [CHANGELOG.md](CHANGELOG.md) lists every release. Each effect folder also keeps
its own `CHANGELOG.md`, and the master entry links to the effects it changed.

See [docs/REFERENCES.md](docs/REFERENCES.md) for the projects we use as sound-quality references (mainly EffeTune).

## License

**Copyright © 2026 Atsushi Alex Nishimori. All rights reserved.**

You may download and use Mastering Lounge for free, for your own listening. You may not copy, change, re-upload,
redistribute or sell its code, design, images or documentation without written permission from the author.
The full text is in [LICENSE](LICENSE).
