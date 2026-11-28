# Changelog: Exciter

Changes to this effect only, newest first. Version = the Mastering Lounge release it shipped in
(see the master [CHANGELOG.md](../../../../CHANGELOG.md)).

| Version | Date | Time spent | What changed | Why |
|---|---|---|---|---|
| 0.12.0 | 2026-11-28 | ~15 min | **4x oversampled** saturation and a warm, slightly uneven tanh curve (adds a soft 2x overtone). Same gain for quiet sounds. New test file (3 tests). | Aliasing measured at -18 dB under a loud 7 kHz note (harsh whistles); now -100 dB. |
| 0.5.0 | 2026-11-28 | (part of the restructure) | Moved out of the old single `src/engine.js` into its own folder, with its own test file. Same sound as before (checked sample by sample). | One folder per effect, so each one can be upgraded on its own without breaking the others. |
| 0.4.0 | 2026-11-28 | ~35 min (whole release) | First version. | Car room "wow" upgrade. |
