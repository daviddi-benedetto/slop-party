// Eyebrows (look.brows). The mood of the mouth has a say in them too. hc = hair colour.
import {THREE} from '../../kit.js';import {sin,cos,abs,min,max,sqrt,PI,sign,pow,TAU,step,bell,mix,blend,tone,put,blob,sheet,rope,rbox} from './sculpt.js';import {band,line} from './facekit.js';
export function buildBrows(look,S,K,F,hc){const {at,big,ex,ey}=S,M=look.face,b=big;
 // brows: the mood has a say in them too
 const B=look.brows,moody={grumpy:.03,gritted:.026,shocked:-.02,smirk:0}[M]||0,rise={shocked:.028,grin:.008,bored:-.008}[M]||0,bc=look.hair==='bald'||hc!==0xf6f0e6?tone(hc,hc<0x303030?1:.78):0xd8d2c8,by=ey+(look.eyes==='dot'?.085:.104)*b+rise;
 if(B==='mono')line(S,F,[[-ex-.05*b,by-.008],[-ex*.5,by+.012],[0,by-.006],[ex*.5,by+.012],[ex+.05*b,by-.008]],t=>.0155*b*(1-.45*pow(abs(t*2-1),3)),bc,.006,'matte',22);
 else if(B!=='none')for(const s of[-1,1]){const tl=(({angry:.034,worried:-.03}[B]||0)+moody)*b,up=B==='raised'&&s>0?.034:0,w=.056*b,r={thick:.0185,thin:.0075,angry:.0155}[B]||.0125;line(S,F,[[s*(ex-w),by-tl+up*.6],[s*(ex-w*.2),by+.012-tl*.2+up],[s*(ex+w),by-.006+tl*.55+up*.8]],t=>r*b*(s>0?1:1)*(1-.5*pow(t,3)),bc,.006,'matte',12)}
}
