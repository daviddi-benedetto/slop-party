// Customize: a small panel per person. First who you are (Person or an animal), then your colour, then what fits: people get body, face, hair and the whole wardrobe.
// One person: a panel of a quarter of the screen with little 3D photos. Several people: a short list each, driven only by their own pad, all at the same time.
// Also the photo booth that turns a look into small pictures and into the round face badges of HUD and results.
//   const cz=create({stage,change(seat,how),close(seat)}); cz.open(seat); cz.close(seat); cz.update(dt)      recall(seat) loads what this person wore last time
import * as kit from '../kit.js';import {THREE,TEAMS} from '../kit.js';import {G} from '../game/state.js';import {bus,save,load,clamp} from '../util.js';import {playFn} from '../audio.js';
import {OPTIONS,SLOT,PRESETS,DEFAULT_LOOK,randomLook,sanitize,lookKey} from '../characters/look.js';export {lookKey};import {RoomEnvironment} from '../../vendor/addons/RoomEnvironment.js';
import {h,icon,keycap,focusScope,replay,hex} from './kit.js';

// ---- the photo booth ------------------------------------------------------------------------------------------------------
const PX=160,BIG=192,pics=new Map(),queue=[];let booth=null,busy=false,turn=0,skull=null;
function setUp(r){const sc=new THREE.Scene(),pm=new THREE.PMREMGenerator(r);sc.environment=pm.fromScene(new RoomEnvironment(),.04).texture;sc.environmentIntensity=.5;pm.dispose();
 const L=(c,k,x,y,z)=>{const l=new THREE.DirectionalLight(c,k);l.position.set(x,y,z);sc.add(l);return l},sun=L(0xffe3bd,2.15,-2.4,3.6,-3.4);L(0xcfe8ff,2,3,2.2,3.2);L(0xffdcb8,.45,3,.3,-3);sc.add(new THREE.HemisphereLight(0xffffff,0xd8b890,.45));
 sun.castShadow=true;sun.shadow.mapSize.set(512,512);Object.assign(sun.shadow.camera,{left:-1.1,right:1.1,top:1.5,bottom:-1.1,near:1,far:9});sun.shadow.bias=-.0008;sun.shadow.normalBias=.02;sun.shadow.radius=4;
 const raw=new THREE.WebGLRenderTarget(BIG*1.5,BIG*1.5,{type:THREE.HalfFloatType,samples:4}),out=new THREE.WebGLRenderTarget(BIG,BIG,{depthBuffer:false});   // no mip levels here: engine.js blurs every picture with them while the menu is open
 const dev=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,blending:THREE.NoBlending,uniforms:{t:{value:raw.texture}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'varying vec2 u;uniform sampler2D t;vec3 film(vec3 x){x*=.92;x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return pow(clamp(x,0.,1.),vec3(1./2.2));}void main(){vec4 c=texture2D(t,u);vec3 q=film(c.rgb/max(c.a,.001));float g=dot(q,vec3(.3,.6,.1));gl_FragColor=vec4(clamp(mix(vec3(g),q,1.1),0.,1.),c.a);}'});
 const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),dev);quad.frustumCulled=false;const qs=new THREE.Scene();qs.add(quad);return{r,sc,raw,out,qs,cam:new THREE.PerspectiveCamera(20,1,.5,20),flat:new THREE.Camera()}}
const V=(x,y,z)=>new THREE.Vector3(x,y,z),bounds=o=>{o.updateMatrixWorld(true);const b=new THREE.Box3(),t=new THREE.Box3();o.traverseVisible(m=>{if(m.isMesh){m.geometry.boundingBox||m.geometry.computeBoundingBox();b.union(t.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld))}});return b};
/** Take one photo of o: centre c, half height s, from direction d. Leaves the shared renderer exactly as it was. */
function expose(o,c,s,d,px){const r=G.renderer;if(!booth||booth.r!==r)booth=setUp(r);const B=booth,sm=r.shadowMap,old=r.getRenderTarget(),was=[r.autoClear,sm.enabled,sm.autoUpdate,sm.needsUpdate,r.getClearColor(new THREE.Color()),r.getClearAlpha(),r.info.autoReset];
 try{B.sc.add(o);B.cam.fov=2*Math.atan(s/6)*180/Math.PI;B.cam.position.copy(V(...d).normalize().multiplyScalar(6)).add(c);B.cam.lookAt(c);B.cam.updateProjectionMatrix();r.autoClear=true;sm.enabled=true;sm.autoUpdate=true;r.info.autoReset=false;r.setClearColor(0,0);r.setRenderTarget(B.raw);r.render(B.sc,B.cam);r.setRenderTarget(B.out);r.render(B.qs,B.flat);
  const n=BIG,b=new Uint8Array(n*n*4);{const gl=r.getContext();gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null)}r.readRenderTargetPixels(B.out,0,0,n,n,b);const full=document.createElement('canvas');full.width=full.height=n;const g=full.getContext('2d'),im=g.createImageData(n,n);for(let y=0;y<n;y++)im.data.set(b.subarray((n-1-y)*n*4,(n-y)*n*4),y*n*4);g.putImageData(im,0,0);if(px===n)return full;
  const c2=document.createElement('canvas');c2.width=c2.height=px;const q=c2.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(full,0,0,px,px);return c2}
 finally{B.sc.remove(o);r.setRenderTarget(old);r.autoClear=was[0];sm.enabled=was[1];sm.autoUpdate=was[2];sm.needsUpdate=was[3];r.setClearColor(was[4],was[5]);r.info.autoReset=was[6]}}
const person=(look,team)=>G.chars.Person.build({team,look,kit});
const headOf=p=>{const o=p.parts.head;o.removeFromParent();o.position.set(0,0,0);o.rotation.set(0,0,0);return o};
const fit=(o,k=1.04)=>{const b=bounds(o),c=b.getCenter(V(0,0,0)),s=b.getSize(V(0,0,0));return[c,Math.max(s.x*.98,s.y)/2*k+.01]};
/** Head and hair without the long neck: the new heads are one tall shape, and in a small picture only the face counts. */
const CHIN=.1,crop=(o,k=1.04)=>{const b=bounds(o);b.min.y=Math.max(b.min.y,Math.min(CHIN,b.max.y-.2));const c=b.getCenter(V(0,0,0)),s=b.getSize(V(0,0,0));return[c,Math.max(s.x*.98,s.y)/2*k+.01]};
const FRONT=[-.42,.16,-1];
/** What each drawer photographs. Things that don't matter in the picture are set back to the default, so the photo can be used again. */
const BASE={hat:'none',glasses:'none',extra:'none',top:'tee',bottom:'jeans',bottomColor:'denim',shoes:'sneakers',shoeColor:'white',build:'regular',hatColor:DEFAULT_LOOK.hatColor},NOFACE={face:'smile',eyes:'dot',eyeColor:'dark',brows:'thin',nose:'button',cheeks:'none',beard:'none'},BARE={...NOFACE,head:'round',hair:'bald',hairColor:'espresso',hat:'none',glasses:'none',extra:'none'};
const SHOT={build:l=>[{...l,extra:'none'},'all'],head:l=>[{...l,...BASE},'head'],hair:l=>[{...l,...BASE,beard:'none'},'head'],hat:l=>[{...l,...BASE,hat:l.hat,hatColor:l.hatColor},'head'],
 glasses:l=>[{...l,...BASE,glasses:l.glasses,beard:'none'},'mug',.98],beard:l=>[{...l,...BASE},'mug',1.12,-.08],face:l=>[{...l,...BASE,beard:'none'},'mug',.8,-.05],eyes:l=>[{...l,...BASE,beard:'none'},'mug',.62,.03],brows:l=>[{...l,...BASE,beard:'none'},'mug',.62,.07],nose:l=>[{...l,...BASE,beard:'none'},'mug',.6,-.03],cheeks:l=>[{...l,...BASE,beard:'none'},'mug',.85,-.03],
 top:l=>[{...l,...BARE,bottom:'jeans',bottomColor:'denim',shoes:'sneakers',shoeColor:'white'},'part',.5,1],extra:l=>[{...l,...BARE,extra:l.extra,skin:l.skin,bottom:'jeans',bottomColor:'denim',shoes:'sneakers',shoeColor:'white'},'part',l.extra==='cape'||l.extra==='backpack'?.3:.55,1.28],
 bottom:l=>[{...l,...BARE,shoes:'sneakers',shoeColor:'white',top:'tee'},'part',.0,.66],shoes:l=>[{...l,...BARE,top:'tee',bottom:l.bottom,build:'regular'},'part',-.07,.36],bust:l=>[l,'head'],whole:l=>[l,'all']};
