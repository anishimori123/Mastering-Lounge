# Changelog: Tone EQ

Changes to this effect only, newest first. Version = the Mastering Lounge release it shipped in
(see the master [CHANGELOG.md](../../../../CHANGELOG.md)).

| Version | Date | Time spent | What changed | Why |
|---|---|---|---|---|
| 0.5.0 | 2026-11-28 | (part of the restructure) | Moved out of the old single `src/engine.js` into its own folder, with its own test file. Same sound as before (checked sample by sample). | One folder per effect, so each one can be upgraded on its own without breaking the others. |
| 0.3.0 | 2026-11-28 | ~40 min (whole release) | Added the optional high-pass frequency and a second mid bell (used by the Car room: 28 Hz high-pass, +1.5 dB at 3 kHz). | The Car room needed rumble clean-up and a vocal lift. |
| 0.1.0 | 2026-11-28 | ~1 h (whole release) | First version: low shelf, mid bell, high shelf, gentle 10 Hz high-pass. | Give each room its own colour. |
