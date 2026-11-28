# Mastering Lounge

*The Gentleman's Room for your music.*

A free Chrome extension that gives YouTube audio a "room": **Studio**, **Club** or **Hall**.
It works like a plug-in on an insert in Pro Tools: pick a room, turn the **Mix** knob, and
A/B it with **Bypass**. It is built to be polite to the original mastering.

![The Mastering Lounge plug-in window](docs/screenshot.png)

## What's inside (the signal chain)

```
YouTube video ─┬─ Bypass (untouched original) ─────────────────────────────────┐
               ├─ Dry ──────────────────────────────────────────┐              │
               └─ EQ ─ Glue Comp ─┬─ direct ────────────────────┤              │
                                  └─ Pre-delay ─ Room reverb ───┘              │
                         Mix (dry/wet) ─ Loudness Match ─ Limiter ─ Safety clip ─ speakers
```

| Control | What it does |
|---|---|
| **Studio / Club / Hall** | Picks the room. Each one has its own EQ colour, gentle "glue" compression and reverb. The rooms are made by the extension itself (no downloaded sound files). |
| **Mix knob** | 0% = original sound, 100% = full room sound. Drag up/down. Hold **Ctrl** while dragging for fine moves. **Alt+click** or double-click resets it to 35%. Arrow keys and mouse wheel work too. |
| **Bypass** | Instantly hear the original, untouched sound. Click again to come back. |
| **Loudness Match** | Keeps the volume the same with the effect on or off, so you judge the *sound*, not "louder = better". |
| **Respect the Master** | Measures the track. If it is already loud and dense (a modern loud master), it uses less of the effect. You see how much as "Back-off" and "actual mix". |
| **Limiter GR** | A safety limiter at the end stops clipping (distortion from going over 0 dB). The bar shows how hard it is working. Normally it barely moves. |
| **IN / OUT meters** | Peak level going in and coming out. |
| **Track loudness / PLR** | An estimate of loudness (LUFS) and dynamics (PLR = peak minus loudness; small number = squashed track). |

## Install it (Windows, about 2 minutes, free)

You only do this once.

1. Open the project page on GitHub: https://github.com/anishimori123/mastering-lounge
2. Click the green **Code** button, then click **Download ZIP**.
   You should see a file like `mastering-lounge-main.zip` in your **Downloads** folder.
3. Open your **Downloads** folder. **Right-click** the ZIP file and choose **Extract All...**, then click **Extract**.
   You should now see a normal folder called `mastering-lounge-main`.
   Tip: move this folder somewhere it will stay (for example `Documents`). Chrome needs it to stay there.
4. Open Chrome. Click the address bar at the top, type `chrome://extensions` and press **Enter**.
5. In the top-right corner of that page, turn on the **Developer mode** switch.
   Three new buttons appear on the left.
6. Click **Load unpacked**.
7. Find the `mastering-lounge-main` folder, click it once (open it if there is a folder with the same name inside, so that you can see a file called `manifest.json`), then click **Select Folder**.
8. Success looks like this: a card called **Mastering Lounge 0.1.0** with a gold bow tie appears on the page.
9. Pin it so it is easy to reach: click the **puzzle piece** icon to the right of the address bar, then click the **pin** next to **Mastering Lounge**. A gold bow tie appears in your toolbar.

## Use it

1. Open any video on **youtube.com** (YouTube Music works too) and press play.
2. Click the **gold bow tie** in your toolbar. The plug-in window opens.
3. At the bottom it should say, in green: **In the Lounge: processing this video.**
4. Pick **Studio**, **Club** or **Hall**, and turn the **Mix** knob.
5. Click **Bypass** now and then to compare with the original.

Your settings are remembered for next time.

## If something is not working

| What you see | What to do |
|---|---|
| "Open a YouTube video in this tab..." | The YouTube tab was open before you installed the extension. Press **F5** on the YouTube tab to reload it once. |
| "Press play (or click the video once)..." | Chrome only allows sound after you click on the page. Click the video once. |
| The video has no sound at all | Reload the page (**F5**). If it still happens, turn off other audio/equalizer extensions: only one extension can take a video's sound at a time. |
| You changed the files | On `chrome://extensions`, click the round **reload arrow** on the Mastering Lounge card, then reload the YouTube tab. |

To remove it: on `chrome://extensions`, click **Remove** on the Mastering Lounge card.

## Good to know

- **Free.** No account, no internet calls, no tracking. Settings are stored only in your own Chrome.
- **Permissions:** it can only run on `youtube.com` pages, and it stores your settings. That's it.
- It works in Chrome (and Chrome-based browsers like Edge or Brave) on Windows, Mac and Linux.
- The effect adds a tiny delay (a few milliseconds) to the sound. You should not notice it.

## For developers

Files:

- `manifest.json` - the extension's ID card for Chrome (Manifest V3).
- `src/engine.js` - all the audio processing (Web Audio API). No Chrome-only code, so it is easy to test.
- `src/content.js` - runs on YouTube, connects the video to the engine.
- `popup/` - the plug-in window.
- `tests/run-engine-tests.js` - automatic checks of the audio engine.

Run the tests (needs [Node.js](https://nodejs.org), free):

```
npm install playwright
npx playwright install chromium
node tests/run-engine-tests.js
```

Success looks like `All tests passed` at the end.

See [CHANGELOG.md](CHANGELOG.md) for the history of changes.
