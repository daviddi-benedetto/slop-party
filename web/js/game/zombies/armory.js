// Zombies, the gun wall: guns hang in the palace as toys in blister packs (card, clear bubble, price ticket). Pay and the bubble pops, the gun jumps into your hands; an empty pack sells its bullets for half.
// Also who carries what: everybody starts with the Pew Pistol, two guns in the bag (a.carry), and bullets that run out (a.reserve, a.clip: the rules are in combat.js).
import {Z,G,bus,RULES,TEAM,addUse,people,team,standing} from './state.js';
import * as K from '../../kit.js';import {mergeGeometries} from '../../../vendor/addons/BufferGeometryUtils.js';
import {WEAPONS,TIERS,loadWeapons} from '../../weapons/index.js';import {clamp,easeOutBack,rand} from '../../util.js';
import {giveWeapon,refill,fillAmmo,reserveMax,magOf} from '../combat.js';
export {fillAmmo,reserveMax,magOf};
const {THREE,mesh,group,tube,cyl,ball}=K,V3=THREE.Vector3,M4=THREE.Matrix4;
export const START='PewPistol';

// ---------- the bag ----------
/** How strong each gun is against the horde (RULES.POWER, zbalance's table): the pistol fades, a dear gun is worth its price. */
const strength=(s,d)=>{const k=RULES.POWER?.[d?.id]??1;if(k!==1){s.damage*=k;if(s.melee)s.meleeDamage*=k}};
const packs=[];let root=null,bubbles=null,cards=null;
/** A fresh bag: the pistol and nothing else. */
export function outfit(a){a.mods||=[];if(!a.mods.includes(strength))a.mods.push(strength);a.reserve={};a.clip={};a.slots=[];a.bag=[];a.weapon.def=null;giveWeapon(a,START);a.bag.push(START)}
export const has=(a,id)=>!!a.slots?.includes(id);
/** Is there room for bullets of this gun? */
const wants=(a,id)=>{const d=WEAPONS[id];if(!d||!a.reserve)return false;const mag=magOf(a,d);return(a.reserve[id]??0)<reserveMax(a,d)||(a.weapon.def?.id===id?a.weapon.ammo:a.clip?.[id]??mag)<mag};
/** The pocket drink is gone: what no longer fits falls out, last one first. */
function trim(a){while(a.slots.length>Math.max(1,a.carry||1)){const id=a.slots[a.slots.length-1];if(a.weapon.def?.id===id)giveWeapon(a,a.slots[0]);a.slots.pop();delete a.reserve[id];if(a.clip)delete a.clip[id];if(a.slop)delete a.slop[id]}}
/** a.bag = what somebody carried when last on their feet; coming back from the dead brings it all along. */
bus.on('spawn',e=>{const a=e?.a;if(!Z.on||!a||a.horde||a.side!==TEAM||!a.reserve||!a.bag?.length)return;const held=a.weapon.def?.id;a.slots=a.bag.slice();if(!a.slots.includes(held))giveWeapon(a,a.slots[0])});
bus.on('z:clear',()=>{if(Z.on)for(const a of team())if(a.reserve&&standing(a))refill(a,true)});   // a breath between rounds: a full magazine, only in the hand

