# Slop Party without a browser

The same game files as the web version, in a window of their own (Electron, which is Chromium without the browser around it). No server, no internet, nothing to install.

## Play

1. Unpack `SlopParty-win64.zip` into a folder of your own, for example `C:\Games`.
2. Double click `Slop Party.exe`.

Windows may say "Windows protected your PC" the first time, because the game is not signed by a company: **More info**, then **Run anyway**.
It opens full screen on the main monitor. **F11** or **Alt+Enter** switches to a window and back, **Alt+F4** quits.

It always asks for the strong graphics card. If Windows still draws the game with the processor, you get a message that names the culprit and says what to do, not a slideshow. The first start and the first visit to each map take longest: finished shaders are kept on disk and used again next time.

Settings and shaders live in `%APPDATA%\Slop Party\profiles`. To remove everything, delete that folder and the game folder.

## Update

Only one folder changes: `Slop Party\resources\game`. Close the game, delete that folder, put the new `game` folder in its place, start again. The big part (Electron, about 310 MB) stays. A new zip is only needed when something in `desktop/app` or the Electron version changes.
`game\version.json` says which version is inside. To try another copy without replacing anything: `--game=C:\path\to\web`.

## For agents: many copies at once

Any switch from the first table makes it an agent run: the window does not take the focus, there is no sound, it quits when its jobs are done, and it says how it went.

| Switch | What it does |
|---|---|
| `--auto=Castle` | Goes straight into a match. Maps: Castle, NeonYard, FrostLine, Suburb, Stadium |
| `--mode=rounds` `--bots=5` `--diff=hard` `--target=10` `--char=Fox` | The match. Mode is `practice` or `rounds` |
| `--bench=30` | Plays a match by itself for 30 seconds and measures every picture (`self.__bench` in `js/bench.js`) |
| `--script=test.js` | Runs this file inside the game (`G`, `M`, `bus`, `self.__frame(dt)` are there, `await` works). What it returns lands in the report. Together with `--bench` it runs while the benchmark plays |
| `--shot=file.png` | Saves a picture (png or jpg) after the other jobs, or 2 seconds in (`--shot-at=5` to change that) |
| `--out=report.json` | Writes the report: graphics card, screen, processor, load time, benchmark, script result, memory, every error |
| `--quit-after=40` | Quits 40 seconds after the match starts (or the menu is up), whatever is still running |

| Helper switch | |
|---|---|
| `--profile=a1` | Settings and shaders of its own. Two copies can't share one. Without it, agent runs take the first free one of `agent-1` to `agent-64` |
| `--windowed=1280x720` `--at=0,0` | A window of that size, at that place |
| `--quality=low` | `low`, `medium`, `high` or `ultra`, for this run only |
| `--limit=60` | `60`, `120`, `display` or `max`, for the benchmark |
| `--uncapped` | No frame limit and no waiting for the screen: shows how much headroom there is |
| `--hidden` | No window on the screen. Scripts and pictures work, but it draws only a few frames a second: for tests that call `self.__frame(1/60)` themselves, not for speed |
| `--stay` | Stay open after the jobs are done |
| `--timeout=300` | Give up after this many seconds (300 if you say nothing) |
| `--sound` / `--mute` | Agent runs are silent, unless you say `--sound` |
| `--allow-software` | Run without a graphics card (test machines). Speeds then mean nothing |
| `--devtools` | F12 opens Chromium's developer tools |

Exit codes: 0 all fine, 1 something broke (see `errors` in the report), 2 timed out, 3 no graphics card.

Six copies side by side, from PowerShell, in the game folder:

```powershell
$runs = 1..6 | % { Start-Process ".\Slop Party.exe" -PassThru -ArgumentList "--profile=a$_","--auto=Castle","--bots=5","--bench=20","--windowed=640x360","--at=$((($_-1)%3)*640),$([math]::Floor(($_-1)/3)*400)","--out=a$_.json","--shot=a$_.png" }
$runs | Wait-Process
1..6 | % { $r = Get-Content "a$_.json" | ConvertFrom-Json; "$_  $($r.bench.fps) fps  worst $($r.bench.worst) ms  errors $($r.errors.Count)" }
```

A match needs about 2 GB of memory per copy (measured without a graphics card; expect less with one). Copies share one graphics card, so run **one** at a time when you want to know the real speed. Many at once is for finding bugs.

### Hands on the controls

`--remote-debugging-port=9301` (one port per copy) opens Chromium's own remote control on this computer only. Playwright, Puppeteer or plain DevTools can then press keys, read the game's state and take pictures:

```js
const b = await chromium.connectOverCDP('http://127.0.0.1:9301'), page = b.contexts()[0].pages()[0];
await page.waitForFunction('self.__ready');
await page.keyboard.down('KeyW');
console.log(await page.evaluate('({ x: G.me.pos.x, hp: G.me.hp, phase: G.phase })'));
```

While that port is open, any program on this computer can drive this copy. Normal starts never open it.

## What the game page can use

`window.desktop`: `version`, `gpu` {renderer, vendor, api}, `quit()`, `setFullscreen(true)`, `saveReport(object)` (saves a JSON file in the profile's `reports` folder, answers with its path). It is `undefined` in a browser. The page has no other access to the computer: no Node, no files, no internet.

## Build

`desktop/build.sh [output.zip]` on Linux, with node, npm, python3 and unzip. It downloads Electron once, checks it against the checksums from GitHub and from npm, adds the game, gives the program its name and icon, and writes the zip.

| File | |
|---|---|
| `app/main.js` | The window, the file service, the agent runs |
| `app/switches.js` | Reads the command line |
| `app/preload.js` | The bridge behind `window.desktop` |
| `app/pages/` | The messages: no graphics card, no game folder, crashed |
| `brand.mjs` | Name, icon, and closing Electron's back doors |
| `icon.py` | Draws the icon from the game's own bear |
| `READ ME FIRST.txt` | The note for players inside the zip |

To run it from source: `electron desktop/app --windowed=1280x720`. A new Electron version: `ELECTRON_VERSION=x.y.z desktop/build.sh`.
