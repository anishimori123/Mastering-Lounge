# Core

Shared pieces every effect and the engine use. No sound processing of its own.

| File | What's inside |
|---|---|
| `namespace.js` | Creates the one global object, `MasteringLounge`, with `.core` and `.effects`. Loaded first. |
| `dsp.js` | Small building blocks: dB math, gain, filters, Linkwitz-Riley crossovers, wave shapers, smooth parameter changes, `COMPRESSOR_LOOKAHEAD` (6 ms). |
| `worklet.js` | Loads an effect's AudioWorklet file (code that runs on the audio thread) once per audio context. |
| `settings.js` | Default settings, the Punch control ranges, settings migration between versions. |
| `presets.js` | The rooms (Studio, Club, Hall, Car): the recipe each room gives to the effects. |
| `meter.js` | Loudness (LUFS), peak meters and the spectrum bands for the analyzer. |

Changes here are logged in the master [CHANGELOG.md](../../CHANGELOG.md).
