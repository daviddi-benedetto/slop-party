// The races: which file builds which head and tail, over the shared body and wardrobe (clothes.js). Names, colours and the choices of every race are data in ../look.js (RACES).
/* ======================================================================================================================
READY   (15:48)  How to make the head of an animal: write people/animals/<race>.js. Copy bear.js, it is the worked example.

  export default {
    build(look,k,parts,team){ … return {S,K,hc} }     // the head, added to parts.head (y = 0 is the neck joint, -Z is the face)
    tail(look,g,team){ … return true }                // optional: adds the tail to group g (its pivot; +Z = away from the body, +Y up). Without it, or when it returns nothing, the plain tails below are used
  }
  1. S = plushSkull(look,k,{W,D,T,B,cy,m,ex,ey,my,ny,bump})   the FORMULA of your head (metres). bump = what stands out in front (muzzle, bill, snout): eyes, nose, mouth, brows, glasses, beard,
     hats and hair all ask S where the surface is, so if the formula is right they fit by themselves. k = size of the head for this build: multiply your own numbers by k.
  2. F = new THREE.Group(); dyed(F, skullSkin(S,{warp}), look, markings(look,S), seamCrease(S))   the skull in both colours; then muzzle, inner ears … with fuzz(F,geometry,hex,crease) or puff(F,hex,x,y,z,a,b,c)
  3. ears go into their own groups with the pivot at their base: parts.earL, parts.earR = group (the puppet wobbles them), added to parts.head
  4. noseOf(F,S,look,hex); lip(F,S,km); face(look,S,K,F,hc,parts,{km})   eyes, brows, mouth, cheeks, beard, glasses, tufts; it melts F into parts.head. K = skins(coat), km = skins(muzzle colour)
  look.*: coat, coat2 (paint: hexOf(look,'coat')), marks none|belly|socks|mask|stripes|spots|patch, ears / muzzle / tail = the three ids of YOUR race in look.js RACES (build all of them, anything unknown = the first),
          eyes 'plush' = the glossy ones (default) or any human kind, nose, face, brows, cheeks, hair, beard, hat, glasses. Never read a colour from anywhere else: the owner changes them.
  All tools come from ../head.js: plushSkull bump bumps skullSkin fuzz puff cut dyed markings muzzleHex seamCrease stitches noseOf lip face skins; clay tools from ../sculpt.js (sheet, rope, put, blob, blend, tone …).
  Rules: head ≤ 11,000 triangles, never import races.js or Person.js in an animal file (circle), sizes like bear.js (half width about .34, top of the head about .63).
  Look at it: tools/shot.sh out.jpg "view.html?kind=obj&file=characters/people/races.js&fn=wall&arg=cat" 1100 620       all ears, muzzles, tails and markings of a race on one wall
              …&arg=cat:hats | cat:tops | cat:colors | cat:one:{"marks":"mask","hat":"cap"} | all (every race) | cat:faces
  The old file of your animal (js/characters/<Race>.js) becomes two lines, like Bear.js:  import {door} from './Person.js'; export default door('cat');   its classic clothes are RACES.<race>.look in look.js
  Until your file exists, your race wears the bear's head in your colours.
====================================================================================================================== */
import {THREE,bake} from '../../kit.js';import {RACES,RACE_IDS,hexOf,defaultOf,sanitize,slotsFor,PRESETS,randomLook} from '../look.js';import {buildHead,fuzz,puff,dyed} from './head.js';import {sin,cos,abs,PI,sqrt,max,mix,step,rope,put,sheet,TAU} from './sculpt.js';
const FILES={};
// a missing or broken file never stops the game: that race then borrows the bear's head
await Promise.all(RACE_IDS.filter(r=>r!=='human').map(r=>import(`./animals/${r}.js`).then(m=>FILES[r]=m.default).catch(e=>{if(r==='bear')console.error('race bear',e.message)})));
const human={build:buildHead};
/** race -> {id, name, char, coats, coats2, ears, muzzle, tails, look (defaults), head(look,k,parts,team), tail(look,g,team), own (has its own file)}. */
export const TABLE=Object.fromEntries(RACE_IDS.map(id=>[id,{id,...RACES[id],own:id==='human'||!!FILES[id],
 head(l,k,parts,team){const f=id==='human'?human:FILES[id]||FILES.bear||human;try{const n=parts.head.children.length,r=f.build(l,k,parts,team);if(!r?.S)throw Error('no skull came back');return r}catch(e){console.error('head '+id,e.stack||e);parts.head.clear();delete parts.earL;delete parts.earR;const g=f!==FILES.bear&&FILES.bear?FILES.bear:human;return g.build(l,k,parts,team)}},
 tail(l,g,team){try{if(FILES[id]?.tail?.(l,g,team))return}catch(e){console.error('tail '+id,e.message);g.clear()}plainTail(l,g)}}]));
