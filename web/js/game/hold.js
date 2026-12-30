// How every gun is held on screen: low and to the right like in Doom, so the middle of the picture stays free. One table and the rule behind it.
// The rule: at rest nothing of a gun is left of 58% of the width or above 60% of the height, and it covers 2 to 8% of the picture
// (the limit is 16). For a new gun: guess pos and rot, pick a scale that shows about two thirds of it, and the rule pushes it into its corner.
// Everything is in the gun lens (60 degrees high, metres, -Z forward), so it looks the same with every field of view.
import {Vector3} from 'three';
const T30=Math.tan(Math.PI/6);
export const FRAME={left:.58,top:.6};
/** id -> pos of the grip, rot, scale (big guns are toys held a little smaller), ads: where it goes when you aim
 *  'sight' = its sight to the exact middle · 'low' = to the middle, but below the ring · 'side' = it stays, only the view zooms. */
export const HOLD={
 PewPistol:{pos:[0.208,-0.203,-0.4],rot:[0.032,0.044,0.012],scale:0.9,ads:'sight'},
 BananaBlaster:{pos:[0.185,-0.172,-0.385],rot:[0.044,0.068,-0.03],scale:0.7,ads:'low'},
 PopcornSMG:{pos:[0.192,-0.217,-0.375],rot:[0.032,0.044,0.018],scale:0.7,ads:'low'},
 Zapper:{pos:[0.184,-0.214,-0.36],rot:[0.045,0.071,-0.03],scale:0.66,ads:'sight'},
 ThrowingKnives:{pos:[0.244,-0.204,-0.31],rot:[0.62,0.2,-0.1],scale:0.64,ads:'side'},
 PlasmaRifle:{pos:[0.18,-0.188,-0.4],rot:[0.05,0.08,-0.1],scale:0.6,ads:'sight'},
 GumballCannon:{pos:[0.283,-0.28,-0.49],rot:[0.041,0.062,0],scale:0.84,ads:'low'},
 Flamethrower:{pos:[0.277,-0.246,-0.47],rot:[0.045,0.071,0.012],scale:0.8,ads:'low'},
 Twins:{pos:[0,-0.155,-0.325],rot:[0.04,0,0],scale:0.7,ads:'side'},
 Magnum:{pos:[0.159,-0.169,-0.315],rot:[0.041,0.062,-0.03],scale:0.7,ads:'sight'},
 Tripler:{pos:[0.213,-0.197,-0.42],rot:[0.045,0.071,-0.018],scale:0.66,ads:'sight'},
 PumpShotgun:{pos:[0.183,-0.192,-0.37],rot:[0.05,0.08,0.042],scale:0.58,ads:'sight'},
 LaserKatana:{pos:[0.238,-0.312,-0.47],rot:[0.84,0.36,-0.56],scale:0.56,ads:'side'},
 Longshot:{pos:[0.19,-0.162,-0.375],rot:[0.041,0.062,0],scale:0.52,ads:'sight'},
 Minigun:{pos:[0.26,-0.252,-0.52],rot:[0.05,0.08,0.018],scale:0.76,ads:'low'},
 Sticky:{pos:[0.195,-0.246,-0.375],rot:[0.044,0.068,0],scale:0.56,ads:'low'},
 Ripper:{pos:[0.31,-0.231,-0.42],rot:[0.041,0.062,0.096],scale:0.72,ads:'low'},
 Spear:{pos:[0.274,-0.319,-0.41],rot:[0.66,0.2,-0.18],scale:0.5,ads:'side'},
 Cluster:{pos:[0.245,-0.315,-0.46],rot:[0.045,0.071,0],scale:0.72,ads:'low'},
 AssaultRifle:{pos:[0.209,-0.201,-0.43],rot:[0.045,0.071,-0.012],scale:0.68,ads:'sight'},
 PirateCannon:{pos:[0.262,-0.286,-0.62],rot:[0.045,0.071,0],scale:0.62,ads:'low'},
 WarHammer:{pos:[0.348,-0.359,-0.45],rot:[0.82,0.2,-0.86],scale:0.78,ads:'side'},
 RocketLauncher:{pos:[0.215,-0.243,-0.42],rot:[0.04,0.059,0],scale:0.55,ads:'low'},
 RayGun:{pos:[0.177,-0.162,-0.335],rot:[0.044,0.068,0.036],scale:0.76,ads:'sight'},
 FrostStaff:{pos:[0.238,-0.253,-0.29],rot:[0.5,0.13,-0.1],scale:0.43,ads:'side'},
 FlameStaff:{pos:[0.228,-0.349,-0.265],rot:[0.7,0.17,0],scale:0.47,ads:'side'},
 StormStaff:{pos:[0.211,-0.208,-0.26],rot:[0.22,0.17,-0.12],scale:0.45,ads:'side'},
 Vortex:{pos:[0.327,-0.304,-0.56],rot:[0.045,0.071,0.018],scale:0.82,ads:'low'},
};
const OTHER={pos:[.27,-.235,-.44],rot:[.08,.09,0],scale:.8,ads:'low'};           // a gun nobody has fitted yet: the rule below still pushes it into its corner
const tall=d=>d.cls==='staff'||d.cls==='melee'||d.cls==='thrown';
export const holdOf=d=>HOLD[d.id]||(tall(d)&&d.hip?{pos:d.hip,rot:d.hipRot||[.5,.15,0],scale:.6,ads:'side'}:OTHER);

