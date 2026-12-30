# Slop Party, browser edition

A first-person party shooter for 1 to 6 people on one screen. It runs from a web page or as its own Windows app. Plain JavaScript modules and three.js, no build step.

**Modes:** Rounds (every knockout deals the loser a power-up card), Zombies (everybody together against endless nights) and Playground (any gun, any card, no score).
**Maps:** Castle, Suburb, Neon Yard, Frost Line, Stadium, and Slop Palace for Zombies.

## Play it from this folder

A web page cannot load modules from a double click, so start any small web server here and open the address:

```
cd web
python3 -m http.server 8000
```

Then go to `http://localhost:8000` in Chrome or Edge. A graphics card is needed. Gamepads: press A to join.

## The Windows app

`desktop/build.sh` (on Linux) packs `Slop Party.exe` with the same files. Everything about it: [desktop/README.md](desktop/README.md).

## Where things are

| Folder | What |
|---|---|
| `js/game` | rules: match, movement, hits, rivals, cards; `zombies/` is that whole mode |
| `js/weapons`, `js/cards` | one file per gun, one file per group of card toys |
| `js/maps`, `js/surfaces` | the six maps and the materials they are made of |
| `js/characters` | the animals and the customizable people |
| `js/fx`, `js/sfx`, `js/music` | effects, camera blur, sound, music |
| `js/ui` | menu, HUD, cards on screen, settings, Squeaker |
| `desktop` | the Windows app and the speed tests for a real PC |
| `tools` | tests, camera and job scripts of the agent swarm |
| `swarm` | how it was made: every job, review note, fix report and post |

[CONTRACT.md](CONTRACT.md) explains how the parts fit together and the rules for everyone who changes something. [docs/BALANCE.md](docs/BALANCE.md) has the numbers of the guns.

## Tests

`node tools/tests/zombies.mjs --smoke` plays the rules on all maps without a browser. The tests with pictures need Playwright and `node tools/shotd.mjs`.

## Credits and licences

Music: "Lobby Time", "Raving Energy", "Shiny Tech" and "Brain Dance" by Kevin MacLeod (incompetech.com), CC BY 4.0. Sounds: Kenney (CC0). Fonts: Fredoka and Lilita One (SIL Open Font License).
Libraries in `vendor`, each with its licence file next to it: three.js, three-mesh-bvh, postprocessing, n8ao. Models, pictures and effects were written for this game. No assets from the Unreal version are in here.