function shoot(j){const[l,how,a,b]=j.spec,p=person(l,j.team),nk=p.root.updateMatrixWorld(true)||p.parts.head.getWorldPosition(V(0,0,0)).y;
 if(how==='all'){const[c,s]=fit(p.root);return expose(p.root,c,s,[-.45,.14,-1],j.px)}
 if(how==='part'){const y0=a*nk,y1=b*nk,back=l.extra==='backpack'||l.extra==='cape';if(how==='part'&&b<=1)p.parts.head.visible=false;return expose(p.root,V(0,(y0+y1)/2,0),(y1-y0)/2*1.05,j.slot==='shoes'?[-.75,.5,-1]:back?[-.7,.2,1]:[-.4,.12,-1],j.px)}
 const o=headOf(p);if(how==='head')return expose(o,...crop(o),FRONT,j.px);
 if(!skull){const q=headOf(person(sanitize({...DEFAULT_LOOK,...BARE}),j.team));skull=crop(q)}return expose(o,V(0,skull[0].y+(b||0),skull[0].z),skull[1]*a,[-.3,.06,-1],j.px)}
function develop(){if(!queue.length||!G.chars?.Person||!G.renderer){busy=false;return}requestAnimationFrame(develop);if(turn++%2)return;const j=queue.shift();if(!j.el.isConnected&&!j.keep)return;let c=pics.get(j.key);if(!c)try{c=shoot(j);pics.set(j.key,c);if(pics.size>420)pics.delete(pics.keys().next().value)}catch(e){console.warn('booth '+j.slot,e.message);return}put(j.el,c)}
const put=(el,c)=>{const g=el.getContext('2d');el.width=c.width;el.height=c.height;g.drawImage(c,0,0);el.classList.add('ready')};
/** A picture of a look for one drawer: fills the canvas at once when it exists, otherwise as soon as the booth is free. */
function photo(el,slot,look,team){const s=SHOT[slot](look);s[0]=sanitize(s[0]);const key=slot+lookKey(s[0])+team;if(el.dataset.k===key)return;el.dataset.k=key;const c=pics.get(key),i=queue.findIndex(j=>j.el===el);if(i>=0)queue.splice(i,1);if(c){put(el,c);return}queue.push({el,slot,spec:s,team,key,px:PX});if(!busy){busy=true;requestAnimationFrame(develop)}}

// ---- round badges: the person's real face, with a hurt and a happy one ------------------------------------------------------
const heads=new Map();
function headshots(look,key){let H=heads.get(key);if(H)return H;H={};heads.set(key,H);if(!G.chars?.Person||!G.renderer){heads.delete(key);return H}
 try{const p=person(look,0xfff1d6),e=p.parts.eyes||{},o=headOf(p),[c,s]=crop(o,1.02),see=(a,b,d)=>{if(e.open)e.open.visible=a;if(e.ko)e.ko.visible=b;if(e.lids)e.lids.visible=d;return expose(o,c,s,[-.24,.08,-1],128).toDataURL()};H.eo=see(true,false,false);H.eh=e.ko?see(false,true,false):H.eo;H.ey=e.lids?see(true,false,true):H.eo}catch(er){console.warn('badge',er.message);heads.delete(key)}return H}
/** SVG text of a person's face badge, same moods and size as the animals' (hud.js face()). */
export function badge(look,team){look=sanitize(look);const H=headshots(look,lookKey(look)),im=k=>`<g class="${k}"><image href="${H[k]||''}" x="1" y="1" width="62" height="62"/></g>`;
 return`<svg class="face" viewBox="0 0 64 64" aria-hidden="true">${team!==undefined?`<circle cx="32" cy="32" r="31" fill="${hex(team)}"/><circle cx="32" cy="32" r="31" fill="url(#hudBall)"/>`:''}<g ${team!==undefined?'transform="translate(4 3.4) scale(.875)"':''}>${H.eo?im('eo')+im('eh')+im('ey'):'<circle cx="32" cy="34" r="20" fill="#e3a673"/>'}</g></svg>`}