// ---------- drawing: the card ----------
const W=1.24,H=.86,TAB=.1,CW=512,CH=356,TW=256,TH=156,BW=1.1,BH=.6,BD=.25,BY=-.05,PX=CW/W,TKW=.46,TKH=.26;   // card, atlas cell, ticket cell, bubble (metres and pixels)
const hex=c=>'#'+c.toString(16).padStart(6,'0'),mixc=(a,b,t)=>hex(new THREE.Color(a).lerp(new THREE.Color(b),t).getHex());
/** Two tones of print per tier: strong, never neon. */
const INK=[[0x2f93dc,0x1d66ab],[0xf0a526,0xc87314],[0x2ba58b,0x176c5c],[0xe14f3c,0xa82e28],[0xcf5f98,0x96396f]];
const textFit=(g,t,x,y,max,px)=>{g.font=`${px}px "Lilita One",Fredoka,Arial Black,sans-serif`;const w=g.measureText(t).width||1;if(w>max)g.font=`${px*max/w|0}px "Lilita One",Fredoka,Arial Black,sans-serif`;g.strokeText(t,x,y);g.fillText(t,x,y)};
/** The gun's side view as one flat shape, drawn from its real triangles. */
function shadowOf(gun,ox,oy){const c=document.createElement('canvas');c.width=CW;c.height=CH;const g=c.getContext('2d'),v=new V3();gun.updateMatrixWorld(true);g.beginPath();
 gun.traverse(o=>{if(!o.isMesh||o.isInstancedMesh)return;const p=o.geometry.attributes.position,ix=o.geometry.index,n=ix?ix.count:p.count,X=[0,0,0],Y=[0,0,0];
  for(let i=0;i<n;i++){v.fromBufferAttribute(p,ix?ix.getX(i):i).applyMatrix4(o.matrixWorld);const k=i%3;X[k]=ox+v.x*PX;Y[k]=oy-v.y*PX;if(k<2)continue;
   const s=(X[1]-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(Y[1]-Y[0]);if(Math.abs(s)<1){g.rect(X[0]-.8,Y[0]-.8,1.6,1.6);continue}
   g.moveTo(X[0],Y[0]);if(s>0){g.lineTo(X[1],Y[1]);g.lineTo(X[2],Y[2])}else{g.lineTo(X[2],Y[2]);g.lineTo(X[1],Y[1])}g.closePath()}});
 g.fillStyle='#fff';g.fill();return c}
const tinted=(c,col)=>{const o=document.createElement('canvas');o.width=c.width;o.height=c.height;const g=o.getContext('2d');g.drawImage(c,0,0);g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,o.width,o.height);return o};
function paintCard(g,d,gun){const [a,b]=INK[d.tier]||INK[0],A=hex(a),B=hex(b),cx=CW/2,cy=CH/2-BY*PX;g.save();g.beginPath();g.rect(0,0,CW,CH);g.clip();
 g.fillStyle=A;g.fillRect(0,0,CW,CH);g.fillStyle=mixc(a,0xffffff,.17);for(let i=0;i<14;i++){const t=i/14*Math.PI*2+.1;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(t)*600,cy+Math.sin(t)*600);g.lineTo(cx+Math.cos(t+.224)*600,cy+Math.sin(t+.224)*600);g.fill()}   // sunburst
 g.fillStyle=B;g.globalAlpha=.5;for(let y=0;y<9;y++)for(let x=0;x<40;x++){const r=5.6*(1-y/9);g.beginPath();g.arc(x*13+(y%2)*6.5,CH-6-y*11,r,0,7);g.fill()}g.globalAlpha=1;                                                              // printer's dots rising from the bottom
 g.fillStyle='#24344f';g.beginPath();g.moveTo(0,0);g.lineTo(CW,0);g.lineTo(CW,58);g.quadraticCurveTo(CW/2,84,0,66);g.fill();g.strokeStyle='#fff1d6';g.lineWidth=5;g.beginPath();g.moveTo(0,69);g.quadraticCurveTo(CW/2,87,CW,61);g.stroke();
 g.textAlign='left';g.textBaseline='middle';g.lineJoin='round';g.fillStyle='#fff1d6';g.strokeStyle='#131d30';g.lineWidth=9;textFit(g,d.name,20,35,CW-150,46);
 const t=TIERS[d.tier]||TIERS[0];g.fillStyle='#fff1d6';g.beginPath();g.roundRect(CW-112,17,94,32,16);g.fill();g.fillStyle='#24344f';g.textAlign='center';g.lineWidth=0;g.font='20px "Lilita One",Fredoka,sans-serif';g.fillText(t.name,CW-65,34);
 // the place of the gun: a white sticker edge you see around it, and the dark empty shape once it is gone
 const s=shadowOf(gun,cx,cy),w=tinted(s,'#fff7e6'),k=tinted(s,mixc(b,0x10203a,.62));g.globalAlpha=.28;g.drawImage(tinted(s,'#0d1830'),9,14);g.globalAlpha=1;for(let i=0;i<20;i++){const q=i/20*Math.PI*2;g.drawImage(w,Math.cos(q)*9,Math.sin(q)*9)}g.drawImage(k,0,0);
 // wear: rubbed edges and a crease in one corner
 g.strokeStyle='rgba(255,247,230,.75)';g.lineWidth=7;g.strokeRect(1,1,CW-2,CH-2);g.lineWidth=2;g.beginPath();g.moveTo(0,CH-46);g.lineTo(54,CH);g.moveTo(CW-30,0);g.lineTo(CW,38);g.stroke();g.restore()}
