SCORE 6/10 against Titanfall 2 and Doom (10 = those). The click itself is superb (shot, flash, kick and sound in the same picture), but the starter gun misses people you aim at, light guns do not move what they hit, and a gamepad never feels a close hit.
How measured: Node, 60 steps a second, scripts in /tmp/handguns/ (lib.mjs + a, b, c, d, e, h; run `node /tmp/handguns/c.mjs`). Real CameraRig, ViewModel and Hands, seed 5. In b, c, d, e both toys stand in free air so no wall disturbs; a, h and the "charge" part of e are on the Stadium floor.

One shot at a still body at 12 m (a.mjs). Click to `shot` event: same 16 ms step for all ten guns.
| gun | shot to hit | view climbs | gun moves | body pushed |
|---|---|---|---|---|
| Pew Pistol | 117 ms | 1.5 deg | 7.0 cm | 0 |
| Twins | 117 | 0.9 | 4.8 | 0 |
| Magnum | 0 | 4.0 | 12.4 | 4.3 m |
| Ray Gun | 167 | 2.1 | 7.9 | 3.9 m |
| Popcorn SMG | 200 | 0.4 | 2.3 | 0 |
| Zapper | 67 | 0.4 | 2.7 | 0 |
| Plasma Rifle | 83 | 0.6 | 6.3 | 0.12 m |
| Rattler | 0 | 0.9 | 7.9 | 0.17 m |
| Tripler (burst) | 0 | 2.3 | 12.5 | 0.8 m |
| Longshot (hip, missed) | - | 4.5 | 17.4 | - |

### [A] The gun you start with misses everybody who runs, although you aim right at them
Seen: sight held on the middle of a toy running sideways at 10 m/s (normal run), aiming down the sight, 8 passes per distance (about 30 Pew Pistol shots each). Share of shots that hit at 6 / 10 / 15 / 25 m: Pew Pistol 50 / 0 / 0 / 0 %, Twins 8 / 0 / 0 / 0, Ray Gun, Popcorn 0 / 0 / 0 / 0, Zapper 100 / 1 / 0 / 0, Plasma 100 / 6 / 0 / 0. Magnum, Rattler, Tripler: 100 % everywhere (`node /tmp/handguns/b.mjs`). A practised player leads the target; a beginner does what the ring says and gets nothing. On a gamepad it is worse: the aim help pulls you onto the body (input.js:108), which is where the bolt will miss.
Cause: js/game/combat.js:315 launches along the aim; bolts fly 56 to 140 m/s; the forgiving radius (line 213) is only .24 m. Doubling the speed is not enough: at 170 m/s the Pew Pistol gets 85 % at 10 m and 0 % at 15 m (same script).
Fix: people's bolts leave a little ahead, only when the ring is ON the body, so whoever leads by hand is untouched. New function, called once in fireShot after the `shot` event and before the pellet loop, when `a.isMe && (def.proj?.speed||0)>=50 && kind!=='hitscan'`:
`function ahead(a,s,o,d){const h=G.world?.actorRay?.(o,d,45,[a],.3),v=h?.actor;if(!v||mates(a,v))return;const L=h.dist,w=G.world.ray(o,d,L);if(w)return;const t=L/s.speed;d.multiplyScalar(L);d.x+=v.vel.x*t;d.z+=v.vel.z*t;d.normalize()}` with d = d0.
Tried through the `shot` event (its dir is the same vector, same formula, body test by angle): hits at 10 / 20 / 30 m become 100 / 100 / 100 % for Pew Pistol, Twins, Ray Gun, Zapper, Plasma and 100 / 100 / 92 for Popcorn (`node /tmp/handguns/c.mjs`, "lead 1"). With .8 instead of 1 the far shots stay a skill: Pew Pistol 100 / 97 / 37. I would take .8. Rivals keep their own aim.
Check: b.mjs again: Pew Pistol over 90 % at 10 and 15 m. File: js/game/combat.js

