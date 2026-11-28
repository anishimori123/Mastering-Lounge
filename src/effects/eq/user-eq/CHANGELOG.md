# Changelog: User EQ

Changes to this effect only, newest first. Version = the Mastering Lounge release it shipped in
(see the master [CHANGELOG.md](../../../../CHANGELOG.md)).

| Version | Date | Time spent | What changed | Why |
|---|---|---|---|---|
| 0.11.0 | 2026-11-28 | ~20 min | **Proportional Q** on the Warmth and Presence bells (Q 0.7 for small moves up to 1.8 at ±12 dB). The Analyzer's EQ curve follows it. New test file (4 tests). | Small moves sound smoother and big moves more precise, like a console EQ. |
| 0.5.0 | 2026-11-28 | (part of the restructure) | Moved out of the old single `src/engine.js` into its own folder, with its own test file. Same sound as before (checked sample by sample). | One folder per effect, so each one can be upgraded on its own without breaking the others. |
| 0.2.0 | 2026-11-28 | ~1.5 h (whole release) | First version: 4 bands with fixed frequencies, ±12 dB, EQ IN switch, FLAT reset. | Asked for an equalizer. |
