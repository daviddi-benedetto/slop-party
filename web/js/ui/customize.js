// Customize: a panel per person. First who you are: a human or an animal, picked from big heads. Then everybody has the same drawers: Body, Face, Skin or Fur, Hair, Wear, Looks.
// One person: a panel at the left with 3D photos, three in a row. Several people: a short list each, driven only by their own pad, all at the same time.
// Also the photo booth that turns a look into small pictures and into the round face badges of HUD and results.
//   const cz=create({stage,change(seat,how),close(seat)}); cz.open(seat); cz.close(seat); cz.update(dt)      recall(seat) loads what this person wore last time
// A seat always has seat.look (its race is look.race) and seat.char='Person': that one builder makes every race, and everything that draws a 'Person' draws the look.
import * as kit from '../kit.js';import {THREE,TEAMS} from '../kit.js';import {G} from '../game/state.js';import {bus,save,load,clamp} from '../util.js';import {playFn} from '../audio.js';
import {OPTIONS,SLOT,PRESETS,DEFAULT_LOOK,RACES,RACE_IDS,slotsFor,asRace,charOf,defaultOf,hexOf,randomLook,sanitize,lookKey} from '../characters/look.js';export {lookKey};import {RoomEnvironment} from '../../vendor/addons/RoomEnvironment.js';
import {h,icon,keycap,focusScope,replay,hex} from './kit.js';

// ---- the photo booth ------------------------------------------------------------------------------------------------------
const PX=192,BIG=192,pics=new Map(),queue=[];let booth=null,busy=false,turn=0;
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
const FRONT=[-.42,.16,-1],SIDE=[-1,.12,-.7],framed=(b,k,d)=>{const c=b.getCenter(V(0,0,0)),s=b.getSize(V(0,0,0)),n=Math.hypot(d[0],d[2]);return[c,Math.max(Math.hypot(s.x*d[2]/n,s.z*d[0]/n)*1.02,s.y)/2*k+.01]};
const fit=(o,d,k=1.04)=>framed(bounds(o),k,d);
/** Head and hair without the long neck: the new heads are one tall shape, and in a small picture only the face counts. */
const CHIN=.1,crop=(o,d=FRONT,k=1.04)=>{const b=bounds(o);b.min.y=Math.max(b.min.y,Math.min(CHIN,b.max.y-.2));return framed(b,k,d)};
/** What each drawer photographs. Things that don't matter in the picture are set back to the default, so the photo can be used again. */
const EARS=['earL','earR'],skulls=new Map();
const BASE={hat:'none',glasses:'none',extra:'none',top:'tee',bottom:'jeans',bottomColor:'denim',shoes:'sneakers',shoeColor:'white',build:'regular',hatColor:DEFAULT_LOOK.hatColor},BARE={face:'smile',cheeks:'none',beard:'none',head:'round',hair:'bald',hairColor:'espresso',hat:'none',glasses:'none',extra:'none'};
const LEGS={bottom:'jeans',bottomColor:'denim',shoes:'sneakers',shoeColor:'white'},plain=(l,o)=>({...l,...BASE,beard:'none',...o}),headOnly=l=>[{...l,...BASE},'head'];
const SHOT={race:headOnly,skin:headOnly,coat:headOnly,coat2:headOnly,ears:headOnly,head:headOnly,hair:l=>[plain(l),'head'],muzzle:l=>[plain(l),'head','side'],build:l=>[{...l,extra:'none'},'all'],marks:l=>[{...l,...BASE,bottom:'shorts',shoes:'none'},'all'],tail:l=>[{...l,...BASE,bottom:'shorts',shoes:'none'},'all','back'],
 hat:l=>[{...l,...BASE,hat:l.hat,hatColor:l.hatColor},'head'],glasses:l=>[plain(l,{glasses:l.glasses}),'mug',.98],beard:l=>[{...l,...BASE},'mug',1.12,-.08],face:l=>[plain(l),'mug',.8,-.05],eyes:l=>[plain(l),'mug',.62,.03],brows:l=>[plain(l),'mug',.62,.07],nose:l=>[plain(l),'mug',.6,-.03],cheeks:l=>[plain(l),'mug',.85,-.03],
 top:l=>[{...l,...BARE,...LEGS},'part',.5,1],extra:l=>[{...l,...BARE,...LEGS,extra:l.extra},'part',l.extra==='cape'||l.extra==='backpack'?.3:.55,1.28],bottom:l=>[{...l,...BARE,shoes:'sneakers',shoeColor:'white',top:'tee'},'part',.0,.66],shoes:l=>[{...l,...BARE,top:'tee',bottom:l.bottom,build:'regular'},'part',-.07,.36],bust:l=>[l,'head'],whole:l=>[l,'all']};
function shoot(j){const[l,how,a,b]=j.spec,p=person(l,j.team),nk=p.root.updateMatrixWorld(true)||p.parts.head.getWorldPosition(V(0,0,0)).y;
 if(how==='all'){const d=a==='back'?[-.8,.3,1]:[-.45,.14,-1],[c,s]=fit(p.root,d);return expose(p.root,c,s,d,j.px)}
 if(how==='part'){const y0=a*nk,y1=b*nk,back=l.extra==='backpack'||l.extra==='cape';if(b<=1)p.parts.head.visible=false;return expose(p.root,V(0,(y0+y1)/2,0),(y1-y0)/2*1.05,j.slot==='shoes'?[-.75,.5,-1]:back?[-.7,.2,1]:[-.4,.12,-1],j.px)}
 const o=headOf(p);if(how==='head'){const d=a==='side'?SIDE:FRONT;return expose(o,...crop(o,d),d,j.px)};
 // a close-up of the face: the same frame for every choice, measured once per race on its bare head without ears
 let f=skulls.get(l.race);if(!f){const q=person(sanitize({...defaultOf(l.race),...BASE,...BARE}),j.team);for(const e of EARS)if(q.parts[e])q.parts[e].visible=false;skulls.set(l.race,f=crop(headOf(q)))}return expose(o,V(0,f[0].y+(b||0),f[0].z),f[1]*a,[-.3,.06,-1],j.px)}
let rest=0,spree=0;
/** One photo, then a pause as long as the work took (three times as long for what lies further down the list), and none while somebody presses buttons: the toy and the cursor stay smooth. */
const hush=()=>{rest=Math.max(rest,performance.now()+110)};
function develop(){if(!queue.length||!G.chars?.Person||!G.renderer){busy=false;return}requestAnimationFrame(develop);const t0=performance.now();if(turn++%2||t0<rest)return;const j=queue.shift();if(!j.el.isConnected&&!j.keep)return;let c=pics.get(j.key);if(!c)try{c=shoot(j);pics.set(j.key,c);if(pics.size>420)pics.delete(pics.keys().next().value)}catch(e){console.warn('booth '+j.slot,e.message);return}put(j.el,c);rest=performance.now()+Math.min(300,(performance.now()-t0)*(spree++<12?1:3))}
const put=(el,c)=>{const g=el.getContext('2d');el.width=c.width;el.height=c.height;g.drawImage(c,0,0);el.classList.add('ready')};
/** A picture of a look for one drawer: fills the canvas at once when it exists, otherwise as soon as the booth is free. */
function photo(el,slot,look,team){const s=SHOT[slot](look);s[0]=sanitize(s[0]);const key=slot+lookKey(s[0])+team;if(el.dataset.k===key)return;el.dataset.k=key;const c=pics.get(key),i=queue.findIndex(j=>j.el===el);if(i>=0)queue.splice(i,1);if(c){put(el,c);return}queue.push({el,slot,spec:s,team,key,px:PX});if(!busy){busy=true;requestAnimationFrame(develop)}}