// ---- pictures and sounds ------------------------------------------------------------------------------------------------------
const S=(d,w)=>`<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}"/>`,F=(d,r='evenodd')=>`<path d="${d}" fill="currentColor" stroke="currentColor" stroke-width="1.4" fill-rule="${r}"/>`,O=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0z`;
const GL={looks:S('M16 13v-2.200a3.300 3.300 0 1 0-3.300-3.300M16 13L4 22.400c-1.500 1.200-.8 3.200 1 3.200h22c1.800 0 2.500-2 1-3.200z',3.4),build:F(O(16,7.400,4.600)+'M8.500 27.500V20c0-4 3-6.500 7.500-6.500s7.500 2.500 7.500 6.500v7.500z'),hair:F('M3.500 7h25v7.500h-25z')+S('M6.500 15v10M11.200 15v10M16 15v10M20.800 15v10M25.500 15v10',2.7),
 beard:F('M16 13.500c-2.600-3.600-7.200-3.400-8.700.6C6.300 16.700 4.300 17.700 2.200 17.200 3.800 23 12 24 16 18.600 20 24 28.200 23 29.800 17.200c-2.100.5-4.100-.5-5.100-3.100-1.500-4-6.100-4.200-8.700-.6z'),head:F('M16 3.500c6 0 9.500 4 9.500 10.200C25.500 21.500 21.500 28 16 28S6.500 21.500 6.500 13.700C6.500 7.500 10 3.500 16 3.500z')+F(O(5.200,16,2.200)+O(26.800,16,2.200)),
 face:F(O(16,16,12.600)+O(11.300,12.800,1.900)+O(20.700,12.800,1.900)+'M8.800 18h14.400c-.6 4.600-3.600 7-7.200 7s-6.600-2.400-7.200-7z'),eyes:F('M2.500 16C6 9.500 10.500 6.500 16 6.500S26 9.500 29.500 16C26 22.500 21.500 25.500 16 25.500S6 22.500 2.500 16z'+O(16,16,5.600))+F(O(16,16,2)),brows:S('M4 13.500c2-3.800 5.500-5 9-3.800M28 13.500c-2-3.800-5.500-5-9-3.800',4)+F(O(9,20.500,2.900)+O(23,20.500,2.900)),
 nose:S('M18.500 4.500c-.6 6-6.500 11-7.700 15.500-.9 3.600 2 5.800 5.200 4.800 1.800 2 6 1.700 6.300-1.800',3.8),cheeks:`<g transform="rotate(-38 16 16)">${F('M7 10.500h18a5.500 5.500 0 0 1 0 11H7a5.500 5.500 0 0 1 0-11z'+O(13.800,14,1.100)+O(18.200,14,1.100)+O(13.800,18,1.100)+O(18.200,18,1.100))}</g>`,hat:F('M4.500 20.500C4.500 11.500 9 6.500 15.500 6.500S26 11 26.500 17.500l3.300 3.300c1 1.600 0 3.700-2 3.700H7c-1.700 0-2.500-1.300-2.500-4z')+F(O(15.500,5,1.300)),
 glasses:S(O(8.800,17.500,5.400)+O(23.200,17.500,5.400)+'M14 16.500c1-1.600 3-1.600 4 0M3.600 15.500L6 9.500M28.400 15.500L26 9.500',3.1),top:F('M11 5L2.800 10.200l3.700 6.600L9 15.400V27.500h14V15.400l2.500 1.400 3.700-6.600L21 5c-1.200 3.200-8.800 3.200-10 0z'),bottom:F('M8 4.500h16l2.400 23h-8L16 14.500l-2.400 13h-8z'),
 shoes:F('M3.500 9.500c2.500 1.300 5 1.300 7-.5l5.500 6.500 8.500 2.200c2.600.7 4 2.300 4 4.800H3.500z')+S('M4 26.500h24.500',3.2),extra:F('M3.500 8.500L13 13.600v4.800L3.500 23.500zM28.500 8.500L19 13.600v4.800l9.500 5.100zM13.600 12.500h4.800v7h-4.800z','nonzero')};
export const glyph=k=>{const t=document.createElement('template');t.innerHTML=`<svg class="sp-ico" viewBox="0 0 32 32" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">${GL[k]}</svg>`;return t.content.firstChild};
/** Every kind of thing sounds different to put on. */
const NOISE={hat:v=>v.tone({type:'triangle',f:360,f2:980,t:.06,g:.34}).noise({f:1800,q:1,t:.02,g:.3}).thump(.4,170,.08),hair:v=>{for(const d of[0,.075,.15])v.noise({f:5200,f2:3000,q:2.5,t:.028,g:.34,delay:d}).tone({f:2500,f2:3200,t:.02,g:.06,delay:d})},face:v=>v.tone({f:250,f2:560,t:.12,g:.3}).tone({f:560,f2:430,t:.1,g:.2,delay:.11}),
 glasses:v=>v.noise({f:3800,q:3,t:.012,g:.4}).tone({f:2200,f2:2350,t:.16,g:.1,delay:.02}),top:v=>v.noise({f:700,f2:1900,q:.8,t:.13,g:.4,a:.03}).tone({type:'triangle',f:210,f2:1250,t:.16,g:.12,delay:.06}),legs:v=>v.noise({f:1700,f2:500,q:.8,t:.12,g:.4,a:.02}).thump(.45,140,.1,.08),feet:v=>v.tone({type:'triangle',f:880,f2:1500,t:.06,g:.2}).tone({type:'triangle',f:1000,f2:1720,t:.06,g:.2,delay:.12}).thump(.5,150,.09,.2),
 get back(){return this.top},build:v=>v.tone({f:130,f2:440,t:.22,g:.4,a:.03}).noise({f:500,f2:1400,q:1.2,t:.18,g:.14}),colour:v=>v.tone({f:420,f2:900,t:.05,g:.3}).tone({f:620,f2:1300,t:.05,g:.18,delay:.06}),undo:v=>v.tone({type:'triangle',f:1050,f2:330,t:.17,g:.24}).noise({f:2200,f2:600,q:1,t:.14,g:.16}),
 random:v=>{for(let i=0;i<6;i++)v.noise({f:1500+i*330,q:2.2,t:.02,g:.44,delay:i*.052}).tone({type:'triangle',f:300+i*70,t:.03,g:.12,delay:i*.052});v.tone({type:'triangle',f:420,f2:1500,t:.24,g:.2,delay:.32})}};
const ring=k=>playFn(NOISE[k]||NOISE.colour,{bus:'ui',vol:.75});

// ---- what there is to choose ---------------------------------------------------------------------------------------------------
export const WHO=['Person','Bear','Cat','Bunny','Fox','Panda','Frog','Duck','Croc'];
/** Icons of the wardrobe, and the drawers behind each: [id, name, slots]. A colour belongs to the slot it paints. */
const GROUPS=[['looks','People',['looks']],['build','Body',['build','head']],['face','Face',['face','eyes','brows','nose','cheeks']],['hair','Hair',['hair','beard']],['hat','Hat',['hat']],['glasses','Glasses',['glasses']],['top','Top',['top']],['bottom','Bottoms',['bottom']],['shoes','Shoes',['shoes']],['extra','Extras',['extra']]];
const PAINT={build:'skin'};for(const s of OPTIONS)if(s.for)PAINT[s.for]=s.slot;
const VIEW={looks:'body',build:'body',top:'chest',bottom:'legs',shoes:'feet',extra:'chest'},FEEL={build:'build',hair:'hair',hat:'hat',glasses:'glasses',top:'top',bottom:'legs',shoes:'feet',extra:'top'};
/** What comes off while you are in a drawer, so that you see what you are changing. It goes back on afterwards. */
const OFF={hair:['hat'],head:['hat'],brows:['hat','glasses'],eyes:['hat','glasses'],nose:['glasses'],cheeks:['glasses']};
const title=t=>t[0]+t.slice(1).toLowerCase(),toyName=c=>c==='Person'?'Person':c,none=(s,id)=>(SLOT[s].none||[]).includes(id)&&id!=='bald';
const near=c=>{let b=TEAMS[0].c,d=1e9;for(const t of TEAMS){let q=0;for(const s of[16,8,0])q+=((t.c>>s&255)-(c>>s&255))**2;if(q<d){d=q;b=t.c}}return b};

// ---- who wears what, saved per place on the sofa ----------------------------------------------------------------------------------
const slotKey=(k,s)=>k+(s.i?s.i+1:'');
/** The look of the first person (older code asks for it). */
export let look=(()=>{const l=load('look',null);return l?sanitize(l):randomLook()})();
let saved=(()=>{const l=load('looks',[]);return(Array.isArray(l)?l:[]).filter(x=>x&&typeof x==='object').map(sanitize).slice(0,24)})();
/** Fill seat.char, look, team and name from what this place on the sofa wore last time. The first visit deals a random person, so nobody starts as the same one. */
export function recall(seat){const w=load(slotKey('who',seat),null)||{},l=seat.i?load(slotKey('look',seat),null):look;seat.look=l?sanitize(l):seat.look?sanitize(seat.look):randomLook();
 if(!WHO.includes(seat.char))seat.char=WHO.includes(w.char)?w.char:'Person';if(TEAMS.some(t=>t.c===w.team)&&!G.seats.some(s=>s!==seat&&near(s.team)===w.team))seat.team=w.team;named(seat);store(seat);return seat}
const named=s=>s.name=s.char==='Person'?s.look.name:G.chars?.[s.char]?.name||s.char;
function store(s,l=s.look){if(!s.i)look=l;save(slotKey('look',s),l);save(slotKey('who',s),{char:s.char,team:s.team})}
/** A new random look for somebody without opening the panel. Returns the seat. */
export function shuffle(seat){if(!seat.look)recall(seat);if(seat.char==='Person')seat.look=randomLook();else{const L=WHO.filter(w=>w!=='Person'&&w!==seat.char);seat.char=L[Math.random()*L.length|0]}named(seat);store(seat);ring('random');return seat}

