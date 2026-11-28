# Changelog: Bass Enhancer

Changes to this effect only, newest first. Version = the Mastering Lounge release it shipped in
(see the master [CHANGELOG.md](../../../../CHANGELOG.md)).

| Version | Date | Time spent | What changed | Why |
|---|---|---|---|---|
| 0.7.0 | 2026-11-28 | ~50 min (built with Claude) | **Pro harmonic engine** (AudioWorklet, `bass-enhancer-worklet.js`): envelope-normalised Chebyshev overtones 2x/3x/4x/5x that follow the bass level; basic |x| engine kept as fallback. New controls: cutoff (speaker size TINY 180 / SMALL 120 / MEDIUM 80 Hz) and Sub amount; deep-sub cut is now optional (Car room keeps it). Also usable outside the Car room via the new BASS tab. | The goal: a woofer sound in the car without a woofer. The old engine made only even overtones, so the "missing fundamental" effect was weaker, and it had a fixed amount. |
| 0.5.0 | 2026-11-28 | (part of the restructure) | Moved out of the old single `src/engine.js` into its own folder, with its own test file. Same sound as before (checked sample by sample). | One folder per effect, so each one can be upgraded on its own without breaking the others. |
| 0.4.0 | 2026-11-28 | ~35 min (whole release) | First version: 40-120 Hz turned into 100-400 Hz harmonics with a full-wave rectifier, deep sub under 40 Hz removed. | Make a cheap car system sound "wow". |
