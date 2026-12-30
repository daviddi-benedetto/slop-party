// Card effects and the deck: what every power-up does to an actor's numbers, and which cards a knockout offers.
// Order of play: baseStats(gun) -> each card in pick order -> clamps = actor.stats. Metres, seconds, degrees where said.
import {G} from './state.js';import {bus,clamp} from '../util.js';import {playFn} from '../audio.js';import {WEAPONS,WEAPON_IDS,TIERS} from '../weapons/index.js';

/** Fresh numbers for a body holding `def` (null = empty hands), before any card. The comment says who reads each field. */
export function baseStats(def){
 const p=def?.proj||{},melee=!!def&&(def.cls==='melee'||p.kind==='melee'),swing=def?.melee||{};
 return{
  // --- body ---
  maxHp:100,              // match, combat, hud: full health
  scale:1,                // refreshStats -> actor.scale: body size (puppet, camera, physics)
  taken:1,                // combat: multiplies damage received
  regen:0,                // combat: health per second
  thorns:0,               // combat: share of damage received that goes back to the attacker
  bubble:0,               // combat, auras: >0 = a bubble eats one hit, back after this many seconds (status.bubble 1 = up)
  secondWinds:0,          // combat: lethal hits survived per life (left: status.winds)
  adrenaline:0,           // haste(a): bonus speed and fire rate below 40% health
  drones:0,               // combat (shoots), auras (draws): buddy drones
  martyr:0,               // combat: blast radius (m) when YOU are knocked out, 75 damage
  corpseBomb:0,           // combat: blast radius (m) when you knock someone out, 65 damage
  // --- movement (all read by movement.js) ---
  moveSpeed:def?.move||1, // run/sprint multiplier, the gun's weight already included; multiply by haste(a) too
  jump:1,                 // jump speed multiplier
  maxJumps:2,             // jumps before landing (2 = double jump)
  gravity:1,              // gravity multiplier
  slideBoost:1,           // slide AND dash speed multiplier
  dashCd:3,               // seconds between dashes (hud too)
  dashInvuln:false,       // combat: no damage while dash.t > 0
  wallRunTime:1.6,        // seconds on one wall
  jetpack:0,              // seconds of fuel, 0 = none; full again on the ground (hud too)
  stomp:0,                // combat/movement: damage for landing on a head, then a big bounce up
  slam:0,                 // movement (crouch in the air = dive), combat: shockwave damage, 3.8 m radius
  // --- gun (all read by combat.js; hud reads mag; viewmodel reads zoom, redDot) ---
  melee,                  // the held weapon is swung, not fired (no magazine)
  damage:def?.damage||0,  // per pellet; for a melee weapon the same as meleeDamage
  head:def?.head||1.5,    // headshot multiplier
  auto:!!def?.auto,       // fires on while the trigger is held; no card changes that
  interval:60/Math.max(1,def?.rpm||60/(swing.time||.5)),   // seconds between shots; divide by haste(a)
  burst:def?.burst||1,    // shots per trigger pull
  mag:Math.max(1,def?.mag||1),
  reload:def?.reload||1,  // seconds
  spinup:def?.spinup||0,  // seconds before the first shot
  pellets:Math.max(1,def?.pellets||1),
  spread:def?.spread||0,  // hip spread, degrees
  adsSpread:def?.adsSpread??.3,   // spread multiplier while fully aimed (the Longshot: wild from the hip, dead straight through the scope)
  zoom:def?.zoom||1,      // field-of-view multiplier while aimed (input, camera)
  redDot:false,           // viewmodel: put a red dot on the sight
  range:def?.range||60,   // m
  falloff:def?.falloff?[...def.falloff]:null,              // [start m, end m, min scale] or null
  // --- what flies out (combat; fx/shots and fx/impacts read size) ---
  speed:p.speed||140,     // m/s (instant guns: only used when `physical`)
  drop:p.gravity||0,      // m/s², bullet drop
  size:1,                 // multiplies proj.radius and the look of the shot
  bounces:p.bounces||0,   // wall bounces left in a fresh bullet
  bounceDmg:p.bounceDmg||0,   // damage added per bounce (.4 = +40% each)
  pierce:p.pierce||0,     // enemies it passes through
  explode:p.explode||0,   // blast radius, m
  sticky:p.sticky||0,     // fuse in seconds once stuck, 0 = does not stick
  cluster:p.cluster||0,   // bomblets thrown by the blast
  pull:p.pull||0,         // m, sucks enemies in
  homing:p.homing||0,     // turn rate, rad/s
  chain:p.chain||0,       // extra enemies lightning jumps to, half damage each
  frags:0,                // splinters when a shot hits the WORLD, 45% damage each
  physical:false,         // an instant gun must fire a real flying bullet, because a card bounces, steers, sticks or swells it
  // --- on hit, on knockout (combat) ---
  knock:def?.knock||0,    // shove, same scale as def.knock (1 = about 3 m/s)
  lifesteal:0,            // share of damage dealt that heals you
  burn:p.burn||0,         // fire damage per second
  poison:0,               // share of the hit dealt again as poison over 3 s
  frost:p.frost||0,       // 0..1 slow for 2 s
  killHeal:0,             // health per knockout
  killReload:false,       // full magazine on a knockout
  // --- damage bonuses: damageMult(a,victim,…) adds them up ---
  overcharge:0,           // last round in the magazine
  giantSlayer:0,          // against the match leader
  rampage:0,              // per knockout this life (actor.streak), 5 at most
  speedDmg:0,             // at 16 m/s, less when slower
  airDmg:0,               // while off the ground
  // --- shield (combat; hud and auras read blockCd, blockTime) ---
  blockCd:4,              // seconds before it can go up again
  blockTime:1.5,          // seconds it stays up
  blockHeal:0,            // health per blocked hit
  blockWave:0,            // damage of the shockwave a block sets off, 4.8 m radius
  blockEmpower:0,         // raising it charges your next shot (status.empower) by this much
  blockBlink:0,           // raising it teleports you this many metres the way you move
  blockFrost:0,           // raising it freezes enemies within this many metres
  blockPull:0,            // raising it yanks in enemies within this many metres
  blockBurst:0,           // raising it fires this many of your bullets in a ring
  blockEcho:false,        // everything "raising it" does happens again .4 s later
  blockReload:false,      // raising it fills the magazine
  // --- melee (combat, viewmodel): the knife, or the melee weapon you hold ---
  meleeDamage:55,         // per hit, final
  meleeCd:melee?60/Math.max(1,def.rpm||60/(swing.time||.5)):.5,   // seconds per swing, final
  meleeReach:swing.reach||1.9,   // m
  meleeMult:1,meleeBonus:0,      // private: folded into meleeDamage at the end
  backstab:0,             // extra share from behind (2 = triple damage)
  meleeKnock:0,           // m/s the victim is thrown away, plus about 3 up
  parry:false,            // the first .3 s of a swing bats bullets back
  meleeHeal:0,            // health for a melee knockout, which also fills the magazine
  meleeCharge:0,          // m, lunge forward with each swing
  // --- draft (match, draft) ---
  draw:3}}                // cards offered after a knockout