const ticketIcon=(g,x,y,s,c,h)=>{g.save();g.translate(x,y);g.rotate(-.3);g.fillStyle=c;g.beginPath();g.roundRect(-s,-s*.6,s*2,s*1.2,s*.2);g.fill();g.fillStyle=h;for(const e of[-1,1]){g.beginPath();g.arc(e*s,0,s*.26,0,7);g.fill()}g.beginPath();for(let i=0;i<10;i++){const a=i/10*Math.PI*2-Math.PI/2,r=i%2?s*.17:s*.4;g[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}g.fill();g.restore()};
const bulletIcon=(g,x,y,s,c)=>{g.fillStyle=c;for(const o of[-1,0,1]){const X=x+o*s*.62;g.beginPath();g.moveTo(X-s*.24,y+s*.72);g.lineTo(X-s*.24,y-s*.2);g.quadraticCurveTo(X-s*.2,y-s*.8,X,y-s*.95);g.quadraticCurveTo(X+s*.2,y-s*.8,X+s*.24,y-s*.2);g.lineTo(X+s*.24,y+s*.72);g.fill();g.fillRect(X-s*.29,y+s*.78,s*.58,s*.16)}};
function paintTicket(g,cost,ammo){const bg=ammo?'#fff1d6':'#ffb52e',ink='#2e333d';g.fillStyle=bg;g.fillRect(0,0,TW,TH);g.strokeStyle=ammo?'#2f7fea':'#fff1d6';g.lineWidth=7;g.setLineDash([16,10]);g.strokeRect(17,15,TW-34,TH-30);g.setLineDash([]);
 g.fillStyle=ink;g.strokeStyle='rgba(0,0,0,0)';g.textAlign='left';g.textBaseline='middle';if(ammo)bulletIcon(g,66,TH/2,34,'#2f7fea');else ticketIcon(g,62,TH/2,31,'#c8462f','#ffb52e');g.fillStyle=ink;textFit(g,String(cost),106,TH/2+3,TW-132,72)}

// ---------- drawing: the shapes ----------
const setUV=(g,f)=>{const p=g.attributes.position,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){const q=f(p.getX(i),p.getY(i));u[i*2]=q[0];u[i*2+1]=q[1]}g.setAttribute('uv',new THREE.BufferAttribute(u,2));return g};
const flat=g=>g.index?g.toNonIndexed():g;
/** Flat paper thing: printed front, plain sides and back. at = front plane. */
function paper(shape,uv,plain,thick,put){const f=setUV(new THREE.ShapeGeometry(shape,10),uv),b=setUV(flat(new THREE.ExtrudeGeometry(shape,{depth:thick,bevelEnabled:false,curveSegments:10})),()=>plain).translate(0,0,-thick-.0012);return[flat(f),b].map(g=>g.applyMatrix4(put))}
function cardShape(){const s=new THREE.Shape(),x=W/2,y=H/2,r=.05,t=.17;s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(t+.03,y);s.quadraticCurveTo(t,y,t-.01,y+.03);s.lineTo(t-.03,y+TAB-.03);s.quadraticCurveTo(t-.04,y+TAB,t-.07,y+TAB);
 s.lineTo(-t+.07,y+TAB);s.quadraticCurveTo(-t+.04,y+TAB,-t+.03,y+TAB-.03);s.lineTo(-t+.01,y+.03);s.quadraticCurveTo(-t,y,-t-.03,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);
 const h=new THREE.Path(),c=y+TAB*.42;h.moveTo(-.07,c-.014);h.lineTo(.07,c-.014);h.absarc(.07,c,.014,-Math.PI/2,Math.PI/2,false);h.lineTo(-.07,c+.014);h.absarc(-.07,c,.014,Math.PI/2,Math.PI*1.5,false);s.holes.push(h);return s}