### [A] On a gamepad you never feel that you hit
Seen: hits against hit rumbles really sent to the pad, target at 6 m: Pew Pistol 10 hits, 0 felt. Twins 14, 0. Magnum 4, 0. Popcorn 32, 1. Zapper 28, 0. Plasma 18, 0. Rattler 19, 0. Tripler 15, 0. At 15 m only the Pew Pistol (10 of 10) and the Plasma Rifle (16 of 17) get through (`node /tmp/handguns/e.mjs`, clock tied to game time). The game is made for a sofa with gamepads.
Cause: js/input.js:142: a weaker shake never interrupts a stronger one. The shot (line 322) shakes with .6 to 1.1 for 45 + 45 x kick ms, the hit (line 323) asks for .15 to .28 in the same moment and is thrown away.
Fix: line 323, own hits that are not melee: `const H=h(e.a);if(H){H.rumT=0;H.rumble(e.head?.5:.3,e.head?1:.8,e.head?90:60)}`. A hit then feels sharp and light, a miss dull. Keep it out for burn and poison ticks, and at most once per step (shotguns).
Check: e.mjs: felt hits = hits for semi-automatic guns. Then with a real pad: eyes closed, can you tell hit from miss? File: js/input.js

### [B] Light guns do not move the body at all, the Rattler blows it across the yard
Seen: a rival charges you, you land 100 damage. He is set back: Pew Pistol 0.00 m, Rattler 5.64 m (`node /tmp/handguns/h.mjs`). Emptying Twins, Popcorn or Zapper into a charging body with endless health: 4.46 m left after .8 s, exactly as if you had not fired (Zapper 4.47; e.mjs "charge"). The toy flashes and wobbles, but he keeps coming. This is why those guns feel like water pistols.
Cause: js/game/combat.js:58, a cliff: only pushes over 1.5 m/s set `knocked`; below that the legs cancel the push in one step. Knock .43 is the edge (KNOCK 3.5 x knock): Pew .4, Twins .28, Popcorn and Zapper .25 fall below, Plasma .45 and Rattler .6 are above, and automatic fire renews it with every bullet.
Fix: line 58 becomes `if(s>1.5)v.knocked=Math.max(v.knocked||0,clamp(s*.05,.12,.6));else if(s>.8)v.knocked=Math.max(v.knocked||0,.04)`. With .03 to .05 s, 100 damage sets him back .2 m (Pew, Twins, Popcorn) and .29 m (Zapper): you see him stumble, nobody is locked up. Pew Pistol knock .4 -> .6 gives .58 m, good for the gun of the first minute. Rattler: lowering knock to .44 only gives 4.75 m; the renewal is the problem, so do not renew within .25 s when the gun fires faster than 400 a minute.
Check: h.mjs: every gun between .2 and 1.5 m per 100 damage, Magnum and Longshot more. File: js/game/combat.js (and js/weapons/PewPistol.js)

### [B] Clicks that vanish without a sound: end of the reload, start of the draw
Seen: a click while rounds are left cuts the reload short, as it should. But in the last fifth of the reload it does nothing at all, no shot, no click sound: Ray Gun 1666 to 1866 ms, Magnum 1433 to 1549, Longshot 1350 to 1466, Tripler 1266 to 1366, Twins 1033 to 1066, Pew 950 to 966. The same after a weapon change: the first 216 ms with the Longshot, 83 with Ray Gun and Tripler, 50 with Magnum and Twins (c.mjs, every 16 ms tried). That is the click of somebody in panic.
Cause: js/game/combat.js:321: from 80 % on the press is only remembered for BUFFER = .2 s; line 325: the draw blocks until 85 %, also with only .2 s of memory.
Fix: when a press comes during a reload over .8 or during a draw, remember it until the gun is ready: `w.buf=Math.max(BUFFER,w.reload>=.8?(1-w.reload)*s.reload+.05:0,w.equip<.85?(.85-w.equip)*def.equip/(s.swap||1)+.05:0)`. The longest wait is .47 s (Longshot draw).
Check: c.mjs prints "clicks lost in first 0 ms" and "none" for all six. File: js/game/combat.js

### [B] Out of a sprint the first shot leaves a gun that points sideways
Seen: angle between barrel and view when you fire while sprinting, picture by picture (60 a second): Pew Pistol 28, 22, 19, 16, 13, 11, 9 ... 3 degrees; Rattler 25, 19, 16, 13, 12, 10; Longshot 32, 30, 30, 30, 29, 27, 24, 21, 18, 14, 11 (d.mjs). The bullet goes to the ring, flash and barrel point past it for 100 ms, 200 with the Longshot. In a game where you sprint all the time this is most first shots. Doom and Titanfall show the gun straight at the first flash. Measured only, not seen in a picture.
Cause: js/game/viewmodel.js:183: the sprint pose fades with rate 30 and nothing snaps it on the shot; shoot() (line 151) kicks the gun on top of the pose.
Fix: in shoot(), before the kick: `this.sprint*=.15;`. The shot comes before the pose in the same step, so the very first flash is straight, and the snap reads as part of the kick.
Check: d.mjs "sprint-out": first number under 10 for Pew, Rattler, Popcorn. File: js/game/viewmodel.js