/** needs: 'mag' = pointless without a magazine, 'bullet' = pointless for blades, flames and lightning. max = copies that still do something. */
const card=(id,name,icon,rarity,desc,apply,o={})=>({id,name,icon,rarity,desc,once:o.max===1,max:o.max||99,needs:o.needs||null,apply});
export const CARDS=[
 // ---- common ----
 card("BiggerMag","Bigger Mag",'ammo','common',"+50% magazine size",s=>{s.mag=Math.ceil(s.mag*1.5)},{needs:'mag'}),
 card("QuickHands","Quick Hands",'ammo','common',"35% faster reload",s=>{s.reload*=.65},{needs:'mag',max:5}),
 card("HollowPoints","Hollow Points",'star','common',"+25% damage",s=>{s.damage*=1.25}),
 card("FastFeet","Fast Feet",'speed','common',"+20% move speed",s=>{s.moveSpeed*=1.2},{max:5}),
 card("Beefy","Beefy",'heart','common',"+40 max health",s=>{s.maxHp+=40}),
 card("SpringLegs","Spring Legs",'jump','common',"+18% jump power",s=>{s.jump*=1.18},{max:5}),
 card("HotBarrel","Hot Barrel",'bolt','common',"+30% fire rate",s=>{s.interval/=1.3},{max:6}),
 card("HighVelocity","High Velocity",'speed','common',"+50% bullet speed\n+10% damage",s=>{s.speed*=1.5;s.damage*=1.1},{needs:'bullet'}),
 card("Marksman","Marksman",'target','common',"60% tighter spread\n+20% bullet speed",s=>{s.spread*=.4;s.speed*=1.2},{needs:'bullet',max:3}),
 card("Scavenger","Scavenger",'heart','common',"Heal 35 on every KO",s=>{s.killHeal+=35}),
 card("FeatherFall","Feather Fall",'jump','common',"30% lower gravity\n+10% jump power",s=>{s.gravity*=.7;s.jump*=1.1}),
 card("QuickGuard","Quick Guard",'shield','common',"Shield recharges 35% faster",s=>{s.blockCd*=.65},{max:4}),
 card("RedDotSight","Red Dot Sight",'target','common',"Aiming halves your spread\nand zooms in 1.3x",s=>{s.redDot=true;s.adsSpread*=.5;s.zoom=Math.min(s.zoom,.77)},{needs:'mag'}),
 card("SlideBoost","Slide Boost",'speed','common',"Slides and dashes\nare 35% faster",s=>{s.slideBoost*=1.35},{max:4}),
 card("LongGuard","Long Guard",'shield','common',"Your shield lasts\ntwice as long",s=>{s.blockTime*=2},{max:3}),
 card("ReloadGuard","Reload Guard",'ammo','common',"Shielding instantly\nreloads your weapon",s=>{s.blockReload=true},{needs:'mag',max:1}),
 card("BrassKnuckles","Brass Knuckles",'star','common',"+70% melee damage",s=>{s.meleeMult*=1.7}),
 card("QuickJab","Quick Jab",'bolt','common',"Melee 35% faster,\nhits 48% harder",s=>{s.meleeCd/=1.35;s.meleeMult*=1.48},{max:2}),
 card("LongArms","Long Arms",'target','common',"+45% melee reach",s=>{s.meleeReach*=1.45},{max:4}),
 // ---- rare ----
 card("WallRunner","Wall Runner",'speed','rare',"Wall runs last 70% longer\n+10% move speed",s=>{s.wallRunTime*=1.7;s.moveSpeed*=1.1}),
 card("HealingGuard","Healing Guard",'heart','rare',"Blocking a hit\nheals you for 25",s=>{s.blockHeal+=25}),
 card("ShockGuard","Shock Guard",'boom','rare',"Blocking releases a\ndamaging shockwave",s=>{s.blockWave+=22}),
 card("Bouncy","Bouncy",'bounce','rare',"Bullets bounce 2 more times",s=>{s.bounces+=2},{needs:'bullet'}),
 card("Ricochet","Ricochet",'bounce','rare',"+1 bounce, and every bounce\nadds 40% damage",s=>{s.bounces+=1;s.bounceDmg+=.4},{needs:'bullet'}),
 card("Buckshot","Buckshot",'boom','rare',"+3 pellets per shot\n+35% damage in total",s=>{const n=s.pellets;s.pellets+=3;s.damage*=1.35*n/(n+3);s.spread+=1.6},{needs:'bullet'}),
 card("Vampire","Vampire",'heart','rare',"Heal for 25% of damage dealt",s=>{s.lifesteal+=.25}),
 card("DoubleJump","Triple Jump",'jump','rare',"One more jump in mid-air",s=>{s.maxJumps+=1}),
 card("Regeneration","Regeneration",'heart','rare',"Constantly regenerate 6 HP/s",s=>{s.regen+=6}),
 card("ToxicRounds","Toxic Rounds",'drop','rare',"Hits poison for +40% damage over 3s",s=>{s.poison+=.4}),
 card("FrostRounds","Frost Rounds",'drop','rare',"Hits slow enemies by 35% for 2s",s=>{s.frost=1-(1-s.frost)*.65},{max:3}),
 card("BigBullets","Big Bullets",'target','rare',"Huge bullets, +20% damage\n-15% bullet speed",s=>{s.size*=2;s.damage*=1.2;s.speed*=.85},{needs:'bullet'}),
 card("DashMaster","Dash Master",'speed','rare',"Dash recharges twice as fast",s=>{s.dashCd*=.5},{max:3}),
 card("GhostDash","Ghost Dash",'speed','rare',"Nothing can hurt you\nwhile you dash",s=>{s.dashInvuln=true;s.dashCd*=.85}),
 card("ThickSkin","Thick Skin",'shield','rare',"Take 20% less damage",s=>{s.taken*=.8},{max:4}),
 card("Thorns","Thorns",'shield','rare',"Attackers take 25% of the\ndamage they deal to you",s=>{s.thorns+=.25}),
 card("HeavyHitter","Heavy Hitter",'star','rare',"Hits knock enemies back\n+10% damage",s=>{s.knock+=1.4;s.damage*=1.1}),
 card("PiercingRounds","Piercing Rounds",'target','rare',"Bullets pass through\none more enemy",s=>{s.pierce+=1},{needs:'bullet'}),
 card("Adrenaline","Adrenaline",'bolt','rare',"Below 40% health: +35%\nspeed and fire rate",s=>{s.adrenaline+=.35}),
 card("LastRound","Last Round",'star','rare',"The last round in each\nmagazine deals +150% damage",s=>{s.overcharge+=1.5},{needs:'mag'}),
 card("FreshMag","Fresh Mag",'ammo','rare',"Every KO instantly\nreloads your weapon",s=>{s.killReload=true},{needs:'mag',max:1}),
 card("GiantSlayer","Giant Slayer",'crown','rare',"+40% damage against\nwhoever is in the lead",s=>{s.giantSlayer+=.4}),
 card("Empower","Empower",'star','rare',"After you shield, your next\nshot deals +120% damage",s=>{s.blockEmpower+=1.2}),
 card("BlinkGuard","Blink Guard",'speed','rare',"Shielding teleports you\n8 m the way you move",s=>{s.blockBlink+=8}),
 card("FrostGuard","Frost Guard",'drop','rare',"Shielding freezes every\nenemy within 7 m",s=>{s.blockFrost=s.blockFrost?s.blockFrost+2:7}),
 card("VacuumGuard","Vacuum Guard",'target','rare',"Shielding yanks nearby\nenemies towards you",s=>{s.blockPull=s.blockPull?s.blockPull+3:11}),
 card("ChainLightning","Chain Lightning",'bolt','rare',"Hits arc to 2 nearby\nenemies for half damage",s=>{s.chain+=2}),
 card("Shrapnel","Shrapnel",'boom','rare',"Bullets that hit a wall\nburst into 4 fragments",s=>{s.frags+=4},{needs:'bullet'}),
 card("Tiny","Tiny",'speed','rare',"Shrink to 65% size: harder to hit\n+12% speed, -20% max health",s=>{s.scale*=.65;s.moveSpeed*=1.12;s.maxHp*=.8},{max:2}),
 card("Giant","Giant",'shield','rare',"Grow to 140% size\n+60 max health, +20% damage",s=>{s.scale*=1.4;s.maxHp+=60;s.damage*=1.2},{max:2}),
 card("GoombaStomp","Head Stomp",'jump','rare',"Land on someone's head:\n70 damage and a big bounce",s=>{s.stomp+=70}),
 card("GroundSlam","Ground Slam",'boom','rare',"Crouch high in the air to dive:\nshockwave where you land",s=>{s.slam+=45}),
 card("SpeedDemon","Speed Demon",'speed','rare',"Up to +60% damage\nthe faster you move",s=>{s.speedDmg+=.6}),
 card("SkyHunter","Sky Hunter",'jump','rare',"+50% damage while\nyou are in the air",s=>{s.airDmg+=.5}),
 card("Backstab","Backstab",'skull','rare',"Melee hits from behind\ndeal triple damage",s=>{s.backstab+=2}),
 card("Haymaker","Haymaker",'boom','rare',"Melee hits launch\nenemies across the room",s=>{s.meleeKnock+=10.5;s.meleeBonus+=10}),
 card("Parry","Parry",'shield','rare',"Swinging bats bullets back\nfor a split second",s=>{s.parry=true},{max:1}),
 card("Bloodthirst","Bloodthirst",'heart','rare',"A melee KO heals you for 70\nand refills your magazine",s=>{s.meleeHeal+=70}),
 // ---- epic ----
 card("Jetpack","Jetpack",'jump','epic',"Hold jump in the air to fly,\nrefuels on the ground",s=>{s.jetpack=s.jetpack?s.jetpack*1.4:1.8}),
 card("ExplosiveRounds","Explosive Rounds",'boom','epic',"Bullets explode on impact\n-20% fire rate",s=>{s.explode+=2.4;s.interval/=.8},{needs:'bullet'}),
 card("Homing","Homing",'target','epic',"Bullets steer toward enemies\n-25% damage",s=>{s.homing+=2.4;s.damage*=.75},{needs:'bullet'}),
 card("GlassCannon","Glass Cannon",'skull','epic',"+70% damage\n-40% max health",s=>{s.damage*=1.7;s.maxHp*=.6}),
 card("Juggernaut","Juggernaut",'shield','epic',"+80 max health\n-15% move speed",s=>{s.maxHp+=80;s.moveSpeed*=.85}),
 card("Overdrive","Overdrive",'bolt','epic',"+35% fire rate, twice the\nmagazine, 30% faster reload",s=>{s.interval/=1.35;s.mag*=2;s.reload*=.7;s.spread+=.7}),
 card("Deadeye","Deadeye",'target','epic',"+80% damage, 2x bullet speed,\nno bullet drop, -45% fire rate",s=>{s.damage*=1.8;s.speed*=2;s.drop=0;s.interval/=.55},{needs:'bullet'}),
 card("BubbleShield","Bubble Shield",'shield','epic',"A bubble blocks one hit\nand recharges in 12 seconds",s=>{s.bubble=s.bubble?s.bubble*.6:12},{max:3}),
 card("SecondWind","Second Wind",'heart','epic',"Once per life, survive a\nlethal hit with 1 health",s=>{s.secondWinds+=1},{max:3}),
 card("Rampage","Rampage",'skull','epic',"+15% damage per KO\nuntil you die (max +75%)",s=>{s.rampage+=.15}),
 card("LuckyDraw","Lucky Draw",'star','epic',"Choose from one more card\nevery time you are KO'd",s=>{s.draw+=1},{max:2}),
 card("RadiantGuard","Radiant Guard",'boom','epic',"Shielding fires a ring\nof 12 of your bullets",s=>{s.blockBurst+=12},{needs:'bullet',max:3}),
 card("EchoGuard","Echo Guard",'shield','epic',"Every shield repeats itself\na moment later, for free",s=>{s.blockEcho=true},{max:1}),
 card("BuddyDrone","Buddy Drone",'target','epic',"A little drone follows you\nand shoots nearby enemies",s=>{s.drones+=1},{max:5}),
 card("Martyr","Martyr",'skull','epic',"When you are KO'd you explode:\nup to 75 damage all around",s=>{s.martyr=s.martyr?s.martyr+1:5.5}),
 card("ChainReaction","Chain Reaction",'skull','epic',"Enemies you KO explode\nand hurt their friends",s=>{s.corpseBomb=s.corpseBomb?s.corpseBomb+1:5}),
 card("StickyRounds","Sticky Rounds",'boom','epic',"Bullets stick, then explode\n-20% fire rate",s=>{s.sticky=s.sticky||.6;s.explode=Math.max(s.explode,2.2);s.interval/=.8},{needs:'bullet',max:1}),
 card("BullRush","Bull Rush",'speed','epic',"Melee lunges you 6 m forward\n+40% melee damage",s=>{s.meleeCharge+=6;s.meleeMult*=1.4}),
];
const byId=Object.fromEntries(CARDS.map(c=>[c.id,c]));