function ticketShape(w,h){const s=new THREE.Shape(),x=w/2,y=h/2,n=.028;s.moveTo(-x,-y);const z=5;for(let i=0;i<z;i++){/* torn short sides, notches in the middle */}s.lineTo(x,-y);s.lineTo(x,-n);s.absarc(x,0,n,-Math.PI/2,Math.PI/2,true);s.lineTo(x,y);s.lineTo(-x,y);s.lineTo(-x,n);s.absarc(-x,0,n,Math.PI/2,-Math.PI/2,true);s.lineTo(-x,-y);return s}
/** Vacuum-formed bubble: a rounded box footprint that domes up, with a flat rim. Smooth, one skin. */
function bubbleGeo(){const N=56,R=[[-.028,0],[0,.004],[.012,.05],[.026,.1],[.05,.145],[.085,.19],[.13,.222],[.19,BD]],P=[],I=[];
 for(const [ins,z] of R)for(let i=0;i<N;i++){const t=i/N*Math.PI*2,c=Math.cos(t),s=Math.sin(t),a=BW/2-ins,b=BH/2-ins,e=.34;P.push(Math.sign(c)*a*Math.abs(c)**e,Math.sign(s)*b*Math.abs(s)**e,z)}
 for(let r=0;r<R.length-1;r++)for(let i=0;i<N;i++){const a=r*N+i,b=r*N+(i+1)%N,c=a+N,d=b+N;I.push(a,b,c,b,d,c)}const m=P.length/3;P.push(0,0,BD+.012);for(let i=0;i<N;i++)I.push((R.length-1)*N+i,(R.length-1)*N+(i+1)%N,m);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}
/** Clear plastic: you see its edge, its highlights and two printed-on-light streaks, hardly anything in between. */
const plasticMat=new THREE.MeshStandardMaterial({color:0xf2f9ff,roughness:.08,metalness:0,transparent:true,depthWrite:false,side:THREE.FrontSide});plasticMat.name='blister';
plasticMat.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <opaque_fragment>',`float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.2),q=vO.x+vO.y*.55;
float st=smoothstep(.012,0.,abs(q+.30)-.035)*.20+smoothstep(.008,0.,abs(q+.215)-.012)*.15+smoothstep(.02,0.,abs(q-.34)-.02)*.10;float rim=smoothstep(.012,0.,vO.z)*.22;
diffuseColor.a=clamp(.035+.62*fr+st*1.5+rim*1.5+dot(totalSpecular,vec3(.4)),0.,.92);outgoingLight=max(outgoingLight,vec3(.7,.8,.9)*(fr+st+rim));
#include <opaque_fragment>`)};plasticMat.customProgramCacheKey=()=>'blister1';
/** Everything untextured on a gun becomes one mesh: colour, roughness, metal and glow live in its corners. */
const toyMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1});toyMat.name='wall gun';
toyMat.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aSurf;varying vec3 vS;').replace('#include <begin_vertex>','#include <begin_vertex>\nvS=aSurf;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vS;').replace('#include <roughnessmap_fragment>','float roughnessFactor=vS.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vS.y;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vColor.rgb*(vS.z+.10);')};toyMat.customProgramCacheKey=()=>'wallgun1';
const plain=m=>m.isMeshStandardMaterial&&!m.map&&!m.normalMap&&!m.roughnessMap&&!m.emissiveMap&&!m.bumpMap&&!m.alphaMap&&!m.transparent&&!m.flatShading&&!Object.hasOwn(m,'onBeforeCompile');
/** The same shape with far fewer corners, for across the room: everything within one cell melts together. */
function coarse(g,cell){const A=g.attributes,p=A.position,ix=g.index,n=ix?ix.count:p.count,at=new Map(),keep=[],I=[],t=[0,0,0],N=A.normal,C=A.color;
 for(let i=0;i<n;i++){const k=ix?ix.getX(i):i,key=Math.round(p.getX(k)/cell)+','+Math.round(p.getY(k)/cell)+','+Math.round(p.getZ(k)/cell)+','+(N.getX(k)>.5?1:N.getX(k)<-.5?2:0)+(N.getY(k)>.5?1:N.getY(k)<-.5?2:0)+(C?(C.getX(k)*7|0)*64+(C.getY(k)*7|0)*8+(C.getZ(k)*7|0):'');let v=at.get(key);if(v===undefined){at.set(key,v=keep.length);keep.push(k)}t[i%3]=v;if(i%3===2&&t[0]!==t[1]&&t[1]!==t[2]&&t[0]!==t[2])I.push(...t)}
 const o=new THREE.BufferGeometry();for(const k in A){const a=A[k],z=a.itemSize,d=new Float32Array(keep.length*z);keep.forEach((v,i)=>{for(let j=0;j<z;j++)d[i*z+j]=a.array[v*z+j]});o.setAttribute(k,new THREE.BufferAttribute(d,z))}o.setIndex(I);return o}