export const raceOf=l=>TABLE[l.race]||TABLE.human;
/** Simple tails for every id in look.js, until a race brings its own. */
function plainTail(l,g){const c=hexOf(l,'coat'),c2=hexOf(l,'coat2'),t=l.tail,T=new THREE.Group(),long=(pts,r,o)=>{if(o)o.coarse=true;dyed(T,rope(pts,r,16,12),l,o)};
 if(t==='stub')puff(T,c,0,.012,.05,.082,.078,.075);else if(t==='puff')puff(T,l.race==='bunny'?c2===c?c:0xfbf8f2:c,0,.015,.07,.105,.1,.095);
 else if(t==='hook')long([[0,0,0],[0,.02,.13],[0,.12,.23],[0,.27,.22],[0,.35,.13],[0,.31,.06]],q=>.044-.008*q,l.marks==='stripes'?(x,y,z)=>sin((y+z)*52)-.2:(x,y,z)=>y>.24&&z<.16?1:-1);
 else if(t==='long'||t==='curl')long(t==='curl'?[[0,0,0],[0,-.04,.14],[0,.04,.26],[0,.18,.25],[0,.2,.14],[0,.12,.13]]:[[0,0,0],[0,-.06,.14],[.03,-.1,.28],[.07,-.02,.38],[.08,.1,.4]],q=>.042,l.marks==='stripes'?(x,y,z)=>sin((y+z)*52)-.2:null);
 else if(t==='bushy'||t==='fluffy')long([[0,0,0],[0,-.03,.12],[0,.05,.26],[0,.2,.33],[0,.34,.31]],q=>.035+.085*sin(PI*Math.min(1,q*.86+.05)),(x,y)=>(y-.2+.012*sin(x*90))*4);
 else if(t==='ringed')long([[0,0,0],[0,-.02,.13],[0,.08,.26],[0,.24,.3]],q=>.07-.01*q,(x,y,z)=>sin((y+z)*42));
 else if(t==='thick'||t==='short'||t==='tadpole'){const k=t==='thick'?1:.62;long([[0,0,-.02],[0,-.09*k,.13*k],[0,-.2*k,.27*k],[.02,-.27*k,.42*k],[.04,-.27*k,.56*k]],q=>.105*k*(1-.82*q)+.006)}
 else if(t==='up'||t==='fan')for(const a of t==='fan'?[-.7,-.35,0,.35,.7]:[-.22,0,.22])puff(T,c,sin(a)*.07,.05,.075,.034,.085,.028,.75,0,-a,12);
 g.add(...bake(T).children)}
/** Hang the tail on a body: parts.tail, at the seat, through trousers and robes. */
export function addTail(l,B,parts,team){if(!l.coat||l.tail==='none')return;const g=new THREE.Group(),p=B.T(PI,-.035,l.top==='robe'?.02:-.012);g.name='tail';g.position.set(0,p[1],p[2]);raceOf(l).tail(l,g,team);if(g.children.length){parts.body.add(g);parts.tail=g}}

