# Mastering Lounge: User Guide

Website: https://anishimori123.github.io/Mastering-Lounge/

© 2026 Atsushi Alex Nishimori. All rights reserved. See [LICENSE](../LICENSE).

This guide explains every button, knob, tab, badge and meter in the plug-in window, in plain words.
You don't need to know anything about audio to use it.

> **Tip:** hold your mouse still over a button for a second and a small help text pops up too.

---

## 1. Quick start (30 seconds)

1. Open a music video on YouTube and press play.
2. Click the gold **bow tie** at the top right of the browser (the extension button).
3. The round lamp at the top should glow **amber** and say **IN THE LOUNGE**.
   If it says **WAITING**, click once on the YouTube video picture.
4. Pick a room: **Studio**, **Club**, **Hall** or **Car**.
5. Press **BYPASS** to hear the original, and again to hear the Lounge. That's your before/after.

---

## 2. The order the sound goes through

Think of it like a car wash: the song goes through each station in this order.

```
YouTube song
  → 1. AUTO MATCH      cleans up the song first (only if it's on)
  → 2. ROOM            Studio / Club / Hall / Car, blended in with the MIX knob
  → 3. EQ              your 4 tone faders
  → 4. BASS            "woofer sound without a woofer" (only if it's on)
  → 5. PUNCH           makes drums hit harder
  → 6. LOUDNESS MATCH  keeps the volume fair for A/B (and Auto Match's level lift)
  → 7. PRO LIMITER     the safety net: never too loud, never clipping
  → 8. CAR CHECK       pretend you're in a car (only if it's on)
  → your speakers
```

Every station works together. Turning one on never switches another one off.

---

## 3. Top bar

![The main window](images/main-eq.png)

