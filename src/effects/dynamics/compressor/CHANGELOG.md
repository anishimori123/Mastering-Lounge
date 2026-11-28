# Changelog: Compressor

Changes to this effect only, newest first. Version = the Mastering Lounge release it shipped in
(see the master [CHANGELOG.md](../../../../CHANGELOG.md)).

| Version | Date | Time spent | What changed | Why |
|---|---|---|---|---|
| 0.5.0 | 2026-11-28 | (part of the restructure) | Moved out of the old single `src/engine.js` into its own folder, with its own test file. Same sound as before (checked sample by sample). | One folder per effect, so each one can be upgraded on its own without breaking the others. |
| 0.4.0 | 2026-11-28 | ~35 min (whole release) | Chrome's hidden make-up gain is now taken back out. | Without it the Car room was 11 dB louder, which made Loudness Match unfair. |
| 0.1.0 | 2026-11-28 | ~1 h (whole release) | Glue compressor for each room. | Gentle glue, like a bus compressor. |
