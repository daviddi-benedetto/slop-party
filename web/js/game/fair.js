// Fair play: how hard bots may hit people, health that comes back when you get away, and no knockout out of nowhere. Health stays 100: the bar, the tins and the cards keep their meaning.
//   damage():  amount*=scale(a,v); amount=spare(v,amount,o);      once per person and step:  step(a,dt)
import {G} from './state.js';
import {bus,clamp} from '../util.js';
/* dmg: share of a bot's damage that reaches a person · cap + flow: a person can lose `cap` health at once and `flow` per second to bots, of everything above only `over` counts.
   So however many bots and whatever guns: from full health you always have time to answer. wait/rate: seconds without a hit until health returns, and how much per second. */
export const FAIR={
 easy:  {dmg:.5, cap:26,flow:20,over:.2,wait:3,  rate:30},
 normal:{dmg:.68,cap:31,flow:28,over:.15,wait:4, rate:22},
 hard:  {dmg:.95,cap:48,flow:46,over:.35,wait:4.5,rate:16},
 brutal:{dmg:1.15,cap:70,flow:72,over:.5,wait:5,  rate:12}};
const BOT={wait:5,rate:13},CROWD=[1,1,.92,.88,.86,.82,.8],NEAR=.85,FLASH=.14,LEFT=.12,SIP=12;   // CROWD: smaller views, so a bit softer · NEAR: "nearly full" · FLASH: pellets and a rocket's blast are one hit · LEFT: what a spared person keeps
export const level=()=>FAIR[String(G.match?.difficulty||'normal').toLowerCase()]||FAIR.normal;
const rival=a=>!!a&&!a.isMe&&!!a.bot;
/** What a bot's hit on a person is worth. Everything else counts in full. */
export function scale(a,v){return v?.isMe&&rival(a)?(FAIR[a.bot.level]||level()).dmg*(CROWD[G.seats?.length||1]||1):1}
/** The last word on a hit against a person: the budget above, and one hit from nearly full health never knocks out (a sniper's head shot does). */
export function spare(v,n,o={}){const a=o.a;if(!v?.isMe||!(n>0)||a===v)return n;const f=v.fair||={room:0,t:-99,at:-99,hp:0},t=G.time;
 if(t<f.t){f.t=f.at=-99}if(t-f.at>FLASH){f.at=t;f.hp=v.hp}                                    // the clock starts again with every match
 if(o.head&&o.def?.cls==='sniper')return n;
 if(rival(a)){const L=FAIR[a.bot.level]||level();f.room=Math.min(L.cap,f.room+(t-f.t)*L.flow);f.t=t;const full=Math.min(n,f.room);f.room-=full;n=full+(n-full)*L.over}
 if(n>=v.hp&&f.hp>=v.maxHp*NEAR&&a)n=Math.max(.01,v.hp-v.maxHp*LEFT);
 return n}
/** Health comes back after a few quiet seconds, slowly at first. Emits heal{a,amount,rest:'start'|'more'|'full'} in sips, so it can be heard and seen. */
export function step(a,dt){if(!a?.alive||G.phase!=='play'||G.mode==='practice'&&a.isMe)return;const r=a.isMe?level():BOT,q=G.time-(a.hurtT??-99)-r.wait;
 if(q<0||a.hp>=a.maxHp){a.sip=-1;return}
 const first=!(a.sip>=0),n=Math.min(a.maxHp-a.hp,r.rate*clamp(.35+q*.8,0,1.4)*dt*a.maxHp/100);a.hp+=n;a.sip=(first?SIP*.6:a.sip)+n;const full=a.hp>=a.maxHp-1e-6;
 if(full)a.hp=a.maxHp;if(full||a.sip>=SIP){const was=a.resting;a.resting=!full;bus.emit('heal',{a,amount:a.sip,rest:full?'full':was?'more':'start'});a.sip=full?-1:0}}
bus.on('hit',e=>{if(e.v)e.v.resting=false});
bus.on('spawn',e=>{const a=e.a;if(a){a.sip=-1;a.resting=false;if(a.fair)a.fair.room=99,a.fair.at=-99}});
