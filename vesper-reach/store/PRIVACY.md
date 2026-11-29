# Privacy policy: Vesper Reach

Draft, 25 November 2026. It describes the game as it is built in this folder. If anything is added later that sends data (analytics, accounts, payments, cloud saves, ads), this policy must be rewritten before release.

## The short version
Vesper Reach does not collect, send or sell any personal information. It has no accounts, no analytics, no ads and no tracking.

## What the game stores, and where
The game saves a small amount of data **in your own browser's local storage, on your device only**:

| Key | What it holds |
|---|---|
| `vesper-save` | Your campaign checkpoint: night number, souls, rounds, flares, relay condition, crew upgrades, story choices |
| `vesper-settings` | Volume, music level, mute, aim speed, fewer flashes, first-night tips |
| `vr-quality` | Graphics quality (2D game) |
| `vr3d-save`, `vr3d-audio`, `vr3d-quality` | The 3D slice's settings, tutorial-done flag and best results |
| `vr3d-lasterror` | 3D slice only: a short technical note about the last error, so you can describe a problem if you report one. It is never sent anywhere. |
| `vesper-save-corrupt`, `vesper-settings-corrupt`, `vr3d-save-corrupt` | Only if a save was damaged: a copy of the unreadable data, kept so it is not lost silently |

None of this leaves your device. Clearing your browser's site data for the game removes all of it. The 2D game's Settings screen also has "Erase saved campaign".

## Network use
The game makes no network requests while you play. All graphics, sound and music are generated on your device. (Before 25 November 2026 the 2D page loaded two fonts from Google Fonts; that request has been removed.) The 3D slice is served by a small local server on your own computer (127.0.0.1), which is not reachable from other machines.

## Children
The game collects no information from anyone, including children.

## Payments
There are no payments in the game. See `docs/MONETISATION.md`.

## Contact
Questions about privacy: privacy@neechmedia.com (confirmed by Joshua, 26 Nov 2026). Publisher name: TODO-JOSHUA (the other games use "Neech Media").
