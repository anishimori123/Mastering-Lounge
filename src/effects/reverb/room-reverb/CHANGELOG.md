# Changelog: Room Reverb

Changes to this effect only, newest first. Version = the Mastering Lounge release it shipped in
(see the master [CHANGELOG.md](../../../../CHANGELOG.md)).

| Version | Date | Time spent | What changed | Why |
|---|---|---|---|---|
| 0.10.0 | 2026-11-28 | ~30 min | **Pro rooms:** the tail is made in 4 bands that each die away at their own speed (lows longest, highs shortest, set by `damping`), split with steep 24 dB/octave filters. The tail builds up over a few ms, and only the last 15% fades (before, the whole tail was faded linearly, which shortened every room). Early reflections get slightly duller as they go. New test file with 5 tests. | Real rooms ring longer in the bass than in the treble. Before, all bands rang about the same, so halls sounded metallic. |
| 0.5.0 | 2026-11-28 | (part of the restructure) | Moved out of the old single `src/engine.js` into its own folder, with its own test file. Same sound as before (checked sample by sample). | One folder per effect, so each one can be upgraded on its own without breaking the others. |
| 0.3.0 | 2026-11-28 | ~40 min (whole release) | Added the short Car cabin room. | Car room. |
| 0.2.0 | 2026-11-28 | ~1.5 h (whole release) | Rooms about 10 dB stronger. | v0.1 was too subtle to hear. |
| 0.1.0 | 2026-11-28 | ~1 h (whole release) | First version: Studio, Club, Hall. | The core idea of the Lounge. |