// ---- one person's panel -----------------------------------------------------------------------------------------------------------
let face=null;import('./hud.js').then(m=>{face=m.face;for(const p of all)p.faces()}).catch(()=>{});
const all=new Set(),B=(cls,at,...k)=>h('button.'+cls,{type:'button',tabIndex:-1,...at},k),now=()=>performance.now();
class Panel{
 constructor(W,seat){this.W=W;this.seat=seat;this.el=h('div.cz',{hidden:true});this.group='looks';this.slot='looks';this.past=[];this.rows=[];this.r=this.c=0;this.navT=0;this.navD='';this.src='';this.srcT=0;this.on=false;this.wait=0;
  this.el.addEventListener('pointermove',e=>{if(!e.seat||e.seat===seat)this.el.classList.remove('keys')})}
 get person(){return this.seat.char==='Person'}
 open(){if(this.on)return;const s=this.seat;this.on=true;if(!s.look||!s.char)recall(s);this.look=s.look;s.busy=true;this.past.length=0;this.el.hidden=false;all.add(this);this.build();this.enter(0);replay(this.el,'in');bus.emit('ui',{name:'open'})}
 close(){if(!this.on)return;const s=this.seat;this.on=false;s.busy=false;s.look=this.look;this.flush(true);all.delete(this);queue.length=0;this.scope?.release();this.scope=null;this.el.hidden=true;if(!this.list)this.W.stage?.focus?.('all',null);bus.emit('ui',{name:'back'})}