/** Card frame colours, same shape as TIERS: RARITY.common.c, RARITY.common.name. */
export const RARITY={common:{name:'Common',c:'#4ab276'},rare:{name:'Rare',c:'#3a98e8'},epic:{name:'Epic',c:'#a85cda'},weapon:{name:'Weapon',c:'#ec564a'}};
const ICON={pistol:'star',smg:'bolt',rifle:'target',sniper:'target',shotgun:'boom',heavy:'boom',staff:'bolt',melee:'skull',thrown:'target'};
const weaponCard=id=>{const w=WEAPONS[id];if(!w)return null;const tier=clamp(w.tier|0,0,4);
 return byId['Weapon_'+id]||=({id:'Weapon_'+id,name:w.name,icon:ICON[w.cls]||'bolt',rarity:'weapon',desc:w.desc,once:false,max:99,needs:null,apply:null,weapon:id,tier,color:TIERS[tier].c,label:TIERS[tier].name})};
/** One card per loaded weapon: {…, rarity:'weapon', weapon:'RayGun', tier, color, label}. Picking one means giveWeapon(a, card.weapon). */
export const weaponCards=()=>WEAPON_IDS.map(weaponCard).filter(Boolean);
/** Any card by id, power-up or 'Weapon_<Id>'; null when unknown. */
export const cardById=id=>byId[id]||(typeof id==='string'&&id.startsWith('Weapon_')?weaponCard(id.slice(7)):null);