const guns=new Map();
/** The real gun, melted to a few meshes, turned side-on and centred for its card. Kept for the next night. */
function gunOf(id){if(guns.has(id))return guns.get(id);const d=WEAPONS[id],g=d.build(K);try{d.anim?.(g,{t:0,fire:0,spin:0,reload:-1,ammo:1,charge:0},.016)}catch{}
 const baked=K.bake(g),soup=[],inner=new THREE.Group();for(const o of[...baked.children]){const m=o.material;if(!o.isMesh||o.isInstancedMesh||!plain(m)){inner.add(o);continue}
  const q=flat(o.geometry),n=q.attributes.position.count,c=new Float32Array(n*3),s=new Float32Array(n*3),old=m.vertexColors&&q.attributes.color,gl=m.emissive.getHex()?m.emissiveIntensity:0;
  for(let i=0;i<n;i++){c[i*3]=m.color.r*(old?old.getX(i):1);c[i*3+1]=m.color.g*(old?old.getY(i):1);c[i*3+2]=m.color.b*(old?old.getZ(i):1);s[i*3]=m.roughness;s[i*3+1]=m.metalness;s[i*3+2]=gl}
  const x=new THREE.BufferGeometry();x.setAttribute('position',q.attributes.position);x.setAttribute('normal',q.attributes.normal);x.setAttribute('color',new THREE.BufferAttribute(c,3));x.setAttribute('aSurf',new THREE.BufferAttribute(s,3));soup.push(x)}
 if(soup.length){const m=new THREE.Mesh(K.weld(mergeGeometries(soup,false)),toyMat);inner.add(m)}
 inner.rotation.y=-Math.PI/2;const turn=group(inner),b=new THREE.Box3().setFromObject(turn),s=b.getSize(new V3());if(s.y>s.x*1.15){inner.rotation.set(0,-Math.PI/2,-Math.PI/2,'ZYX');b.setFromObject(turn);b.getSize(s)}   // tall things lie down
 const k=Math.min((BW-.12)/s.x,(BH-.08)/s.y,(BD+.09)/s.z,3.1);inner.scale.setScalar(k);b.setFromObject(turn);b.getCenter(inner.position).negate();
 const parts=[];turn.traverse(o=>{if(!o.isMesh)return;o.castShadow=false;o.receiveShadow=true;if(!o.isInstancedMesh&&!o.geometry.groups.length)parts.push({o,near:o.geometry,far:coarse(o.geometry,Math.max(s.x,s.y)/46)})});turn.rotation.z=.05;const T={root:turn,scale:k,parts};guns.set(id,T);return T}
const FONT=()=>document.fonts?.load?.('40px "Lilita One"').catch?.(()=>{});
let atlas=null;
/** One picture for all cards and tickets, painted once. */
function atlasOf(list){const key=list.map(p=>p.id+p.cost).join();if(atlas?.key===key)return atlas;atlas?.tex.dispose();const n=list.length,rows=Math.ceil(n/4),tr=Math.ceil(n/4),w=CW*4,h=rows*CH+tr*TH+16;
 const cell=i=>[i%4*CW,(i/4|0)*CH],tick=(i,j)=>[(i%4*2+j)*TW,rows*CH+(i/4|0)*TH];
 const tex=K.canvasTex(w,h,g=>{list.forEach((p,i)=>{const [x,y]=cell(i);g.save();g.translate(x,y);paintCard(g,p.def,gunOf(p.id).root);g.restore();[p.cost,p.ammo].forEach((c,j)=>{const [u,v]=tick(i,j);g.save();g.translate(u,v);paintTicket(g,c,!!j);g.restore()})});['#e9d9b8','#aab4c2','#b98a4e'].forEach((c,i)=>{g.fillStyle=c;g.fillRect(i*32,h-16,32,16)})});
 return atlas={key,tex,w,h,cell,tick,plain:i=>[(i*32+16)/w,8/h]}}
