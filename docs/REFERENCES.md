# Sound-quality references

Projects we learn from when improving Mastering Lounge.

**How we use them:** we study how they work and write our own code in the same way, built
for this extension. We don't copy their code line by line. If a small piece ever is
copied, its license must allow it and we credit it here.

## Main reference: EffeTune

- https://github.com/Frieve-A/effetune (MIT license)
- A browser-based audio effect processor with high-quality DSP. Ideas to study for future versions:
  - **Limiter** with look-ahead and oversampling (cleaner than Chrome's built-in compressor).
  - **EQ** based on the RBJ "Audio EQ Cookbook" filters, with smooth parameter changes.
  - **Plate reverb** (Dattorro algorithm) as an alternative to the generated rooms.
  - **Real-room convolution impulse responses** for more realistic Studio / Club / Hall rooms.

## Other references

- steady-volume (MIT): `tabCapture`-based approach, a possible fallback when a page blocks Web Audio.
- AmbientVibe (MIT): recorded impulse-response reverbs.