/** The gun plus every card (ids, in pick order) = final stats. Never throws on unknown ids; never allocates more than the one object. */
export function computeStats(def,cards){
 const s=baseStats(def),v0=s.speed;
 if(cards)for(const id of cards)byId[id]?.apply?.(s);
 // Instant guns have no bullet to speed up: faster bullets reach further there instead.
 if(def&&s.speed!==v0){const k=s.speed/v0;s.range*=k;if(s.falloff){s.falloff[0]*=k;s.falloff[1]*=k}}
 s.physical=def?.proj?.kind==='hitscan'&&(s.bounces>0||s.homing>0||s.sticky>0||s.size>1.25);
 // Blades: gun cards that raise damage or fire rate sharpen and speed up the blade, melee cards too, so both buttons agree.
 if(s.melee){s.meleeDamage=s.damage;s.meleeCd*=s.interval/(60/Math.max(1,def.rpm||60/(def.melee?.time||.5)))}
 s.meleeDamage=s.meleeDamage*s.meleeMult+s.meleeBonus;
 // Faster than a gun (or an arm) can go: the surplus becomes damage, so the third Overdrive still pays.
 if(s.interval<.03)s.damage*=.03/s.interval;if(s.meleeCd<.14)s.meleeDamage*=.14/Math.max(.02,s.meleeCd);
 s.maxHp=Math.round(clamp(s.maxHp,20,900));s.scale=clamp(s.scale,.45,2);s.taken=clamp(s.taken,.15,3);
 s.interval=clamp(s.interval,.03,5);s.reload=clamp(s.reload,.15,8);s.mag=clamp(Math.round(s.mag),1,999);
 s.pellets=Math.min(s.pellets,24);s.spread=clamp(s.spread,0,24);s.size=Math.min(s.size,6);s.speed=clamp(s.speed,4,600);s.explode=Math.min(s.explode,14);
 s.moveSpeed=clamp(s.moveSpeed,.35,2.4);s.jump=Math.min(s.jump,2.2);s.gravity=clamp(s.gravity,.25,2);s.slideBoost=Math.min(s.slideBoost,2.5);
 s.dashCd=clamp(s.dashCd,.35,15);s.blockCd=clamp(s.blockCd,.5,15);s.blockTime=Math.min(s.blockTime,8);s.meleeCd=clamp(s.meleeCd,.14,3);s.meleeReach=Math.min(s.meleeReach,8);
 s.frost=Math.min(s.frost,.8);s.homing=Math.min(s.homing,14);s.drones=Math.min(s.drones,5);s.blockBurst=Math.min(s.blockBurst,36);s.draw=clamp(s.draw,1,5);
 if(s.bubble)s.bubble=Math.max(s.bubble,1.5);
 if(s.melee){s.damage=s.meleeDamage;s.interval=s.meleeCd}
 return s}