 // -- drawing. rows = what the d-pad walks through; every cell is {el,pick(),on(),go?} and go = choosing by walking over it
 build(){this.list=G.seats.length>1;this.el.classList.toggle('list',this.list);this.el.classList.toggle('full',!this.list);this.el.style.setProperty('--tc',hex(this.seat.team));
  this.scope?.release();this.scope=null;if(this.seat.device.kind!=='pad')this.scope=focusScope(this.el,{key:e=>this.key(e),back:()=>this.W.close(this.seat)});
  this.rows=[];this.el.replaceChildren();this.list?this.drawList():this.drawFull();this.mark();this.place()}
 cell(el,o){const c={el,...o};el.addEventListener('click',e=>{if(e.seat&&e.seat!==this.seat)return;const at=this.find(c);if(at){this.r=at[0];this.c=at[1];this.ring()}c.pick?.()});
  el.addEventListener('pointerenter',e=>{if(e.pointerType==='touch'||e.seat&&e.seat!==this.seat)return;bus.emit('ui',{name:'hover'});if(c.say)this.say(c.say)});el.addEventListener('pointerleave',()=>c.say&&this.say());return c}
 find(c){for(let r=0;r<this.rows.length;r++){const i=this.rows[r].cells.indexOf(c);if(i>=0)return[r,i]}return null}
 foot(){const b=(cls,ic,t,k,f,kids)=>this.cell(B('cz-b.'+cls,{'aria-label':t},icon(ic),kids,this.list?null:keycap(k)),{pick:f});
  this.dice=b('cz-dice','dice','Random',{kb:'R',pad:'X'},()=>this.roll());this.undo=b('cz-undo','restart','Undo',{kb:'Z',pad:'Y'},()=>this.back());this.done=b('cz-done','check','Done',{kb:'Esc',pad:'B'},()=>this.W.close(this.seat),h('b','Done'));
  this.rows.push({cells:[this.dice,this.undo,this.done],home:2});return h('div.cz-foot',[this.dice,this.undo,this.done].map(c=>c.el))}
 drawFull(){const s=this.seat,P=this.person,g=GROUPS.find(q=>q[0]===this.group);
  this.who=WHO.map(id=>this.cell(B('cz-face',{'aria-label':toyName(id),data:{id}}),{id,say:toyName(id),pick:()=>this.species(id),on:()=>s.char===id}));this.rows.push({cells:this.who});
  const dots=TEAMS.map(t=>this.cell(B('cz-dot',{'aria-label':title(t.name),style:{'--c':hex(t.c)}},icon('check')),{say:title(t.name),pick:()=>this.colour(t.c),on:()=>near(s.team)===t.c}));this.rows.push({cells:dots});
  this.word=h('span.cz-word');this.name=h('b');const kids=[h('div.cz-top',h('b','Who are you?'),this.word),h('div.cz-who',this.who.map(c=>c.el)),h('div.cz-dots',dots.map(c=>c.el))];
  if(P){const secs=GROUPS.map(([id,n])=>this.cell(B('cz-sec',{'aria-label':n},glyph(id)),{say:n,go:true,pick:()=>this.section(id),on:()=>this.group===id}));this.rows.push({cells:secs});kids.push(h('div.cz-secs',secs.map(c=>c.el)));this.body=h('div.cz-body');kids.push(this.body);this.fix=this.rows.length;this.el.append(h('div.cz-box',kids));this.drawer()}
  else{this.body=this.input=null;this.el.append(h('div.cz-box',kids),this.foot())}this.faces()}
 /** The open drawer: words when it has several, a grid of photos, and its colours. */
 drawer(quiet){const s=this.seat,k=this.slot,g=GROUPS.find(q=>q[0]===this.group),out=[];this.rows.length=this.fix;queue.length=0;this.cells=[];this.input=null;
  if(g[2].length>1){const t=g[2].map(id=>this.cell(B('cz-chip',{},SLOT[id].name),{go:true,pick:()=>this.section(this.group,id),on:()=>this.slot===id}));this.rows.push({cells:t});out.push(h('div.cz-chips',t.map(c=>c.el)))}
  const grid=h('div.cz-grid',{class:k==='looks'?'looks':''}),cols=k==='looks'?4:5;let i=0;
  const tile=(name,o,kid)=>{const c=this.cell(B('cz-opt'+(k==='looks'?'.nm':''),{'aria-label':name,style:{'--i':i++}},kid||(o.pic=h('canvas',{width:8,height:8})),k==='looks'&&h('small',name)),{say:name,...o});this.cells.push(c);return c};
  if(k==='looks'){const pick=l=>()=>this.wear(l,'random',l.name);const L=[...saved.map(l=>tile(l.name,{look:l,mine:true,pick:pick(l)})),...PRESETS.map(l=>tile(l.name,{look:l,pick:pick(l)}))];
   for(const c of L){c.on=()=>lookKey(c.look)===lookKey(this.look)&&c.look.name===this.look.name;if(c.mine){const x=h('span.cz-x',{title:'Remove'},icon('close'));x.addEventListener('click',e=>{e.stopPropagation();this.drop(c.look)});c.el.append(x)}}
   this.input=h('input',{type:'text',maxLength:16,value:this.look.name,spellcheck:false,tabIndex:-1,'aria-label':'Name',autocomplete:'off'});this.input.addEventListener('input',()=>this.rename(this.input.value));this.input.addEventListener('keydown',e=>{if(['Enter','NumpadEnter','ArrowDown','ArrowUp','Tab'].includes(e.code)){e.preventDefault();e.stopPropagation();this.input.blur();if(/Enter/.test(e.code))this.keep()}});
   const nm=this.cell(h('label.cz-name',this.input),{pick:()=>{if(this.src==='kb'||!this.el.classList.contains('keys'))this.input.focus({preventScroll:true});else this.rename(randomLook().name,true)}}),sv=this.cell(B('cz-b.cz-save',{},icon('plus'),h('b','Keep')),{pick:()=>this.keep()});this.rows.push({cells:[nm,sv],home:1});out.push(h('div.cz-line',nm.el,sv.el))}
  else for(const it of SLOT[k].items)tile(it.name,{id:it.id,pick:()=>this.choose(k,it.id),on:()=>this.look[k]===it.id},none(k,it.id)&&icon('close'));
  for(let n=0;n<this.cells.length;n+=cols)this.rows.push({block:'things',cells:this.cells.slice(n,n+cols)});grid.append(...this.cells.map(c=>c.el));out.push(grid);
  const p=PAINT[k];if(p){const t=SLOT[p].items.map(it=>this.cell(B('cz-dot.s',{'aria-label':it.name,style:{'--c':hex(it.hex)}},icon('check')),{say:it.name,pick:()=>this.choose(p,it.id),on:()=>this.look[p]===it.id})),w=9;for(let n=0;n<t.length;n+=w)this.rows.push({block:'dyes',cells:t.slice(n,n+w)});this.dye=h('div.cz-dyes',t.map(c=>c.el));out.push(this.dye)}else this.dye=null;
  this.body.replaceChildren(...out);this.el.querySelector('.cz-foot')?.remove();this.el.append(this.foot());if(!quiet)replay(grid,'deal');this.shots()}
 drawList(){const s=this.seat,P=this.person,g=GROUPS.find(q=>q[0]===this.group),box=h('div.cz-box');
  const row=(label,val,step,cls)=>{const v=h('span.cz-val'),L=h('i.cz-ar',icon('left')),R=h('i.cz-ar',icon('right')),e=h('div.cz-row'+(cls||''),{role:'group'},h('span',label),L,v,R),c=this.cell(e,{draw:()=>v.replaceChildren(...[].concat(val())),step:d=>{replay(v,d>0?'nr':'nl');bus.emit('ui',{name:'tick'});step(d)}});
   c.pick=()=>c.step(1);L.addEventListener('click',e=>{if(e.seat&&e.seat!==this.seat)return;e.stopPropagation();c.step(-1)});c.draw();this.rows.push({cells:[c]});box.append(e)};
  const turn=(list,v,d)=>list[(list.indexOf(v)+d+list.length)%list.length];
  box.append(h('div.cz-top',h('i.cz-tag','P'+(s.i+1)),this.name=h('b',s.name)));
  row('Who',()=>{const f=h('i.cz-mini');this.paintFace(f,s.char);return[f,toyName(s.char)]},d=>this.species(turn(WHO,s.char,d)));
  row('Team',()=>[h('i.cz-ball',{style:{'--c':hex(s.team)}}),title(TEAMS.find(t=>t.c===near(s.team)).name)],d=>{let v=near(s.team);for(let i=0;i<TEAMS.length;i++){v=turn(TEAMS.map(t=>t.c),v,d);if(!this.taken(v))break}this.colour(v)});
  if(P){row('Section',()=>[glyph(g[0]),g[1]],d=>this.section(turn(GROUPS.map(q=>q[0]),this.group,d)),'.sec');
   for(const k of g[2]){if(k==='looks'){const L=[...saved,...PRESETS],i=()=>L.findIndex(l=>l.name===this.look.name);row('Look',()=>i()<0?'My own':this.look.name,d=>{const n=L[(Math.max(i(),d>0?-1:0)+d+L.length)%L.length];this.wear(n,'random',n.name)});continue}
    for(const q of[k,PAINT[k]])if(q)row(SLOT[q].name.replace(/^(\w+) colour$/,'Colour'),()=>{const it=SLOT[q].items.find(i=>i.id===this.look[q]);return it.hex==null?it.name:[h('i.cz-ball',{style:{'--c':hex(it.hex)}}),it.name]},d=>this.choose(q,turn(SLOT[q].items.map(i=>i.id),this.look[q],d)))}}
  this.el.append(box,this.foot());this.word=this.body=this.dye=null;this.cells=[]}
 paintFace(e,id){const k=id==='Person'?'me'+lookKey(this.look):id;if(e.dataset.k===k||!face)return;e.dataset.k=k;try{e.innerHTML=id==='Person'?badge(this.look):face(id)}catch{}}
 faces(){if(!this.on)return;if(this.list){for(const r of this.rows)r.cells[0].draw?.()}else for(const c of this.who||[])this.paintFace(c.el,c.id)}
 say(t){if(this.word)this.word.textContent=t||(this.person?this.slot==='looks'?this.look.name:SLOT[this.slot].items.find(i=>i.id===this.look[this.slot])?.name||'':this.seat.name)}
 taken(c){return G.seats.some(s=>s!==this.seat&&near(s.team)===c)}
 mark(){for(const r of this.rows)for(const c of r.cells){if(c.on)c.el.classList.toggle('on',c.on());c.draw?.()}if(this.name)this.name.textContent=this.seat.name;this.undo?.el.classList.toggle('off',!this.past.length);this.dye?.classList.toggle('off',this.slot!=='build'&&none(this.slot,this.look[this.slot]));this.el.style.setProperty('--tc',hex(this.seat.team));if(this.input&&document.activeElement!==this.input)this.input.value=this.look.name;this.say()}
 shots(){if(this.list||!this.person)return;for(const c of this.cells)if(c.pic)photo(c.pic,c.look?'bust':this.slot,c.look||{...this.look,[this.slot]:c.id},near(this.seat.team))}
 /** Several people: every panel has its own share of the bottom, under its person. The left stays free: that is where the match is set up. */
 place(){if(!this.list){this.el.style.cssText='';return}const st=this.W.stage,L=st?.spot?[...G.seats].sort((a,b)=>st.spot(a).x-st.spot(b).x||a.i-b.i):G.seats,n=L.length,k=L.indexOf(this.seat);
  this.el.style.setProperty('--x',30+66*(k+.5)/n+'%');this.el.style.setProperty('--col',.66*innerWidth/n-6+'px')}

