# Changelog: Car Enhancer

Changes to this effect only, newest first. Version = the Mastering Lounge release it shipped in
(see the master [CHANGELOG.md](../../../../CHANGELOG.md)).

| Version | Date | Time spent | What changed | Why |
|---|---|---|---|---|
| 0.13.0 | 2026-11-28 | ~2 min | Width 1.25 now only above 500 Hz (frequency-aware stereo). Exciter 4x oversampled (v0.12.0). | Solid centre, wide top, no harsh aliasing. |
| 0.11.1 | 2026-11-28 | ~2 min | Uses the bass enhancer with `sub: 100, makeRoom: false`. Same sound as before (the bass enhancer's Sub scale changed). | Keeps the Car room unchanged. |
| 0.7.0 | 2026-11-28 | (part of the bass release) | Uses the new pro bass engine (cutoff 100 Hz, Sub 50%, deep sub removed). | Same recipe, better overtones. |
| 0.5.0 | 2026-11-28 | (part of the restructure) | Moved out of the old single `src/engine.js` into its own folder, with its own test file. Same sound as before (checked sample by sample). | One folder per effect, so each one can be upgraded on its own without breaking the others. |
| 0.4.0 | 2026-11-28 | ~35 min (whole release) | First version. | Make a cheap car system sound "wow". |