/** Call after every change of gun or cards: sets a.stats, health maximum (same share of health) and body size. A used second wind stays used. */
export function refreshStats(a){
 const old=a.stats,s=computeStats(a.weapon?.def,a.cards);for(const f of a.mods||[])f(s,a.weapon?.def,a);const k=clamp(a.hp/Math.max(1,a.maxHp),0,1),st=a.status||={};
 a.stats=s;a.maxHp=s.maxHp;a.hp=s.maxHp*k;
 const eye=a.eye/(a.scale||1);a.scale=s.scale;a.height=1.65*s.scale;a.radius=.4*s.scale;a.eye=(eye>.5?eye:1.42)*s.scale;
 st.winds=clamp((st.winds||0)+s.secondWinds-(old?.secondWinds||0),0,s.secondWinds);
 if(!s.bubble)st.bubble=0;else if(!old?.bubble){st.bubble=1;st.bubbleT=0}
 return s}
/** Call on every spawn, after the cards are in place: full health, fresh bubble and second winds, no charge. */
export function resetLife(a){const s=refreshStats(a),st=a.status;a.hp=a.maxHp;st.winds=s.secondWinds;st.empower=false;st.bubble=s.bubble?1:0;st.bubbleT=0;a.lifeKos=0;return s}

/** Adrenaline: multiply run speed by it, divide the fire interval by it. 1 when it is not active. */
export const haste=a=>{const k=a.stats?.adrenaline;return k&&a.hp<=a.maxHp*.4?1+k:1};
/** All situational damage bonuses of a against v (v may be null). o.last = this was the last round, o.empower = the shield charge was spent on it. */
export function damageMult(a,v,o){const s=a?.stats;if(!s)return 1;let m=1;
 if(s.rampage)m+=s.rampage*Math.min(5,a.streak||0);
 if(s.speedDmg)m+=s.speedDmg*clamp(Math.hypot(a.vel.x,a.vel.y,a.vel.z)/16,0,1);
 if(s.airDmg&&!a.onGround)m+=s.airDmg;
 if(o?.last)m+=s.overcharge;
 if(o?.empower)m+=s.blockEmpower;
 if(s.giantSlayer&&v&&v!==a&&isLeader(v))m*=1+s.giantSlayer;
 return m}