 // -- changing things
 remember(){const s=this.seat;this.past.push({char:s.char,team:s.team,look:this.look,saved});if(this.past.length>80)this.past.shift()}
 /** What the toy shows right now: in the hair drawer the hat is off. Only alone at the screen, where nobody can start a match meanwhile. */
 shown(){const f=!this.list&&this.on&&this.person&&OFF[this.slot]?.filter(k=>this.look[k]!=='none');return f?.length?sanitize({...this.look,...Object.fromEntries(f.map(k=>[k,'none']))}):this.look}
 /** Save, tell the menu and mark what is chosen. A list is flicked through quickly, so there the toy waits for the thumb to stop. */
 apply(how,quiet){const s=this.seat;if(!quiet)ring(how);s.look=this.look;named(s);store(s,this.look);this.how=how;this.wait=this.list?.16:.001;this.mark();this.shots();if(!this.list&&this.who)this.paintFace(this.who[0].el,'Person')}
 flush(end){this.wait=0;const s=this.seat,l=end?this.look:this.shown();s.look=l;this.W.tell(s,end?'':this.how||'')}
 wear(l,how,word){this.remember();this.look=sanitize(l);this.apply(how);if(word)this.say(word)}
 choose(k,id){const colour=SLOT[k].kind==='color',how=colour?'colour':id==='backpack'||id==='cape'?'back':FEEL[k]||'face';if(this.look[k]===id){ring(how);this.W.stage?.react?.(how,this.seat);return}this.wear({...this.look,[k]:id},how,colour?SLOT[k].items.find(i=>i.id===id).name:'')}
 species(id){const s=this.seat;if(s.char===id){ring('colour');this.W.stage?.react?.('random',s);return}this.remember();const was=this.person;s.char=id;this.apply('build');if(this.list||was!==this.person){this.build();const w=this.r;this.r=Math.min(w,this.rows.length-1);this.ring()}this.look_()}
 colour(c){const s=this.seat;if(this.taken(c)){bus.emit('ui',{name:'error'});return}if(near(s.team)===c){ring('colour');return}this.remember();s.team=c;this.apply('colour')}
 section(g,slot){const q=GROUPS.find(x=>x[0]===g);if(this.group===g&&(!slot||slot===this.slot))return;this.group=g;this.slot=slot||q[2][0];bus.emit('ui',{name:'click'});if(this.list){const r=this.r;this.build();this.r=Math.min(r,this.rows.length-1);this.ring();return}this.drawer();this.mark();this.look_();this.say(slot?SLOT[slot].name:q[1]);this.wait=.001;this.how=''}
 look_(){if(!this.list)this.W.stage?.focus?.(this.person?VIEW[this.slot]||'face':'body',this.seat)}
 roll(){this.remember();replay(this.dice.el,'roll');if(this.person){this.look=randomLook();this.apply('random');this.say(this.look.name)}else{const L=WHO.filter(w=>w!=='Person'&&w!==this.seat.char);this.seat.char=L[Math.random()*L.length|0];this.apply('random');if(this.list)this.faces()}}
 back(){const p=this.past.pop();if(!p){bus.emit('ui',{name:'error'});return}replay(this.undo.el,'roll');const s=this.seat,redo=p.char!==s.char&&(this.list||p.char==='Person'||this.person),list=p.saved!==saved;saved=p.saved;save('looks',saved);s.char=p.char;if(!this.taken(p.team))s.team=p.team;this.look=p.look;this.apply('undo');if(redo){this.build();this.ring()}else if(list&&this.slot==='looks'&&this.body)this.drawer(true),this.mark(),this.ring()}
 rename(n,loud){const v=(n.trim()||DEFAULT_LOOK.name).slice(0,16);this.look={...this.look,name:v};const s=this.seat;s.look=this.look;named(s);store(s,this.look);if(loud){this.input.value=v;ring('colour')}this.say(v);this.W.stage?.rename?.(v,s);this.W.tell(s,'name')}
 keep(){this.remember();const l=this.look,i=saved.findIndex(x=>x.name.toLowerCase()===l.name.toLowerCase());saved=i>=0?saved.map((x,k)=>k===i?l:x):[l,...saved].slice(0,24);save('looks',saved);bus.emit('ui',{name:'confirm'});this.drawer(true);this.mark();this.ring();const c=this.cells.find(c=>c.mine&&c.on());if(c)replay(c.el,'zap');this.say(l.name+' is saved')}
 drop(l){this.remember();saved=saved.filter(x=>x!==l);save('looks',saved);bus.emit('ui',{name:'back'});this.drawer(true);this.mark();this.ring();this.say(l.name+' is gone')}

 // -- driving it: a cursor of its own per panel, so six people never fight over one browser focus
 enter(r){this.r=clamp(r,0,this.rows.length-1);const R=this.rows[this.r],i=R.cells.findIndex(c=>c.on?.());this.c=i>=0?i:R.home||0;this.ring()}
 /** Walk into a block of rows: straight to what you wear there. */
 home(n,dy){const b=this.rows[n].block;if(b)for(let j=n;this.rows[j]?.block===b;j+=dy)if(this.rows[j].cells.some(c=>c.on?.())){this.enter(j);return}this.enter(n)}
 ring(){this.r=clamp(this.r,0,this.rows.length-1);const R=this.rows[this.r];this.c=clamp(this.c,0,R.cells.length-1);this.el.querySelector('.sel')?.classList.remove('sel');const c=R.cells[this.c];c.el.classList.add('sel');if(this.body?.contains(c.el))c.el.scrollIntoView({block:'nearest'});return c}
 get sel(){return this.rows[this.r]?.cells[this.c]}
 go(dx,dy){this.el.classList.add('keys');const R=this.rows[this.r];if(dy){const from=this.r,n=(this.r+dy+this.rows.length)%this.rows.length,T=this.rows[n];if(R.block&&R.block===T.block&&Math.abs(n-from)===1){this.r=n;this.c=Math.min(this.c,T.cells.length-1);this.ring()}else this.home(n,dy);bus.emit('ui',{name:'hover'})}
  else if(this.sel?.step){this.sel.step(dx);return}else{const L=R.cells.length;this.c=(this.c+dx+L)%L;const c=this.ring();if(c.go){c.pick();this.ring()}else bus.emit('ui',{name:'hover'})}if(this.sel.say)this.say(this.sel.say)}
 /** LB and RB: the next section, and the cursor goes to what you wear there. */
 page(d){if(!this.person)return;this.el.classList.add('keys');const i=GROUPS.findIndex(q=>q[0]===this.group),n=GROUPS[(i+d+GROUPS.length)%GROUPS.length][0];this.section(n);if(!this.list){this.home(this.rows.findIndex(R=>R.block),1)}}
 act(a){this.el.classList.add('keys');switch(a){case'a':{const c=this.sel;if(!c)return;if(!c.step)replay(c.el,'zap');c.pick?.();break}case'b':case'menu':this.W.close(this.seat);break;case'x':this.roll();break;case'y':this.back();break;case'lb':this.page(-1);break;case'rb':this.page(1);break;case'lt':this.W.stage?.turnToy?.(-9,this.seat);break;case'rt':this.W.stage?.turnToy?.(9,this.seat);break;
  case'del':if(this.sel?.mine)this.drop(this.sel.look);else this.back();break;case'up':this.go(0,-1);break;case'down':this.go(0,1);break;case'left':this.go(-1,0);break;case'right':this.go(1,0)}}
 /** Buttons can arrive twice (as made-up keys and in seat.tap): whoever speaks first is heard, the echo is not. */
 from(src){const t=now();if(this.src&&this.src!==src&&t-this.srcT<350)return false;this.src=src;this.srcT=t;return true}
 key(e){const k=KEYMAP[e.pad?'p'+e.code:e.code]||KEYMAP[e.code];if(e.pad&&e.seat&&e.seat!==this.seat)return true;if(!k)return false;if(!this.from(e.pad?'pk':'kb'))return true;if(e.repeat&&!/up|down|left|right/.test(k))return true;this.act(k);return true}
 update(dt){const s=this.seat;if(this.wait>0&&(this.wait-=dt)<=0)this.flush();if(this.list&&(this.pt=(this.pt||0)-dt)<0){this.pt=.5;this.place()}
  if(s.device.kind==='kb')return;for(const b of s.tap)if(this.on&&this.from('tap'))this.act(b);if(!this.on)return;
  const x=s.ls.x,y=s.ls.y,d=s.ls.m>.5?Math.abs(x)>Math.abs(y)?x>0?'right':'left':y>0?'down':'up':'';if(d!==this.navD){this.navD=d;this.navT=.34;if(d&&this.from('tap'))this.act(d)}else if(d&&(this.navT-=dt)<0){this.navT=.12;if(this.from('tap'))this.act(d)}}}
const KEYMAP={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Enter:'a',NumpadEnter:'a',Space:'a',Escape:'b',KeyQ:'lb',KeyE:'rb',Tab:'rb',KeyR:'x',KeyZ:'y',KeyX:'rt',Delete:'del',Backspace:'del',Slash:'x',Minus:'y',pMinus:'x',pKeyX:'x',pSlash:'y'};

