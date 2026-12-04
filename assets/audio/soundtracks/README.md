# Soundtrack credits and source

**Level 1**, **Level 2** and **Level 3** by **Juhani Junkala (SubspaceAudio)**, from *5 Chiptunes (Action)*. All three recordings were released by the composer under **CC0 1.0 Universal**. Author's original statement is preserved verbatim in `AUTHOR-INFO.txt`; the legal text is in `CC0-1.0.txt`.

Original release: https://opengameart.org/content/5-chiptunes-action
Original archive: https://opengameart.org/sites/default/files/5%20Action%20Chiptunes%20By%20Juhani%20Junkala.zip
License: https://creativecommons.org/publicdomain/zero/1.0/
Retrieved and verified against the bundled author statement on 2026-12-04. Only these explicitly CC0 tracks are included; nothing from the composer's separate paid pack is redistributed.

The original stereo44.1kHz WAV recordings were transcoded with FFmpeg/libmp3lame `-q:a 3`. Constant gain was applied to match approximately -18LUFS (no time stretch, dynamic compression, edits or remix). Original durations:74.254s /72.796s /81.896s. The source says the WAVs loop seamlessly; MP3 loop-gap behavior still depends on the platform decoder. Preview clips and source WAVs were technically inspected; this agent cannot hear audio input and does not claim an auditory review.

| Track | Original WAV SHA256 | Constant gain |
|---|---|---|
| Level 1 | `6f79ae4c6f2b59baa62c46bcd264c9d157f5dca2c30845fabc3c5be4e2b64a43` | -10.86dB |
| Level 2 | `c782eccc0634db2818feee4b1f01360dd355505df036732359f2bedb7c772758` | -11.10dB |
| Level 3 | `c30ae8521119deefd0e22224310e45c07ca726c20760dd93e64e02b9b59a8e6c` | -10.89dB |

Example reproduction (change source filename, track number and gain for each row):

```sh
ffmpeg -i 'Juhani Junkala [Retro Game Music Pack] Level 1.wav' -af volume=-10.86dB -codec:a libmp3lame -q:a 3 -metadata artist='Juhani Junkala' -metadata title='Level 1' -metadata license='CC0-1.0' level-1.mp3
```

## Implementation and validation plan

Keep existing Expo AV and persisted settings. Offer three44px radio choices under Soundtrack. A single audio-manager queue unloads the previous player before replacement and discards stale loads. Muting/backgrounding must prevent pending loads from starting; foreground resumes only enabled music. Settings hydrate before music can start, and real menu gestures retry browser-blocked autoplay. App owns audio lifecycle; MainMenu no longer races independent load/play effects. Existing SFX/gameplay/commerce behavior remains intact.

Focused tests cover startup, rapid switching, mute/background during load, no overlap, position-preserving resume, unload/reload, retry after load failure and persisted selection/reset. Browser proof must use normal autoplay policy and real clicks. No phone/cloud/store operations in this task.

Validation completed: nine focused audio/persistence tests passed; the full app suite passed before the final added autoplay-retry regression (all previously existing cases passed). Normal-policy Chromium at390x844 played music after the real Settings click, switched rapidly with at most one music player, preserved mute/selection across reload, paused/resumed at the same position on visibility events, and looped across the actual MP3 end. All three choices measured at least44px; no uncaught browser errors. Screenshot: `/private/tmp/app-revival-proof/evade-music-settings.png`. No auditory or physical-device review is claimed. Bundled music totals5,184,572bytes; the old1,976,181byte unattributed loop was removed.