### [B] The magazine runs out without warning
Seen: nothing in the sound code reads how many rounds are left; the last bullet sounds like the first. The only hint is the small number in the corner turning colour below a third (class `low`, hud.js:160), and you are looking at the enemy. Titanfall 2 and Doom let you hear it.
Cause: js/sfx/combat.js, gun() (from line 192): `a.weapon.ammo` is not used.
Fix: for people, with mag >= 10 and not in the Playground: the last 5 rounds add a dry metal tick over the shot, `v.tone({type:'triangle',f:1500+180*(5-left),t:.03,g:.22}).noise({f:3400,q:4,t:.012,g:.3})`, each a little higher; the very last one also gets `clack` from the same file at 40 ms.
Check: empty a Rattler with closed eyes, stop at the last bullet. File: js/sfx/combat.js

### [B] The two small rapid guns kick the same
Seen: held for 1 s: Popcorn SMG climbs 3.9 deg, gun back 1.5 cm on average, shake .13; Zapper 4.0 deg, 1.4 cm, .11. In the hands that is one gun with two paint jobs. Rattler 5.0 deg, 3.5 cm, .32; Plasma Rifle 3.8, 2.8, .28 (e.mjs "hold 1 s").
Cause: kick .55 against .5 and recoil [.35,.5] against [.4,.35] (Popcorn line 18 and 21, Zapper line 19 and 23).
Fix: give each its own hand. Popcorn = a bucking popcorn machine: kick .55 -> .85, recoil [.3,.9] (rattles sideways). Zapper = a smooth hose: kick .5, recoil [.55,.1] (climbs in a straight line you can learn).
Check: e.mjs: Popcorn gun back at least 2.2 cm, Zapper unchanged. Then hold both on a wall: a wide cloud against a line. File: js/weapons/PopcornSMG.js, js/weapons/Zapper.js

### [C] A perfect Tripler burst leaves the rival with 10 health
Seen: "land all three", 3 x 30 = 90 of 100. All three on the body at 5 m still needs a second burst: 516 ms, slower than Popcorn (347) and Rattler (316) (d.mjs). One headshot among the three does knock out (117), so skill is paid, but the card promises something else.
Cause: js/weapons/Tripler.js:19 to 20. Fix: change the words, not the balance: "Three-round bursts\none to the head ends it". Whether 34 damage is healthy is for @balance14. Check: read the card. File: js/weapons/Tripler.js

### [C] The Pew Pistol flash ends as a red rubber band
Seen: strip-05.jpg, once: a thin, wobbly red loop about 170 pixels wide hangs round the barrel, bigger than the flash. It looks drawn by hand, next to a moulded toy gun.
Cause: js/fx/muzzle.js, shader branch `vT<1.5` (ring radius .6 to .9, thinning with age) and line 99. Fix: ring radius `.45+.25*sqrt(vAge)`, and let it end sooner: alpha `1-u**1.5` -> `(1-u)**1.5`. Check: `view.html` does not show flashes, take one real match picture while firing. File: js/fx/muzzle.js

KEEP:
1. The click: shot, flash, kick, sound in the same 16 ms step for every gun, also straight out of a sprint. No waiting anywhere. The view kick turns the real aim and gives 90 % back.
2. The hit sound: a tuned mallet that climbs with damage, streak and how weak the rival is, and carves its own hole in the noise (code read, not heard). The knockout freeze of 50 ms and the red double ring.
3. The honest ring: for one-bullet guns it is the cone the bullets use, as long as it is small (up to 11 pixels; wider ones, like the Longshot from the hip, are drawn smaller on purpose, hud.js `squeeze`). And aiming on a gamepad: pulling the trigger 1 to 2 m beside somebody at 15 m brings you to within .13 to .33 m, at 3 m it does nothing. Helpful, never a robot.

NOT SEEN: sound with my ears (only the code). A real gamepad in a hand. Frame by frame pictures of a shot: my one picture (view.html, Pew Pistol) did not come back within 200 s, so looks come from strip-05, 08, 14, 16 and gun-AssaultRifle only. The reel's gun-PewPistol, gun-Longshot, gun-Minigun and gun-Vortex show other guns than their names say (the bot had switched), so I never saw Magnum, Twins, Ray Gun, Zapper or the Longshot scope in play. Zombies as targets (they have their own legs). Split screen.
