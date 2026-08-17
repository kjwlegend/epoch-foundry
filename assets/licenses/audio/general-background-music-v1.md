# General background music V1 provenance

Batch: `general-background-music-v1`  
Supplied: user-provided project files on 2026-08-13  
Modification: exact binary copies only; no decode, re-encode, trim, or mix was performed.

The user asserted that these files may be supplied to the project. Rights were not independently
verified by AG-07. The files are therefore recorded as user-provided runtime-approved inputs with
that limitation, and are not described as project-composed, Suno-generated, commissioned, or
otherwise independently licensed. File metadata identifies MP3/MPEG Layer III streams but does
not establish authorship, service, or license.

| Stable ID | Supplied filename | Source SHA-256 |
| --- | --- | --- |
| `audio.music.background.factory-motion-01` | `Conveyor Belt Stutter.mp3` | `sha256:864fa90e0ce910a65cccd0bab55e0dfb413f32d940c8db0e69bb59f57feaa2da` |
| `audio.music.background.forge-pulse-01` | `First Forge.mp3` | `sha256:2b7a130dc48b6d1604e59ba52c080a8d89adb404af13f1b3fb1dac9acc2fc8c2` |
| `audio.music.background.gear-hum-01` | `First Gear Hum (1).mp3` | `sha256:eb986ba848dff4029efa54398f6fff7d82bcdb51b0a2c25d87af336af318e6ce` |
| `audio.music.background.gear-hum-02` | `First Gear Hum (2).mp3` | `sha256:0fc2010bf081f06b12a026d2a66e20fef2cd908226bc5beb00bad927c376308c` |
| `audio.music.background.gear-hum-03` | `First Gear Hum (3).mp3` | `sha256:11847b3469b3b868bf389c3cb026a30862d198dae2cd549f8826082dccc504e2` |

Regenerate the source-exact runtime copies and manifest from the repository root:

```text
node tools/audio/publish-general-background-music.mjs
```

The publication script validates MPEG Layer III frame signatures, records technical metadata,
and writes the manifest atomically. It does not delete or modify the original Downloads files.
The generated MP3s are published only for the presentation music player; playback failure must
remain fail-open for startup, simulation, saves, and SFX.