/** True when nobody has more knockouts than v, and v has at least one. */
export function isLeader(v){if(!v?.kos)return false;for(const o of G.actors)if(o.kos>v.kos)return false;return true}

// ---- the deck ----
const WEIGHT={common:60,rare:30,epic:12},WEAPON_WEIGHT=242;   // all weapon cards together: about one hand in four has one
/** Catch-up: +1 for whoever is last, 0 in the middle or when all are level, -1 for the leader. */
export function catchUp(a){let below=0,n=0;for(const o of G.actors)if(o!==a){n++;below+=o.kos<a.kos?1:o.kos===a.kos?.5:0}return n?1-2*below/n:0}
const isBullet=def=>!def||['hitscan','bolt','ball','rocket','disc'].includes(def.proj?.kind);
/** Can this card still do something for this actor? (playground may use it to grey cards out) */
export function cardUseful(a,c){const def=a.weapon?.def;
 if(c.weapon)return c.weapon!==def?.id&&!a.slots?.includes(c.weapon)&&c.tier>=(def?.tier||0);   // never a step down, never a gun you carry
 let have=0;if(a.cards)for(const id of a.cards)if(id===c.id)have++;
 if(have>=c.max)return false;
 if(c.needs==='mag'&&def&&(def.cls==='melee'||def.proj?.kind==='melee'))return false;
 return c.needs!=='bullet'||isBullet(def)}
