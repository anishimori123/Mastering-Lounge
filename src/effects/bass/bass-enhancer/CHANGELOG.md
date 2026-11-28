# Changelog: Bass Enhancer

Changes to this effect only, newest first. Version = the Mastering Lounge release it shipped in
(see the master [CHANGELOG.md](../../../../CHANGELOG.md)).

| Version | Date | Time spent | What changed | Why |
|---|---|---|---|---|
| 0.17.6 | 2026-11-28 | ~35 min | **Meters, no sound change:** the engine now taps the overtone layer (`harmGain`) to show the **ADDED** meter (layer level vs the song), and measures the song's own bass (**Thin / Normal / Full**). A hint dot appears when BASS is too much for the song. New `bass-meter.test.js` (5 tests). | A well-mastered song got a buzzy second bass layer at Sub 50%; the user wanted to see that in the app. |
| 0.11.1 | 2026-11-28 | ~25 min | **Headroom fix:** overtones scaled to the bass peak, Sub knob on a gentle curve, and the bass under the cutoff is turned down a little as Sub goes up ("make room"). New **LARGE** size (55 Hz). 4 new tests (no peak growth at Sub 30%, no midrange growl, Sub curve, LARGE). | Reported: on Bose PC speakers even a little Sub sounded overdriven. Measured cause: Sub 30% added 3-5 dB of bass peaks. |
| 0.7.0 | 2026-11-28 | ~50 min (built with Claude) | **Pro harmonic engine** (AudioWorklet, `bass-enhancer-worklet.js`): envelope-normalised Chebyshev overtones 2x/3x/4x/5x that follow the bass level; basic |x| engine kept as fallback. New controls: cutoff (speaker size TINY 180 / SMALL 120 / MEDIUM 80 Hz) and Sub amount; deep-sub cut is now optional (Car room keeps it). Also usable outside the Car room via the new BASS tab. | The goal: a woofer sound in the car without a woofer. The old engine made only even overtones, so the "missing fundamental" effect was weaker, and it had a fixed amount. |
| 0.5.0 | 2026-11-28 | (part of the restructure) | Moved out of the old single `src/engine.js` into its own folder, with its own test file. Same sound as before (checked sample by sample). | One folder per effect, so each one can be upgraded on its own without breaking the others. |
| 0.4.0 | 2026-11-28 | ~35 min (whole release) | First version: 40-120 Hz turned into 100-400 Hz harmonics with a full-wave rectifier, deep sub under 40 Hz removed. | Make a cheap car system sound "wow". |