/** The cards, pegs and tickets of all packs in one mesh. Tickets can be hidden: p.tick = where their corners are. */
function cardsOf(list){const A=atlasOf(list),geos=[];let at=0;const put=new M4(),add=(p,gs)=>{let n=0;for(const g of gs){g.applyMatrix4(p.m);for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);geos.push(g);n+=g.attributes.position.count}const r=[at,n];at+=n;return r};
 const shape=cardShape(),ts=ticketShape(TKW,TKH);list.forEach((p,i)=>{const [cx,cy]=A.cell(i),uv=(x,y)=>[(cx+clamp((x/W+.5)*CW,1,CW-1))/A.w,1-(cy+clamp((.5-y/H)*CH,1,CH-1))/A.h];put.makeTranslation(0,0,.03);add(p,paper(shape,uv,A.plain(0),.014,put));
  const peg=[flat(cyl(.009,.009,.24,10)).rotateX(Math.PI/2).translate(0,H/2+TAB*.42+.002,-.01),flat(ball(.017,12)).translate(0,H/2+TAB*.42+.002,.11)];add(p,peg.map(g=>setUV(g,()=>A.plain(1))));
  p.tick=[0,1].map(j=>{const [u,v]=A.tick(i,j),tu=(x,y)=>[(u+clamp((x/TKW+.5)*TW,1,TW-1))/A.w,1-(v+clamp((.5-y/TKH)*TH,1,TH-1))/A.h],m=new M4().makeRotationFromEuler(new THREE.Euler(-.1,j?.06:-.1,j?.05:-.1)).setPosition(j?-W/2+.17:W/2-.13,-H/2+.035,.075+j*.004);
   const X=j?-W/2+.17:W/2-.13,cord=setUV(flat(tube([[X*.99,-H/2+.12,.08],[X*.95,-H/2+.17,.06],[X*.93,-H/2+.2,.032]],.004,8)),()=>A.plain(2));return add(p,[...paper(ts,tu,A.plain(0),.01,m),cord])})});
 const g=mergeGeometries(geos,false),m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:A.tex,emissiveMap:A.tex,emissive:0xffffff,emissiveIntensity:.24,roughness:.55}));m.userData.rest=g.attributes.position.array.slice();m.castShadow=false;m.receiveShadow=true;m.name='gun cards';return m}
function ticket(p,j,on){if(p.shown[j]===on)return;p.shown[j]=on;const [s,n]=p.tick[j],a=cards.geometry.attributes.position,r=cards.userData.rest;if(on)a.array.set(r.subarray(s*3,(s+n)*3),s*3);else for(let i=s*3;i<(s+n)*3;i+=3){a.array[i]=r[s*3];a.array[i+1]=r[s*3+1];a.array[i+2]=r[s*3+2]}a.needsUpdate=true}

// ---------- the packs ----------
const m1=new M4(),m2=new M4(),v1=new V3(),v2=new V3(),fwd=new V3();
function lid(p){m1.makeTranslation(0,BY+BH/2,.034);m2.makeRotationX(-p.open);m1.multiply(m2).multiply(m2.makeTranslation(0,-BH/2,0)).premultiply(p.m);bubbles.setMatrixAt(p.i,m1);bubbles.instanceMatrix.needsUpdate=true}   // the hinge is the upper edge
/** list: [{id,x,y,z,ry,cost}] -> everything visible. */
function build(list){root=new THREE.Group();root.name='gun wall';packs.length=0;
 list.forEach((q,i)=>{const def=WEAPONS[q.id];if(!def)return;const p={...q,i:packs.length,def,cost:q.cost,ammo:Math.round(q.cost*RULES.AMMO/10)*10,pos:new V3(q.x,q.y,q.z),m:new M4(),full:true,open:0,ov:0,goal:0,shown:[true,true],fly:null,back:0,pop:1,near:0};
  fwd.set(-Math.sin(q.ry),0,-Math.cos(q.ry));v1.copy(p.pos).addScaledVector(fwd,.35);const w=G.world?.ray?.(v1,v2.copy(fwd).negate(),1.1);if(w)p.pos.copy(w.point).addScaledVector(fwd,Math.max(.004,Math.min(.13,w.dist-.32)));   // on whatever wall is really there, but in front of its rail and panels (the plan leaves 10 cm)
  p.fwd=fwd.clone();p.m.makeRotationY(q.ry+Math.PI).setPosition(p.pos);packs.push(p)});
 if(!packs.length)return root;
 cards=cardsOf(packs);root.add(cards);bubbles=new THREE.InstancedMesh(bubbleGeo(),plasticMat,packs.length);bubbles.frustumCulled=false;bubbles.renderOrder=3;bubbles.name='gun bubbles';root.add(bubbles);
 for(const p of packs){const T=gunOf(p.id);p.gun=T.root;p.parts=T.parts;p.far=null;p.gun.removeFromParent();p.hold=new THREE.Group();p.hold.add(p.gun);p.m.decompose(p.hold.position,p.hold.quaternion,p.hold.scale);p.home=v1.set(0,BY,.034+BD*.52).applyMatrix4(p.m).clone();p.hold.position.copy(p.home);p.turn=p.hold.quaternion.clone();root.add(p.hold);lid(p);ticket(p,1,false)}
 return root}
