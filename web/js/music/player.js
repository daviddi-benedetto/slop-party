// The four songs of the Unreal game (Kevin MacLeod, CC BY 4.0; credits in Settings). start('menu' | 'match'), next().
// Two <audio> decks stream the files (a song is never decoded as a whole): deck -> fade -> [soft low-pass -> level] -> music bus.
// With several people at the screen it only goes dull when all of them are down or choosing cards; one person's bad luck is not everybody's.
// The music listens to the match: muffled behind the loading door and the countdown, wide open on FIGHT, dull while you are down or paused, lower under the cards.
// In a fight the song steps back, most of all at 1 to 5 kHz where hits and feet live, and comes forward again when it is over (lean).
// Match point: the song ducks away for a breath, then comes back louder, half a tone higher and six percent faster, until somebody has won.
import {bus} from '../util.js';import {actx,musicBus,startAudio,volumes,hear} from '../audio.js';import {G,mates} from '../game/state.js';

export const SONGS={lobby:'Lobby Time',raving:'Raving Energy',shiny:'Shiny Tech',brain:'Brain Dance'},ARTIST='Kevin MacLeod';
const FIGHTS=['raving','shiny','brain'],url=id=>'./audio/music/'+SONGS[id].toLowerCase().replace(' ','-')+'.mp3';
const FADE=1,LEVEL=1.75;   // seconds from song to song; the files sit at -16 LUFS, this puts them under the guns at the default slider
const LEAVE={lobby:2.2,raving:1.6,shiny:1.1,brain:3.2};   // seconds before its end that a song hands over: its last ring melts into the next first beat, no hole
const RUSH=2**(1/12),LIFT=1.4;   // match point: half a tone up, 3 dB up
let back=null,want='',decks=null,cur=null,bag=[],last='',lp,out,feel='',rate=1,armed=false;

/** All three fight songs come round before one repeats, and never the same one twice in a row. */
function draw(){if(!bag.length){bag=FIGHTS.slice();for(let i=2;i>0;i--){const j=Math.random()*(i+1)|0;[bag[i],bag[j]]=[bag[j],bag[i]]}if(bag[0]===last)bag.push(bag.shift())}return last=bag.shift()}

// ---------------------------------------------------------------- decks
const HUSH='data:audio/wav;base64,'+btoa('RIFF\x44\x03\0\0WAVEfmt \x10\0\0\0\x01\0\x01\0\x40\x1f\0\0\x40\x1f\0\0\x01\0\x08\0data\x20\x03\0\0'+'\x80'.repeat(800));
function deck(c){const el=new Audio();el.crossOrigin='anonymous';el.preload='auto';const g=c.createGain(),d={el,g,id:'',live:false,stop:0,blob:'',blessed:false};g.gain.value=0;c.createMediaElementSource(el).connect(g);g.connect(lp);
 el.addEventListener('playing',()=>{if(d.id)d.blessed=true;if(cur===d&&!d.live)rise(d)});
 el.addEventListener('ended',()=>{if(cur===d&&d.live)turn()});
 el.addEventListener('error',()=>{const id=d.id;if(!id||d.blob===id)return;d.blob=id;   // a host that cannot stream still can fetch
  fetch(url(id)).then(r=>r.ok?r.blob():Promise.reject(Error(r.status))).then(b=>{if(d.id!==id)return;d.src=URL.createObjectURL(b);el.src=d.src;if(cur===d)go(d)}).catch(e=>{console.warn('music '+id,e.message);if(cur===d){d.id='';cur=null}})});
 return d}
function build(){const c=actx();if(!c||decks)return!!decks;out=c.createGain();out.gain.value=LEVEL;back=lean(c,musicBus());out.connect(back.in);lp=c.createBiquadFilter();lp.type='lowpass';lp.Q.value=0;lp.frequency.value=20000;lp.connect(out);decks=[deck(c),deck(c)];return true}
const ramp=(p,v,tc)=>{const t=actx().currentTime;p.cancelScheduledValues(t);p.setTargetAtTime(v,t,tc)};
const go=d=>{const p=d.el.play();p?.catch(e=>{if(e.name==='NotAllowedError')d.blessed=false})};
function load(d,id){if(d.id===id&&!d.stop)return;clearTimeout(d.stop);d.stop=0;if(d.src){URL.revokeObjectURL(d.src);d.src=''}d.id=id;d.live=false;d.el.src=url(id);turnAt(d)}
/** The speed of the record. Pitch goes with it, like a real one: that is what the ear notices. */
function turnAt(d){const e=d.el;e.preservesPitch=e.webkitPreservesPitch=false;e.defaultPlaybackRate=rate;if(e.playbackRate!==rate)e.playbackRate=rate}
/** The new song is really sounding now: only then the old one goes, so a slow line never leaves a hole. */
function rise(d){d.live=true;ramp(d.g.gain,1,FADE*.2);for(const o of decks)if(o!==d&&o.live){o.live=false;ramp(o.g.gain,0,FADE*.3);o.stop=setTimeout(()=>{o.stop=0;o.el.pause();o.id=''},FADE*1700)}
 const s=navigator.mediaSession;if(s&&self.MediaMetadata)s.metadata=new MediaMetadata({title:SONGS[d.id],artist:ARTIST,album:'Slop Party'});
 if(want==='match')note(SONGS[d.id])}
