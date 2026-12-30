// The spring body of every toy: hips, belly, chest and head hang on each other with damped springs, so a hit or a sharp stop runs up the body and the head arrives last.
// Plain numbers only (no three.js), nothing is allocated after the constructor. Angles in radians: x tips the head toward +Z (backwards), z tips it toward -X (its left).
const {sin,cos,abs,min,max,sqrt,exp,random,PI,ceil}=Math,hypot=(x,y)=>sqrt(x*x+y*y),D2R=PI/180,cl=(v,a,b)=>v<a?a:v>b?b:v;
/** Live tuning (type WOB.hit=2 in the console): hit = strength of hits, move = starts, stops and turns, soft = belly, cheeks and hats, side = how much of a hit goes sideways, jelly = how the trunk buckles on landing and swings on turning, max = furthest bend in degrees. */
export const WOB={hit:1,move:1,soft:1,side:.9,max:48,again:.5,jelly:1};if(typeof self!=='undefined')self.WOB=WOB;
// spring to the link below, how much the link above pulls back, friction inside the joint, friction against the air
const K=[520,300,185,150],BACK=.3,C=[15,7,3.9,3.3],AIR=.9,H=[0,.17,.38,.26],HT=.81,W=[[.35,.8,1.1,1],[.12,.35,.85,2.1]],WM=[.12,.5,.9,1.25];
/** How far (degrees, hips to head) a hit of so much damage folds a toy: 10 -> 14, 20 -> 24, 40 -> 35, 100 -> 44. */
export const bendOf=d=>45*(1-exp(-max(0,d)/26));
const MX=12;
// one-value springs: index, stiffness, friction
const BX=0,BY=1,BZ=2,JX=3,JY=4,NY=5,HS=6,TW=7,TH=8,LX=9,NS=10,SK=[210,190,230,330,300,260,300,150,105,120],SF=[6.5,6,7,8,7,10,8.5,8,5.5,9];
export class Wobble{
 constructor(jig=0){this.X=new Float32Array(4);this.Z=new Float32Array(4);this.vx=new Float32Array(4);this.vz=new Float32Array(4);this.s=new Float32Array(NS);this.v=new Float32Array(NS);
  this.nj=min(jig,MX);this.jx=new Float32Array(MX);this.jz=new Float32Array(MX);this.jy=new Float32Array(MX);this.ux=new Float32Array(MX);this.uz=new Float32Array(MX);this.uy=new Float32Array(MX);this.hat=new Uint8Array(MX);this.t=random()*9;this.side=random()<.5?-1:1;this.reset()}
 reset(){for(const a of[this.X,this.Z,this.vx,this.vz,this.s,this.v,this.jx,this.jz,this.jy,this.ux,this.uz,this.uy])a.fill(0);this.D=0;this.used=0;this.drunk=0;this.stumble=0;this.dizzy=0;this.quiet=0;this.k=1}
 /** How far the line from hips to head leans right now, in degrees. */
 get bend(){let x=0,z=0;for(let i=1;i<4;i++){x+=H[i]*this.X[i];z+=H[i]*this.Z[i]}return hypot(x,z)/HT/D2R}
 /** Push every link along (x,z) so that the body leans `deg` degrees at its furthest. set 0 = body shot, 1 = head shot. */
 push(x,z,deg,set=0){const w=typeof set==='number'?W[set]:set,g=deg*(set===1?GAIN[1]:set===0?GAIN[0]:GAIN[2]);for(let i=0;i<4;i++){this.vx[i]+=z*g*w[i];this.vz[i]-=x*g*w[i]}}
 /** A hit from outside. (x,z) = where it pushes, in the toy's own frame. Pellets of one shot add up like one big hit; a burst on a body that still sways gives only a share: to the same side at first, then it is shaken left and right. */
 hit(x,z,dmg,{head=false,scale=1}={}){const l=hypot(x,z);if(l<1e-3){x=0;z=1}else{x/=l;z/=l}const d=dmg*WOB.hit/sqrt(scale||1),b0=bendOf(this.D),now=this.fresh>0?bendOf(this.D+d)-b0:max(bendOf(this.D+d)-b0,WOB.again*bendOf(d));
  if(!(this.fresh>0)){if(this.D<4)this.side=random()<.5?-1:1;else if(this.D>25)this.side=-this.side}if(!(this.fresh>0))this.fresh=.045;this.D+=d;const s=WOB.side*this.side,n=1/sqrt(1+s*s),px=(x-z*s)*n,pz=(z+x*s)*n;this.push(px,pz,now,head?1:0);
  this.drunk=min(1.2,this.drunk+now/40);this.stumble=min(1,this.stumble+now/34);this.quiet=.12;const k=now*D2R,v=this.v;v[BX]+=px*k*2.6;v[BZ]+=pz*k*2.6;v[JX]+=px*k*2.2;v[JY]+=k*1.6;v[HS]-=k*(head?7:3.5);v[TW]+=-this.side*k*5;v[TH]+=this.side*k*(head?9:3);for(let i=0;i<this.nj;i++){this.ux[i]+=pz*k*14;this.uz[i]-=px*k*14}this.hop(k*(head?5:2.4))}
 /** (Running alone never bends it far: every start or turn uses up a budget that refills in about a second, so a dodging rival stays fair to aim at.)
  The toy's own speed just changed by this much (m/s, own frame): what hangs on it keeps going the old way for a moment. */
 shift(dx,dy,dz){const q=(this.quiet>0?.15:1)*WOB.move,h=hypot(dx,dz);if(h>12){dx*=12/h;dz*=12/h}dy=cl(dy,-14,14);{const f=max(.04,1-this.used/24);this.used+=min(h,12)*q*f*1.8;this.push(-dx*q*f,-dz*q*f,1.8,WM)};const v=this.v,s=WOB.soft;v[BX]-=dx*.075*s*q;v[BZ]-=dz*.075*s*q;v[BY]-=dy*.1*s;v[JX]-=dx*.055*s*q;v[JY]-=dy*.075*s;v[NY]-=dy*.1;v[HS]-=max(0,dy)*.24;for(let i=0;i<this.nj;i++){this.ux[i]+=(-dz*q*.95-dy*.5)*s;this.uz[i]+=(dx*q*.95+dy*.18*(i&1?1:-1))*s}if(dy>3){this.hop(dy*.14);const j=min(dy,13)*WOB.jelly*(this.quiet>0?.2:1),s=this.side,S=this.vx,Z=this.vz;S[1]+=j*.13;S[2]-=j*.52;S[3]+=j*.2;Z[1]+=s*j*.1;Z[2]-=s*j*.42;Z[3]+=s*j*.16;this.side=-s}}
 /** Turned by dy radians: chest and head stay behind and swing after. */
 turn(dy){this.v[TW]-=dy*3.2*WOB.move;this.v[TH]-=dy*3.6*WOB.move;this.v[LX]+=dy*3;{const j=cl(dy,-.3,.3)*WOB.jelly*max(.1,1-this.used/24);this.used+=abs(j)*4;this.vz[1]+=j*.5;this.vz[2]+=j*1.7;this.vz[3]+=j*1.2}for(let i=0;i<this.nj;i++)this.uz[i]+=dy*2.4*WOB.soft}
 /** Hats jump off the head. */
 hop(v){for(let i=0;i<this.nj;i++)if(this.hat[i])this.uy[i]=min(1.9,max(this.uy[i],0)+v*(this.hat[i]===1?1:.25))}
 /** A shot of its own: one short jerk back. */
 recoil(k){this.push(0,1,min(9,1.6+k*2.6));this.v[JY]-=.12*k;this.v[BZ]+=.14*k}
 /** For menus. poke: a finger pushes it (x,z -1..1, power 1 = a firm boop). nudge: the pointer brushes past. */
 poke(x,z,power=1){this.D=0;this.fresh=0;this.hit(x,z,16*power);this.v[BY]-=.5*power;this.v[HS]-=1.6*power}
 nudge(x,z=0,power=.35){this.push(x,z,14*power,WM);this.v[BX]+=x*.3*power;this.v[JX]+=x*.3*power;this.v[LX]+=x*power;for(let i=0;i<this.nj;i++)this.uz[i]-=x*5*power}
 /** o.vy = falling speed (hats lift, ears stream), o.bob = -1..1 the bounce of the run. */
 update(dt,vy=0,bob=0){if(!(dt>0))return;const n=min(6,ceil(dt/.0105)),h=dt/n,{X,Z,vx,vz,s,v}=this;this.t+=dt;this.fresh-=dt;this.quiet-=dt;this.D*=exp(-2.9*dt);this.used*=exp(-1.5*dt);this.drunk*=exp(-1.5*dt);this.stumble*=exp(-2.6*dt);if(this.D<.05)this.D=0;const t=this.t,dz=this.dizzy,bx=dz*.1*sin(t*2.1),bz=dz*.13*sin(t*1.37+1),gy=this.drunk*this.side*5.5*h,cg=cos(gy),sg=sin(gy);
  for(let m=0;m<n;m++){let ax=bx,az=bz,pvx=0,pvz=0;
   for(let i=0;i<4;i++){const u=i<3?K[i+1]*BACK:0,x=X[i],z=Z[i],ox=vx[i],oz=vz[i];vx[i]+=((ax-x)*K[i]+(i<3?(X[i+1]-x)*u:0)-(ox-pvx)*C[i]-ox*AIR)*h;vz[i]+=((az-z)*K[i]+(i<3?(Z[i+1]-z)*u:0)-(oz-pvz)*C[i]-oz*AIR)*h;
    if(i>1&&gy){const a=vx[i];vx[i]=a*cg+vz[i]*sg;vz[i]=vz[i]*cg-a*sg}X[i]=x+vx[i]*h;Z[i]=z+vz[i]*h;ax=X[i];az=Z[i];pvx=vx[i];pvz=vz[i]}
   for(let i=0;i<NS;i++){v[i]-=(s[i]*SK[i]+v[i]*SF[i])*h;s[i]+=v[i]*h}
   for(let i=0;i<this.nj;i++){const k=150+(i*37%5)*14;this.ux[i]-=(this.jx[i]*k+this.ux[i]*6.2)*h;this.uz[i]-=(this.jz[i]*k+this.uz[i]*5.6)*h;this.jx[i]+=this.ux[i]*h;this.jz[i]+=this.uz[i]*h;if(this.hat[i]){this.uy[i]-=11*h;this.jy[i]+=this.uy[i]*h;if(this.jy[i]<0){this.jy[i]=0;this.uy[i]=this.uy[i]<-.45?-this.uy[i]*.38:0}}}}
  if(bob){v[BY]+=bob*1.9*dt*WOB.soft*10;v[JY]+=bob*1.5*dt*WOB.soft*10}
  // the limit: beyond 34 degrees every further degree costs more, so a toy never folds flat and stays fair to aim at
  const b=this.bend,m=WOB.max;this.k=b<34?1:(34+(m-34)*(1-exp(-(b-34)/(m-34))))/b;if(b>m*1.4){const q=m*1.4/b;for(let i=0;i<4;i++){X[i]*=q;Z[i]*=q;vx[i]*=.8;vz[i]*=.8}}
  s[BX]=cl(s[BX],-.085,.085);s[BY]=cl(s[BY],-.095,.095);s[BZ]=cl(s[BZ],-.085,.085);s[JX]=cl(s[JX],-.05,.05);s[JY]=cl(s[JY],-.055,.055);s[NY]=cl(s[NY],-.09,.09);s[HS]=cl(s[HS],-.26,.24);s[TW]=cl(s[TW],-.6,.6);s[TH]=cl(s[TH],-.8,.8);for(let i=0;i<this.nj;i++){this.jx[i]=cl(this.jx[i],-1,1);this.jz[i]=cl(this.jz[i],-1,1);this.jy[i]=min(this.jy[i],.2)}
  this.lift=vy<-5?min(.09,(-vy-5)*.009):0}
 /** Angle of a link against the one below it. */
 rx(i){return(this.X[i]-(i?this.X[i-1]:0))*this.k}
 rz(i){return(this.Z[i]-(i?this.Z[i-1]:0))*this.k}
 get twist(){return this.s[TW]}get headTwist(){return this.s[TH]}get neck(){return this.s[NY]}get crown(){return this.s[HS]}
 /** Bend the chest bone round its own middle (its origin stays the body's, so everything that hangs on it keeps its place). */
 chest(o,x,y,z,py=.17){o.rotation.set(x,y,z);const q=o.quaternion;o.position.set(-py*2*(q.x*q.y-q.w*q.z),py-py*(1-2*(q.x*q.x+q.z*q.z)),-py*2*(q.y*q.z+q.w*q.x))}
 /** Belly, cheeks, hats, hair, scarves: everything that only follows. rest = {name:{x,y,z,r}} of the named parts. */
 soft(p,rest){const s=this.s,k=WOB.soft;if(p.belly){const r=rest.belly,q=s[BY]*k*1.9;p.belly.position.set(r.x+s[BX]*k,r.y+s[BY]*k,r.z+s[BZ]*k-abs(s[BY])*.12);p.belly.scale.set(1-q*.35,1+q,1-q*.35)}
  if(p.jowl){const r=rest.jowl;p.jowl.position.set(r.x+s[JX]*k,r.y+s[JY]*k,r.z);p.jowl.rotation.z=-s[JX]*k*1.6;for(const n of MOUTHS){const m=p[n];if(m){const b=rest[n];m.position.x=b.x+s[JX]*k*.36;m.position.y=b.y+s[JY]*k*.36}}}      // the mouth sits on the muzzle and goes where the cheeks take it
  for(let i=0;i<this.nj;i++){const n=JN[i],o=p[n];if(!o)continue;const b=rest[n],f=this.hat[i]===1?.42:.8;o.rotation.set(b.r.x+this.jx[i]*f,b.r.y,b.r.z+this.jz[i]*f);if(this.hat[i])o.position.y=b.y+min(this.jy[i]+(this.hat[i]===1?this.lift||0:0),this.hat[i]===1?.2:.05)}}
}
const MOUTHS=['mCalm','mOh','mGrin'],JN=Array.from({length:MX},(_,i)=>'jig'+i),GAIN=[1,1,1];
// measure once how far a push of 1 really swings the chain, so that "24 degrees" means 24 degrees whatever the springs above are set to
for(const[i,w]of[[0,0],[1,1],[2,WM]]){const o=new Wobble(),m=WOB.max;WOB.max=1e4;o.push(0,1,1,w);let b=0;for(let n=0;n<60;n++){o.update(1/120);b=max(b,o.bend)}WOB.max=m;GAIN[i]=1/b}
