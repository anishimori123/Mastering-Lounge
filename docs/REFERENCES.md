# Sound-quality references

Projects we learn from when improving Mastering Lounge. We read them for ideas;
we only copy code if its license allows it and we credit it here.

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
