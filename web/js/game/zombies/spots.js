// Zombies on any map: a surveyor. plan(level,nav) walks the floor, feels for flat walls, corners and open ground, and works out where everything stands (shape: state.js).
// One open room, no doors, no windows, power always on. Same map = same plan: no chance outside the seeded one. SlopPalace brings its own plan and never comes here.
import {Matrix4} from 'three';import {G,V} from './state.js';import {rng} from '../../util.js';
const {hypot,min,max,abs,sin,cos,atan2,PI}=Math,DIRS=16,EYE=1.2,FAR=45,APART=5;
const DRINKS=['buddy','slick','zoom','double','tank'],LAST=['pocket','splash','eagle'];            // near the start -> far away; the sixth one differs from map to map
const GUNS=[['Magnum',500],['PopcornSMG',750],['Zapper',1000],['PumpShotgun',1200],['PlasmaRifle',1500],['AssaultRifle',2000]];
/** What each thing needs: w = flat wall this wide, lo..hi = between these heights, free = metres of clear floor in front of the wall, off = its middle from the wall, d = its own depth. */
const NEED={gun:{w:1.5,lo:.95,hi:2.05,free:2,off:.08,d:0},drink:{w:1.5,lo:.35,hi:2.4,free:2.6,off:.7,d:1.1},box:{w:2.3,lo:.35,hi:1.5,free:3,off:1,d:1.2},slop:{w:2.8,lo:.35,hi:2.7,free:4.2,off:1.3,d:2}};
/** Hand-made corrections, made after looking at pictures. not: [x,z,radius,'kind' or nothing for all] = nothing here · start:[x,z] = begin near here · put:{'gun0':{x,y,z,ry}} = exactly here. */
export const FIX={Castle:{},NeonYard:{},FrostLine:{},Suburb:{},Stadium:{}};
const plans=new WeakMap();
/** The plan of this level; worked out once, then remembered. */
export function plan(level=G.level,nav=G.nav){let p=plans.get(level);if(!p)plans.set(level,p=survey(level,nav,G.world));return p}