const CSS=`.cz{position:absolute;pointer-events:none;font:500 1em/1.2 var(--font);color:var(--ink);display:flex;flex-direction:column;gap:.6em;font-size:clamp(12.5px,1.5vh,46px)}.cz>*{pointer-events:auto}.cz .sp-ico{width:1.25em;height:1.25em}
.cz.full{left:var(--mx,5vw);top:var(--my,5vh);bottom:var(--my,5vh);width:clamp(26em,25vw,31em);justify-content:center}
.cz-box{min-height:0;display:flex;flex-direction:column;gap:.62em;padding:.85em .9em 1em;border-radius:1.25em;background:linear-gradient(var(--cream-hi),var(--cream) 30%);box-shadow:inset 0 .12em 0 #fff,0 .3em 0 var(--cream-side),0 1em 1.8em rgba(24,48,84,.28)}
.cz-top{display:flex;align-items:baseline;justify-content:space-between;gap:.8em;padding:0 .15em}.cz-top b{font:400 1.3em/1 var(--num)}.cz-word{color:var(--ink-soft);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#ui .cz button{position:relative;display:grid;place-items:center;text-align:center;border-radius:.7em;transition:transform .14s var(--pop),background .12s}#ui .cz button:active{transform:scale(1.05,.92)}
.cz-who{display:grid;grid-template-columns:repeat(9,1fr);gap:.18em}#ui .cz-face{aspect-ratio:1;border-radius:50%!important;padding:.12em}.cz-face svg{width:100%;height:100%;display:block;transition:transform .18s var(--pop)}.cz-face:hover svg,.keys .cz-face.sel svg{transform:translateY(-6%) scale(1.08)}.cz-face .eh,.cz-face .ey,.cz-mini .eh,.cz-mini .ey{display:none}#ui .cz-face.on{background:var(--tc);box-shadow:inset 0 .12em .2em rgba(20,20,40,.35),0 .06em 0 #fff}
.cz-dots,.cz-dyes{display:grid;grid-template-columns:repeat(8,1fr);gap:.4em}.cz-dyes{grid-template-columns:repeat(9,1fr);gap:.34em}#ui .cz-dot{height:1.75em;border-radius:.6em;background:linear-gradient(rgba(255,255,255,.34),transparent 45%),var(--c);box-shadow:inset 0 0 0 .06em rgba(40,30,10,.16),0 .14em 0 rgba(90,60,20,.3)}#ui .cz-dot.s{height:1.6em}.cz-dot .sp-ico{opacity:0;scale:.4;transition:.16s var(--pop);color:#fff;filter:drop-shadow(0 0 .08em #1d2129) drop-shadow(0 .05em .05em #1d2129)}.cz-dot.on .sp-ico{opacity:1;scale:.9}#ui .cz-dot.on{box-shadow:0 0 0 .12em var(--cream-hi),0 0 0 .24em var(--ink)}.cz-dyes.off{opacity:.3}
.cz-secs{display:grid;grid-template-columns:repeat(10,1fr);gap:.12em;padding:.22em;border-radius:.95em;background:#f0dcb4;box-shadow:inset 0 .1em .16em rgba(130,84,20,.22)}#ui .cz-sec{height:2.3em;color:#8a7453}.cz-sec .sp-ico{font-size:1.12em}#ui .cz-sec:hover{color:var(--ink);background:#f8e8c8}#ui .cz-sec.on{color:#3b2204;background:linear-gradient(var(--amber-hi),var(--amber) 45%);box-shadow:inset 0 .08em 0 #ffeab8,0 .13em 0 var(--amber-side)}
.cz-body{display:flex;flex-direction:column;gap:.62em;min-height:0}.cz-chips{display:flex;gap:.2em}#ui .cz-chip{flex:1 1 auto;padding:.3em .5em;font-weight:600;color:var(--ink-soft);border-radius:.6em}#ui .cz-chip:hover{background:#f6e5c1}#ui .cz-chip.on{color:var(--ink);background:#f6dfae;box-shadow:inset 0 -.14em 0 var(--amber)}
.cz-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:.4em;padding:.25em;margin:-.25em;overflow:hidden auto;scrollbar-width:thin;scrollbar-color:var(--cream-side) transparent;min-height:0;align-content:start}.cz-grid.looks{grid-template-columns:repeat(4,1fr)}
#ui .cz-opt{height:4.7em;background:linear-gradient(#fffdf8,#f8e9c9);box-shadow:inset 0 .08em 0 #fff,0 .14em 0 #e2c997}.cz-opt canvas{position:absolute;inset:.1em;width:calc(100% - .2em);height:calc(100% - .2em);object-fit:contain;opacity:0;scale:.75;transition:opacity .16s,scale .24s var(--pop),transform .18s var(--pop)}.cz-opt canvas.ready{opacity:1;scale:1}.cz-opt:hover canvas,.keys .cz-opt.sel canvas{transform:translateY(-3%) scale(1.07)}.cz-opt>.sp-ico{font-size:1.2em;color:#c2a572}
#ui .cz-opt.on{background:radial-gradient(circle at 50% 35%,#ffe6ac,var(--amber));box-shadow:inset 0 .12em .16em rgba(120,64,0,.28)}#ui .cz-opt.nm{height:6em}.cz-opt.nm canvas{height:calc(100% - 1.35em)}.cz-opt small{position:absolute;left:.2em;right:.2em;bottom:.3em;font:600 .82em/1.1 var(--font);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cz .zap{animation:cz-zap .3s var(--pop)}@keyframes cz-zap{25%{transform:scale(.88)}60%{transform:scale(1.07)}}.cz-grid.deal .cz-opt{animation:cz-deal .2s var(--out) backwards;animation-delay:calc(var(--i)*8ms)}@keyframes cz-deal{from{transform:translateY(.5em);opacity:0}}
.cz-x{position:absolute;right:-.2em;top:-.2em;width:1.5em;height:1.5em;border-radius:50%;display:grid;place-items:center;background:var(--red);color:#fff;font-size:.8em;opacity:0;transition:opacity .12s}.cz-opt:hover .cz-x{opacity:1}
.cz-line{display:flex;gap:.5em}.cz-name{flex:1;min-width:0;position:relative;border-radius:.7em}.cz-name input{width:100%;height:2.3em;border:0;border-radius:.7em;padding:0 .8em;background:#fffdf6;color:var(--ink);font:600 1em/1 var(--font);box-shadow:inset 0 .1em .16em rgba(130,84,20,.28);user-select:text;-webkit-user-select:text}.cz-name input:focus{box-shadow:0 0 0 .16em var(--amber)}
.cz-foot{display:flex;gap:.55em}#ui .cz .cz-b{display:flex;align-items:center;justify-content:center;gap:.5em;height:2.9em;padding:0 .9em;border-radius:.9em;font-weight:600;background:linear-gradient(var(--cream-hi),var(--cream) 45%);box-shadow:inset 0 .1em 0 #fff,0 .24em 0 var(--cream-side),0 .6em 1em rgba(24,48,84,.24)}#ui .cz .cz-save{height:2.3em;box-shadow:inset 0 .1em 0 #fff,0 .16em 0 var(--cream-side)}.cz-b .sp-key{font-size:.78em}
#ui .cz .cz-done{flex:1;background:linear-gradient(var(--amber-hi),var(--amber) 45%);color:#3b2204;box-shadow:inset 0 .1em 0 #ffeab8,0 .24em 0 var(--amber-side),0 .6em 1em rgba(24,48,84,.24)}.cz-done b{font:400 1.25em/1 var(--num)}.cz-b.off>*{opacity:.38}.cz-undo .sp-ico{scale:-1 1}.cz-dice.roll .sp-ico{animation:cz-roll .6s cubic-bezier(.2,.8,.3,1)}@keyframes cz-roll{40%{transform:translateY(-.7em) rotate(400deg)}100%{transform:rotate(720deg)}}.cz-undo.roll .sp-ico{animation:cz-un .35s var(--out)}@keyframes cz-un{from{transform:rotate(300deg)}}
.cz .sel::after{content:"";position:absolute;inset:-.24em;border-radius:.95em;border:.18em solid var(--ink);pointer-events:none;opacity:0}.cz.keys .sel::after,.cz.list .sel::after{opacity:1}.cz .cz-face.sel::after{border-radius:50%}.cz.keys{cursor:none}
.cz.full.in{animation:cz-in .3s var(--out)}@keyframes cz-in{from{transform:translateX(-3em);opacity:0}}
.cz.list{--col:20em;left:var(--x);top:calc(100% - var(--my,5vh) - 24.3em);translate:-50% 0;font-size:min(clamp(11px,1.5vh,46px),calc(var(--col)/15.2));width:15.2em;gap:.45em}.cz.list .cz-box{padding:.5em;gap:.2em;border-radius:1em;border-top:.32em solid var(--tc)}.cz.list.in{animation:cz-up .26s var(--out)}@keyframes cz-up{from{transform:translateY(3em);opacity:0}}
.cz.list .cz-top{justify-content:flex-start;align-items:center;gap:.5em;padding:.1em .3em .25em}.cz.list .cz-top b{font-size:1.1em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cz-tag{font:400 .95em/1 var(--num);color:#fff;background:var(--tc);border-radius:.4em;padding:.25em .45em;text-shadow:0 .06em .1em rgba(0,0,0,.45)}
.cz-row{position:relative;display:grid;grid-template-columns:4.3em 1.1em 1fr 1.1em;align-items:center;height:1.85em;padding:0 .3em 0 .55em;border-radius:.55em;background:#fff7e6;box-shadow:inset 0 0 0 .06em #ecd9b2;cursor:pointer}.cz-row>span:first-child{color:var(--ink-soft);font-weight:600;font-size:.92em}.cz-row.sec{background:#f9e3b3}.cz-row.sel{background:linear-gradient(var(--amber-hi),var(--amber))}.cz-row.sel>span:first-child{color:#5a3608}.cz.list .cz-row.sel::after{opacity:0}
.cz-val{display:flex;align-items:center;justify-content:center;gap:.35em;font-weight:600;white-space:nowrap;overflow:hidden}.cz-ar{display:grid;place-items:center;height:100%;color:#a58a5c;font-size:.8em}.cz-row.sel .cz-ar{color:#5a3608}.cz-mini{width:1.55em;height:1.55em;display:block;flex:none}.cz-mini svg{width:100%;height:100%;display:block}.cz-ball{width:.95em;height:.95em;border-radius:50%;flex:none;background:var(--c);box-shadow:inset 0 0 0 .07em rgba(40,30,10,.25)}.cz-val.nr{animation:cz-nr .16s var(--out)}.cz-val.nl{animation:cz-nl .16s var(--out)}@keyframes cz-nr{from{transform:translateX(.6em);opacity:.3}}@keyframes cz-nl{from{transform:translateX(-.6em);opacity:.3}}
.cz.list .cz-foot{gap:.4em}#ui .cz.list .cz-b{height:2.2em;padding:0 .7em;border-radius:.7em}
@media (max-height:592px) and (min-aspect-ratio:1/1){.cz.full{left:max(1rem,env(safe-area-inset-left));top:.5rem;bottom:.6rem;width:28em;font-size:max(12px,2.7vh)}.cz.full .cz-grid{grid-template-columns:repeat(5,1fr)}}
@media (max-aspect-ratio:1/1){.cz.full{left:50%;translate:-50% 0;top:auto;bottom:max(1rem,env(safe-area-inset-bottom));height:56vh;width:min(94vw,34em);font-size:clamp(13px,3.4vw,24px);justify-content:flex-end}}
@media (prefers-reduced-motion:reduce){.cz,.cz *{animation:none!important}}`;