const spare=()=>decks.find(d=>d!==cur);
/** Get the next song ready on the free deck, so the change itself never waits for the line. */
function cue(id){const d=spare();if(!d.stop&&d.id!==id)load(d,id);return d}
function turn(){const d=spare(),o=cur;if(d.stop){clearTimeout(d.stop);d.stop=0;if(want==='menu'&&d.id==='lobby'){cur=d;go(d);rise(d);return}d.id=''}   // changed your mind mid-fade: the old song simply comes back
 load(d,want==='menu'?'lobby':FIGHTS.includes(d.id)&&!d.live&&d.id!==o?.id?d.id:draw());cur=d;if(o&&!o.live)o.el.pause();go(d)}

// ---------------------------------------------------------------- what the match does to it: [name, cutoff Hz, level, seconds to get there]
function mood(){const p=G.phase;if(document.hidden)return['away',20000,0,.3];if(p==='menu')return['menu',20000,1,.25];if(G.paused)return['pause',620,.6,.1];
 if(p==='loading')return['door',1500,.75,.3];if(p==='countdown')return['ready',900,.8,.12];if(p==='over')return['over',20000,.8,.3];
 const n=G.seats?.length||1;if(n>1){if(G.seats.every(s=>s.busy||(s.actor&&!s.actor.alive)))return['down',900,.8,.1]}
 else if(G.draft)return['cards',850,.5,.15];else if(G.me&&!G.me.alive)return['down',700,.8,.07];return G.match?.point?['point',20000,LIFT,.05]:['fight',20000,1,.05]}
// ---------------------------------------------------------------- how hot is it around you? 0 = a walk, 1 = in the middle of it
let heat=0;const HE={},warm=(x,top=1)=>{if(heat<top)heat=Math.min(top,heat+x)};
bus.on('shot',e=>{const a=e?.a;if(a?.isMe)warm(.25);else if(a?.pos&&hear(a.pos,HE).d<24)warm(.12,.8)});
bus.on('hit',e=>{if(e?.a?.isMe||e?.v?.isMe)warm(.35)});bus.on('explode',e=>{if(e?.pos&&hear(e.pos,HE).d<20)warm(.3)});
bus.on('step',e=>{const a=e?.a;if(a?.pos&&!a.isMe&&!a.horde&&!(G.me&&mates(a,G.me))&&hear(a.pos,HE).d<15)warm(.2,.6)});      // somebody close by: let their feet through
/** The two knobs a song steps back with. step(dt): the heat fades over two seconds; back at once, forward slowly. */
export function lean(c,to){const q=c.createBiquadFilter(),g=c.createGain();q.type='peaking';q.frequency.value=2600;q.Q.value=.6;q.connect(g);g.connect(to);let was=-1;
 return{in:q,step(dt){heat*=Math.exp(-dt/2.2);const h=G.phase==='play'&&!G.paused?Math.min(1,heat*1.25)*(G.match?.point?.75:1):0;if(Math.abs(h-was)<.03&&h)return;if(h===was)return;const t=c.currentTime,k=h>was?.1:.7;was=h;for(const[p,v]of[[g.gain,1-.42*h],[q.gain,-8*h]]){p.cancelScheduledValues(t);p.setTargetAtTime(v,t,k)}}}}
const silent=()=>volumes.music*volumes.master<=0;
let quiet=0;
function tick(){if(!want||!actx()||!build())return;back.step(.1);const m=mood(),r=want==='match'&&G.phase==='play'&&G.match?.point?RUSH:1;
 if(m[0]!==feel){feel=m[0];if(feel==='point'&&armed){const t=actx().currentTime,f=lp.frequency,g=out.gain;ramp(f,420,.04);ramp(g,.5*LEVEL,.05);f.setTargetAtTime(m[1],t+.8,.09);g.setTargetAtTime(m[2]*LEVEL,t+.8,.06)}   // the breath before: back on the crash of the big drum (sfx/ui.js, .84 s)
  else{ramp(lp.frequency,m[1],m[3]);ramp(out.gain,m[2]*LEVEL,m[3])}}
 if(r>1)armed=false;                                                                                // down at that moment: then coming back to life is the lift
 if(r!==rate){rate=r;setTimeout(()=>{for(const d of decks)turnAt(d)},r>1?220:0)}                    // changes while the song is under water, so nobody hears the step
 if(silent()){if(++quiet===6)for(const d of decks)d.el.pause();return}   // slider at zero: stop streaming too, and pick the song up again where it was
 if(quiet){quiet=0;if(cur&&cur.el.paused)go(cur)}
 if(!cur){turn();return}
 if(want==='menu'&&G.phase==='loading'&&cur.live&&!spare().stop)cue(FIGHTS.includes(spare().id)?spare().id:draw());
 const left=(cur.el.duration-cur.el.currentTime)/rate;if(!cur.live||!(left>=0))return;
 if(left<20&&!spare().stop)cue(want==='menu'?'lobby':FIGHTS.includes(spare().id)&&spare().id!==cur.id?spare().id:draw());
 if(left<LEAVE[cur.id])turn()}