| What you see | What it does |
|---|---|
| **Pilot lamp** | A round vintage lamp that shows if the Lounge is working. **IN THE LOUNGE** (glowing amber): you hear the effect. **WAITING** (dim): click once on the YouTube video. **NO SOUND** (dim): the video is paused, muted or very quiet. **BYPASSED** (dark): you hear the original. **NO SIGNAL**: this tab is not connected (see the yellow banner). |
| **Preset list** | Your saved setups. Pick one to load it. **(changed)** after the name means you moved something since you loaded it. |
| **SAVE** | Saves the setup you hear now under a name. See [Your presets](#9-your-presets-save-the-setup-you-liked). |
| **⋯** | More: Rename, Delete, Export, Import. |
| **FLOAT** | Opens the plug-in as a small window on the YouTube page that you can drag anywhere. It remembers where you put it. |
| **BYPASS** | Turns all effects off so you hear the original song. Press again to come back. The best way to compare. The meters freeze and dim while bypassed. |
| **Yellow banner** | Only shows when something needs you, for example: "Reload this YouTube tab". It often has a button that does it for you. |

---

## 4. Rooms and the Mix knob (left side)

The **FLOAT** window on a YouTube page:

![Floating window](images/floating-window.png)


| What you see | What it does |
|---|---|
| **Studio** | A tight, treated room. Polish and a touch of air. The most subtle. |
| **Club** | Warm low end, a bit of room. Late night at the bar. |
| **Hall** | A big concert hall. Long, smooth, open. Lows ring longer than highs, like a real hall. |
| **Car** | Makes small car speakers sound big: bass you feel, clear vocals, wide top. |
| **MIX knob** | How much room you hear, on a printed 0 to 10 scale (0 = only the original, 10 = only the room; the exact % is shown under it). Drag it up or down, or use the mouse wheel. Double-click or Alt+click to go back to the start value. Start around 5. |
| **"actual mix"** (small text under the knob) | Shows how much room you really get after **Respect the Master** has backed off. |
| **IN meter** | How loud the song is coming in. The scale on the left goes from 0 dB (the top, the loudest possible) down to -60 dB. |
| **OUT meter** | How loud it's going out to your speakers. Green-blue is normal; yellow and red at the very top mean it's close to the maximum. |
| **Peak line** (thin white line on each meter) | Shows the loudest moment of the last 1.5 seconds, then slowly falls. |

---

## 5. Buttons under the knob

![Car room with CAR CHECK on](images/car-check.png)

| What you see | What it does |
|---|---|
| **LOUDNESS MATCH** | Keeps the volume the same with the effect on or off. Our ears think "louder = better", so this keeps the comparison fair. Leave it on. |
| **RESPECT THE MASTER** | On songs that are already loud and packed (most modern pop and rap), it uses less effect, so the original mastering isn't ruined. |
| **CAR CHECK** | Makes your speakers or headphones sound like a car: car speakers, cabin bass, narrower stereo, and you sit in the **driver's seat** (the far speaker arrives a little later and quieter). Works with **Bypass** too, so you can car-test the original song. A listening test, not an effect to keep on. |
| **ROAD NOISE** | Adds quiet highway rumble and tyre roar, only while Car check is on. It shows if the vocals still come through while driving. |
| **AUTO MATCH** | Listens to the song for 4 seconds, then gently fixes what is clearly off (see the AUTO tab below). |
| **SPEAKER / CAR** | Tells Auto Match where you're listening. **SPEAKER** = laptop, Bluetooth speaker, headphones, PC speakers. **CAR** = in the car: it aims for a little less deep bass (a closed car already adds bass) and a little more top (the seats soak up the highs). It only changes Auto Match, nothing else. |

---

## 6. Readouts (bottom left)

| What you see | What it means |
|---|---|
| **Track loudness** (LUFS) | How loud the song is, measured the way YouTube and Spotify do. Around -14 is normal for YouTube. Closer to 0 = louder. |
| **Dynamics (PLR)** | The difference between the loudest hits and the average. Small (under 8 dB) = squashed and loud. Big (over 12 dB) = lots of punch and life. |
| **Back-off** | How much less effect **Respect the Master** is using right now. |
| **Match gain** | How much **Loudness Match** is turning the sound up or down to keep it fair. |
| **Limiter GR** + bar | How hard the safety limiter is working ("GR" = gain reduction, how much it turns the loudest moments down). On most songs it only flickers between 0 and -2 dB, which is normal. |
| **PRO / BASIC badge** | Gold **PRO** = our best limiter is running. Grey **BASIC** = this page didn't allow it, so a simpler backup protects you. Press F5 on the YouTube tab once to try again. |

---

## 7. Analyzer (top right)

A picture of the sound, from deep bass (left) to high treble (right).

| Line | What it shows |
|---|---|
| **Before** (white) | The original song. |
| **After** (teal fill, the same colour as the IN/OUT meters) | What you hear now. |
| **Your EQ** (blue) | The shape of your EQ faders. |

---

## 8. Tabs (bottom right)

### EQ tab: your tone controls

| What you see | What it does |
|---|---|
| **Bass** (LF, 100 Hz) | More or less deep bass. |
| **Warmth** (LMF, 400 Hz) | Body and warmth. Too much sounds muddy, less sounds cleaner. |
| **Presence** (HMF, 2.5 kHz) | Vocals and attack. More brings the singer forward, too much sounds harsh. |
| **Air** (HF, 8 kHz) | Sparkle and shine on top. |
| **EQ IN** | Turns your EQ on or off (quick compare). |
| **FLAT** | Puts every fader back to 0. |

Each fader goes from -12 to +12 dB. Small moves (1 to 3 dB) usually sound best. Warmth and Presence get
wider for small moves and more focused for big moves, like a studio mixing desk.

### PUNCH tab: harder drums

![PUNCH tab](images/tab-punch.png)

| What you see | What it does |
|---|---|
| **Punch** slider | How much squeezed copy is added on top of the original. More = drums hit harder. Start at 20 to 40%. |
| **COMP IN** | Turns Punch on or off. |
| **GR** bar | The fast meter above the needle: it jumps with every drum hit, so you can see each punch. The white line holds the biggest squeeze for a second. |
| **GR** needle meter | A backlit needle meter, like on a vintage studio compressor. The needle rests at **0** on the right and swings left when the squeezed copy is being squeezed. The number beside it shows the same in dB. The red part (10 to 20) means very hard squeezing. |
| **Threshold** | Above this level the squeezing starts. Lower = more squeezing. |
| **Ratio** | How hard it squeezes. 2:1 is gentle, 8:1 is strong. |
| **Attack** | How fast it grabs a hit. Slower lets more of the drum "snap" through. |
| **Release** | How fast it lets go. |
| **Makeup** | Turns the squeezed copy up or down. |
| **RESET** | Back to the starting settings. |

### BASS tab: woofer sound without a woofer

![BASS tab](images/tab-bass.png)

| What you see | What it does |
|---|---|
| **BASS IN** | Turns the bass enhancer on or off. |
| **PRO / BASIC badge** | PRO = the best bass engine is running. |
| **Sub** | How much bass you add. Start low (20 to 40%) and go up slowly. Double-click it to go back to 50%. |
| **Speakers: TINY** | Phone or laptop (no real bass under 180 Hz). |
| **Speakers: SMALL** | Car doors or Bluetooth speakers (under 120 Hz). |
| **Speakers: MEDIUM** | Bookshelf or PC speakers, for example Bose desktop speakers (under 80 Hz). |
| **Speakers: LARGE** | Speakers with a woofer or a subwoofer (under 55 Hz). |

How it works: your ear can "hear" a deep note from its overtones, even if the speaker can't play the note.
The Lounge makes those overtones from the song's own bass, and turns the deep bass your speaker can't play
down a little, so the speaker isn't pushed into distortion.

### AUTO tab: what Auto Match did

![AUTO tab](images/tab-auto.png)

| What you see | What it means |
|---|---|
| **MATCH IN** | Turns Auto Match on or off (same as the AUTO MATCH button). |
| **LISTEN AGAIN** | Forget this song and listen again (it also does this by itself for every new video). |
| **State** | "Listening… 40%" while it learns the song, then "Matched for SPEAKER" (or CAR). "Still listening, gently" means it keeps adjusting slowly. |
| **Bass / Mud / Presence / Air bars** | How much it turned each area up (+) or down (-). Never more than 4 dB. |
| **Top end** | Where the song's treble stops. "full (20.0 kHz)" = good. "cut at 14.0 kHz (old or low-quality upload)" = the top is missing, so it adds only a little Air. |
| **Dynamics** | "fine", or "very uneven … gentle 1.5:1", which means it adds gentle compression. |
| **Level** | "no change", or "+3.0 dB (quiet song lifted)". It never turns a song down. |

How it works:
1. **Listen:** 4 seconds of music: the tone balance, the loudness and how dynamic it is.
2. **Compare:** with how a good master usually sounds (a bit different for SPEAKER and CAR).
3. **Fix gently:** only differences bigger than 1.5 dB count, only 60% of the difference is corrected,
   and never more than 4 dB. A well-made master gets almost nothing.
4. **Keep listening** slowly while the song plays.

---

## 9. Your presets: save the setup you liked

![Preset menu](images/presets.png)

A preset remembers **every** sound setting: the room, Mix, EQ, Punch, BASS, Auto Match, Speaker/Car and Car check.
It does not remember Bypass.

**Save a setup**
1. Make it sound the way you like.
2. Click **SAVE** at the top left.
3. Type a name, for example `Car night drive`.
4. Click **SAVE** in the little box. Success: the name now shows in the list.

**Load a setup:** click the list and pick the name. Everything jumps back to how you saved it.

**Changed it?** If you move anything after loading, the list shows **(changed)** after the name.
Click **SAVE** and keep the same name to update it (the button says **REPLACE**), or type a new name to keep both.

**The ⋯ button**

| What you see | What it does |
|---|---|
| **Rename this preset…** | Gives the loaded preset a new name. |
| **Delete this preset** | Click once, then click again on "Click again to delete" to be sure. |
| **Export all presets to a file** | Saves a backup file called `mastering-lounge-presets.json` in your Downloads folder. |
| **Import presets from a file…** | Loads presets from a backup file. A preset with the same name is replaced. Broken or edited files are checked, so they can never set a crazy value. |

Presets are kept by your browser. If you are signed in to Chrome or Edge with sync on, they follow you to your other computers.

**Updating the extension keeps your presets**, as long as you don't click **Remove** on the extension card (Remove deletes them).
To update: paste the new files into your existing folder and click the reload ↻ arrow on the card. Exporting a backup first is a good habit.

---

## 10. Words you may see

| Word | Meaning in one sentence |
|---|---|
| **dB** (decibel) | A step of loudness: +6 dB is about twice as strong, -6 dB about half. |
| **Hz / kHz** | How high or low a sound is: 50 Hz is deep bass, 1 kHz is the middle, 10 kHz is sparkle. |
| **Bypass** | Skipping the effects so you hear the original. |
| **Limiter** | A safety net that stops the sound from going over the top and crackling. |
| **Compressor** | Turns loud moments down so everything sounds tighter and more even. |
| **Clipping** | Harsh crackle when the sound goes over the maximum. The limiter prevents it. |
| **Mastering** | The last polish a song gets before it's released. |
| **PRO / BASIC** | PRO = our own best-quality engine. BASIC = a simpler backup if the page blocks the PRO one. |
