# Changelog: Multiband Compressor

Changes to this effect only, newest first. Version = the Mastering Lounge release it shipped in
(see the master [CHANGELOG.md](../../../../CHANGELOG.md)).

| Version | Date | Time spent | What changed | Why |
|---|---|---|---|---|
| 0.9.0 | 2026-11-28 | (part of the compressor release) | The 3 bands use the pro compressor (PEAK detector). | Accurate ratios, smoother knee. |
| 0.5.0 | 2026-11-28 | (part of the restructure) | Moved out of the old single `src/engine.js` into its own folder, with its own test file. Same sound as before (checked sample by sample). | One folder per effect, so each one can be upgraded on its own without breaking the others. |
| 0.4.0 | 2026-11-28 | ~35 min (whole release) | First version: 3 bands at 150 Hz and 4 kHz. | Car room "wow" upgrade. |
