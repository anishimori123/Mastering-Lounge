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

**The idea in one sentence:** Punch makes a copy of the song, squeezes the copy hard, and mixes it *under* the original.
The original keeps its sharp hits, and the squeezed copy fills in the body, so drums feel bigger and hit harder.

**Like you're 10:** imagine two friends singing the same song. One sings normally. The other sings loud parts softer and soft parts louder, so they are always "medium".
Together, the song sounds fuller and stronger, but you still hear the first friend's big moments.

```
song ─┬──────────────── original (untouched) ──────────────┬─► out
      └─ squeeze it (compressor) ─ Makeup ─ Punch amount ──┘
```

Each control below has two explanations: **Simple** (for anyone) and **Detailed** (for engineers).

| Control | Simple | Detailed |
|---|---|---|
| **COMP IN** | The on/off switch for Punch. | Bypasses the whole parallel path. The dry signal keeps its 6 ms alignment delay either way, so switching gives a clean A/B with no timing jump. |
| **Punch** (0 to 100%, start 30%) | How much of the squeezed copy you hear. More = harder drums. | The wet (parallel) level, mixed under the untouched dry signal. Because the dry path stays, transients are kept. Typical: **20 to 40%**. Above about 60% you start to hear the squeeze itself (pumping, flatter drums). Double-click resets it. |
| **GR bar** | Jumps every time a drum hit gets squeezed. The white line remembers the biggest squeeze for a second. | Gain reduction of the compressor, shown instantly (about 20 updates a second, 0 to 20 dB scale) with a 1 s peak hold. Use it to set Threshold: you want it to **move with the beat**, not sit still. |
| **GR needle meter** | A smooth needle, like an old studio compressor. It rests at 0 and swings left when it squeezes. Red = squeezing very hard. | The same gain reduction with meter ballistics (about 0.1 s attack, 0.35 s release) and a VU-style spread scale, so small amounts are easy to read. The average swing shows how hard the compressor works overall. The bar shows each hit. |
| **Threshold** (-48 to 0 dB, start -24) | The "line" the sound must cross before squeezing starts. Lower line = squeezes more often. | Level above which compression starts (peak detection, hard knee). Lower it until the GR bar shows about **6 to 15 dB** on drum hits. In parallel compression the copy is meant to be squeezed hard, because the original carries the peaks. |
| **Ratio** (1:1 to 20:1, start 4:1) | How hard it squeezes once over the line. 2:1 = a gentle hug, 10:1 = a strong squeeze. | Gain change above threshold: at 4:1, 8 dB over becomes 2 dB over (6 dB GR). Parallel use: **4:1 to 10:1**. Higher ratios make the copy denser and more "smashed". 1:1 does nothing. |
| **Attack** (1 to 100 ms, start 25) | How fast it grabs a hit. **More ms = slower grab** (the drum's "click" gets through first, so it sounds punchier). **Fewer ms = faster grab** (the hit gets flattened, so it sounds smoother and thicker). | Time to reach full GR after the threshold is crossed. **10 to 30 ms** lets the transient of kick and snare through, then squeezes the tail, which is the classic punch. Under about 5 ms the copy loses its attack and sounds smoother and thicker. |
| **Release** (30 to 1000 ms, start 150) | How long it keeps squeezing after a hit. **More ms = holds on longer** (smooth and even, but if it's too long it never lets go). **Fewer ms = lets go sooner** (bouncy and lively, but if it's too short it can wobble or distort the bass). | Time to recover from GR. Set it so GR falls back **just before the next hit** (at 120 BPM a beat is 500 ms, so 100 to 250 ms works). Too fast can distort bass. Too slow means it never lets go, and the copy just gets quieter. |
| **Makeup** (-6 to +12 dB, start 0) | A volume knob for the squeezed copy only. **+dB = louder copy, -dB = quieter copy, 0 = no change.** Squeezing makes the copy quieter, and Makeup gives that loudness back. | Gain on the wet path after the compressor, so it acts together with Punch. Use it to win back level lost to heavy GR without pushing Punch to the top. **Loudness Match** keeps the overall A/B fair, and the **Pro Limiter** catches any overs. |
| **RESET** | Puts every Punch control back to the start. | Restores the defaults: Punch 30%, -24 dB, 4:1, 25 ms, 150 ms, 0 dB. |

Built in, with no knob:
- A **60 Hz high-pass on the detector** (sidechain), so deep sub bass doesn't trigger the squeeze. Kick and snare drive it, not the 808 rumble.
- **Peak detection with a hard knee**, so it reacts to drum hits, not the average level.
- A **6 ms look-ahead**: the compressor sees hits a moment early, and the original is delayed the same amount so both stay in time.

**Why two GR displays: the bar and the needle**

They show the same squeeze, but at two different speeds, because your eyes need both.

Simple: the **bar** is like a camera flash: it shows every single drum hit right away. The **needle** is like a thermometer: it moves slowly and shows how hard it is squeezing *overall*, the way your ears feel it over a few seconds.

| | GR bar (fast) | GR needle (slow) |
|---|---|---|
| **Shows** | Each hit: how much that one kick or snare got squeezed | The average squeeze over time, what your ears feel |
| **Speed** | Instant, about 20 updates a second. The white line holds the biggest hit for 1 s | Meter ballistics: about 0.1 s to swing up and 0.35 s to fall back, like a classic VU meter |
| **Use it to set** | **Threshold** and **Release**: the bar should jump on each hit and fall back before the next one | **Ratio** and overall amount: how "squeezed" the whole song feels |
| **Danger sign** | It never falls back to near 0 between hits, so it's always squeezing | The needle **stays** in the red (10 to 20) instead of only visiting it |

**How to read them together**
- **Bar jumps and falls, needle swings gently around 3 to 8:** a healthy punch.
- **Bar jumps high on big hits, needle only flicks into the red now and then:** fine. A quick red flash on a big hit is OK.
- **Needle sits in the red and barely moves, and the bar never drops:** too much. Fix it in this order: **raise Threshold** (less often), **lower Ratio** (softer), **shorten Release** a little (lets go between hits), then **lower Punch**.
- **Bar barely moves, needle near 0:** almost no squeeze. Lower Threshold if you want more punch.

Not the same red: the **OUT** meter on the left turning red means the *final output* is near the top, not the compressor.
If OUT stays red, lower **Makeup**, **Punch** or the BASS **Sub**. The Pro Limiter stops real clipping either way, but constant red means it's working hard.

**The orange warning dot.** You don't have to watch the meters all the time. The plug-in watches the last 10 seconds for you:
- If the **GR needle** was in the red for more than half of that time, a small **orange dot** appears on the needle meter.
- If the **Pro Limiter** had to pull the output down by 3 dB or more for more than a third of that time, an orange dot appears on the **OUT** meter.

Hold your mouse over the meter with the dot. The hover text says what happened and what to try, with your current numbers (for example *Raise Threshold, now -40 dB, try -34 dB*). The dot goes away by itself about 10 seconds after you fix it. It never pops up or changes anything on its own.

**What "ms" means on Attack and Release**

ms = milliseconds. 1000 ms is 1 second, so 25 ms is very fast, faster than a blink, which takes about 100 to 150 ms.

| | Fewer ms (turn left) | More ms (turn right) | Good range for Punch |
|---|---|---|---|
| **Attack** | Grabs **faster**. The drum's first "click" gets squashed: smoother, thicker, less snap. | Grabs **slower**. The click gets through before the squeeze: more snap and punch. | **10 to 30 ms** (1 to 5 ms for a thick, glued sound) |
| **Release** | Lets go **sooner**. Bouncy and lively, and the volume moves a lot. Too short (under about 50 ms) can make bass wobble or crackle. | Holds on **longer**. Smooth and steady. Too long (over about 500 ms) and it never recovers between hits, so the punch fades. | **100 to 250 ms** (about half a beat) |

Easy rule: **watch the GR bar.** With the right Release it drops back to near 0 just before the next drum hit, then jumps again, so it "dances" with the beat.
Quick math: at 120 BPM one beat is 500 ms, so a release of 150 to 250 ms recovers in time. For faster songs (140 to 170 BPM), use less, 80 to 150 ms.

**What "dB" means on Makeup (and Threshold)**

dB (decibel) is a step of loudness. It goes up and down, and 0 dB means "no change".

| Makeup | What happens to the squeezed copy | How it sounds |
|---|---|---|
| **-6 dB** | About half the signal | Clearly quieter, so Punch gets more subtle |
| **0 dB** (start) | No change | |
| **+3 dB** | About 1.4 times the signal | A little louder, easy to notice in A/B |
| **+6 dB** | About **twice** the signal | Noticeably louder, so Punch gets much stronger |
| **+12 dB** | About 4 times the signal | Much louder, so Punch gets very strong |

(Your ears need about **+10 dB** to feel "twice as loud", so +6 dB is clearly louder but not double to the ear.)

Easy rule: **set Makeup to about the number the GR needle usually shows.** If the needle swings to around 6 dB on the drums, try about +6 dB Makeup.
The copy then comes back to about the same loudness it had before it was squeezed, and **Punch** decides how much of it you hear.

Simple: squeezing makes the copy quieter, and Makeup turns it back up. Detailed: Makeup is post-compressor gain on the parallel (wet) path only. It never changes the original.
With Punch it sets the wet level: Punch 30% with +6 dB Makeup is about the same level as Punch 60% with 0 dB, but keeping Punch lower leaves room to adjust.
If the overall sound gets louder, **Loudness Match** brings the volume back for a fair A/B, and the **Pro Limiter** at the end catches anything that would go over the top, so it never clips.

**Starting points**

| Listening on | Punch | Threshold | Ratio | Attack | Release | Why |
|---|---|---|---|---|---|---|
| Laptop, phone, small Bluetooth | 35 to 45% | -28 dB | 6:1 | 20 ms | 120 ms | Small speakers lose the body of the drums. More parallel fills it back in. |
| PC / bookshelf speakers | 25 to 35% | -24 dB | 4:1 | 25 ms | 150 ms | The default. Natural punch. |
| Car | 20 to 30% | -24 dB | 4:1 | 30 ms | 200 ms | The cabin already adds low-end weight. A slower attack keeps the kick clear over road noise. |
| Headphones | 15 to 25% | -22 dB | 3:1 | 30 ms | 180 ms | You hear everything up close. A little goes a long way. |
| Already loud modern master | 10 to 20% | -18 dB | 3:1 | 30 ms | 150 ms | It's already compressed. **Respect the Master** also backs Punch off by itself. |

**Downsides of overdoing it**

You're mostly right, with one important detail. **Heavy GR alone does not ruin the original**, because Punch never touches the original: it only squeezes the copy.
What ruins the sound is **a heavily squeezed copy that is also turned up loud** (high Punch % or lots of Makeup). Then the copy starts to cover the original.

Simple: a little squeezed copy is like seasoning on food. A pinch makes it taste better. A whole jar covers the real taste.

Detailed: the danger is the *product* of how hard the copy is squeezed (GR) and how loud it is in the mix (Punch and Makeup).
Heavy GR on the copy (8 to 15 dB) is normal for parallel compression when Punch is 20 to 40%. The same GR at 70 to 100% Punch is where the problems start.

| What goes wrong | Simple | Detailed |
|---|---|---|
| **Flat, lifeless song** | Loud and quiet parts end up the same, so nothing feels exciting. | Crest factor / PLR shrinks. Watch **Dynamics (PLR)**: if it drops a lot with Punch on, back off. |
| **Pumping / breathing** | The music "breathes" in and out, and cymbals and room sound swell up after each kick. | The wet copy's gain recovers between hits, raising the tails, reverb and noise in rhythm. Worse with short Release and high Punch. |
| **Drums lose their snap** | The hits feel softer instead of harder. | A fast Attack (under ~5 ms) on a loud copy smears transients, and the copy's dull hits mask the original's sharp ones. |
| **Crackle or fuzz** | A rough, buzzy sound on bass and kick. | A very short Release (under ~50 ms) follows single bass waves and creates distortion. Plus more level going into the limiter. |
| **Tired ears** | It sounds exciting at first, then tiring after a few songs. | Constant high density with no rest. Classic loudness-war fatigue. |
| **Double squeezing** | YouTube songs are usually already squeezed when they're made. Squeezing again can be too much. | Most modern masters already have heavy bus compression and limiting. **Respect the Master** lowers Punch automatically on dense tracks. Keep Punch low on loud songs. |

**Safe zones** (read the needle together with the Punch %)

| GR on the needle | With Punch 20 to 40% | With Punch 60 to 100% |
|---|---|---|
| **1 to 3 dB** | Very subtle, a light thickening | Still fine |
| **3 to 8 dB** | The sweet spot: clear punch, natural | Noticeable, so check with COMP IN |
| **8 to 15 dB** (red zone starts at 10) | Normal "New York" style, strong and still natural | Risky: pumping, flat and tiring |
| **Over 15 dB** | Very heavy, an effect sound | Usually too much |

**How to judge fairly**
1. Keep **Loudness Match** on, so louder doesn't trick your ears into thinking it's better.
2. Flip **COMP IN** on and off (or press **BYPASS** for everything) for a few seconds each.
3. Ask yourself: do the drums feel **bigger** and does the song still **breathe**? If it only sounds louder or flatter, lower **Punch** first.
4. Take a break, then listen again. Overdone compression is easier to hear with fresh ears.

**Tips**
- Turn **COMP IN** on and off while listening. Drums should feel bigger, not just louder. Loudness Match keeps the volume fair.
- If the GR bar stays still at a high number, Threshold is too low or Release too long. You want it to **dance with the beat**.
- Vocals getting "breathy" or cymbals sounding pumped means Punch is too high. Lower Punch before you touch the other controls.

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
| **ADDED meter** | How loud the extra bass layer is compared with the song. **Green** = a gentle layer. **Amber** = clearly heard. **Red** = very loud: it can sound buzzy or like cracking, and the Pro Limiter has to work harder. Lower Sub to move it back to green. |
| **BASS needle** | The same added layer on a vintage needle meter, like the GR needle on the PUNCH tab. It rests on the left and swings right as BASS adds more, with green, amber and red zones on the scale. It moves slowly, so it shows how strong the layer feels overall. The ADDED bar above it reacts to every note. |
| **Song's own bass** | How much bass the song already has, compared with a well-made master: **Thin** (BASS helps a lot), **Normal**, or **Full** (the song already has plenty, so keep Sub low). It listens for about 4 seconds, then keeps updating slowly. |
| **Orange dot** | Appears on the BASS tab and the ADDED meter when BASS is too much for this song: the meter stayed red, or the song already has full bass and BASS adds a clearly heard layer on top. Hover over the meter or the tab for what to try. It goes away by itself about 10 seconds after you fix it. |

How it works: your ear can "hear" a deep note from its overtones, even if the speaker can't play the note.
The Lounge makes those overtones from the song's own bass, and turns the deep bass your speaker can't play
down a little, so the speaker isn't pushed into distortion.

**Why a song can sound "doubled" or buzzy:** on a song that already has great bass, the extra overtone layer sits on top of
bass that was already right, so it can sound like a second, buzzy bass. That's not Punch. Watch **Song's own bass**: if it says
**Full**, keep Sub low (or turn BASS IN off) and keep the ADDED meter green.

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
