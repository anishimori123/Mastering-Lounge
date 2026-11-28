# Auto Match

**Category:** Mastering · **Code:** [`auto-match.js`](auto-match.js) · **History:** [CHANGELOG.md](CHANGELOG.md)

Listens to the song, compares it with a "good master", and **gently** fixes only what is clearly off.
A well-mastered song gets almost nothing. A dull, boomy, old or quiet upload gets a careful touch-up.

## Signal flow

```
in ─┬─ (off) ─────────────────────────────────────────────────────────── out
    └─ (on)  Bass shelf 100 Hz ─ Mud bell 300 Hz ─ Presence bell 3 kHz ─ Air shelf 9 kHz ─ Comp ─ out
+ Level: a separate gain the engine puts after Loudness Match, just before the Pro Limiter
```

Auto Match sits **before** the room, so it fixes the source itself; the Mix knob doesn't change it.
Bypass is still the untouched original.

## How it works

1. **Listen (4 s of music).** Long-term spectrum in octave bands (63 Hz - 16 kHz), where the top end stops,
   loudness (LUFS) and dynamics (PLR = peak minus loudness). Silence and ad gaps are ignored.
2. **Compare** with a target curve (`TARGET` in the code). The level around 500 Hz - 2 kHz is the reference,
   so only the *balance* matters, not the volume.
3. **Fix gently:**
   - EQ: differences under 1.5 dB are ignored; 60% of the rest is corrected; never more than ±4 dB.
   - Top end cut off below 15 kHz (old or low-quality uploads): air boost limited to +1.5 dB
     (boosting where there is no music only adds hiss).
   - Very uneven songs (PLR over 14 dB): gentle compression, up to 2:1 at PLR 20 dB.
   - Quiet songs: lifted toward -14 LUFS (YouTube's normal loudness), at most +6 dB, **never turned down**.
4. **Keep listening** slowly (15 s memory). A new video starts over; so does **LISTEN AGAIN**.

Corrections glide in over about a second, so you don't hear a jump.

## Output

| Output | For | Target change |
|---|---|---|
| SPEAKER | laptop, Bluetooth speakers, headphones | the plain target |
| CAR | listening in the car | -2 dB at 63 Hz, -1.5 dB at 125 Hz (the closed cabin adds bass), +1 dB at 8 kHz, +1.5 dB at 16 kHz (seats soak up the top) |

## Controls

- **AUTO MATCH** button (under Car Check) or **MATCH IN** in the AUTO tab: on/off (off by default).
- **SPEAKER | CAR**: the output.
- **AUTO** tab: what it heard and what it changed, plus **LISTEN AGAIN**.

Settings: `autoMatch`, `output`.

## A/B note

Loudness Match still evens out the tone changes, so Bypass compares fairly. The **level lift** for quiet
songs is the one exception: it comes after Loudness Match on purpose, so with a quiet song Bypass will
sound quieter. The AUTO tab shows how much.

## Measured (from `auto-match.test.js`)

| Test song | Result |
|---|---|
| Well balanced, normal loudness | no changes (0.0 dB everywhere, 1:1, level 0) |
| Dull (top end 6 dB low) | presence +2.1 dB, air +2.8 dB |
| Boomy (bass 6 dB high) | bass -2.7 dB |
| Nothing above 12 kHz | detected at 12.0 kHz, air +0.0 dB |
| Quiet and very uneven (-34 LUFS, PLR 16 dB) | 1.4:1, level +6 dB |
| Loud | never turned down |
| AUTO MATCH off | bit-identical |

## Known limits

- The target curve is a starting point: tune `TARGET` by ear on songs you know well.
- It judges the average of the song, not each section (on purpose: no pumping).

## Tests

`auto-match.test.js` (run `node tests/run-tests.js auto-match`)