const puff=o=>G.fx?.particles?.burst?.(o);
/** The bubble bursts open and the gun leaves. */
function pop(p,a){p.goal=.62;p.ov=17;p.open=Math.max(p.open,.05);p.full=false;p.fly={a,t:0};p.back=3;
 puff({pos:p.home.clone(),n:14,colors:[0xffffff,0xd9ecfa],kind:'shard',size:.05,size2:.02,speed:4,dir:p.fwd,spread:.7,life:.6,gravity:9});puff({pos:p.home.clone(),n:7,colors:[0xffd84a,0xffb52e],kind:'star',size:.09,size2:.01,speed:3.2,dir:p.fwd,spread:.8,life:.5});puff({pos:p.home.clone(),n:1,colors:[0xffffff],kind:'ring',size:.2,size2:1.3,speed:0,dir:p.fwd,life:.22})}
const short=id=>WEAPONS[id]?.name||id;
/** Ammo for a slopped gun costs three times as much: it does three times as much. */
const ammoCost=(p,a)=>p.ammo*(a.slop?.[p.id]?3:1);
function useOf(p){return addUse({pos:p.pos.clone().addScaledVector(p.fwd,.15),r:1.9,kind:'gun',id:p.id,pack:p,
 label(a){if(!standing(a)||!a.reserve)return null;
  if(has(a,p.id))return wants(a,p.id)?{text:'Bullets for '+p.def.name,cost:ammoCost(p,a),icon:'ammo'}:{text:p.def.name+' is full',cost:0,icon:'ammo',ok:false,why:'full'};
  return{text:a.slots.length>=(a.carry||RULES.GUNS)?`Swap ${short(a.weapon.def?.id)} for ${p.def.name}`:p.def.name,cost:p.cost,icon:'gun'}},
 act(a){if(!standing(a)||!a.reserve)return false;
  if(has(a,p.id)){const cost=ammoCost(p,a);if(!wants(a,p.id)){bus.emit('z:nope',{a,why:'full'});return false}fillAmmo(a,1,p.id);p.ov-=3;bus.emit('z:buy',{a,what:'ammo',id:p.id,cost});return true}
  if(p.full)pop(p,a);giveWeapon(a,p.id);bus.emit('z:buy',{a,what:'gun',id:p.id,cost:p.cost});return true}})}

// ---------- the part ----------
export function init(){FONT()}
export function start(){clearWall();for(const a of team())outfit(a);const list=(Z.plan.guns||[]).filter(g=>WEAPONS[g.id]);build(list);G.scene?.add(root);for(const p of packs)useOf(p)}
function clearWall(){if(!root)return;for(const p of packs)p.gun?.removeFromParent();root.removeFromParent();cards?.geometry.dispose();cards?.material.dispose();bubbles?.geometry.dispose();bubbles?.dispose();root=cards=bubbles=null;packs.length=0}
export function clear(){clearWall();for(const a of G.actors){a.reserve=a.clip=a.bag=null;a.carry=1}}
/** The pack holds a gun as long as one of the people could still buy it. */
const wanted=p=>people().some(a=>a.slots&&!has(a,p.id)),owned=p=>team().some(a=>has(a,p.id));
let slow=0;
export function step(dt){
 for(const a of G.actors)if(a.side===TEAM&&!a.horde){if(!a.reserve)outfit(a);if(a.alive&&!a.down&&!a.out){trim(a);const s=a.slots,b=a.bag||=[];if(b.length!==s.length||s.some((x,i)=>x!==b[i])){b.length=0;b.push(...s)}}}
 if(!packs.length)return;const look=(slow-=dt)<=0;if(look)slow=.12;const eyes=G.seats||[];
 for(const p of packs){
  if(look){let d=1e9;for(const s of eyes){const q=s.actor;if(q)d=Math.min(d,q.pos.distanceTo(p.pos))}p.dist=d;p.hold.visible=(p.full||!!p.fly)&&d<(eyes.length>2?16:26);const far=d>(eyes.length>2?4:6.5);if(far!==p.far){p.far=far;for(const x of p.parts)x.o.geometry=far?x.far:x.near}p.near=p.full&&d<2.6?1:0;ticket(p,1,owned(p));ticket(p,0,p.full);}
  if(!p.full&&!p.fly&&(p.back-=dt)<=0&&look){if(wanted(p)){p.full=true;p.goal=0;p.pop=0;ticket(p,0,true)}else p.back=.5}     // the next one drops in for whoever still wants it
  anim(p,dt)}}