export function survey(level,nav,W){const t0=performance.now(),id=level.map?.id||'map',fix=FIX[id]||{},R=rng([...id].reduce((h,c)=>h*31+c.charCodeAt(0)|0,7));
 const {nX,nY,nZ,at,lt,L}=nav,cost=nav.lc0||nav.lc,N=nX.length;
 // ---- 1. the ground you can simply walk on: no jumps, no pads. Everything stands there, so everybody and every zombie gets everywhere
 const comp=new Int32Array(N).fill(-1);let home=-1,most=0,c=0;
 for(const s of nav.live){if(comp[s]>=0)continue;const q=[s];let k=0;comp[s]=c;while(q.length){const a=q.pop();k++;for(let l=at[a];l<at[a+1];l++)if(L[l].type===0&&comp[lt[l]]<0){comp[lt[l]]=c;q.push(lt[l])}}if(k>most){most=k;home=c}c++}
 const all=nav.live.filter(n=>comp[n]===home),ys=all.map(n=>nY[n]).sort((a,b)=>a-b),floor=ys[ys.length*.3|0];                      // the main floor; what lies lower is a pool or a pit
 /** Walking metres from node a to every node; cut: ignore links through these gates. */
 const walk=(a,off)=>{const D=new Float64Array(N).fill(1e9),h=[[0,a]];D[a]=0;while(h.length){const[d,n]=pop(h);if(d>D[n])continue;for(let l=at[n];l<at[n+1];l++){if(L[l].type!==0||off?.has(l))continue;const m=lt[l],e=d+cost[l];if(e<D[m]){D[m]=e;push(h,[e,m])}}}return D};
 // ---- 2. what every place looks like: free space around, how far you see, a roof?, a doorway?
 const o=V(),d=V(),P=[],pads=level.pads||[],no=(kind,x,z)=>fix.not?.some(q=>(!q[3]||q[3]===kind)&&hypot(x-q[0],z-q[1])<q[2]);
 for(const n of all){const x=nX[n],y=nY[n],z=nZ[n];if(y<floor-.3)continue;const q={n,x,y,z,r:new Float32Array(DIRS),room:9,see:0,long:0,roof:99,door:false,low:y<floor+.6};o.set(x,y+EYE,z);
  for(let i=0;i<DIRS;i++){const a=i/DIRS*2*PI;d.set(sin(a),0,cos(a));const h=W.ray(o,d,FAR,true)?.dist??FAR;q.r[i]=h;q.room=min(q.room,h);q.see+=min(h,25)/DIRS;q.long=max(q.long,h)}
  const h=W.ray(o,d.set(0,1,0),40);if(h)q.roof=h.dist+EYE;
  for(let i=0;i<DIRS/2&&!q.door;i++){const a=q.r[i]+q.r[i+DIRS/2],b=q.r[(i+4)%DIRS]+q.r[(i+12)%DIRS];if(a<3.6&&b>max(5,a*1.6)&&max(q.r[i],q.r[i+DIRS/2])<2.4)q.door=true}                         // walls close on both sides, open the other way
  q.edge=nav.ledge?.[nav.ns[n]]===0;q.pad=pads.some(p=>hypot(p.x-x,p.z-z)<3.2&&abs(p.y-y)<3);P.push(q)}
 for(const q of P){q.area=q.lane=0;for(const p of P)if(abs(p.x-q.x)<4.2&&abs(p.z-q.z)<4.2&&abs(p.y-q.y)<.5&&hypot(p.x-q.x,p.z-q.z)<4.2){q.area++;if(p.door)q.lane++}q.lane=q.lane>13}                                      // level floor within 4 m: about 55 when nothing stands there · lane: not a doorway but a long passage
 const byNode=new Map(P.map(q=>[q.n,q]));
 // ---- 3. the start: six people in the middle of the map, on the main floor, all able to see each other
 const mx=fix.start?.[0]??P.reduce((s,q)=>s+q.x,0)/P.length,mz=fix.start?.[1]??P.reduce((s,q)=>s+q.z,0)/P.length;let start=null,face=0;
 const cands=P.filter(q=>q.low&&!q.door&&!q.pad&&!q.edge&&q.room>.7).sort((a,b)=>key(a)-key(b));function key(q){return hypot(q.x-mx,q.z-mz)+(q.roof<6?5:0)-min(q.see,12)*.25-min(q.room,2)}
 for(const q of cands.slice(0,60)){const s=six(q);if(s){start=s;break}}start||=[cands[0]||P[0]];
 /** Six spots 1.3 to 4 m from here that can walk straight to it. */
 function six(q){const S=[q],near=P.filter(p=>p!==q&&hypot(p.x-q.x,p.z-q.z)<4&&abs(p.y-q.y)<.35&&!p.door&&!p.pad&&!p.edge&&p.room>.55).sort((a,b)=>hypot(a.x-q.x,a.z-q.z)-hypot(b.x-q.x,b.z-q.z));
  for(const p of near)if(S.length<6&&S.every(s=>hypot(s.x-p.x,s.z-p.z)>1.35)&&nav.walk(q,p))S.push(p);return S.length<6?null:S}
 {let b=-1;const q=start[0];for(let i=0;i<DIRS;i++){const v=min(q.r[i],22)+min(q.r[(i+1)%DIRS],22)*.5+min(q.r[(i+15)%DIRS],22)*.5;if(v>b){b=v;face=atan2(-sin(i/DIRS*2*PI),-cos(i/DIRS*2*PI))}}}   // everybody looks where there is most to see
 const S0=start[0],D=walk(S0.n);for(const q of P)q.d=D[q.n];const farthest=P.reduce((m,q)=>max(m,q.d<1e8?q.d:0),1);
 // ---- 4. walls: every flat upright face with a floor in front, slid to the middle of its face
 const seen=new Set(),walls=[];
 for(const q of P){if(q.edge&&q.room>2)continue;for(let i=0;i<DIRS;i++){if(q.r[i]>2.4)continue;const a=i/DIRS*2*PI;d.set(sin(a),0,cos(a));o.set(q.x,q.y+EYE,q.z);const h=W.ray(o,d,3);if(!h||abs(h.normal.y)>.06)continue;const k=hypot(h.normal.x,h.normal.z),nx=h.normal.x/k,nz=h.normal.z/k;
   const key=[h.point.x,q.y,h.point.z].map(v=>Math.round(v*1.4)).join()+Math.round(atan2(nx,nz)*4);if(seen.has(key))continue;seen.add(key);walls.push({q,x:h.point.x,z:h.point.z,y:q.y,nx,nz})}}
 /** Is the wall flat here? One upright column at u metres along the wall. */
 const col=(w,u,lo,hi)=>{const x=w.x+w.nz*u,z=w.z-w.nx*u;for(let y=lo;y<=hi+.01;y+=max(.2,(hi-lo)/4)){o.set(x+w.nx*.9,w.y+y,z+w.nz*.9);const h=W.ray(o,d.set(-w.nx,0,-w.nz),1.5);if(!h||abs(h.dist-.9)>.045||h.normal.x*w.nx+h.normal.z*w.nz<.985)return false}return true};
 const front=(w,k)=>{for(const u of[-k.w/2,-k.w/4,0,k.w/4,k.w/2]){const x=w.x+w.nz*u,z=w.z-w.nx*u;
   for(const e of[.35,1,1.6,k.free-.35]){const g=W.ground(x+w.nx*e,w.y+.7,z+w.nz*e);if(g===null||abs(g-w.y)>.13)return false}
   for(const y of[.45,1.1,1.7]){o.set(x+w.nx*.04,w.y+y,z+w.nz*.04);if(W.ray(o,d.set(w.nx,0,w.nz),k.free,true))return false}}
  o.set(w.x+w.nx*k.off,w.y+.5,w.z+w.nz*k.off);const up=W.ray(o,d.set(0,1,0),6);return!up||up.dist+.5>k.hi+.15};
 const face3=(w,k)=>{const h=k.w/2;for(let u=-h;u<=h+.01;u+=k.w/4)if(!col(w,u,k.lo,k.hi))return null;let l=0,r=0;while(l<3&&col(w,-h-l-.3,k.lo,k.hi))l+=.3;while(r<3&&col(w,h+r+.3,k.lo,k.hi))r+=.3;
  const u=l<3&&r<3?(r-l)/2:0,m={...w,x:w.x+w.nz*u,z:w.z-w.nx*u,wide:k.w+l+r};return front(m,k)?m:front(w,k)?{...w,wide:k.w+l+r}:null};
 const spots=kind=>{const k=NEED[kind],out=[],got=new Set();for(const w of walls){if(w.q.y<floor-.3)continue;const m=face3(w,k);if(!m)continue;const key=[m.x,m.y,m.z].map(v=>Math.round(v*2)).join();if(got.has(key)||no(kind,m.x,m.z))continue;got.add(key);
   const s=V(m.x+m.nx*(k.off+k.d/2+.65),m.y,m.z+m.nz*(k.off+k.d/2+.65)),e=nav._near(s.x,s.y,s.z,1),n=e<0?-1:nav.sn[e];if(comp[n]!==home||abs(nY[n]-m.y)>.3)continue;const q=byNode.get(n)||w.q;if(pads.some(p=>hypot(p.x-s.x,p.z-s.z)<2.6&&abs(p.y-m.y)<3))continue;
   const door=kind!=='gun'&&(q.door||w.q.door);out.push({kind,x:m.x+m.nx*k.off,y:m.y,z:m.z+m.nz*k.off,ry:atan2(-m.nx,-m.nz),wide:m.wide,n,q,d:D[n],door,stand:s})}return out};
 /** What you see there, not what you bump into: is the painted wall really flat and all one material (no window, ivy, pipe or poster)? 0..1, -1 = something in the way. */
 const see=sight(level.root,P);
 const plain=p=>{if(p.look!==undefined)return p.look;if(!see||p.own)return p.look=1;const k=NEED[p.kind],nx=-sin(p.ry),nz=-cos(p.ry),wx=p.x-nx*k.off,wz=p.z-nz*k.off,mats=new Map();let n=0,bad=0;
  for(let i=-2;i<=2;i++)for(let j=0;j<3;j++){const u=i/4*(k.w-.1);n++;const h=see(wx+nz*u+nx*1.4,p.y+k.lo+(k.hi-k.lo)*j/2,wz-nx*u+nz*1.4,-nx,-nz,2);if(!h||h.dist<(k.d?1.19:1.29)||h.dist>(k.d?1.95:1.5)){bad++;continue}mats.set(h.m,(mats.get(h.m)||0)+1)}
  return p.look=bad>(k.d?2:1)?-1:max(0,...mats.values())/n};
 // ---- 5. choose. Everything keeps its distance from everything else; the block test makes sure that no machine closes a path
 const taken=[],off=new Set(),gap=(p)=>{let m=99;for(const t of taken)m=min(m,hypot(t.x-p.x,t.y-p.y,t.z-p.z));return m},home0=start.map(s=>({...s,kind:'start'}));taken.push(...home0);
 let last=D;                                               // walking distances with the machines placed so far
 const blocks=p=>{const k=NEED[p.kind];if(!k?.d)return false;const g=box(p,k),add=[];for(const q of P){if(hypot(q.x-p.x,q.z-p.z)>4)continue;for(let l=at[q.n];l<at[q.n+1];l++)if(L[l].type===0&&!off.has(l)&&nav._cuts(g,[q.x,q.y,q.z],[nX[lt[l]],nY[lt[l]],nZ[lt[l]]]))add.push(l)}
  for(const l of add)off.add(l);const E=walk(S0.n,off);let lost=0,longer=0;for(const q of P){if(last[q.n]>1e8)continue;if(E[q.n]>1e8)lost++;else longer=max(longer,E[q.n]-last[q.n])}if(lost>9||longer>5){for(const l of add)off.delete(l);return true}last=E;return false};
 const box=(p,k)=>({b:{x:p.x,y:p.y,z:p.z,w:k.w,d:k.d,h:2,ry:p.ry},cs:cos(p.ry),sn:sin(p.ry)});
 /** Farthest-point picking: the candidate with the most air around it and the best looks; gives way in steps when a map is small. */
 const STEPS=[[12,.85],[12,.5],[9,.85],[9,.3],[7,.85],[7,.3],[4,.85],[4,.3]];                                                       // first far from its own kind on a clean wall, then we ask for less
 const choose=(list,score,own,air=APART)=>{for(let a=air;a>=2.5;a-=.5){const A=[];for(const p of list){const g=gap(p);if(g<a||p.door)continue;let o=99;for(const t of own)o=min(o,hypot(t.x-p.x,(t.y-p.y)*2,t.z-p.z));A.push([min(o,26)+min(g,9)*.35+score(p,own)+R()*.01,p,o])}A.sort((x,y)=>y[0]-x[0]);
   for(const[far,clean]of NEED[list[0]?.kind]?STEPS:[[0,0]])for(const[,p,o]of A)if(o>=far&&(!NEED[p.kind]||plain(p)>=clean)&&!(p.shut??=blocks(p))){taken.push(p);own.push(p);p.air=a;return p}}return null};
 const several=(list,n,score,air)=>{const own=[];for(let i=0;i<n;i++)if(!choose(list,score(i),own,air))break;return own};
 /** At the end of a narrow way? Walk 9 m from here in every direction: a yard has many places at that distance, a passage about four, a dead end one or two. */
 const dead=p=>{if(p.end!==undefined)return p.end;const D=new Map([[p.n,0]]),h=[[0,p.n]];let k=0,x=0,z=0;while(h.length){const[g,n]=pop(h);if(g>D.get(n))continue;if(g>9){k++;const a=atan2(nX[n]-nX[p.n],nZ[n]-nZ[p.n]);x+=sin(a);z+=cos(a);continue}for(let l=at[n];l<at[n+1];l++){if(L[l].type!==0)continue;const m=lt[l],e=g+cost[l];if(e<(D.get(m)??1e9)){D.set(m,e);push(h,[e,m])}}}
  return p.end=k<4||k<7&&hypot(x,z)/k>.93?-9:0};
 const up=p=>p.y>floor+1,high=(p,own=[])=>dead(p)+(up(p)?-3-3*own.filter(up).length:0),W1={drink:spots('drink'),gun:spots('gun'),box:spots('box'),slop:spots('slop')};
 const put=(kind,i,p)=>Object.assign(p,fix.put?.[kind+i]);
 // the widest open space first: the boss needs it, and nothing else may stand in it
 const roomy=q=>{let s=0;for(const r of q.r)s+=min(r,9);return min(q.room,6)*2.2+s/DIRS+(q.roof<6?-9:0)+(q.low?5:0)+q.area*.25-(q.edge||q.pad?6:0)};
 let boss=null;for(const q of P){if(q.d<9||q.d>1e8||no('boss',q.x,q.z))continue;const s=roomy(q);if(!boss||s>boss.s)boss={s,x:q.x,y:q.y,z:q.z,q}}
 taken.push({kind:'boss',x:boss.x,y:boss.y,z:boss.z});
 const slop=choose(W1.slop.length?W1.slop:W1.drink,p=>p.d*.55-min(p.q.see,14)*.35+high(p),[])||{x:boss.x,y:boss.y,z:boss.z,ry:0};
 const drinks=several(W1.drink,6,()=>(p,own)=>high(p,own)+min(p.wide,4)*.5+(p.q.see<14?1:0),APART),guns=several(W1.gun,6,i=>(p,own)=>(i<1?-abs(p.d-9)*1.2:0)+high(p,own)+min(p.wide,4)*.6,APART);
 const shr=(level.shrines||[]).map(s=>{const e=nav._near(s.x,s.y,s.z,1),n=e<0?-1:nav.sn[e];return comp[n]===home&&byNode.has(n)&&abs(nY[n]-s.y)<.3&&!no('box',s.x,s.z)?{kind:'box',x:s.x,y:s.y,z:s.z,ry:s.yaw+0,wide:3,n,q:byNode.get(n),d:D[n],own:true,stand:V(s.x-sin(s.yaw)*1.3,s.y,s.z-cos(s.yaw)*1.3)}:null}).filter(Boolean);
 const open=P.filter(q=>q.room>1.8&&!q.door&&!q.pad&&!q.edge&&q.roof>2.6&&q.d<1e8&&q.area>30&&!no('box',q.x,q.z)).map(q=>{let i=0;for(let k=1;k<DIRS;k++)if(min(q.r[k],14)+min(q.r[(k+1)%DIRS],14)+min(q.r[(k+15)%DIRS],14)>min(q.r[i],14)+min(q.r[(i+1)%DIRS],14)+min(q.r[(i+15)%DIRS],14))i=k;const a=i/DIRS*2*PI;   // free-standing, turned to where there is most room
  return{kind:'box',x:q.x,y:q.y,z:q.z,ry:atan2(-sin(a),-cos(a)),wide:0,n:q.n,q,d:q.d,own:true,loose:true,stand:V(q.x+sin(a)*1.3,q.y,q.z+cos(a)*1.3)}});
 const boxes=several([...W1.box,...shr,...open],4,()=>(p,own)=>high(p,own)*.6+(p.loose?-3:p.own?1.5:0)+(p.d<8?-6:0),APART);
 // where they come from: all around, some far, most of them round a corner from the start
 const eye=V(S0.x,S0.y+1.4,S0.z),holes=[],Q=P.filter(q=>!q.edge&&!q.pad&&(!q.door||q.lane)&&q.room>.75&&q.roof>2.3&&q.d>9&&q.d<1e8&&hypot(q.x-S0.x,(q.y-S0.y)*2,q.z-S0.z)>8&&!no('spawn',q.x,q.z)&&taken.every(t=>!t.stand||hypot(t.stand.x-q.x,t.stand.z-q.z)>2.2||abs(t.y-q.y)>2.5));
 for(const q of Q){q.kind='spawn';q.hid=!W.los(eye,o.set(q.x,q.y+1,q.z))}
 const like=q=>(q.hid?2.5:0)-min(q.see,18)*.22-min(q.long,40)*.03+(q.room<2.2?1:0)+(q.low?0:-2.5)+(q.roof<2.6?-2:0)-(q.door?3:0);
 // every corner where people may stand gets holes 15 to 35 m away on as many sides as there are: each new hole is the one that closes most gaps
 {const cells=new Map();for(const q of P){if(q.d>1e8||q.room<.7||q.edge)continue;const k=[q.x/6|0,q.y/3|0,q.z/6|0].join(),b=cells.get(k);if(!b||q.area>b.area)cells.set(k,q)}
  const S=[...cells.values()],pick=new Map();for(const q of Q){q.like=like(q);const k=[q.x/2.5|0,q.y/3|0,q.z/2.5|0].join(),b=pick.get(k);if(!b||q.like>b.like)pick.set(k,q)}
  const C=[...pick.values()].filter(q=>{q.kind='spawn';q.air=APART;return taken.every(t=>hypot(t.x-q.x,t.y-q.y,t.z-q.z)>(t.kind==='start'?8:3))}),got=new Uint8Array(S.length*8),want=max(18,min(30,P.length/190|0));
  for(const q of C){q.for=[];S.forEach((p,i)=>{const x=q.x-p.x,z=q.z-p.z,g=hypot(x,z,(q.y-p.y)*1.5);if(g>15&&g<33)q.for.push(i*8+((atan2(x,z)/PI+1)*4|0)%8)})}
  while(holes.length<want){let b=null,bs=-1e9;for(const q of C){if(q.used||holes.some(o=>hypot(o.x-q.x,(o.y-q.y)*1.5,o.z-q.z)<APART))continue;let s=q.like*2.2;for(const i of q.for)s+=got[i]?got[i]>1?0:.25:1;if(s>bs){bs=s;b=q}}if(!b)break;b.used=true;for(const i of b.for)got[i]++;holes.push(b);taken.push(b)}}
 // the boss walks in somewhere else than where he was given room: 16 m of way from the start or more, or he would stand on top of the people. Chosen last, so everything else stays where it always was
 {let g=null;for(const q of P){if(q.d<16||q.d>1e8||hypot(q.x-S0.x,q.z-S0.z)<14||no('boss',q.x,q.z)||taken.some(t=>t.kind!=='spawn'&&t.kind!=='boss'&&hypot(t.x-q.x,t.z-q.z)<3.5&&abs(t.y-q.y)<3))continue;const s=roomy(q);if(!g||s>g.s)g={s,x:q.x,y:q.y,z:q.z,q}}if(g&&boss.q.d<16)boss=g}
 // ---- 6. names and prices: cheap and helpful near the start, the best far away
 drinks.sort((a,b)=>a.d-b.d);guns.sort((a,b)=>a.d-b.d);const names=[...DRINKS];names.splice(3,0,LAST[R()*3|0]);const f=v=>Math.round(v*100)/100,at3=p=>({x:f(p.x),y:f(p.y),z:f(p.z)}),room='all',X=all.map(n=>nX[n]),Z0=all.map(n=>nZ[n]),lim=(a,g)=>a.reduce((p,q)=>g(p,q));
 return{made:true,start:start.map(q=>({...at3(q),yaw:f(face)})),rooms:[{id:room,name:level.map?.name||'Outside',x0:lim(X,min)-8,z0:lim(Z0,min)-8,x1:lim(X,max)+8,z1:lim(Z0,max)+8,y0:-60,y1:200}],doors:[],windows:[],traps:[],power:null,
  spawns:holes.map((q,i)=>put('spawn',i,{...at3(q),room,how:q.roof<9?'hatch':'dirt'})),guns:guns.map((p,i)=>put('gun',i,{id:GUNS[i][0],...at3(p),y:f(p.y+1.5),ry:f(p.ry),cost:GUNS[i][1],room})),drinks:drinks.map((p,i)=>put('drink',i,{id:names[i],...at3(p),ry:f(p.ry),room})),
  slop:put('slop','',{...at3(slop),ry:f(slop.ry)}),boxes:boxes.map((p,i)=>put('box',i,{...at3(p),ry:f(p.ry),room})),boss:put('boss','',at3(boss)),
  info:{ms:performance.now()-t0|0,see:see?.ms|0,tris:see?.tris,floor,places:P.length,farthest:f(farthest),walls:Object.fromEntries(Object.entries(W1).map(([k,v])=>[k,v.length])),looks:[slop,...drinks,...guns,...boxes].map(p=>f(p.look??-9)).join(' '),air:Object.fromEntries([['drink',drinks],['gun',guns],['box',boxes],['spawn',holes]].map(([k,l])=>[k,l.map(p=>p.air)]))}}}