// ---- round badges: the person's real face, with a hurt and a happy one ------------------------------------------------------
const heads=new Map();
function headshots(look,key){let H=heads.get(key);if(H)return H;H={};heads.set(key,H);if(heads.size>90)heads.delete(heads.keys().next().value);if(!G.chars?.Person||!G.renderer){heads.delete(key);return H}
 try{const p=person(look,0xfff1d6),e=p.parts.eyes||{},o=headOf(p),E=EARS.map(k=>p.parts[k]).filter(Boolean),full=bounds(o);let b=full;
  if(E.length){for(const x of E)x.visible=false;b=bounds(o);for(const x of E)x.visible=true;H.tall=full.max.y>b.max.y+.17;b.max.y=Math.min(full.max.y,b.max.y+.17);b.min.x=Math.max(full.min.x,b.min.x-.1);b.max.x=Math.min(full.max.x,b.max.x+.1)}   // long ears may leave the picture: the face is what counts
  b.min.y=Math.max(b.min.y,Math.min(CHIN,b.max.y-.2));const D=[-.24,.08,-1],[c,s]=framed(b,H.tall?1:1.02,D),see=(a,b,d)=>{if(e.open)e.open.visible=a;if(e.ko)e.ko.visible=b;if(e.lids)e.lids.visible=d;return expose(o,c,s,D,128).toDataURL()};H.eo=see(true,false,false);H.eh=e.ko?see(false,true,false):H.eo;H.ey=e.lids?see(true,false,true):H.eo}catch(er){console.warn('badge',er.message);heads.delete(key)}return H}
/** SVG text of the face badge of any look, human or animal, with the moods and the size of the drawn ones (hud.js face()). */
export function badge(look,team){look=sanitize(look);const H=headshots(look,lookKey(look)),im=k=>`<g class="${k}"><image href="${H[k]||''}" x="1" y="1" width="62" height="62"/></g>`,t=team!==undefined;
 return`<svg class="face" viewBox="0 0 64 64" aria-hidden="true">${t?`<circle cx="32" cy="32" r="31" fill="${hex(team)}"/><circle cx="32" cy="32" r="31" fill="url(#hudBall)"/>`:''}<g ${t?`transform="${H.tall?'translate(2.6 .3) scale(.92)':'translate(4 3.4) scale(.875)'}"`:''}>${H.eo?im('eo')+im('eh')+im('ey'):`<circle cx="32" cy="34" r="20" fill="${hex(hexOf(look,'skin'))}"/>`}</g></svg>`}