function anim(p,dt){
 const f=(p.goal-p.open)*170-p.ov*11;if(Math.abs(f)>.02||Math.abs(p.ov)>.01){p.ov+=f*dt;p.open+=p.ov*dt;if(p.open<0){p.open=0;p.ov*=-.35}if(p.open>1.9){p.open=1.9;p.ov*=-.3}lid(p)}
 if(p.fly){const y=p.fly;y.t+=dt/.3;const k=Math.min(1,y.t),e=k*k*(3-2*k),a=y.a;v1.set(a.pos.x-Math.sin(a.yaw)*.5+Math.cos(a.yaw)*.2,a.pos.y+a.eye-.28,a.pos.z-Math.cos(a.yaw)*.5-Math.sin(a.yaw)*.2);p.hold.position.lerpVectors(p.home,v1,e).y+=Math.sin(k*Math.PI)*.16;p.hold.scale.setScalar(1-.62*e);p.hold.rotateY(dt*5);
  if(k>=1){p.fly=null;p.hold.visible=false;p.hold.position.copy(p.home);p.hold.quaternion.copy(p.turn);p.hold.scale.setScalar(1)}return}
 if(!p.full)return;if(p.pop<1){p.pop=Math.min(1,p.pop+dt/.35);p.hold.scale.setScalar(Math.max(.01,easeOutBack(p.pop)))}
 p.lean=(p.lean||0)+((p.near)-(p.lean||0))*(1-Math.exp(-8*dt));if(p.lean>.004){p.gun.rotation.z=.05+Math.sin(G.time*3.1+p.i)*.03*p.lean;p.gun.rotation.y=Math.sin(G.time*2.2+p.i)*.07*p.lean}}
/** For tests and the viewer. */
export const wall=()=>packs;
export const fill=(a,id)=>fillAmmo(a,1,id);
/** view.html?kind=obj&file=game/zombies/armory.js&fn=model: arg = 'all', a gun's id, or nothing (one full, one just opened, one empty). */
export async function model(k,arg){await loadWeapons();try{const f=await new FontFace('Lilita One',`url(${new URL('../../../fonts/LilitaOne.ttf',import.meta.url)})`).load();document.fonts.add(f)}catch{}
 const all=[['Magnum',500],['PopcornSMG',750],['PumpShotgun',1200],['Zapper',1000],['Tripler',1000],['PlasmaRifle',1500],['AssaultRifle',2000],['Longshot',1500]],ids=arg==='all'?all:arg&&WEAPONS[arg]?[[arg,1000]]:arg==='open'?[all[1]]:all.slice(0,3),col=arg==='all'?4:arg?1:3;
 const g=build(ids.map(([id,cost],i)=>({id,cost,x:(i%col-(Math.min(col,ids.length)-1)/2)*1.42,y:-(i/col|0)*1.2,z:0,ry:Math.PI})));if(arg==='open'){const b=packs[0];b.open=1.15;lid(b);ticket(b,1,true);b.hold.position.add(new V3(.1,.08,.4));b.hold.rotateY(.45)}
 if(!arg){const [a,b,c]=packs;b.open=1.1;lid(b);ticket(b,1,true);b.hold.position.add(new V3(.15,.1,.35));b.hold.rotateY(.5);c.open=.62;lid(c);c.hold.visible=false;ticket(c,0,false);ticket(c,1,true)}
 g.add(mesh(new THREE.BoxGeometry(col*1.5,arg==='all'?2.7:1.5,.1),K.matte(0x7d8fa8),0,arg==='all'?-.6:0,-.05));return g}