/** Dev only: the photo wall of a race (see the top of this file). Draws straight to the page. */
export async function wall(k,arg='all'){const [race,what='shapes',...rest]=arg.split(':'),{RoomEnvironment}=await import('../../../vendor/addons/RoomEnvironment.js'),{TEAMS}=await import('../../kit.js'),Person=(await import('../Person.js')).default,L=[],d=race==='all'?null:defaultOf(race),S=id=>slotsFor(d).find(s=>s.slot===id).items,add=(o,v='body')=>L.push([sanitize({...d,...o}),v]);let cols=6;
 if(race==='all')for(const r of RACE_IDS){if(r!=='human')for(const p of PRESETS.filter(p=>p.race===r))L.push([p,what==='back'?'back':'body'])}
 else if(what==='shapes'){for(const e of S('ears'))add({ears:e.id},'face');for(const e of S('muzzle'))add({muzzle:e.id,face:'grin'},'side');for(const m of S('marks').slice(0,7))add({marks:m.id},'face');for(const t of S('tail').slice(1))add({tail:t.id,marks:'socks'},'back');cols=Math.ceil(L.length/3)}
 else if(what==='one'){const o=JSON.parse(rest.join(':')||'{}');for(const v of['body','face','side','back'])add(o,v);cols=4}
 else if(what==='random'){for(let i=0;i<12;i++)L.push([randomLook(i+(+rest[0]||0),race),'body'])}
 else if(what==='hats'){for(const h of S('hat'))add({hat:h.id},'face');cols=7}else if(what==='faces'){for(const h of S('face'))add({face:h.id},'face');for(const h of S('eyes'))add({eyes:h.id,brows:'soft'},'face');for(const h of S('glasses').slice(1))add({glasses:h.id},'face');cols=8}
 else if(what==='tops'){for(const h of S('top'))add({top:h.id,extra:'none'});cols=7}else if(what==='bottoms'){for(const h of S('bottom'))add({bottom:h.id});for(const h of S('shoes'))add({shoes:h.id,bottom:'shorts'});cols=9}else if(what==='colors'){for(const h of S('coat'))add({coat:h.id},'face');cols=7}
 const W=innerWidth,H=innerHeight,n=L.length,rows=Math.ceil(n/cols),w=W/cols|0,h=H/rows|0,r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(W,H);r.domElement.style.cssText='position:fixed;inset:0;z-index:9';document.body.append(r.domElement);r.toneMapping=THREE.ACESFilmicToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.setScissorTest(true);
 const s=new THREE.Scene(),cam=new THREE.PerspectiveCamera(24,w/h,.1,30),sun=new THREE.DirectionalLight(0xffe6c4,3),f=sun.shadow.camera,info=[];s.background=new THREE.Color(0xbcd8ea);s.environment=new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(),.04).texture;s.environmentIntensity=.5;sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.radius=4;sun.shadow.normalBias=.02;f.left=f.bottom=-1.3;f.right=f.top=1.8;s.add(sun);
 L.forEach(([l,v],i)=>{const c=Person.build({team:TEAMS[(i+1)%8].c,look:l});let tris=0,calls=0;c.root.traverse(o=>{if(o.isMesh){calls++;tris+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;if([...o.geometry.attributes.position.array].some(x=>!isFinite(x)))console.error('NaN in '+l.race+' '+o.parent.name)}});info.push(`${tris|0}/${calls}`);
  const yaw={body:-.4,face:-.32,side:-1.25,back:2.5}[v],head=v==='face'||v==='side',d=head?2.75:4.9,y=head?1.32:.92;s.add(c.root);cam.position.set(sin(yaw)*d,y+.25*d/5,-cos(yaw)*d);cam.lookAt(0,y,0);const x=i%cols*w,yy=H-h*((i/cols|0)+1);r.setViewport(x,yy,w,h);r.setScissor(x,yy,w,h);sun.position.set(-3*cos(yaw),5,v==='back'?5:-5);r.render(s,cam);s.remove(c.root)});
 console.warn('triangles/meshes '+info.join(' '));self.__wall=info;return new THREE.Mesh(new THREE.BoxGeometry(1,1,1))}