const soon=()=>setTimeout(tick,0);
for(const e of['ko','spawn','draft','drafted','pause','countdown','matchpoint','matchend','menu','settings'])bus.on(e,soon);
bus.on('matchpoint',()=>{armed=true});document.addEventListener('visibilitychange',tick);setInterval(tick,100);
/** Browsers only let sound start from a click or a key, and some of them ask that for every single player: bless both decks at the first one. */
function touch(){if(cur?.blessed&&!cur.el.paused&&spare()?.blessed)return;startAudio();if(!build())return;if(want&&!silent()){if(!cur)turn();else if(cur.el.paused)go(cur)}
 for(const d of decks)if(!d.blessed&&d.el.paused&&!d.id){d.el.src=HUSH;d.el.play().then(()=>{d.blessed=true}).catch(()=>{})}}
for(const e of['pointerdown','pointerup','keydown'])addEventListener(e,touch,{capture:true,passive:true});

/** 'menu': Lobby Time, round and round. 'match': the three fight songs, a new one for every match. */
export function start(kind){const same=want===kind;want=kind;if(!decks||(same&&kind==='menu'))return tick();if(silent()){cur=null;return}if(kind!=='menu'||cur?.id!=='lobby')turn();tick()}
export const next=()=>{if(decks&&want==='match')turn()};
export const playing=()=>cur&&{song:SONGS[cur.id],at:cur.el.currentTime,of:cur.el.duration,live:cur.live,paused:cur.el.paused,feel,rate:cur.el.playbackRate,decks:decks.map(d=>[d.id,d.live,+d.g.gain.value.toFixed(2)])};

// ---------------------------------------------------------------- "Now playing": a little record slides in for four seconds
const CSS=`.np{position:absolute;left:calc(1.5rem + env(safe-area-inset-left));top:5.2rem;z-index:20;display:flex;align-items:center;gap:.7rem;padding:.3rem 1.1rem .35rem .4rem;border-radius:1.7rem;pointer-events:none;color:#fff1d6;background:linear-gradient(rgba(72,80,94,.92),rgba(44,49,59,.92) 45%);box-shadow:inset 0 .1rem 0 rgba(255,255,255,.2),0 .2rem 0 rgba(20,22,28,.9),0 .5rem .8rem rgba(20,14,6,.3);transform:translateX(-24rem);transition:transform .4s cubic-bezier(.5,0,.8,.4)}
.np.on{transform:none;transition:transform .5s cubic-bezier(.2,1.4,.4,1)}.np i{width:2.7rem;height:2.7rem;border-radius:50%;background:radial-gradient(circle,#2e333d 0 8%,#ffb52e 9% 34%,#c9831a 35% 37%,transparent 38%),conic-gradient(from 20deg,#fff3 0 6%,transparent 12% 50%,#fff3 56%,transparent 62%),repeating-radial-gradient(circle,#23272f 0 .09rem,#363c48 .1rem .17rem);box-shadow:0 .12rem 0 #14161c;animation:np-turn 1.8s linear infinite}
.np b{display:block;font:400 1.15rem/1.15 var(--num)}.np small{display:block;font:500 .82rem/1.1 var(--font);opacity:.8}
.np[data-n='2'],.np[data-n='3']{left:50%;top:1.2rem;font-size:80%;transform:translate(-50%,-8rem)}.np[data-n='3']{top:50%;opacity:0;transform:translate(-50%,-50%) scale(.7);transition:transform .4s,opacity .4s}.np[data-n='2'].on{transform:translateX(-50%) scale(.85)}.np[data-n='3'].on{opacity:1;transform:translate(-50%,-50%) scale(.85)}   /* shared: on the seam between the views */
@keyframes np-turn{to{transform:rotate(1turn)}}@media (prefers-reduced-motion:reduce){.np i{animation:none}.np{transition:none!important}}`;
let box,boxT=0;
function note(song){if(silent())return;if(!box){const s=document.createElement('style');s.textContent=CSS;document.head.append(s);box=document.createElement('div');box.className='np';box.append(document.createElement('i'),document.createElement('span'));(document.getElementById('ui')||document.body).append(box)}
 const b=document.createElement('b'),m=document.createElement('small');b.textContent=song;m.textContent=ARTIST;box.lastChild.replaceChildren(b,m);box.dataset.n=Math.min(3,G.seats?.length||1);box.hidden=false;void box.offsetWidth;box.classList.add('on');clearTimeout(boxT);boxT=setTimeout(drop,4000)}
function drop(){clearTimeout(boxT);box?.classList.remove('on');boxT=setTimeout(()=>{if(box)box.hidden=true},500)}
bus.on('menu',drop);bus.on('matchend',drop);