/**
 * Deal n different cards (default: the actor's own draw count). At most one weapon card, in a random place.
 * Behind: about twice the epics and better guns; leading: the reverse. Cards from the last hand come up less often, so every draft feels new.
 */
export function drawHand(a,n=a.stats?.draw||3){
 const cu=catchUp(a),pool=[],w=[],guns=weaponCards(),each=WEAPON_WEIGHT/Math.max(1,guns.length),hand=[];
 const add=(c,x)=>{if(cardUseful(a,c)){pool.push(c);w.push(x*(a.lastHand?.includes(c.id)?.25:1))}};
 for(const c of CARDS)add(c,WEIGHT[c.rarity]*(c.rarity==='common'?1-.35*cu:c.rarity==='epic'?Math.max(.2,1+.9*cu):1));
 for(const c of guns)add(c,each*Math.exp(.45*cu*(c.tier-2)));
 while(hand.length<n){let total=0;for(const x of w)total+=x;if(total<=0)break;
  let r=Math.random()*total,i=0;while(i<w.length-1&&(r-=w[i])>0)i++;
  while(!w[i])i=(i+1)%w.length;   // rounding must never land on a spent card
  hand.push(pool[i]);if(pool[i].weapon)for(let j=0;j<w.length;j++){if(pool[j].weapon)w[j]=0}else w[i]=0}
 for(let i=hand.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[hand[i],hand[j]]=[hand[j],hand[i]]}
 a.lastHand=hand.map(c=>c.id);
 return hand}