/** Level rays against the painted triangles (physics only knows the solid ones): all triangles near the walkable places, sorted into 1.5 m squares. see(x,y,z,dx,dz,far) -> {dist,m}. */
function sight(root,P){if(!root)return null;const t0=performance.now(),C=1.5;let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9,y0=1e9,y1=-1e9;for(const q of P){x0=min(x0,q.x);x1=max(x1,q.x);z0=min(z0,q.z);z1=max(z1,q.z);y0=min(y0,q.y);y1=max(y1,q.y)}x0-=3;z0-=3;x1+=3;z1+=3;y1+=3;
 const nx=Math.ceil((x1-x0)/C),nz=Math.ceil((z1-z0)/C),head=new Int32Array(nx*nz).fill(-1),next=[],tri=[],T=[],M=[],mat=new Matrix4(),near=new Uint8Array(nx*nz),c0=V();
 for(const q of P){const a=(q.x-x0)/C|0,b=(q.z-z0)/C|0;for(let i=max(0,a-2);i<=min(nx-1,a+2);i++)for(let j=max(0,b-2);j<=min(nz-1,b+2);j++)near[j*nx+i]=1}
 /** Does this piece stand where somebody can walk? The fans in the stands are millions of triangles that nobody asks about. */
 const beside=(o,e)=>{const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();const b=g.boundingSphere;c0.copy(b.center).applyMatrix4(e);const m=e.elements,R=b.radius*max(hypot(m[0],m[1],m[2]),hypot(m[4],m[5],m[6]),hypot(m[8],m[9],m[10]));if(!(R>=0))return false;
  for(let a=max(0,(c0.x-R-x0)/C|0);a<=min(nx-1,(c0.x+R-x0)/C|0);a++)for(let b=max(0,(c0.z-R-z0)/C|0);b<=min(nz-1,(c0.z+R-z0)/C|0);b++)if(near[b*nx+a])return true;return false};
 const add=(o,e)=>{const g=o.geometry,A=g.attributes.position,I=g.index?.array,n=I?I.length:A.count,p=A.array,src=g.userData.src;let si=0,m=src?src[0]?.[1]:o.material;const w=[0,0,0,0,0,0,0,0,0];
  for(let i=0;i<n;i+=3){if(src)while(si+1<src.length&&src[si+1][0]<=i/3)m=src[++si][1];
   for(let k=0;k<3;k++){const j=(I?I[i+k]:i+k)*3,x=p[j],y=p[j+1],z=p[j+2];w[k*3]=e[0]*x+e[4]*y+e[8]*z+e[12];w[k*3+1]=e[1]*x+e[5]*y+e[9]*z+e[13];w[k*3+2]=e[2]*x+e[6]*y+e[10]*z+e[14]}
   const ax=min(w[0],w[3],w[6]),bx=max(w[0],w[3],w[6]),az=min(w[2],w[5],w[8]),bz=max(w[2],w[5],w[8]);if(bx<x0||ax>x1||bz<z0||az>z1||min(w[1],w[4],w[7])>y1||max(w[1],w[4],w[7])<y0)continue;
   const id=M.length;M.push(m);T.push(...w);for(let a=max(0,(ax-x0)/C|0);a<=min(nx-1,(bx-x0)/C|0);a++)for(let b=max(0,(az-z0)/C|0);b<=min(nz-1,(bz-z0)/C|0);b++){const c=b*nx+a;next.push(head[c]);tri.push(id);head[c]=next.length-1}}};
 // pieces of over 400,000 triangles are a crowd or a meadow, not a wall (the stadium's fans once filled the whole memory here)
 root.updateMatrixWorld(true);root.traverse(o=>{if(!o.isMesh||!o.visible||!o.geometry?.attributes?.position||o.geometry.attributes.position.isInterleavedBufferAttribute)return;if((o.isInstancedMesh?o.count:1)*(o.geometry.index?.count??o.geometry.attributes.position.count)/3>4e5)return;if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,mat);mat.premultiply(o.matrixWorld);if(beside(o,mat))add(o,mat.elements)}}else add(o,o.matrixWorld.elements)});
 const see=(x,y,z,dx,dz,far)=>{let best=far,bm=null;const done=new Set();for(let s=0;s<=far+.75;s+=.7){const a=(x+dx*min(s,far)-x0)/C|0,b=(z+dz*min(s,far)-z0)/C|0,c=b*nx+a;if(a<0||b<0||a>=nx||b>=nz||done.has(c))continue;done.add(c);
   for(let h=head[c];h>=0;h=next[h]){const k=tri[h]*9,ex=T[k+3]-T[k],ey=T[k+4]-T[k+1],ez=T[k+5]-T[k+2],fx=T[k+6]-T[k],fy=T[k+7]-T[k+1],fz=T[k+8]-T[k+2],px=-dz*fy,py=dz*fx-dx*fz,pz=dx*fy,det=ex*px+ey*py+ez*pz;if(abs(det)<1e-9)continue;
    const sx=x-T[k],sy=y-T[k+1],sz=z-T[k+2],u=(sx*px+sy*py+sz*pz)/det;if(u<0||u>1)continue;const qx=sy*ez-sz*ey,qy=sz*ex-sx*ez,qz=sx*ey-sy*ex,v=(dx*qx+dz*qz)/det;if(v<0||u+v>1)continue;const t=(fx*qx+fy*qy+fz*qz)/det;if(t>0&&t<best){best=t;bm=M[tri[h]]}}}
  return bm?{dist:best,m:bm}:null};
 see.ms=performance.now()-t0;see.tris=M.length;return see}
// a small heap of [distance,node]
function push(h,e){let i=h.length;h.push(e);while(i){const p=i-1>>1;if(h[p][0]<=e[0])break;h[i]=h[p];i=p}h[i]=e}
function pop(h){const r=h[0],n=h.pop(),l=h.length;if(l){let i=0;for(;;){let c=i*2+1;if(c>=l)break;if(c+1<l&&h[c+1][0]<h[c][0])c++;if(h[c][0]>=n[0])break;h[i]=h[c];i=c}h[i]=n}return r}