// ---- everybody's panels --------------------------------------------------------------------------------------------------------------
let W=null;
/** o: {stage, change(seat,how), close(seat)}. how = what changed ('hat' 'hair' 'colour' 'build' 'random' 'undo' 'name' '' …). Returns {el,open(seat),close(seat),isOpen(seat),on,update(dt)}. */
export function create(o){if(!document.getElementById('cz-css'))document.head.append(h('style',{id:'cz-css'},CSS));const panels=new Map(),el=h('div.cz-all'),old=!!o.team;el.style.cssText='position:absolute;inset:0;pointer-events:none';
 W={el,stage:o.stage,get on(){return[...panels.values()].some(p=>p.on)},isOpen:s=>!!panels.get(s||G.seats[0])?.on,
  /** the menu of version 1.2 asks for the look only */
  tell(s,how){if(!old)return o.change?.(s,how);if(o.team()!==s.team)o.setTeam?.(s.team);if(s.char==='Person')o.change?.(s.look,how||'face');else o.stage?.setToy?.(s.char,s.team,null,how)},
  open(s=G.seats[0]){let p=panels.get(s);if(!p){p=new Panel(W,s);panels.set(s,p);el.append(p.el)}if(old){s.char='Person';s.team=o.team();s.look=look}p.open();p.look_();return p},
  close(s=G.seats[0]){const p=panels.get(s);if(!p?.on)return;p.close();o.close?.(s)},
  update(dt){for(const p of panels.values())if(p.on||p.wait)p.update(dt)}};
 bus.on('leave',e=>W.close(e.seat));bus.on('play',()=>{for(const p of panels.values())if(p.on)W.close(p.seat)});const again=()=>{for(const p of panels.values())if(p.on){p.build();p.ring()}};bus.on('seats',()=>{if([...panels.values()].some(p=>p.on&&(p.list||G.seats.length>1)))again()});
 return W}
export const open=s=>W?.open(s),close=s=>W?.close(s);
/** Test page: view.html?kind=ui&file=customize&state=1..6 (how many people); state=hair, face, top … opens that drawer for one person; state=Bear an animal. */
export async function preview(state){const n=clamp(+state||1,1,6),seats=await import('../game/seats.js');G.chars||={};for(const c of n>1||WHO.includes(state)?WHO:['Person'])await import(`../characters/${c}.js`).then(m=>G.chars[c]=m.default);
 const root=document.getElementById('ui'),box=h('div');box.style.cssText='position:absolute;inset:0';root.append(box);seats.layout(box);for(let i=1;i<n;i++)seats.join({kind:'pad',pad:-1});for(const s of G.seats)recall(s);
 const w=create({change(){},stage:{}}),s=G.seats[0];root.append(w.el);if(WHO.includes(state))s.char=state;for(const q of G.seats){const p=w.open(q);if(GROUPS.some(g=>g[0]===state)){p.section(state);p.enter(4)}else if(n>1){q.i%2&&p.section(GROUPS[1+q.i][0]);p.enter(2+q.i)}}self.__cz=w;self.G=G;const t=()=>{w.update(1/60);requestAnimationFrame(t)};t();for(let i=0;i<400&&(queue.length||busy);i++)await new Promise(r=>setTimeout(r,60))}