// ---- pictures and sounds ------------------------------------------------------------------------------------------------------
const S=(d,w)=>`<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}"/>`,F=(d,r='evenodd')=>`<path d="${d}" fill="currentColor" stroke="currentColor" stroke-width="1.4" fill-rule="${r}"/>`,O=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0z`;
const GL={race:F(O(6.600,13.500,2.700)+O(12.400,7.600,3)+O(19.600,7.600,3)+O(25.400,13.500,2.700)+'M16 14.500c4.500 0 8.500 4.600 8.500 8.600 0 2.600-1.900 3.900-4.200 3.900-1.700 0-2.700-.7-4.300-.7s-2.600.7-4.300.7c-2.300 0-4.200-1.300-4.200-3.900 0-4 4-8.600 8.500-8.600z','nonzero'),
 coat:F('M16 3c4.800 6.500 8.800 11 8.800 16a8.800 8.800 0 0 1-17.600 0C7.200 14 11.200 9.500 16 3z')+`<path d="M12 19.500a4.200 4.200 0 0 0 3.600 4" fill="none" stroke="#fff6e2" stroke-width="2.200"/>`,marks:F(O(9.500,10,5)+O(22.500,9,3.400)+O(21,21.500,5.600)+O(9,23,3),'nonzero'),tail:S('M5 25.500c7 3 15 .5 15-6.500 0-5.500-6-6-6-10.500 0-3.500 4-5 7-3.200 2.600 1.600 2.600 4.700.8 6.200',4.400),
 ears:F('M4 27C3 15 4.500 7 7 4.500c5 2.500 7.500 7.500 8 13.500zM28 27c1-12-.5-20-3-22.500-5 2.500-7.500 7.500-8 13.500z'),muzzle:F('M16 8c7 0 12.500 4 12.500 9.500S23 27 16 27 3.500 23 3.500 17.500 9 8 16 8z'+O(16,13.500,3.200))+`<path d="M16 17v3.200m-4.500.3c1.300 2.300 3.500 2 4.500-.3 1 2.300 3.200 2.600 4.500.3" fill="none" stroke="#fff6e2" stroke-width="1.900"/>`,looks:S('M16 13v-2.200a3.300 3.300 0 1 0-3.300-3.300M16 13L4 22.400c-1.500 1.200-.8 3.200 1 3.200h22c1.800 0 2.500-2 1-3.200z',3.4),build:F(O(16,7.400,4.600)+'M8.500 27.500V20c0-4 3-6.500 7.500-6.500s7.500 2.500 7.500 6.500v7.500z'),hair:F('M3.500 7h25v7.500h-25z')+S('M6.500 15v10M11.200 15v10M16 15v10M20.800 15v10M25.500 15v10',2.7),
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
/** The old file names of all races (the menu's test page asks with them). */
export const WHO=RACE_IDS.map(r=>RACES[r].char);
const raceBy=c=>RACE_IDS.find(r=>RACES[r].char===c);
/** The drawers, the same for everybody: [id, name, picture, slots]. A race shows the slots it has (slotsFor): a frog has no nose, a human no tail. A colour belongs to the slot it paints. */
const GROUPS=[['race','Race','race',['race']],['body','Body','build',['build','tail']],['face','Face','face',['head','ears','muzzle','face','eyes','brows','nose','cheeks','beard']],['fur','Fur','coat',['skin','coat','coat2','marks']],['hair','Hair','hair',['hair']],['wear','Wear','top',['top','bottom','shoes','hat','glasses','extra']],['looks','Looks','looks',['looks']]];
const PAINT={top:'team'};for(const s of OPTIONS)if(s.for)PAINT[s.for]=s.slot;
/** What goes along when somebody changes race; the rest is body and face, and every race remembers its own. */
const WEAR=new Set(['hat','hatColor','glasses','top','bottom','bottomColor','shoes','shoeColor','extra']);
const VIEW={race:'body',looks:'body',build:'body',marks:'body',tail:'back',top:'chest',bottom:'legs',shoes:'feet',extra:'chest'},FEEL={build:'build',tail:'legs',ears:'hair',hair:'hair',hat:'hat',glasses:'glasses',top:'top',bottom:'legs',shoes:'feet',extra:'top'};
/** What comes off while you are in a drawer, so that you see what you are changing. It goes back on afterwards. */
const OFF={hair:['hat'],head:['hat'],ears:['hat'],brows:['hat','glasses'],eyes:['hat','glasses'],nose:['glasses'],cheeks:['glasses'],coat:['hat'],coat2:['hat'],marks:['hat']};
const SHORT={beard:'Beard',coat2:'Second',coat:'Main',extra:'Extra',shoeColor:'Colour',hatColor:'Colour',bottomColor:'Colour',eyeColor:'Colour',hairColor:'Colour'},GLYPH={cheeks:'cheeks',team:'coat',skin:'coat',coat2:'coat'};
const title=t=>t[0]+t.slice(1).toLowerCase(),none=(s,id)=>(s?.none||[]).includes(id)&&id!=='bald',raceName=r=>RACES[r].name;
const near=c=>{let b=TEAMS[0].c,d=1e9;for(const t of TEAMS){let q=0;for(const s of[16,8,0])q+=((t.c>>s&255)-(c>>s&255))**2;if(q<d){d=q;b=t.c}}return b};
/** The paint of one swatch as this look would wear it (an animal's tuft can be 'like the fur'). */
const dyeOf=(look,slot,it)=>it.id==='coat'||it.id==='coat2'?hexOf(look,it.id):it.hex;

// ---- who wears what, saved per place on the sofa ----------------------------------------------------------------------------------
const slotKey=(k,s)=>k+(s.i?s.i+1:'');
/** The look of the first person (older code asks for it). */
export let look=(()=>{const l=load('look',null);return l?sanitize(l):randomLook(undefined,'any')})();
let saved=(()=>{const l=load('looks',[]);return(Array.isArray(l)?l:[]).filter(x=>x&&typeof x==='object').map(sanitize).slice(0,24)})();
/** Fill seat.look, team and name from what this place on the sofa wore last time. The first visit deals a random toy, so nobody starts as the same one. An animal chosen in an older version comes back in its classic clothes. */
export function recall(seat){const w=load(slotKey('who',seat),null)||{},l=seat.i?load(slotKey('look',seat),null):look,was=load(slotKey('races',seat),null);seat.races=was&&typeof was==='object'?was:{};
 seat.look=l?sanitize(l):seat.look?sanitize(seat.look):randomLook(undefined,'any');const r=raceBy(seat.char&&seat.char!=='Person'?seat.char:!seat.char&&w.char!=='Person'?w.char:'');if(r&&seat.look.race!==r){seat.races[seat.look.race]=seat.look;seat.look=sanitize(defaultOf(r))}
 if(TEAMS.some(t=>t.c===w.team)&&!G.seats.some(s=>s!==seat&&near(s.team)===w.team))seat.team=w.team;named(seat);store(seat);return seat}
const named=s=>{s.char='Person';s.name=s.look.name};
function store(s,l=s.look){if(!s.i)look=l;(s.races||={})[l.race]=l;save(slotKey('look',s),l);save(slotKey('races',s),s.races);save(slotKey('who',s),{char:charOf(l),team:s.team})}
/** This person as another race: the clothes stay on, body and face are the ones they last gave that race. */
export function turnInto(seat,race,from=seat.look){const l=asRace(from,race),m=seat.races?.[race];if(m&&l.race!==from.race)for(const s of slotsFor(l))if(!WEAR.has(s.slot)&&s.slot!=='race'&&m[s.slot]!=null)l[s.slot]=m[s.slot];return sanitize(l)}
/** A new random toy, any race, for somebody without opening the panel. Returns the seat. */
export function shuffle(seat){if(!seat.look)recall(seat);seat.look=randomLook(undefined,'any');named(seat);store(seat);ring('random');return seat}

// ---- one person's panel -----------------------------------------------------------------------------------------------------------
const all=new Set(),B=(cls,at,...k)=>h('button.'+cls,{type:'button',tabIndex:-1,...at},k),now=()=>performance.now();
class Panel{
 constructor(W,seat){this.W=W;this.seat=seat;this.el=h('div.cz',{hidden:true});this.group='race';this.slot='race';this.last={};this.past=[];this.rows=[];this.r=this.c=0;this.navT=0;this.navD='';this.src='';this.srcT=0;this.on=false;this.wait=0;
  this.el.addEventListener('pointermove',e=>{if(!e.seat||e.seat===seat)this.el.classList.remove('keys')})}
 open(){if(this.on)return;const s=this.seat;this.on=true;if(!s.look||s.char!=='Person')recall(s);this.look=s.look;s.busy=true;this.past.length=0;this.el.hidden=false;all.add(this);this.group=this.slot='race';this.build();this.list?this.enter(0):this.home(1,1);replay(this.el,'in');bus.emit('ui',{name:'open'})}
 close(){if(!this.on)return;const s=this.seat;this.on=false;s.busy=false;s.look=this.look;this.flush(true);all.delete(this);queue.length=0;this.scope?.release();this.scope=null;this.el.hidden=true;if(!this.list)this.W.stage?.focus?.('all',null);bus.emit('ui',{name:'back'})}

 // -- the drawers of this race
 def(k){return slotsFor(this.look).find(s=>s.slot===k)}
 slots(g){const q=GROUPS.find(x=>x[0]===g)[3];return g==='looks'?q:q.filter(k=>this.def(k))}
 word(g){return g[0]==='fur'?RACES[this.look.race].skin||this.look.race==='human'?'Skin':'Fur':g[1]}
 named(k){const n=k==='team'?'Colour':this.def(k)?.name||'';return SHORT[k]&&!(k==='beard'&&this.look.race!=='human')?SHORT[k]:n}

 // -- drawing. rows = what the d-pad walks through; every cell is {el,pick(),on(),go?} and go = choosing by walking over it
 build(){this.list=G.seats.length>1;this.el.classList.toggle('list',this.list);this.el.classList.toggle('full',!this.list);this.el.style.setProperty('--tc',hex(this.seat.team));
  this.scope?.release();this.scope=null;if(this.seat.device.kind!=='pad')this.scope=focusScope(this.el,{key:e=>this.key(e),back:()=>this.W.close(this.seat)});
  this.rows=[];this.el.replaceChildren();if(this.list&&this.group==='race'){this.group='wear';this.slot='top'}this.list?this.drawList():this.drawFull();this.mark();this.place()}
 cell(el,o){const c={el,...o};el.addEventListener('click',e=>{if(e.seat&&e.seat!==this.seat)return;const at=this.find(c);if(at){this.r=at[0];this.c=at[1];this.ring()}c.pick?.()});
  el.addEventListener('pointerenter',e=>{if(e.pointerType==='touch'||e.seat&&e.seat!==this.seat)return;bus.emit('ui',{name:'hover'});if(c.say)this.say(c.say)});el.addEventListener('pointerleave',()=>c.say&&this.say());return c}
 find(c){for(let r=0;r<this.rows.length;r++){const i=this.rows[r].cells.indexOf(c);if(i>=0)return[r,i]}return null}
 foot(){const b=(cls,ic,t,k,f,...kids)=>this.cell(B('cz-b.'+cls,{'aria-label':t},icon(ic),kids,this.list?null:keycap(k)),{pick:f});
  this.dice=b('cz-dice','dice','Random',{kb:'R',pad:'X'},()=>this.roll(),!this.list&&h('span','Random'));this.undo=b('cz-undo','restart','Undo',{kb:'Z',pad:'Y'},()=>this.back());this.done=b('cz-done','check','Done',{kb:'Esc',pad:'B'},()=>this.W.close(this.seat),h('b','Done'));
  this.rows.push({cells:[this.dice,this.undo,this.done],home:2});return h('div.cz-foot',[this.dice,this.undo,this.done].map(c=>c.el))}
 drawFull(){this.wordEl=h('span.cz-word');this.name=h('b');
  const secs=GROUPS.map(g=>{const t=h('span',this.word(g)),c=this.cell(B('cz-sec',{'aria-label':g[1]},glyph(g[2]),t),{go:true,pick:()=>this.section(g[0]),on:()=>this.group===g[0],draw:()=>{const w=this.word(g);if(t.textContent!==w)t.textContent=w}});return c});this.rows.push({cells:secs});
  this.body=h('div.cz-body');this.fix=1;this.el.append(h('div.cz-box',h('div.cz-top',this.name,this.wordEl),h('div.cz-secs',secs.map(c=>c.el)),this.body));this.drawer()}
 swatches(p){const s=this.seat;return p==='team'?TEAMS.map(t=>this.cell(B('cz-dot',{'aria-label':title(t.name),style:{'--c':hex(t.c)}},icon('check')),{say:title(t.name),pick:()=>this.colour(t.c),on:()=>near(s.team)===t.c,dim:()=>this.taken(t.c)}))
  :this.def(p).items.map(it=>this.cell(B('cz-dot',{'aria-label':it.name,style:{'--c':hex(dyeOf(this.look,p,it))}},icon('check')),{say:it.name,pick:()=>this.choose(p,it.id),on:()=>this.look[p]===it.id,draw:it.id==='coat'||it.id==='coat2'?function(){this.el.style.setProperty('--c',hex(dyeOf(this.me.look,p,it)))}:null,me:this}))}
 /** The open drawer: words when it has several, big photos with their names, and the colours. */
 drawer(quiet){const g=this.group,k=this.slot,out=[],S=this.slots(g),def=this.def(k);this.rows.length=this.fix;queue.length=0;spree=0;this.cells=[];this.input=null;this.drawn=this.look.race;
  if(S.length>1){const t=S.map(id=>this.cell(B('cz-chip',{},this.named(id)),{go:true,pick:()=>this.section(g,id),on:()=>this.slot===id})),n=g==='face'?Math.ceil(t.length/2):t.length;for(let i=0;i<t.length;i+=n)this.rows.push({cells:t.slice(i,i+n)});out.push(h('div.cz-chips',{style:{'--n':n},},t.map(c=>c.el)))}
  const grid=h('div.cz-grid',{class:k==='race'?'race':''}),cols=3;let i=0;
  const tile=(name,o,kid)=>{const c=this.cell(B('cz-opt',{'aria-label':name,style:{'--i':i++}},h('div.cz-pic',kid||(o.pic=h('canvas',{width:8,height:8}))),h('small',name)),{say:name,...o});this.cells.push(c);return c};
  if(k==='race'){for(const r of RACE_IDS)tile(raceName(r),{race:r,pick:()=>this.species(r),on:()=>this.look.race===r});const left=(cols-this.cells.length%cols)%cols;if(left)tile('Surprise me',{pick:()=>this.roll('any')},icon('dice')).el.style.gridColumn='span '+left}
  else if(k==='looks'){const pick=l=>()=>this.wear(l,'random',l.name);for(const l of saved)tile(l.name,{look:l,mine:true,pick:pick(l)});for(const l of MIXED)tile(l.name,{look:l,pick:pick(l)});
   for(const c of this.cells){c.on=()=>lookKey(c.look)===lookKey(this.look)&&c.look.name===this.look.name;if(c.mine){const x=h('span.cz-x',{title:'Remove'},icon('close'));x.addEventListener('click',e=>{e.stopPropagation();this.drop(c.look)});c.el.append(x)}}
   this.input=h('input',{type:'text',maxLength:16,value:this.look.name,spellcheck:false,tabIndex:-1,'aria-label':'Name',autocomplete:'off'});this.input.addEventListener('input',()=>this.rename(this.input.value));this.input.addEventListener('keydown',e=>{if(['Enter','NumpadEnter','ArrowDown','ArrowUp','Tab'].includes(e.code)){e.preventDefault();e.stopPropagation();this.input.blur();if(/Enter/.test(e.code))this.keep()}});
   const nm=this.cell(h('label.cz-name',this.input),{pick:()=>{if(this.src==='kb'||!this.el.classList.contains('keys'))this.input.focus({preventScroll:true});else this.rename(randomLook().name,true)}}),sv=this.cell(B('cz-b.cz-save',{},icon('plus'),h('span','Keep')),{pick:()=>this.keep()});this.rows.push({cells:[nm,sv],home:1});out.push(h('div.cz-line',nm.el,sv.el))}
  else for(const it of def.items)tile(it.name,{id:it.id,pick:()=>this.choose(k,it.id),on:()=>this.look[k]===it.id},none(def,it.id)&&icon('close'));
  for(let n=0;n<this.cells.length;n+=cols)this.rows.push({block:'things',cells:this.cells.slice(n,n+cols)});grid.append(...this.cells.map(c=>c.el));out.push(grid);
  const p=k==='race'?'team':PAINT[k];this.dye=null;if(p){const t=this.swatches(p),w=t.length>9?9:8;for(let n=0;n<t.length;n+=w)this.rows.push({block:'dyes',cells:t.slice(n,n+w)});this.dye=h('div.cz-dyes',{style:{'--n':w}},t.map(c=>c.el));out.push(this.dye)}
  this.body.replaceChildren(...out);this.el.querySelector('.cz-foot')?.remove();this.el.append(this.foot());if(!quiet)replay(grid,'deal');this.shots()}
 drawList(){const s=this.seat,box=h('div.cz-box'),more=h('div.cz-more'),turn=(L,v,d)=>L[(L.indexOf(v)+d+L.length)%L.length];let to=box;
  const row=(label,g,val,step,cls)=>{const v=h('span.cz-val'),L=h('i.cz-ar',icon('left')),R=h('i.cz-ar',icon('right')),e=h('div.cz-row'+(cls||''),{role:'group','aria-label':label},glyph(g),h('span.cz-lab',label),L,v,R),c=this.cell(e,{label,draw:()=>v.replaceChildren(...[].concat(val())),step:d=>{replay(v,d>0?'nr':'nl');bus.emit('ui',{name:'tick'});step(d)}});
   c.pick=()=>c.step(1);L.addEventListener('click',e=>{if(e.seat&&e.seat!==this.seat)return;e.stopPropagation();c.step(-1)});c.draw();this.rows.push({cells:[c]});to.append(e)},ball=c=>h('i.cz-ball',{style:{'--c':hex(c)}});
  box.append(h('div.cz-top',h('i.cz-tag','P'+(s.i+1)),this.name=h('b',s.name)),this.cap=h('div.cz-cap'));
  row('Race','race',()=>raceName(this.look.race),d=>this.species(turn(RACE_IDS,this.look.race,d)));
  const team=()=>row('Colour','coat',()=>[ball(s.team),title(TEAMS.find(t=>t.c===near(s.team)).name)],d=>{let v=near(s.team);for(let i=0;i<TEAMS.length;i++){v=turn(TEAMS.map(t=>t.c),v,d);if(!this.taken(v))break}this.colour(v)});team();
  const D=GROUPS.filter(g=>g[0]!=='race'),g=D.find(q=>q[0]===this.group);row('Drawer',g[2],()=>this.word(g),d=>this.section(turn(D,g,d)[0]),'.sec');to=more;box.append(more);
  for(const k of this.slots(g[0])){if(k==='looks'){const L=[...saved,...MIXED],i=()=>L.findIndex(l=>l.name===this.look.name);row('Look','looks',()=>i()<0?'My own':this.look.name,d=>{const n=L[(Math.max(i(),d>0?-1:0)+d+L.length)%L.length];this.wear(n,'random',n.name)});continue}
   for(const q of[k,PAINT[k]])if(q&&q!=='team'){const S=this.def(q),it=()=>S.items.find(i=>i.id===this.look[q])||S.items[0];row(this.named(q),GL[q]?q:GLYPH[q]||'coat',()=>it().hex==null?it().name:[ball(dyeOf(this.look,q,it())),it().name],d=>this.choose(q,turn(S.items.map(i=>i.id),it().id,d)))}}
  this.drawn=this.look.race;this.el.append(box,this.foot());this.wordEl=this.body=this.dye=null;this.more=more;this.cells=[]}
 /** The word at the top right: what the cursor is on. Everything in a grid carries its own name, so it speaks for the colours. */
 say(t){if(this.wordEl)this.wordEl.textContent=t&&t!==this.look.name?t:''}
 taken(c){return G.seats.some(s=>s!==this.seat&&near(s.team)===c)}
 mark(){for(const r of this.rows)for(const c of r.cells){if(c.on)c.el.classList.toggle('on',c.on());if(c.dim)c.el.classList.toggle('dim',c.dim());c.draw?.()}if(this.name)this.name.textContent=this.look.name;this.undo?.el.classList.toggle('off',!this.past.length);this.dye?.classList.toggle('off',this.slot!=='race'&&none(this.def(this.slot),this.look[this.slot]));this.el.style.setProperty('--tc',hex(this.seat.team));if(this.input&&document.activeElement!==this.input)this.input.value=this.look.name}
 shots(){if(this.list)return;for(const c of this.cells)if(c.pic)photo(c.pic,c.look?'bust':this.slot,c.look||(c.race?turnInto(this.seat,c.race,this.look):{...this.look,[this.slot]:c.id}),near(this.seat.team))}
 /** Several people: every panel has its own share of the bottom, under its person. The left stays free: that is where the match is set up. */
 place(){if(!this.list){this.el.style.cssText='';this.el.classList.remove('slim','tiny');this.el.style.setProperty('--tc',hex(this.seat.team));return}const st=this.W.stage,L=st?.spot?[...G.seats].sort((a,b)=>st.spot(a).x-st.spot(b).x||a.i-b.i):G.seats,n=L.length,k=L.indexOf(this.seat),w=.68*innerWidth/n,rem=parseFloat(getComputedStyle(document.documentElement).fontSize)||16;
  this.el.style.setProperty('--x',29.5+68*(k+.5)/n+'%');this.el.style.setProperty('--col',w-rem*.5+'px');this.el.classList.toggle('slim',w<19*rem);this.el.classList.toggle('tiny',w<15.5*rem)}

 // -- changing things
 remember(){this.past.push({team:this.seat.team,look:this.look,saved});if(this.past.length>80)this.past.shift()}
 /** What the toy shows right now: in the hair drawer the hat is off. Only alone at the screen, where nobody can start a match meanwhile. */
 shown(){const f=!this.list&&this.on&&OFF[this.slot]?.filter(k=>this.look[k]!=='none');return f?.length?sanitize({...this.look,...Object.fromEntries(f.map(k=>[k,'none']))}):this.look}
 /** Save, tell the menu and mark what is chosen. A list is flicked through quickly, so there the toy waits for the thumb to stop. */
 apply(how,quiet){const s=this.seat;if(!quiet)ring(how);s.look=this.look;named(s);store(s,this.look);this.how=how;this.wait=this.list?.16:.001;if(this.drawn!==this.look.race)this.fresh();else{this.mark();this.shots()}}
 /** Another race: other drawers may have other things in them. The cursor stays where it is. */
 fresh(){if(this.list){this.build();this.ring();return}const S=this.slots(this.group);if(!S.includes(this.slot))this.slot=S[0];if(this.group==='race'||this.group==='looks'){this.drawn=this.look.race;this.shots()}else this.drawer(true);this.mark();this.ring()}
 flush(end){this.wait=0;const s=this.seat,l=end?this.look:this.shown();s.look=l;this.W.tell(s,end?'':this.how||'')}
 wear(l,how,word){this.remember();this.look=sanitize(l);this.apply(how);if(word)this.say(word)}
 choose(k,id){const S=this.def(k),colour=S.kind==='color',how=colour?'colour':id==='backpack'||id==='cape'?'back':FEEL[k]||'face';if(this.look[k]===id){ring(how);this.W.stage?.react?.(how,this.seat);return}this.wear({...this.look,[k]:id},how,colour?S.items.find(i=>i.id===id).name:'')}
 species(r){if(this.look.race===r){ring('colour');this.W.stage?.react?.('random',this.seat);return}this.remember();this.look=turnInto(this.seat,r,this.look);this.apply('build')}
 colour(c){const s=this.seat;if(this.taken(c)){bus.emit('ui',{name:'error'});return}if(near(s.team)===c){ring('colour');return}this.remember();s.team=c;this.apply('colour')}
 section(g,slot){const S=this.slots(g);if(this.group===g&&(!slot||slot===this.slot))return;const deeper=this.group===g;this.last[this.group]=this.slot;this.group=g;this.slot=slot||(S.includes(this.last[g])?this.last[g]:S[0]);bus.emit('ui',{name:'click'});if(this.list){this.build();this.ring();return}this.drawer();this.mark();this.look_();this.wait=.001;this.how='';if(deeper)this.ring()}
 look_(){if(!this.list)this.W.stage?.focus?.(VIEW[this.slot]||'face',this.seat)}
 /** The dice: the race stays, except where races or whole looks are chosen. */
 roll(race){this.remember();replay(this.dice.el,'roll');this.look=randomLook(undefined,race||(this.group==='race'||this.group==='looks'?'any':this.look.race));this.apply('random')}
 back(){const p=this.past.pop();if(!p){bus.emit('ui',{name:'error'});return}replay(this.undo.el,'roll');const s=this.seat,list=p.saved!==saved;saved=p.saved;save('looks',saved);if(!this.taken(p.team))s.team=p.team;this.look=p.look;this.apply('undo');if(list&&this.slot==='looks'&&this.body){this.drawer(true);this.mark();this.ring()}}
 rename(n,loud){const v=(n.trim()||DEFAULT_LOOK.name).slice(0,16);this.look={...this.look,name:v};const s=this.seat;s.look=this.look;named(s);store(s,this.look);if(loud){this.input.value=v;ring('colour')}this.name.textContent=v;this.W.stage?.rename?.(v,s);this.W.tell(s,'name')}
 keep(){this.remember();const l=this.look,i=saved.findIndex(x=>x.name.toLowerCase()===l.name.toLowerCase());saved=i>=0?saved.map((x,k)=>k===i?l:x):[l,...saved].slice(0,24);save('looks',saved);bus.emit('ui',{name:'confirm'});this.drawer(true);this.mark();this.ring();const c=this.cells.find(c=>c.mine&&c.on());if(c){replay(c.el,'zap');c.el.scrollIntoView({block:'nearest'})}this.say('Saved')}
 drop(l){this.remember();saved=saved.filter(x=>x!==l);save('looks',saved);bus.emit('ui',{name:'back'});this.drawer(true);this.mark();this.ring();this.say('Removed')}

 // -- driving it: a cursor of its own per panel, so six people never fight over one browser focus
 enter(r){this.r=clamp(r,0,this.rows.length-1);const R=this.rows[this.r],i=R.cells.findIndex(c=>c.on?.());this.c=i>=0?i:R.home||0;this.ring()}
 /** Walk into a block of rows: straight to what you wear there. */
 home(n,dy){const b=this.rows[n].block;if(b)for(let j=n;this.rows[j]?.block===b;j+=dy)if(this.rows[j].cells.some(c=>c.on?.())){this.enter(j);return}this.enter(n)}
 ring(){this.r=clamp(this.r,0,this.rows.length-1);const R=this.rows[this.r];this.c=clamp(this.c,0,R.cells.length-1);this.el.querySelector('.sel')?.classList.remove('sel');const c=R.cells[this.c];c.el.classList.add('sel');if(this.list&&this.cap)this.cap.textContent=c.label||c.el.getAttribute('aria-label')||'';if((this.body||this.more)?.contains(c.el))c.el.scrollIntoView({block:'nearest'});return c}
 get sel(){return this.rows[this.r]?.cells[this.c]}
 go(dx,dy){this.el.classList.add('keys');const R=this.rows[this.r];if(dy){const from=this.r,n=(this.r+dy+this.rows.length)%this.rows.length,T=this.rows[n];if(R.block&&R.block===T.block&&Math.abs(n-from)===1){this.r=n;this.c=Math.min(this.c,T.cells.length-1);this.ring()}else this.home(n,dy);bus.emit('ui',{name:'hover'})}
  else if(this.sel?.step){this.sel.step(dx);return}else{const L=R.cells.length;this.c=(this.c+dx+L)%L;const c=this.ring();if(c.go){c.pick();this.ring()}else bus.emit('ui',{name:'hover'})}this.say(this.sel.say)}
 /** LB and RB: the next drawer, and the cursor goes to what you wear there. */
 page(d){this.el.classList.add('keys');const L=GROUPS.filter(g=>!this.list||g[0]!=='race'),i=L.findIndex(q=>q[0]===this.group);this.section(L[(i+d+L.length)%L.length][0]);if(!this.list)this.home(this.rows.findIndex(R=>R.block),1)}
 act(a){this.el.classList.add('keys');hush();switch(a){case'a':{const c=this.sel;if(!c)return;if(!c.step)replay(c.el,'zap');c.pick?.();break}case'b':case'menu':this.W.close(this.seat);break;case'x':this.roll();break;case'y':this.back();break;case'lb':this.page(-1);break;case'rb':this.page(1);break;case'lt':this.W.stage?.turnToy?.(-9,this.seat);break;case'rt':this.W.stage?.turnToy?.(9,this.seat);break;
  case'del':if(this.sel?.mine)this.drop(this.sel.look);else this.back();break;case'up':this.go(0,-1);break;case'down':this.go(0,1);break;case'left':this.go(-1,0);break;case'right':this.go(1,0)}}
 /** Buttons can arrive twice (as made-up keys and in seat.tap): whoever speaks first is heard, the echo is not. */
 from(src){const t=now();if(this.src&&this.src!==src&&t-this.srcT<350)return false;this.src=src;this.srcT=t;return true}
 key(e){const k=KEYMAP[e.pad?'p'+e.code:e.code]||KEYMAP[e.code];if(e.pad&&e.seat&&e.seat!==this.seat)return true;if(!k)return false;if(!this.from(e.pad?'pk':'kb'))return true;if(e.repeat&&!/up|down|left|right/.test(k))return true;this.act(k);return true}
 update(dt){const s=this.seat;if(this.wait>0&&(this.wait-=dt)<=0)this.flush();if(this.list&&(this.pt=(this.pt||0)-dt)<0){this.pt=.5;this.place()}
  if(s.device.kind==='kb')return;for(const b of s.tap)if(this.on&&this.from('tap'))this.act(b);if(!this.on)return;
  const x=s.ls.x,y=s.ls.y,d=s.ls.m>.5?Math.abs(x)>Math.abs(y)?x>0?'right':'left':y>0?'down':'up':'';if(d!==this.navD){this.navD=d;this.navT=.34;if(d&&this.from('tap'))this.act(d)}else if(d&&(this.navT-=dt)<0){this.navT=.12;if(this.from('tap'))this.act(d)}}}
/** The ready-made looks of all races, shuffled like a pack: human, animal, human, animal. */
const MIXED=(()=>{const a=PRESETS.filter(p=>p.race==='human'),b=PRESETS.filter(p=>p.race!=='human'),odd=b.filter((_,i)=>i%2),even=b.filter((_,i)=>!(i%2)),w=[...odd,...even],L=[];for(let i=0;i<Math.max(a.length,w.length);i++){if(w[i])L.push(w[i]);if(a[i])L.push(a[i])}return L})();
const KEYMAP={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Enter:'a',NumpadEnter:'a',Space:'a',Escape:'b',KeyQ:'lb',KeyE:'rb',Tab:'rb',KeyR:'x',KeyZ:'y',KeyX:'rt',Delete:'del',Backspace:'del',Slash:'x',Minus:'y',pMinus:'x',pKeyX:'x',pSlash:'y'};

// Everything in rem, every word in --t1..--t4 (style.css). Boxes grow with their words.
const CSS=`.cz{position:absolute;pointer-events:none;font:600 var(--t2)/1.15 var(--font);color:var(--ink);display:flex;flex-direction:column;gap:.7rem}.cz>*{pointer-events:auto}.cz .sp-ico{width:1.25em;height:1.25em}
.cz.full{left:var(--mx,5vw);top:var(--my,5vh);bottom:var(--my,5vh);width:33rem;max-width:calc(100vw - 2*var(--mx,5vw));justify-content:center}
.cz-box{min-height:0;display:flex;flex-direction:column;gap:.7rem;padding:1rem 1rem 1.1rem;border-radius:1.4rem;background:linear-gradient(var(--cream-hi),var(--cream) 30%);box-shadow:inset 0 .12rem 0 #fff,0 .32rem 0 var(--cream-side),0 1rem 1.8rem rgba(24,48,84,.28)}
.cz-top{display:flex;align-items:baseline;justify-content:space-between;gap:1rem;padding:0 .2rem;min-height:var(--t4)}.cz-top b{font:400 var(--t4)/1 var(--num);white-space:nowrap}.cz-word{color:var(--ink-soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#ui .cz button{position:relative;text-align:center;border-radius:.8rem;transition:transform .14s var(--pop),background .12s}#ui .cz button:active{transform:scale(1.05,.92)}
.cz-secs{display:grid;grid-template-columns:repeat(7,1fr);gap:.15rem;padding:.25rem;border-radius:1rem;background:#f0dcb4;box-shadow:inset 0 .1rem .16rem rgba(130,84,20,.22)}#ui .cz-sec{display:flex;flex-direction:column;align-items:center;gap:.15rem;padding:.5rem 0 .4rem;color:#6f5a38;font-size:var(--t1);line-height:1.1}.cz-sec .sp-ico{font-size:1.45rem}#ui .cz-sec:hover{color:var(--ink);background:#f8e8c8}#ui .cz-sec.on{color:#3b2204;background:linear-gradient(var(--amber-hi),var(--amber) 45%);box-shadow:inset 0 .08rem 0 #ffeab8,0 .15rem 0 var(--amber-side)}
.cz-body{display:flex;flex-direction:column;gap:.7rem;min-height:0}.cz-chips{display:grid;grid-template-columns:repeat(var(--n),auto);gap:.2rem}#ui .cz-chip{padding:.35rem .15rem .4rem;color:var(--ink-soft);white-space:nowrap;border-radius:.7rem}#ui .cz-chip:hover{background:#f6e5c1}#ui .cz-chip.on{color:var(--ink);background:#f6dfae;box-shadow:inset 0 -.18rem 0 var(--amber)}
.cz-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:.55rem;padding:.3rem;margin:-.3rem;overflow:hidden auto;scrollbar-width:thin;scrollbar-color:var(--cream-side) transparent;min-height:0;align-content:start}
#ui .cz-opt{display:flex;flex-direction:column;height:9rem;padding:.25rem .3rem .45rem;background:linear-gradient(#fffdf8,#f8e9c9);box-shadow:inset 0 .1rem 0 #fff,0 .18rem 0 #e2c997}.cz-pic{position:relative;flex:1;min-height:0;display:grid;place-items:center}.cz-pic>.sp-ico{font-size:2.5rem;color:#b89a66}
.cz-opt canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:0;scale:.75;transition:opacity .16s,scale .24s var(--pop),transform .18s var(--pop)}.cz-opt canvas.ready{opacity:1;scale:1}.cz-opt:hover canvas,.keys .cz-opt.sel canvas{transform:translateY(-3%) scale(1.06)}
.cz-opt small{flex:none;padding-bottom:.14em;font:600 var(--t1)/1.08 var(--font);text-wrap:balance;overflow:hidden}#ui .cz-opt.on{background:radial-gradient(circle at 50% 35%,#ffe6ac,var(--amber));box-shadow:inset 0 .14rem .18rem rgba(120,64,0,.28)}.cz-opt.on .cz-pic>.sp-ico{color:#7a4a08}
.cz-grid.race{grid-auto-rows:minmax(6.2rem,8.5rem)}#ui .cz-grid.race .cz-opt{height:auto}
.cz-dyes{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:.4rem;flex:none}#ui .cz-dot{display:grid;place-items:center;height:2.2rem;border-radius:.7rem;background:linear-gradient(rgba(255,255,255,.34),transparent 45%),var(--c);box-shadow:inset 0 0 0 .06rem rgba(40,30,10,.16),0 .16rem 0 rgba(90,60,20,.3)}.cz-dot .sp-ico{opacity:0;scale:.4;transition:.16s var(--pop);color:#fff;filter:drop-shadow(0 0 .08em #1d2129) drop-shadow(0 .05em .05em #1d2129)}.cz-dot.on .sp-ico{opacity:1;scale:.95}#ui .cz-dot.on{box-shadow:0 0 0 .14rem var(--cream-hi),0 0 0 .3rem var(--ink)}.cz-dyes.off,.cz-dot.dim{opacity:.3}
.cz .zap{animation:cz-zap .3s var(--pop)}@keyframes cz-zap{25%{transform:scale(.88)}60%{transform:scale(1.07)}}.cz-grid.deal .cz-opt{animation:cz-deal .2s var(--out) backwards;animation-delay:calc(min(var(--i),14)*8ms)}@keyframes cz-deal{from{transform:translateY(.5rem);opacity:0}}
.cz-x{position:absolute;right:-.1rem;top:-.1rem;width:2rem;height:2rem;border-radius:50%;display:grid;place-items:center;background:var(--red);color:#fff;font-size:1.1rem;opacity:0;transition:opacity .12s}.cz-opt:hover .cz-x,.keys .cz-opt.sel .cz-x{opacity:1}
.cz-line{display:flex;gap:.6rem;flex:none}.cz-name{flex:1;min-width:0;position:relative;border-radius:.8rem}#ui .cz-name input{width:100%;height:100%;min-height:3rem;border:0;border-radius:.8rem;padding:0 .9rem;background:#fffdf6;color:var(--ink);font:600 var(--t3)/1 var(--font);box-shadow:inset 0 .1rem .16rem rgba(130,84,20,.28);user-select:text;-webkit-user-select:text}#ui .cz-name input:focus{box-shadow:0 0 0 .18rem var(--amber)}
.cz-foot{display:flex;gap:.6rem;flex:none}#ui .cz .cz-b{display:flex;align-items:center;justify-content:center;gap:.5rem;min-height:3.5rem;padding:.3rem .95rem;border-radius:1rem;white-space:nowrap;background:linear-gradient(var(--cream-hi),var(--cream) 45%);box-shadow:inset 0 .1rem 0 #fff,0 .28rem 0 var(--cream-side),0 .6rem 1rem rgba(24,48,84,.24)}#ui .cz .cz-save{min-height:3rem;box-shadow:inset 0 .1rem 0 #fff,0 .18rem 0 var(--cream-side)}
#ui .cz .cz-done{flex:1;background:linear-gradient(var(--amber-hi),var(--amber) 45%);color:#3b2204;box-shadow:inset 0 .1rem 0 #ffeab8,0 .28rem 0 var(--amber-side),0 .6rem 1rem rgba(24,48,84,.24)}.cz-done b{font:400 var(--t3)/1 var(--num)}.cz-b.off>*{opacity:.38}.cz-undo .sp-ico:first-child{scale:-1 1}.cz-dice.roll .sp-ico{animation:cz-roll .6s cubic-bezier(.2,.8,.3,1)}@keyframes cz-roll{40%{transform:translateY(-.7em) rotate(400deg)}100%{transform:rotate(720deg)}}.cz-undo.roll .sp-ico{animation:cz-un .35s var(--out)}@keyframes cz-un{from{transform:rotate(300deg)}}
.cz .sel::after{content:"";position:absolute;inset:-.3rem;border-radius:1.05rem;border:.22rem solid var(--ink);pointer-events:none;opacity:0}.cz.keys .sel::after,.cz.list .sel::after{opacity:1}.cz.keys{cursor:none}
.cz.full.in{animation:cz-in .3s var(--out)}@keyframes cz-in{from{transform:translateX(-3rem);opacity:0}}
.cz.list{--col:20rem;left:var(--x);bottom:var(--my,5vh);translate:-50% 0;width:min(var(--col),23rem);gap:.45rem}.cz.list .cz-box{padding:.55rem;gap:.25rem;border-radius:1.1rem;border-top:.35rem solid var(--tc)}.cz.list.in{animation:cz-up .26s var(--out)}@keyframes cz-up{from{transform:translateY(3rem);opacity:0}}
.cz.list .cz-top{justify-content:flex-start;align-items:center;gap:.5rem;padding:.1rem .2rem .2rem;min-height:0}.cz.list .cz-top b{font-size:var(--t3);overflow:hidden;text-overflow:ellipsis}.cz-tag{flex:none;font:400 var(--t2)/1 var(--num);color:#fff;background:var(--tc);border-radius:.45rem;padding:.25rem .45rem;text-shadow:0 .06em .1em rgba(0,0,0,.45)}.cz-cap{display:none;color:var(--ink-soft);font-size:var(--t1);line-height:1.1;text-align:center;min-height:1.1em}
.cz-more{display:flex;flex-direction:column;gap:.25rem;max-height:calc(var(--t2)*1.3*4.6 + 2.6rem);overflow:hidden auto;scrollbar-width:none}
.cz-row{position:relative;flex:none;display:grid;grid-template-columns:calc(var(--t1)*4.9) 1.3rem minmax(0,1fr) 1.3rem;align-items:center;min-height:calc(var(--t2)*1.3 + .35rem);padding:0 .3rem 0 .6rem;border-radius:.6rem;background:#fff7e6;box-shadow:inset 0 0 0 .06rem #ecd9b2;cursor:pointer}.cz-row>.sp-ico{display:none;color:#8a7040;font-size:1.2rem}.cz-lab{color:var(--ink-soft);font-size:var(--t1);white-space:nowrap}.cz-row.sec{background:#f9e3b3}.cz-row.sel{background:linear-gradient(var(--amber-hi),var(--amber))}.cz-row.sel .cz-lab,.cz-row.sel>.sp-ico,.cz-row.sel .cz-ar{color:#5a3608}.cz.list .cz-row.sel::after{opacity:0}
.cz-val{display:flex;align-items:center;justify-content:center;gap:.4rem;white-space:nowrap;overflow:hidden}.cz-ar{display:grid;place-items:center;height:100%;color:#a58a5c;font-size:1.1rem}.cz-ball{width:1.1rem;height:1.1rem;border-radius:50%;flex:none;background:var(--c);box-shadow:inset 0 0 0 .08rem rgba(40,30,10,.25)}.cz-val.nr{animation:cz-nr .16s var(--out)}.cz-val.nl{animation:cz-nl .16s var(--out)}@keyframes cz-nr{from{transform:translateX(.6rem);opacity:.3}}@keyframes cz-nl{from{transform:translateX(-.6rem);opacity:.3}}
.cz.slim .cz-row{grid-template-columns:1.5rem minmax(0,1fr);padding:0 .35rem}.cz.tiny .cz-row{grid-template-columns:1.25rem minmax(0,1fr);padding:0 .25rem;font-size:var(--t1)}.cz.tiny .cz-row>.sp-ico{font-size:1rem}.cz.list.tiny .cz-box{padding:.4rem .3rem}.cz.slim .cz-row>.sp-ico{display:block}.cz.slim .cz-lab,.cz.slim .cz-ar{display:none}.cz.slim .cz-cap{display:block}.cz.tiny .cz-top b{font-size:var(--t2)}
.cz.list .cz-foot{gap:.4rem}#ui .cz.list .cz-b{min-height:2.7rem;padding:.2rem .7rem;border-radius:.8rem}#ui .cz.slim .cz-b{padding:.2rem .45rem}.cz.slim .cz-done .sp-ico{display:none}.cz.tiny .cz-done b{font-size:var(--t2)}
@media (max-height:592px) and (min-aspect-ratio:1/1){.cz.full{left:var(--mx);top:.4rem;bottom:.5rem;width:32rem}#ui .cz.full .cz-opt{height:7.4rem}#ui .cz.full .cz-sec .sp-ico{display:none}}
@media (max-aspect-ratio:1/1){.cz.full{left:50%;translate:-50% 0;top:auto;bottom:max(1rem,env(safe-area-inset-bottom));height:58vh;width:min(94vw,40rem);justify-content:flex-end}}
@media (prefers-reduced-motion:reduce){.cz,.cz *{animation:none!important}}`;

// ---- everybody's panels --------------------------------------------------------------------------------------------------------------
let W=null;
/** o: {stage, change(seat,how), close(seat)}. how = what changed ('hat' 'hair' 'colour' 'build' 'random' 'undo' 'name' '' …). Returns {el,open(seat),close(seat),isOpen(seat),on,update(dt)}. */
export function create(o){if(!document.getElementById('cz-css'))document.head.append(h('style',{id:'cz-css'},CSS));const panels=new Map(),el=h('div.cz-all');el.style.cssText='position:absolute;inset:0;pointer-events:none';
 W={el,stage:o.stage,get on(){return[...panels.values()].some(p=>p.on)},isOpen:s=>!!panels.get(s||G.seats[0])?.on,tell:(s,how)=>o.change?.(s,how),panel:s=>panels.get(s||G.seats[0]),
  open(s=G.seats[0]){let p=panels.get(s);if(!p){p=new Panel(W,s);panels.set(s,p);el.append(p.el)}p.open();p.look_();return p},
  close(s=G.seats[0]){const p=panels.get(s);if(!p?.on)return;p.close();o.close?.(s)},
  update(dt){for(const p of panels.values())if(p.on||p.wait)p.update(dt)}};
 bus.on('leave',e=>W.close(e.seat));bus.on('play',()=>{for(const p of panels.values())if(p.on)W.close(p.seat)});bus.on('seats',()=>{if([...panels.values()].some(p=>p.on&&(p.list||G.seats.length>1)))for(const p of panels.values())if(p.on){p.build();p.ring()}});
 return W}
export const open=s=>W?.open(s),close=s=>W?.close(s);
/** Test page: view.html?kind=ui&file=customize&state=1..6 (how many people); state=bear:wear:hat opens that drawer for one person of that race (any part may be left out: bear, :face, human:looks). */
export async function preview(state=''){const n=clamp(+state||1,1,6),[r,g,k]=String(state).split(':'),seats=await import('../game/seats.js');G.chars||={};await import('../characters/Person.js').then(m=>G.chars.Person=m.default);
 const root=document.getElementById('ui'),box=h('div');box.style.cssText='position:absolute;inset:0';root.append(box);seats.layout(box);for(let i=1;i<n;i++)seats.join({kind:'pad',pad:-1});for(const s of G.seats)recall(s);if(RACES[r])G.seats[0].look=sanitize(defaultOf(r));
 const w=create({change(){},stage:{}});root.append(w.el);G.seats.forEach((q,i)=>{const p=w.open(q);if(n>1){p.section(GROUPS[1+i%6][0]);p.enter(3+i%3)}else if(g){p.section(g,k||undefined);p.home(p.rows.findIndex(R=>R.block),1);p.el.classList.add('keys')}});self.__cz=w;self.G=G;const t=()=>{w.update(1/60);requestAnimationFrame(t)};t();for(let i=0;i<400&&(queue.length||busy);i++)await new Promise(r=>setTimeout(r,60))}
