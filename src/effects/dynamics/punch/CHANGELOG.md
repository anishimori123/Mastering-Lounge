# Changelog: Punch

Changes to this effect only, newest first. Version = the Mastering Lounge release it shipped in
(see the master [CHANGELOG.md](../../../../CHANGELOG.md)).

| Version | Date | Time spent | What changed | Why |
|---|---|---|---|---|
| 0.9.0 | 2026-11-28 | (part of the compressor release) | Uses the pro compressor with a 60 Hz sidechain high-pass. | Sub bass no longer chokes the punch. |
| 0.5.0 | 2026-11-28 | (part of the restructure) | Moved out of the old single `src/engine.js` into its own folder, with its own test file. Same sound as before (checked sample by sample). | One folder per effect, so each one can be upgraded on its own without breaking the others. |
| 0.2.0 | 2026-11-28 | ~1.5 h (whole release) | First version with Threshold, Ratio, Attack, Release, Makeup and a GR meter. | Asked for a compressor for punch. |