// ---- the answer you see and hear when a quiet card pays off (all other cards are drawn by fx/auras, shots, muzzle and trails) ----
const fx=o=>G.fx?.particles?.burst?.(o),last={};
const now_=(k,gap)=>{if(G.time-(last[k]??-9)<gap&&G.time>=last[k])return false;last[k]=G.time;return true};          // at most one sound per gap
const sound=(k,a,pos,fn,vol=.7)=>{if(now_(k,.09))playFn(fn,{pos:a?.isMe?null:pos,vol:a?.isMe?vol:vol*.6})};
const SOFT_HIT=new Set(['burn','poison','thorns','drone']);
bus.on('hit',e=>{const{a,v,pos,dir}=e,s=a?.stats;if(!pos||!v)return;
 if(e.kind==='thorns'){fx({pos,n:7,colors:[0x3f9b4a,0xc9e07a,0x7a5230],kind:'shard',size:.13,size2:.03,speed:5,spread:1,life:.45,gravity:9});sound('thorns',v,pos,v=>v.noise({f:3200,q:3,t:.05,g:.3}).tone({type:'triangle',f:900,f2:380,t:.08,g:.3}));return}
 if(v.stats?.taken<1&&!SOFT_HIT.has(e.kind)){fx({pos,n:3,colors:[0xb98f5e,0xe2c79c],kind:'chunk',size:.07,speed:3.5,spread:1,life:.5,gravity:11});if(v.isMe)sound('skin',v,pos,v=>v.thump(.35,170,.06).noise({type:'lowpass',f:700,t:.05,g:.3}))}
 if(!s||a===v||SOFT_HIT.has(e.kind))return;
 if(e.back&&s.backstab){fx({pos,n:12,colors:[0xef4b3f,0xffffff,0xffc53a],kind:'star',size:.2,size2:.05,speed:6,spread:1,life:.5,drag:3});fx({pos,n:1,colors:[0xef4b3f],kind:'ring',size:.5,size2:2,speed:0,life:.22,glow:1.4});sound('back',a,pos,v=>v.thump(.9,95,.16).tone({type:'triangle',f:1900,f2:2600,t:.16,g:.3}).noise({type:'highpass',f:5000,t:.08,g:.3}),1)}
 if(s.giantSlayer&&isLeader(v)){fx({pos,n:8,colors:[0xffc53a,0xfff1b8],kind:'star',size:.3,size2:.08,speed:5.5,spread:.9,life:.55,gravity:4,glow:.6});sound('slayer',a,pos,v=>v.tone({type:'triangle',f:1318,t:.09,g:.3}).tone({type:'triangle',f:1976,t:.12,g:.26,delay:.045}))}
 if(s.airDmg&&!a.onGround){fx({pos,n:4,colors:[0x7fd0ff,0xffffff],kind:'star',size:.16,size2:.05,speed:4,spread:.9,life:.45,drag:2,glow:.6});sound('sky',a,pos,v=>v.tone({f:700,f2:1500,t:.1,g:.22}),.6)}
 if(s.speedDmg&&dir){const k=clamp(Math.hypot(a.vel.x,a.vel.y,a.vel.z)/16,0,1);if(k>.55)fx({pos,n:3+k*6|0,colors:[0xff8a2b,0xffd257],kind:'spark',size:.1,size2:.02,speed:6+8*k,dir,spread:.35,life:.3,stretch:1.6,glow:2})}});
/** Ricochet: every bounce that adds damage rings a step higher and throws a bigger spark. */
bus.on('bounce',e=>{const s=e.a?.stats;if(!s?.bounceDmg||!e.pos||e.def?.proj?.bounceDmg)return;const n=e.n||1;fx({pos:e.pos,n:Math.min(4+n*3,16),colors:[0xffb52e,0xfff1b8],kind:'spark',size:.08+.025*n,size2:.02,speed:4+n,dir:e.normal,spread:.6,life:.3,gravity:5,glow:2});
 fx({pos:e.pos,n:1,colors:[0xffb52e],kind:'ring',size:.15,size2:.5+.25*n,speed:0,life:.2,glow:1.4});sound('ric'+n,e.a,e.pos,v=>v.tone({type:'triangle',f:620*1.26**Math.min(n,7),t:.1,g:.3}),.6)});
/** Where an effect on this body can be seen: in front of your own eyes, on the body for everybody else. With several views one spot must serve both: at arm's length. */
const seen=(a,p)=>{if(!a?.isMe)return p;const k=G.seats?.length>1?1:1.7;return{x:a.pos.x-Math.sin(a.yaw)*k,y:a.pos.y+a.eye-.25,z:a.pos.z-Math.cos(a.yaw)*k}};
/** Ghost Dash: a hit goes through you like through mist. */
bus.on('ghosted',e=>{fx({pos:seen(e.a,e.pos),jitter:e.a.isMe?.7:.1,inherit:e.a.vel,n:9,colors:[0xd8f3ff,0xa9dcff,0xffffff],kind:'puff',size:.16,size2:.45,speed:3,dir:e.dir,spread:.6,life:.4,drag:3,glow:.7});sound('ghost',e.a,e.pos,v=>v.noise({f:600,f2:2400,q:.8,t:.16,g:.45}).tone({f:880,f2:1320,t:.14,g:.16}))});
bus.on('dash',e=>{const a=e.a;if(!a?.stats?.dashInvuln||e.blink)return;fx({pos:seen(a,{x:a.pos.x,y:a.pos.y+a.height*.5,z:a.pos.z}),inherit:a.vel,n:10,colors:[0xd8f3ff,0xffffff],kind:'glow',size:.3,size2:.05,speed:2.2,spread:1,life:.45,jitter:a.isMe?.9:.4,drag:2})});
