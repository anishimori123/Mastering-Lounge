# Changelog: Stereo

Changes to this effect only, newest first. Version = the Mastering Lounge release it shipped in
(see the master [CHANGELOG.md](../../../../CHANGELOG.md)).

| Version | Date | Time spent | What changed | Why |
|---|---|---|---|---|
| 0.13.0 | 2026-11-28 | ~15 min | **Frequency-aware width:** `width(ctx, w, { from })` widens only the side above `from` Hz (mid/side with a high shelf). The mono sum stays exactly the same. New test file (3 tests). | Widening the low mids made the Car room's mids less solid; pro imagers widen only the top. |
| 0.5.0 | 2026-11-28 | (part of the restructure) | Moved out of the old single `src/engine.js` into its own folder, with its own test file. Same sound as before (checked sample by sample). | One folder per effect, so each one can be upgraded on its own without breaking the others. |
| 0.4.0 | 2026-11-28 | ~35 min (whole release) | Mono bass and 25% wider mids/highs for the Car room. | Car room "wow" upgrade. |
| 0.3.0 | 2026-11-28 | ~40 min (whole release) | Narrow stereo for Car check. | Car speakers are close together. |