/** The outline of a toy: its outermost points in 60 directions (plenty to know its edges on screen), as a flat array. */
const DIR=[];for(let i=0;i<60;i++){const y=1-(i+.5)/30,r=Math.sqrt(1-y*y),a=i*2.399963;DIR.push(Math.cos(a)*r,y,Math.sin(a)*r)}
export function outline(root){root.updateMatrixWorld(true);const n=DIR.length/3,best=new Float32Array(n).fill(-1e9),P=new Float32Array(n*3),v=new Vector3(),inv=root.matrixWorld.clone().invert();
 root.traverse(m=>{if(!m.isMesh||!m.visible||!m.geometry?.attributes.position)return;const p=m.geometry.attributes.position,step=Math.max(1,p.count/1500|0),k=m.isInstancedMesh?m.count:1;
  for(let c=0;c<k;c++){const M=m.matrixWorld.clone();if(m.isInstancedMesh){const im=M.clone();m.getMatrixAt(c,im);M.multiply(im)}M.premultiply(inv);if(Math.abs(M.determinant())<1e-9)continue;   // hidden copies have size 0
   for(let i=0;i<p.count;i+=step){v.fromBufferAttribute(p,i).applyMatrix4(M);if(!(v.lengthSq()<9))continue;for(let j=0;j<n;j++){const d=v.x*DIR[j*3]+v.y*DIR[j*3+1]+v.z*DIR[j*3+2];if(d>best[j]){best[j]=d;P[j*3]=v.x;P[j*3+1]=v.y;P[j*3+2]=v.z}}}}});
 return P}

/** Pushes needed to bring a posed outline inside the frame: o.x to the right, o.y down (metres), and where its edges are now (o.l and o.t, share of the screen from the top left). */
export function fence(P,p,q,k,asp,left,top,o){const tx=T30*asp,L=left*2-1,U=1-top*2,x=q.x,y=q.y,z=q.z,w=q.w;let dx=0,dy=0,l=9,t=-9;
 for(let i=0;i<P.length;i+=3){const a=P[i]*k,b=P[i+1]*k,c=P[i+2]*k,ix=w*a+y*c-z*b,iy=w*b+z*a-x*c,iz=w*c+x*b-y*a,iw=-x*a-y*b-z*c;
  const Z=Math.max(.06,-(iz*w-iw*z-ix*y+iy*x+p.z)),X=ix*w-iw*x-iy*z+iz*y+p.x,Y=iy*w-iw*y-iz*x+ix*z+p.y,sx=X/(Z*tx),sy=Y/(Z*T30);
  if(sx<l)l=sx;if(sy>t)t=sy;const ex=L*Z*tx-X,ey=Y-U*Z*T30;if(ex>dx)dx=ex;if(ey>dy)dy=ey}
 o.x=dx;o.y=dy;o.l=(l+1)/2;o.t=(1-t)/2;return o}

/** Views that are not as wide as a TV (two people side by side, three in a row): the same gun, smaller, and tucked further into its corner. */
export const narrow=asp=>asp>=1.6?1:Math.max(.66,.66+.34*(asp-.85)/.75);
const F={x:0,y:0,l:0,t:0};
/** Where the grip rests for a view this wide: out.p and out.k. The table is for 16:9; the rule does the rest. */
export function rest(h,P,q,asp,out,pair=false){const s=narrow(asp),k=out.k=h.scale*s,p=out.p,r=asp/(16/9);p.set(h.pos[0]*(pair?s:r>1?r:lerp(s,1,.25)*r**.35),h.pos[1]*lerp(s,1,.6),h.pos[2]);
 for(let i=0;i<4;i++){fence(P,p,q,k,asp,pair?-9:FRAME.left,FRAME.top,F);p.x+=F.x;p.y-=F.y;if(F.x+F.y<1e-4)break}return out}
const lerp=(a,b,t)=>a+(b-a)*t;
