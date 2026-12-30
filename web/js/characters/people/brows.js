// Eyebrows (look.brows): two short soft strokes with air between them and the eyes. The mood of the mouth moves them a little. hc = hair colour.
import {THREE} from '../../kit.js';import {min,max,pow,sin,PI,tone,blend} from './sculpt.js';import {pen} from './facekit.js';
const light=c=>{const k=new THREE.Color(c);return .3*k.r+.6*k.g+.1*k.b};
/** Hair colour, but always a step darker than the skin (pale brows look like bald ones, and dark skin never gets pale features) and never as black as the eyes. */
export function browColor(hc,skin){let c=hc<0x303030?blend(hc,0x4a2f22,.45):blend(tone(hc,.88),0x3a1d10,.1);for(let i=0;i<9&&light(c)>light(skin)*.42;i++)c=blend(tone(c,.93),0x5c2a12,.18);return c}
// kind: [half thickness, inner end down, outer end down, arch]; mood: [inner end down, both up, only the left one up]
const KIND={soft:[14,-3,9,9],thick:[19.5,-2,8,8],thin:[9,-3,9,12],angry:[14.5,20,-7,3],worried:[13.5,-16,18,5],raised:[14,-1,8,9],mono:[14.5,6,8,8]},
 MOOD={grumpy:[19,-6,0],gritted:[13,2,0],shocked:[-5,17,0],smirk:[0,0,9],grin:[-2,6,0],bored:[1,-7,0],kissy:[-5,7,0],tongue:[-1,4,5],goofy:[-3,4,12]};
export function buildBrows(look,S,K,F,hc){const T=KIND[look.brows];if(!T)return;const u=S.W/300,[r,inn,out,arch]=T,[md,mu,one]=MOOD[look.face]||[0,0,0],col=browColor(hc,K.base),
  y=S.ey+((S.eh?S.eh/u:look.eyes==='dot'?50:75)+36+mu)*u,x=S.ex,w=48*u,taper=t=>r*u*(.62+.38*sin(PI*min(1,.18+t*.72)));
 if(look.brows==='mono'){pen(S,F,[[-x-w,y-10*u],[-x*.75,y+7*u],[-x*.3,y],[0,y-7*u-md*u*.6],[x*.3,y],[x*.75,y+7*u],[x+w,y-10*u]],t=>r*u*(.6+.4*sin(PI*t)),col,{fin:'matte',n:30});return}
 for(const s of[-1,1]){const up=(look.brows==='raised'&&s>0?26:0)+(s>0?one:0),i=inn+md;pen(S,F,[[s*(x-w),y+(up*.8-i)*u],[s*(x-w*.35),y+(up+arch*.8-i*.45)*u],[s*(x+w*.35),y+(up+arch*.7-out*.3)*u],[s*(x+w),y+(up*.85-out)*u]],taper,col,{fin:'matte',n:16})}
}
