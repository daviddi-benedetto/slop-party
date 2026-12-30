// Zombies: eight drink machines. Each one is the thing it sells (a can on tank tracks, a lemon press, two gum globes, a rocket, milk bottles, a barrel in dungarees, a diving bell, an owl).
// Pay, a can rolls out, your gun sinks, your head tips back, gulp, burp: from then on you are better at one thing until you go down. Numbers change through a.mods, see mod().
// For other parts: DRINKS, ICONS[id], model(k,id), has(a,id), give(a,id), loseAll(a), helpSpeed(a) (2 = helps twice as fast), pickup(a) (alone with Buddy Brew: may stand up by themselves).
import * as THREE from 'three';import * as K from '../../kit.js';
import {Z,G,bus,RULES,addUse,dropUse,team,seatOf,V} from './state.js';import {refreshStats} from '../stats.js';import {explode} from '../combat.js';
import {burst,beforeView} from '../../fx/particles.js';import {playFn} from '../../audio.js';import {clamp,lerp,smooth,rand,TAU} from '../../util.js';
const {rbox,cyl,ball,cap,torus,cone,lathe,extrude,tube,mesh,bake}=K,HALF=Math.PI/2,INK=0x23262e,CREAM=0xfff1d6,BRASS=0xf0b64a,CHROME=0xd5dce6;

/** Everything about a drink in words and numbers. short = in the prompt, text = in the book. */
export const DRINKS=[
 {id:'tank',name:'Tank Tonic',cost:2500,color:0xe2432f,short:'twice the health',text:'You have twice the health.'},
 {id:'slick',name:'Slick Fingers',cost:2500,color:0xffcf2e,short:'reload twice as fast',text:'You reload and change guns twice as fast.'},
 {id:'double',name:'Double Bubble',cost:2000,color:0xff6fa8,short:'more bullets',text:'Automatic guns fire a third faster. All other guns fire one more bullet.'},
 {id:'zoom',name:'Zoomies',cost:2000,color:0xff8427,short:'run and slide faster',text:'You run, slide and dash faster and further.'},
 {id:'buddy',name:'Buddy Brew',cost:1500,color:0x63b8f2,short:'help friends up twice as fast',alone:'get up by yourself',text:'You help friends up twice as fast. Alone, you get up by yourself, three times a game.'},
 {id:'pocket',name:'Deep Pockets',cost:4000,color:0x4f9a52,short:'carry a third gun',text:'You carry three guns.'},
 {id:'splash',name:'Belly Flop',cost:2000,color:0x2467c9,short:'land and slide with a bang',text:'Hard landings and slides knock zombies over. Your own blasts never slow you.'},
 {id:'eagle',name:'Eagle Eyes',cost:1500,color:0x7d57cf,short:'better head shots, see through walls',text:'Head shots hurt more, aiming is easier, and near zombies glow through walls.'}];
const D=Object.fromEntries(DRINKS.map(d=>[d.id,d]));
const POCKETS=[5000,10000],LATE=15;                              // late in the night there is still something to want: a fifth and a sixth place for a drink, for good, from round LATE
const ALONE=500,ALONE_UPS=3,SIP=.32,GULP=.62,DONE=1.22;          // Buddy Brew's price and rescues when alone; seconds: can in hand, it works, gun back up

// ---------------------------------------------------------------- pictures for the HUD (32 x 32, the machine's own shape)
const svg=s=>`<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" stroke="#23262e" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" fill="none">${s}</svg>`;
export const ICONS={
 tank:svg('<path d="M8 6h16v19H8z" fill="#e2432f"/><path d="M7 4.5h18v3H7zM7 24h18v4H7z" fill="#d5dce6"/><path d="M16 21.5c-7-4.600-5.200-9-2.500-9 1.500 0 2.500 1.400 2.500 1.400s1-1.400 2.500-1.400c2.700 0 4.500 4.400-2.500 9z" fill="#fff1d6" stroke-width="1.500"/>'),
 slick:svg('<path d="M4 17C4 9 10 6 17 6c3 0 5 1 7 2l4-1-1 4c1 2 1 4 1 6-1 7-6 10-12 10S4 24 4 17z" fill="#ffcf2e"/><path d="M9 17c0-4 3-6 6-6.500" stroke="#fff8d0" stroke-width="2.500"/><path d="M20 7c-1-3 1-5 5-5 0 3-2 5-5 5z" fill="#5fae4a" stroke-width="1.500"/>'),
 double:svg('<circle cx="11.500" cy="13" r="8.500" fill="#ff6fa8"/><circle cx="22" cy="20" r="7" fill="#ffa3c8"/><path d="M7 11.500c.5-2 2-3.500 4-3.700M18.500 19c.4-1.500 1.500-2.500 3-2.700" stroke="#fff" stroke-width="2.200"/>'),
 zoom:svg('<path d="M11 23 5 27l1-9 5-4zM21 23l6 4-1-9-5-4z" fill="#1fb5a3"/><path d="M16 2c5 4 6 9 6 13l-2 9h-8l-2-9c0-4 1-9 6-13z" fill="#ff8427"/><circle cx="16" cy="12.500" r="3" fill="#cfeefb"/><path d="M13.500 26.500 16 31l2.500-4.500z" fill="#ffd84a" stroke-width="1.500"/>'),
 buddy:svg('<path d="M8 3h7v6c0 3 4 4 4 9v11H4V18c0-5 4-6 4-9z" fill="#fff"/><path d="M22 12h5v4c0 2 2.500 3 2.500 6v7H19.500v-7c0-3 2.500-4 2.500-6z" fill="#fff"/><path d="M7.500 1.500h8V6h-8zM21.500 10.500h6V14h-6z" fill="#63b8f2"/><path d="M8 21c3-2 6 0 5 3s-6 2-5-3z" fill="#63b8f2" stroke="none"/>'),
 pocket:svg('<path d="M5 6h22v14c0 5-5 9-11 9S5 25 5 20z" fill="#4f9a52"/><path d="M5 6h22v6H5z" fill="#66b768"/><path d="M8.500 16v4c0 3 3 5.500 7.500 5.500s7.500-2.500 7.500-5.500v-4" stroke="#fff1d6" stroke-width="1.500" stroke-dasharray="2 2.500"/><circle cx="16" cy="9" r="1.700" fill="#f0b64a" stroke-width="1.300"/>'),
 splash:svg('<circle cx="16" cy="13" r="10" fill="#f0b64a"/><circle cx="16" cy="12" r="5.200" fill="#8fd6ff"/><path d="M13.500 11c.4-1 1.200-1.700 2.300-1.900" stroke="#fff" stroke-width="1.800"/><path d="M2 23c3-3 5-3 7 0 2 3 5 3 7 0 2-3 5-3 7 0 2 3 4 3 7 0v6H2z" fill="#2467c9"/>'),
 eagle:svg('<path d="M5 4l6 3h10l6-3v14c0 7-5 11-11 11S5 25 5 18z" fill="#7d57cf"/><circle cx="11" cy="14" r="5" fill="#bdf7e2"/><circle cx="21" cy="14" r="5" fill="#bdf7e2"/><circle cx="11.500" cy="14" r="1.800" fill="#23262e" stroke="none"/><circle cx="20.500" cy="14" r="1.800" fill="#23262e" stroke="none"/><path d="M14 19h4l-2 4z" fill="#ffb52e" stroke-width="1.500"/>')};

// ---------------------------------------------------------------- paint: colour sits in the corners of the shapes, so a whole machine is a handful of draw calls
let M=null;const mats=()=>M||=(()=>{const s=(o)=>new THREE.MeshStandardMaterial({vertexColors:true,...o});return{
 paint:new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.36,clearcoat:.6,clearcoatRoughness:.25}),clay:s({roughness:.85}),steel:s({roughness:.28,metalness:.85}),
 glass:new THREE.MeshStandardMaterial({color:0xdff4ff,roughness:.05,transparent:true,opacity:.24,depthWrite:false})}})();
const col=new THREE.Color();
function tint(g,c){const n=g.attributes.position.count,a=new Float32Array(n*3);col.set(c);for(let i=0;i<n;i++){a[i*3]=col.r;a[i*3+1]=col.g;a[i*3+2]=col.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g}
const P=(g,c,...p)=>mesh(tint(g,c),mats().paint,...p),F=(g,c,...p)=>mesh(tint(g,c),mats().clay,...p),S=(g,c,...p)=>mesh(tint(g,c),mats().steel,...p),W=(g,...p)=>{const m=mesh(g,mats().glass,...p);m.castShadow=false;return m};
const disc=(r,d=.04,n=24)=>cyl(r,r,d,n).rotateX(HALF);        // a coin that faces you

// ---- one sheet with all eight names, one soft spot of light
let SIGNS=null,SPOT=null;const fonts=(async()=>{try{const f=new FontFace('Lilita One',`url(${new URL('../../../fonts/LilitaOne.ttf',import.meta.url).href})`);await f.load();document.fonts.add(f)}catch{}})();
function drawSigns(g){DRINKS.forEach((d,i)=>{const x=(i%2)*512,y=(i>>1)*128,c='#'+new THREE.Color(d.color).getHexString();g.fillStyle=c;g.fillRect(x,y,512,128);g.fillStyle='rgba(20,22,30,.22)';g.fillRect(x,y+84,512,44);
 g.font='84px "Lilita One","Arial Black",sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';const k=Math.min(1,456/Math.max(1,g.measureText(d.name).width));g.save();g.translate(x+256,y+67);g.scale(k,1);g.lineWidth=16;g.strokeStyle='#23262e';g.strokeText(d.name,0,0);g.fillStyle='#fff6e2';g.fillText(d.name,0,0);g.restore()})}
const signs=()=>SIGNS||=(()=>{let ctx;const t=K.canvasTex(1024,512,g=>drawSigns(ctx=g));fonts.then(()=>{drawSigns(ctx);t.needsUpdate=true});return t})();
const spot=()=>SPOT||=K.canvasTex(128,128,(g,w)=>{const r=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);r.addColorStop(0,'#fff');r.addColorStop(.35,'#777');r.addColorStop(.7,'#1c1c1c');r.addColorStop(1,'#000');g.fillStyle=r;g.fillRect(0,0,w,w)});

/** What all machines share, so that you know "this is a drink machine" from across the hall. Everything faces +Z here. L = the lamps of this machine. */
const kitOf=id=>{const d=D[id],lamp=new THREE.MeshBasicMaterial({vertexColors:true}),sign=new THREE.MeshBasicMaterial({map:signs()}),halo=new THREE.MeshBasicMaterial({map:spot(),color:0,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});
 const L=(g,c,...p)=>{const m=mesh(tint(g,c),lamp,...p);m.castShadow=false;return m};
 return{d,lamp,sign,halo,L,
  /** The hatch the can rolls out of: moulded frame, dark hole with a can waiting in it, steel lip, lamp above. */
  hatch:(y,z,w=.46,h=.3,trim=CREAM)=>[P(rbox(w+.15,h+.15,.12,.07),trim,0,y,z),P(rbox(w,h,.05,.045),INK,0,y,z+.046),P(rbox(w-.07,h-.07,.03,.03),0x0d0f13,0,y+.01,z+.062),
   P(cyl(.062,.062,.2,18),d.color,-.03,y-h/2+.095,z+.09,0,0,HALF),S(cyl(.056,.056,.23,18),CHROME,-.03,y-h/2+.095,z+.09,0,0,HALF),S(rbox(w+.05,.05,.17,.022),CHROME,0,y-h/2+.005,z+.1),L(cap(.017,w-.14,8),0xffe2a0,0,y+h/2-.025,z+.085,0,0,HALF),
   ...[-1,1].flatMap(a=>[-1,1].map(b=>S(disc(.018,.02,10),CHROME,a*(w/2+.037),y+b*(h/2+.037),z+.064)))],
  /** Where the tickets go in: brass plate, slit with a ticket sticking out, green lamp. */
  slot:(x,y,z,ry=0)=>{const g=K.group(S(rbox(.15,.22,.035,.03),BRASS),P(rbox(.095,.02,.02,.006),INK,0,.03,.015),F(rbox(.07,.004,.09,.002),0xffd24a,0,.03,.05,.25),F(rbox(.071,.005,.012,.002),0xe2432f,0,.022,.075,.25),L(ball(.018,12),0x7dff9a,0,-.05,.02),S(disc(.008,.01,8),CHROME,-.055,.09,.018),S(disc(.008,.01,8),CHROME,.055,-.09,.018));g.position.set(x,y,z);g.rotation.y=ry;return g},
  /** The name on a fat board with a row of bulbs above and below. */
  name:(y,z,w=.92,tilt=0,ry=0)=>{const h=w/4,i=DRINKS.indexOf(d),q=new THREE.PlaneGeometry(w,h),u=q.attributes.uv,g=new THREE.Group();for(let k=0;k<4;k++)u.setXY(k,(i%2+u.getX(k))/2,1-((i>>1)+1-u.getY(k))/4);
   const f=mesh(q,sign,0,0,.041);f.castShadow=false;g.add(P(rbox(w+.13,h+.15,.075,.036,4),INK),P(rbox(w+.17,h+.19,.05,.025,3),d.id==='slick'||d.id==='buddy'?0xe2432f:0xffb52e,0,0,-.02),f);
   for(let k=0;k<9;k++)for(const s of[-1,1])g.add(L(ball(.0165,10),0xffe7b0,(k-4)*w/8.4,s*(h/2+.037),.04));g.position.set(0,y,z);g.rotation.set(tilt,ry,0);return g},
  feet:(w,z,c=INK)=>[-1,1].flatMap(a=>[-1,1].map(b=>P(cyl(.09,.11,.12,16),c,a*w,.06,b*z))),
  bulb:(x,y,z,r=.05,c=d.color)=>[S(torus(r*1.05,r*.28,18),BRASS,x,y,z),L(ball(r,14),c,x,y,z+.01)]}};
const heart=(s,d=.05)=>{const h=new THREE.Shape();h.moveTo(0,-s);h.bezierCurveTo(-s*1.7,s*.1,-s*.9,s*1.25,0,s*.45);h.bezierCurveTo(s*.9,s*1.25,s*1.7,s*.1,0,-s);return extrude(h,d,.018,3)};
const ring=(n,f)=>Array.from({length:n},(_,i)=>f(i/n*TAU,i));
/** A moving part: baked by itself, kept apart from the rest. */
const part=(x,y,z,...kids)=>{const g=bake(K.group(...kids.flat(9)));g.position.set(x,y,z);g.userData.keep=true;return g};

// ---------------------------------------------------------------- the eight. Each returns {o:[things],move(t,buy,on,g),back (m to the wall)}. buy runs 1 -> 0 after a sale.
const BUILD={
 tank(k){const c=0xe2432f,dark=0xb02c1e,tracks=[-1,1].flatMap(s=>[P(rbox(.26,.4,1.18,.19,5),INK,s*.53,.21,0),...[-.36,-.12,.12,.36].map(z=>S(cyl(.1,.1,.05,18),CHROME,s*.665,.2,z,0,0,HALF)),...[-.36,-.12,.12,.36].map(z=>P(cyl(.045,.045,.065,12),0xffb52e,s*.67,.2,z,0,0,HALF)),...ring(16,a=>P(rbox(.27,.045,.07,.018,1),0x3a3f4a,s*.53,.21+Math.sin(a)*.2,clamp(Math.cos(a)*.75,-.4,.4)+Math.cos(a)*.19,a>Math.PI?-a+HALF:-a+HALF))]);
  const turret=part(0,2.13,0,P(lathe([[0,.27],[.16,.26],[.3,.18],[.36,.05],[.37,0]],36),c),S(torus(.37,.035,36),CHROME,0,.01,0,HALF),P(cyl(.12,.13,.5,24),dark,0,.13,.4,HALF),P(cyl(.165,.165,.13,24),c,0,.13,.66,HALF),S(torus(.14,.03,24),CHROME,0,.13,.72),F(cyl(.105,.12,.14,18),0xc98d52,0,.13,.75,HALF),S(torus(.11,.024,22),BRASS,-.04,.31,-.06,HALF),S(cyl(.02,.02,.2,10),BRASS,-.04,.31,-.06,0,0,HALF),S(cyl(.03,.03,.09,12),BRASS,-.04,.27,-.06));
  return{o:[tracks,P(rbox(.95,.2,.95,.09),dark,0,.32,0),P(lathe([[0,.4],[.53,.4],[.575,.46],[.575,.62],[.6,.65],[.575,.68],[.575,1.02],[.58,1.72],[.575,1.76],[.6,1.8],[.575,1.84],[.575,1.9],[.6,1.94],[.575,1.98],[.55,2.06],[0,2.06]],48),c),
    S(torus(.565,.05,44),CHROME,0,.44,0,HALF),S(torus(.545,.05,44),CHROME,0,2.07,0,HALF),S(cyl(.52,.52,.03,40),0xaab4c2,0,2.07,0),
    ...[.57,1.88].flatMap(y=>ring(18,a=>S(ball(.021,8),CHROME,Math.sin(a)*.592,y,Math.cos(a)*.592))),k.hatch(.86,.56),k.name(1.46,.62),...[-1,1].map(s=>K.group(P(heart(.17),CREAM,0,.02,0)).translateX(s*.575).translateY(1.25).rotateY(s*HALF)),
    ...[-1,1].flatMap(s=>[P(tube([[s*.5,1.0,.3],[s*.75,.95,.34],[s*.76,1.32,.36],[s*.5,1.28,.32]],.045,20),INK)]),k.slot(.4,.86,.475,.7),k.bulb(.2,1.77,.55,.045,0xff6b4f),k.bulb(-.2,1.77,.55,.045,0xff6b4f),turret],
   move(t,b){turret.rotation.y=Math.sin(t*.35)*.35*(1-b);turret.position.z=-Math.max(0,Math.sin(Math.min(1,(1-b)*6)*Math.PI))*.12*(b>0)}}},
 slick(k){const y1=0xffcf2e,lem=0xffe04a;
  const lemon=P(ball(.33,32),lem,0,.0,0);lemon.scale.set(1,1.02,1);const lever=part(0,2.3,-.36,S(rbox(.1,.1,1.02,.045),CHROME,0,.06,.42,-.12),P(ball(.125,24),0xe2432f,0,.13,.98),S(cyl(.05,.05,.12,16),CHROME,0,.12,.86,HALF),S(cyl(.09,.09,.36,20),CHROME,0,0,0,0,0,HALF),P(cyl(.05,.05,.4,14),0xe2432f,0,0,0,0,0,HALF));
  const fruit=part(0,1.79,.05,lemon,P(lathe([[0,.13],[.03,.12],[.055,.06],[.12,0]],20),lem,0,.3,0),F(cyl(.018,.026,.08,8),0x6b8f3a,.0,.44,0),F(extrude([[0,0],[.09,.05],[.2,.045],[.28,0],[.2,-.045],[.09,-.05]],.012,.01),0x5fae4a,.01,.45,0,-1.2,.5,.3),...ring(16,a=>P(ball(.011,6),0xf2c21a,Math.cos(a*2.4)*.31,Math.sin(a*3.1)*.2,Math.abs(Math.sin(a*2.4))*.31*.93)),S(cyl(.27,.33,.07,28),CHROME,0,.37,-.0),S(cyl(.04,.04,.24,12),CHROME,0,.47,0));
  return{o:[k.feet(.4,.32),P(rbox(1.08,.14,.98,.06),INK,0,.16,0),P(rbox(1.02,1.02,.9,.17,5),y1,0,.7,0),...[-1,1].map(s=>P(rbox(.05,.74,.6,.025),CREAM,s*.505,.7,0)),...[-1,1].flatMap(s=>[0,1,2,3].map(i=>P(rbox(.03,.035,.4,.012),0xd9a316,s*.53,.52+i*.11,0))),
    P(rbox(.34,1.36,.24,.09,4),CREAM,0,1.75,-.36),P(rbox(.2,1.1,.04,.018),y1,0,1.7,-.235),P(rbox(.42,.26,.34,.1,4),0xe2432f,0,2.33,-.36),
    P(cyl(.4,.46,.09,36),CREAM,0,1.24,.05),P(lathe([[.3,1.28],[.5,1.4],[.56,1.58],[.52,1.58],[.46,1.42],[.28,1.32]],40),y1,0,0,.05),S(torus(.54,.025,40),CHROME,0,1.585,.05,HALF),k.L(cyl(.44,.44,.02,32),0xffb81f,0,1.46,.05),
    ...ring(10,a=>P(cap(.03,.14,8),CREAM,Math.cos(a)*.12,1.5,.05+Math.sin(a)*.12,Math.sin(a)*.5,0,-Math.cos(a)*-.5)),S(tube([[0,1.36,.5],[0,1.38,.62],[0,1.3,.69],[0,1.24,.69]],.045,16),CHROME),P(ball(.035,12),0xffc21f,0,1.17,.69),
    k.hatch(.5,.45),k.name(.98,.5,.86),k.slot(.4,.55,.46),lever,fruit],
   move(t,b){const d=Math.sin(Math.min(1,(1-b)*2.2)*Math.PI)*(b>0);lever.rotation.x=.3*d+Math.sin(t*1.3)*.012;fruit.position.y=1.79-.17*d;fruit.scale.set(1+.13*d,1-.3*d,1+.13*d)}}},
 double(k){const c=0xff6fa8,w=0xffd9e8,G6=[0xef4b3f,0xffd84a,0x4db8ff,0x7ed957,0xffffff,0xa565e8,0xff9130],rnd=K.THREE.MathUtils.seededRandom;K.THREE.MathUtils.seededRandom(41);
  const gum=(R,n,r)=>{const L=[];for(let i=0;i<900&&L.length<n;i++){const a=rnd()*TAU,u=Math.sqrt(rnd())*(R-r-.02),y=-R+r+.03+rnd()*R*1.35;const p=[Math.cos(a)*u,y,Math.sin(a)*u];if(Math.hypot(...p)>R-r-.015||L.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])<r*1.72))continue;L.push(p)}return L.map((p,i)=>P(ball(r,12),G6[i%7],...p))};
  const globe=(x,y,z,R,n,r)=>{const b=part(x,y,z,gum(R,n,r));return{b,o:[W(ball(R,36),x,y,z),b,P(lathe([[R*.72,0],[R*.8,.05],[R*.66,.14],[R*.3,.2],[0,.21]],32),c,x,y+R*.62,z),S(torus(R*.77,.022,32),BRASS,x,y+R*.64,z,HALF),P(ball(R*.17,16),0xffd84a,x,y+R*.62+.25,z),P(lathe([[R*.9,.06],[R*.84,0],[R*.4,-.1],[R*.3,-.2]],32),c,x,y-R*.62-.02,z),S(torus(R*.86,.024,32),BRASS,x,y-R*.56,z,HALF)]}};
  const A=globe(-.23,1.92,-.02,.47,46,.1),B=globe(.42,1.68,.16,.3,24,.075);
  return{o:[P(lathe([[0,0],[.58,0],[.62,.05],[.6,.13],[.5,.2],[0,.2]],40),INK),P(lathe([[.5,.18],[.52,.24],[.47,.34],[.47,.72],[.42,1.2],[.46,1.27],[.44,1.34],[0,1.34]],44),c),S(torus(.505,.024,40),BRASS,0,.24,0,HALF),S(torus(.45,.022,40),BRASS,0,1.27,0,HALF),
    ...ring(8,a=>P(rbox(.05,.66,.03,.014),w,Math.sin(a+.39)*.462,.76,Math.cos(a+.39)*.462,0,a+.39)),P(cyl(.16,.2,.26,24),c,-.2,1.44,0),P(cyl(.1,.14,.22,20),c,.3,1.33,.1,0,0,-.5),
    k.hatch(.56,.45,.42,.28,w),k.name(1.03,.52,.86),k.slot(.4,.6,.36,.8),A.o,B.o,...ring(3,(a,i)=>P(ball(.05,14),G6[i],-.12+i*.1,.47,.56))],
   move(t,b){const v=b*b*9;A.b.rotation.y+=v*.016;B.b.rotation.y-=v*.022;A.b.position.y=1.92+Math.abs(Math.sin(t*22))*.03*b;B.b.position.y=1.68+Math.abs(Math.sin(t*25+1))*.03*b}}},
 zoom(k){const c=0xff8427,teal=0x1fb5a3,fin=()=>extrude([[0,.62],[.1,.5],[.36,.12],[.42,-.22],[.34,-.26],[.2,-.06],[0,.02]],.075,.03,4);
  const fire=part(0,.36,0,k.L(lathe([[0,-.3],[.09,-.2],[.2,-.04],[.21,0],[0,0]],22),0xff9a2a),k.L(lathe([[0,-.22],[.06,-.14],[.12,0],[0,0]],16),0xfff0a0,0,-.005,.12));
  return{o:[P(lathe([[.34,0],[.62,0],[.66,.05],[.62,.11],[.36,.11]],40),INK),...ring(12,(a,i)=>P(rbox(.12,.03,.1,.012,1),i%2?0xffcf2e:INK,Math.sin(a)*.52,.115,Math.cos(a)*.52,0,a)),
    ...[.785,2.356,3.927,5.498].flatMap(a=>{const g=new THREE.Group();g.add(P(fin(),teal,.36,.62,0),S(cyl(.03,.03,.5,10),CHROME,.55,.27,0),S(disc(.022,.09,10),CHROME,.55,.62,0));g.rotation.y=-a;return g}),
    S(lathe([[.17,.3],[.27,.34],[.3,.42],[.26,.52],[.24,.52]],32),0x9aa5b5),fire,P(lathe([[.24,.5],[.38,.58],[.49,.82],[.52,1.1],[.5,1.45],[.42,1.75],[.29,1.98],[.2,2.1],[.185,2.24],[0,2.24]],48),c),
    P(lathe([[.515,1.0],[.535,1.02],[.535,1.16],[.525,1.18]],48),CREAM,0,-.36,0),S(torus(.508,.02,44),CHROME,0,1.52,0,HALF),S(torus(.3,.022,32),CHROME,0,1.99,0,HALF),
    P(lathe([[0,.34],[.05,.33],[.13,.22],[.215,.06],[.23,0],[0,0]],32),teal,0,2.25,0),...ring(14,a=>P(cap(.018,.03,6),CREAM,Math.sin(a)*.225,2.27,Math.cos(a)*.225)),P(ball(.05,14),0xffcf2e,0,2.61,0),
    S(torus(.135,.034,28),BRASS,0,1.73,.41,-.35),k.L(ball(.125,20),0x9be8ff,0,1.73,.385,0,0,0,[1,1,.35]),...ring(6,a=>S(ball(.014,8),CHROME,Math.cos(a)*.137,1.73+Math.sin(a)*.137*.94,.44-Math.sin(a)*.05)),
    k.hatch(.86,.46,.42,.28),k.name(1.34,.55,.86),k.slot(.36,.86,.4,.8)],
   move(t,b,on){const f=on*(1+.25*Math.sin(t*31)*Math.sin(t*17))+b*1.4;fire.scale.set(.75+.2*f,.05+.75*f,.75+.2*f)}}},
 buddy(k){const sky=0x63b8f2,milk=0xfdfaf2,red=0xe2432f,prof=[[0,0],[.4,0],[.47,.05],[.485,.16],[.485,.98],[.45,1.18],[.33,1.38],[.235,1.52],[.225,1.68],[.265,1.71],[.265,1.79],[.2,1.8],[0,1.8]];
  const bottle=(s,x,z)=>{const g=new THREE.Group(),spots=s>.7?[[.9,.86,.17],[2.2,.5,.2],[-1.15,.62,.21],[-.75,1.12,.12],[3.6,.95,.2],[-2.2,.3,.16]]:[[.75,.75,.17],[-1,.9,.13],[-.7,.35,.15],[2.4,.6,.2]];
   g.add(P(lathe(prof,44),milk),P(lathe([[.24,1.76],[.285,1.77],[.29,1.86],[.24,1.93],[0,1.95]],32),sky),...ring(16,a=>P(cap(.017,.05,6),0x9fd6fa,Math.sin(a)*.287,1.81,Math.cos(a)*.287)),...spots.map(([a,y,r],i)=>P(ball(r,18),sky,Math.sin(a)*.468,y,Math.cos(a)*.468,0,a,i*.7,[1,.78+.12*(i%3),.18])));
   g.scale.setScalar(s);g.position.set(x,.12,z);return g};
  const scarf=(R,x,y,z)=>[F(torus(R,.062,30),red,x,y,z,HALF),...ring(8,a=>F(torus(.064,.012,14),CREAM,x+Math.sin(a)*R,y,z+Math.cos(a)*R,0,a+HALF,0))];
  const straws=part(0,2.0,0,P(tube([[-.2,0,0],[-.2,.28,0],[-.12,.5,.0],[.04,.52,.0],[.1,.38,0]],.026,30),red),P(tube([[.5,-.72,.12],[.46,-.1,.1],[.42,.3,.05],[.3,.5,0],[.16,.5,0],[.1,.38,0]],.022,34),0xffcf2e));
  return{back:.46,o:[P(rbox(1.52,.13,1.0,.06,4),INK,.1,.075,.02),P(rbox(1.42,.05,.9,.022),0xffb52e,.1,.145,.02),bottle(1,-.2,-.02),bottle(.66,.53,.1),scarf(.27,-.2,1.6,-.02),scarf(.185,.53,1.13,.1),F(rbox(.16,.42,.055,.025),red,-.02,1.4,.25,.35,.1,.15),F(rbox(.165,.05,.06,.02),CREAM,.0,1.28,.29,.35,.1,.15),F(rbox(.165,.03,.06,.012),CREAM,.012,1.2,.318,.35,.1,.15),F(tube([[.36,1.12,.16],[.2,1.02,.32],[.1,1.2,.3],[-.02,1.5,.22]],.045,20),red),
    k.hatch(.48,.45,.4,.27,sky),k.name(.98,.53,.84).translateX(-.14),k.slot(.53,.48,.44),straws,k.bulb(.53,.82,.4,.04,0x9fe0ff)],
   move(t,b){straws.rotation.z=Math.sin(t*1.1)*.02+Math.sin(t*20)*.06*b;straws.position.y=2+.06*Math.abs(Math.sin(t*12))*b}}},
 pocket(k){const c=0x4f9a52,dk=0x397a3e,wood=0xb87a42,R=y=>.5+.115*Math.sin(clamp((y-.12)/1.85,0,1)*Math.PI);
  const shell=(y0,y1,o,n=8)=>Array.from({length:n+1},(_,i)=>{const y=lerp(y0,y1,i/n);return[R(y)+o,y]}),stitch=(pts)=>pts.map(([x,y,z,rz=0,ry=0])=>F(cyl(.008,.008,.046,5),CREAM,x,y,z,0,ry,rz));
  const pocket=(a,y,w,h)=>{const g=new THREE.Group(),r=R(y)+.045;g.add(F(rbox(w,h,.1,.06,4),c,0,0,.02),F(rbox(w+.02,.085,.13,.035),dk,0,h/2-.02,.02),...stitch(Array.from({length:6},(_,i)=>[-w/2+.04,-h/2+.06+i*.042,.072])),...stitch(Array.from({length:6},(_,i)=>[w/2-.04,-h/2+.06+i*.042,.072])),...stitch(Array.from({length:5},(_,i)=>[(i-2)*.055,-h/2+.035,.071,HALF])),S(disc(.026,.02,14),BRASS,0,h/2-.02,.09));g.position.set(Math.sin(a)*r,y,Math.cos(a)*r);g.rotation.y=a;return g};
  const gun=(col2,s=1)=>{const g=K.group(P(rbox(.12,.24,.1,.04),INK,0,0,0),P(rbox(.13,.13,.34,.045),col2,0,.16,-.08),S(cyl(.035,.035,.1,14),CHROME,0,.17,.12,HALF),P(rbox(.03,.05,.06,.012),INK,0,.245,-.15));g.scale.setScalar(s);return g},
   put=(g,a,y,o=.07,rz=0,ry=0)=>{g.position.set(Math.sin(a)*(R(y)+o),y,Math.cos(a)*(R(y)+o));g.rotation.set(0,a+ry,rz);return g};
  const third=part(.0,1.42,R(1.42)+.08,gun(0xffb52e,1.05));third.rotation.y=HALF;
  return{o:[P(cyl(.54,.58,.12,36),INK,0,.06,0),F(lathe([[0,.12],...shell(.12,1.97,0,14),[.44,1.98],[.43,1.93],[0,1.93]],40),wood),...ring(20,a=>F(rbox(.012,.3,.02,.004,1),0x8a5528,Math.sin(a)*R(1.68),1.68,Math.cos(a)*R(1.68),0,a)),
    ...[1.5,1.86].flatMap(y=>[S(lathe([[R(y-.035)+.004,y-.035],[R(y)+.02,y-.03],[R(y)+.02,y+.03],[R(y+.035)+.004,y+.035]],44),0x9aa5b5)]),F(lathe([...shell(.13,1.12,.035,9),[R(1.12),1.16]],44),c),F(lathe(shell(1.08,1.16,.05,3),44),dk),...stitch(ring(34,a=>[Math.sin(a)*(R(1.1)+.056),1.12,Math.cos(a)*(R(1.1)+.056),HALF,a])),
    F(rbox(.62,.5,.09,.05,4),c,0,1.36,R(1.36)+.03),F(rbox(.64,.07,.11,.03),dk,0,1.585,R(1.58)+.045),...[-1,1].flatMap(s=>[F(tube([[s*.25,1.56,R(1.56)+.06],[s*.27,1.84,R(1.84)+.05],[s*.27,2.02,.36],[s*.24,2.04,0],[s*.24,2.0,-.4],[s*.22,1.6,-R(1.6)-.03],[s*.2,1.12,-R(1.12)-.05]],.045,44),dk),S(disc(.05,.035,18),BRASS,s*.25,1.57,R(1.56)+.1)]),
    F(rbox(.36,.24,.07,.05,4),dk,0,1.33,R(1.33)+.085),third,pocket(.98,.68,.38,.38),pocket(-.98,.68,.38,.38),put(gun(0x4db8ff),.98,.92,.08,.2,HALF),put(K.group(S(rbox(.06,.3,.03,.012),CHROME),S(torus(.07,.026,16),CHROME,0,.19,0)),-1.08,.94,.09,-.2),put(P(cyl(.055,.055,.2,16),0xe2432f),-.84,.93,.09,.15),
    k.hatch(.52,R(.52)+.0,.4,.27,dk),k.name(.92,R(.92)+.085,.8),k.slot(.33,1.36,R(1.36)-.03,.45),F(cyl(.44,.44,.04,32),0xa56a35,0,1.94,0),S(cyl(.05,.06,.18,16),BRASS,0,2.04,.1),S(cyl(.034,.034,.28,14),BRASS,0,2.13,.2,HALF),S(cyl(.03,.036,.1,14),BRASS,0,2.08,.33),S(cyl(.018,.018,.12,10),BRASS,0,2.17,.1),P(rbox(.2,.045,.05,.02),0xe2432f,0,2.23,.1),k.bulb(-.42,1.72,R(1.72)*.72,.04,0x9cff8f)],
   move(t,b){third.position.y=1.42+.2*Math.sin(Math.min(1,(1-b)*2)*Math.PI)*(b>0);third.rotation.z=Math.sin(t*18)*.12*b}}},
 splash(k){const c=0x2467c9,lt=0x6fc4ff,win=(x,y,z,r,ry)=>{const g=new THREE.Group();g.add(S(torus(r*1.12,r*.24,32),0xd99a34),S(disc(r*1.2,.05,32),BRASS,0,0,-.03),k.L(ball(r,24),0x3aa0e8,0,0,0,0,0,0,[1,1,.3]),...ring(8,a=>S(disc(r*.09,.05,8),CREAM,Math.cos(a)*r*1.12,Math.sin(a)*r*1.12,r*.22)));g.position.set(x,y,z);g.rotation.y=ry;return g};
  const bubbles=part(0,1.68,.585,[[-.09,-.09,.035],[.06,-.03,.045],[-.02,.05,.028],[.1,.08,.022],[-.1,.04,.02],[.01,-.12,.022]].map(([x,y,r])=>k.L(ball(r,12),0xd8f4ff,x,y,.0)));
  const wave=(r,y,h,n)=>{const g=lathe([[r-.03,0],[r+.03,.03],[r+.05,h*.6],[r+.02,h],[r-.05,h]],72),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getX(i),p.getZ(i));if(p.getY(i)>h*.4)p.setY(i,p.getY(i)+.045*Math.sin(a*n))}g.computeVertexNormals();return g};
  return{o:[P(cyl(.66,.7,.12,40),INK,0,.06,0),P(lathe([[0,.1],[.62,.1],[.64,.2],[.57,.5],[.5,.72],[0,.72]],44),c),P(wave(.6,0,.2,9),lt,0,.12,0),P(wave(.565,0,.18,8),0x3f8fe6,0,.33,0,0,.3),
    ...ring(10,(a,i)=>{const g=new THREE.TorusGeometry(.56,.135,16,8,TAU/10+.004);g.rotateX(HALF);return P(g,i%2?0xfaf6ea:0xe2432f,0,.95,0,0,a)}),...ring(5,a=>F(torus(.142,.014,16),0xe8c58a,Math.sin(a+.6)*.56,.95,Math.cos(a+.6)*.56,0,a+.6+HALF)),
    S(ball(.6,40),BRASS,0,1.58,0,0,0,0,[1,.98,1]),S(torus(.602,.022,44),0xc98a2b,0,1.58,0),S(torus(.585,.022,44),0xc98a2b,0,1.4,0,HALF),...ring(20,a=>S(ball(.018,8),CREAM,Math.sin(a)*.606,1.45,Math.cos(a)*.606)),S(cyl(.3,.36,.1,30),0xc98a2b,0,2.14,0),S(cyl(.13,.16,.12,20),BRASS,0,2.22,0),S(torus(.1,.032,22),CHROME,0,2.34,0,0,.5),
    P(tube([[-.28,2.12,-.1],[-.5,2.36,-.18],[-.72,2.1,-.22],[-.74,1.4,-.25],[-.7,.5,-.3]],.05,40),INK),...Array.from({length:7},(_,i)=>P(torus(.054,.014,14),0x4a505c,-.735,.62+i*.17,-.26,HALF)),win(0,1.68,.545,.23,0),win(.555,1.62,.03,.15,HALF),win(-.555,1.62,.03,.15,-HALF),bubbles,
    k.hatch(.45,.56,.42,.27,lt),k.name(1.2,.66,.88,-.08),k.slot(.44,.45,.46,.75)],
   move(t,b){bubbles.children.forEach(m=>m.position.y=((t*.09*(1+5*b))%.12)-.04);bubbles.scale.setScalar(1+.25*b)}}},
 eagle(k){const c=0x7d57cf,dk=0x5b3aa6,lt=0xb79bf0,eye=s=>part(s*.265,1.74,.665,P(disc(.085,.03,24),INK),k.L(ball(.022,10),0xffffff,-.03,.035,.015)),E=[eye(-1),eye(1)];
  const lid=part(0,1.74,0,...[-1,1].map(s=>P(new THREE.SphereGeometry(.262,28,10,0,TAU,0,HALF*.72),c,s*.265,.0,.45,.75)));
  return{o:[P(cyl(.6,.64,.12,36),INK,0,.06,0),F(cap(.13,1.0,16),0xa5703c,0,.2,.12,0,0,HALF),...[-1,1].map(s=>F(cyl(.105,.105,.02,16),0xe0b47c,s*.63,.2,.12,0,0,HALF)),P(lathe([[0,.16],[.36,.17],[.5,.32],[.565,.62],[.56,1.0],[.5,1.35],[.51,1.6],[.52,1.8],[.45,2.02],[.27,2.14],[0,2.18]],44),c),
    ...[-1,1].flatMap(s=>[P(lathe([[0,.42],[.03,.38],[.11,.16],[.19,0],[0,0]],20),dk,s*.32,2.0,.06,.15,0,-s*.42),P(lathe([[0,.3],[.02,.27],[.08,.1],[.11,0]],16),lt,s*.32,2.03,.115,.2,0,-s*.42),
     P(cyl(.29,.31,.34,36),dk,s*.265,1.74,.4,HALF),S(torus(.275,.045,36),BRASS,s*.265,1.74,.58),S(disc(.255,.03,32),0x9aa5b5,s*.265,1.74,.575),k.L(ball(.235,28),0x9dffd9,s*.265,1.74,.58,0,0,0,[1,1,.3]),...ring(8,a=>S(ball(.014,8),CREAM,s*.265+Math.cos(a)*.275,1.74+Math.sin(a)*.275,.62)),
     ...[0,1,2,3].map(i=>P(ball(.3,20),i%2?c:dk,s*(.56-.012*i),1.24-i*.21,-.02-.02*i,.12,0,s*(.1+.03*i),[.32-.02*i,.86-.08*i,1.02-.12*i])),...[-.09,0,.09].map(x=>P(cap(.038,.09,10),0xffa52e,s*.26+x,.33,.27,1.1))]),
    P(cone(.1,.24,20),0xffb52e,0,1.5,.62,Math.PI-.25,0,0,[1,1,.8]),P(ball(.4,28),0xe9ddff,0,.98,.27,0,0,0,[.98,1.35,.8]),...[1.3,1.22].flatMap((y,j)=>[-1,0,1].map(i=>P(ball(.075,14),lt,(i+(j?.5:0))*.15-(j?.075:0),y+.06,.545-Math.abs(i)*.03,0,0,0,[1,1,.35]))),
    k.hatch(.6,.545,.4,.27,lt),k.name(1.06,.625,.86),k.slot(.4,.62,.44,.75),lid,...E],
   move(t,b,on,at){const L=at||{x:Math.sin(t*.6)*.6,y:0};E.forEach((e,i)=>{e.position.x=(i?1:-1)*.265+L.x*.11;e.position.y=1.74+L.y*.09});const n=t%4.3<.14||b>.75?1:0;lid.rotation.x=0;lid.position.y=1.74+(n?-.0:.0);lid.scale.y=n?1:.001;lid.visible=!!n||on<.5;if(on<.5)lid.scale.y=.8}}}};

/** One finished machine, facing -Z as the game wants it. lit 0..1. Its userData.m moves and lights it. */
function machine(id,lit=1){const k=kitOf(id),b=BUILD[id](k),face=K.group(b.o.flat(9)),body=bake(face),g=new THREE.Group(),back=b.back||.64;
 for(const m of body.children){const p=m.geometry?.attributes,c=p?.color;if(!c||m.material===k.lamp)continue;for(let i=0;i<c.count;i++){const s=lerp(.6,1,smooth(clamp(p.position.getY(i)/.7,0,1)));c.setXYZ(i,c.getX(i)*s,c.getY(i)*s,c.getZ(i)*s)}}   // darker towards the floor: it stands, it doesn't hover
 const f=new THREE.PlaneGeometry(3.4,2.9).rotateX(-HALF).translate(0,.025,.85),w=new THREE.PlaneGeometry(3.6,3.9).translate(0,1.5,-back),light=new THREE.Group();light.add(new THREE.Mesh(f,k.halo),new THREE.Mesh(w,k.halo));light.children.forEach(m=>{m.renderOrder=2;m.userData.light=1});
 body.rotation.y=light.rotation.y=Math.PI;g.add(body,light);g.name='drink '+id;const hue=new THREE.Color(k.d.color);
 const m={id,g,body,light,k,back,on:-1,move:b.move,light1(v){if(Math.abs(v-m.on)<.004)return;m.on=v;k.lamp.color.setScalar(lerp(.1,1.9,v));k.sign.color.setScalar(lerp(.16,1.05,v));k.halo.color.copy(hue).multiplyScalar(v*.42);light.visible=v>.02}};
 g.userData.m=m;m.light1(lit);m.move(1,0,lit);return m}
/** For viewers and the book: one machine by id, or 'all', 'dark' (all without power) or 'can'. */
export function model(k,arg='tank'){if(arg==='can')return can('tank');if(D[arg])return turn(machine(arg).g);const g=new THREE.Group();DRINKS.forEach((d,i)=>{const m=machine(d.id,arg==='dark'?0:1).g;m.position.set((i%4-1.5)*1.95,i<4?2.9:0,0);g.add(turn(m))});return g}
const turn=g=>{g.rotation.y=Math.PI;return g};
/** The same for the photo page: waits for the lettering. */
export async function show(k,arg){await fonts;const g=model(k,arg);await 0;return g}

// ---------------------------------------------------------------- the can
const cans=new Map();
function can(id){let c=cans.get(id);if(!c){const d=D[id];c=bake(K.group(P(lathe([[0,-.082],[.05,-.082],[.062,-.07],[.062,.066],[.05,.082]],28),d.color),P(lathe([[.0635,-.035],[.0635,.03]],28),CREAM),P(ball(.03,14),d.color,0,-.003,.056,0,0,0,[1,1,.35]),S(torus(.052,.009,28),CHROME,0,-.08,0,HALF),S(torus(.05,.009,28),CHROME,0,.082,0,HALF),S(cyl(.05,.05,.006,24),0xb9c2cf,0,.08,0),S(torus(.016,.005,14),CHROME,0,.088,.014,HALF-.2),P(cyl(.013,.013,.004,12),INK,0,.0835,-.024)));cans.set(id,c)}
 const g=c.clone(true);g.traverse(o=>{o.frustumCulled=false});return g}

// ---------------------------------------------------------------- what a drink does
export const has=(a,id)=>!!a?.drinks?.includes(id);
/** Runs whenever the numbers of a gun are worked out (also for guns in the bag). */
function mod(s,def,a){const d=a?.drinks;if(!d?.length)return;for(const id of d)switch(id){
 case'tank':s.maxHp+=100;break;
 case'slick':s.reload=Math.max(.15,s.reload*.5);s.swap=2;break;
 case'double':if(s.melee){s.meleeCd=Math.max(.14,s.meleeCd/1.33);s.interval=s.meleeCd}else if(def?.auto||def?.proj?.kind==='chain'||def?.proj?.kind==='flame')s.interval=Math.max(.03,s.interval/1.33);else if(s.burst>1)s.burst++;else if(def){s.pellets=Math.min(24,s.pellets+1);s.spread=Math.max(s.spread,.5)}break;
 case'zoom':s.moveSpeed=Math.min(2.4,s.moveSpeed*1.17);s.slideBoost=Math.min(2.5,s.slideBoost*1.3);break;
 case'eagle':s.head*=1.5;s.aimHelp=.6;s.spread*=.7;break}}                    // aimHelp: extra pull of the gamepad's aim help, read by input.js
const join=a=>{a.drinks||=[];if(!a.mods)a.mods=[];if(!a.mods.includes(mod))a.mods.push(mod)};
/** How many drinks somebody may hold: four, and one more for every pocket they bought. */
export const holds=a=>RULES.DRINKS+(a?.pockets||0);
/** The drink works from now on (also as a present, without paying). */
export function give(a,id){if(!D[id]||has(a,id))return false;join(a);a.drinks.push(id);
 if(id==='pocket'){a.carry=RULES.GUNS+1;if(a.kept&&a.slots.length<a.carry&&!a.slots.includes(a.kept))a.slots.push(a.kept);a.kept=null}
 refreshStats(a);if(id==='tank')a.hp=a.maxHp;bus.emit('z:drink',{a,id});return true}
export function lose(a,id){const i=a.drinks?.indexOf(id)??-1;if(i<0)return;a.drinks.splice(i,1);
 if(id==='buddy'&&alone()&&(ups.get(a)||0)<ALONE_UPS)a.selfUp=true;
 if(id==='pocket'){a.carry=RULES.GUNS;if(a.slots?.length>a.carry){const held=a.weapon?.def?.id;let n=a.slots.length-1;if(a.slots[n]===held)n--;a.kept=a.slots.splice(n,1)[0]}}   // the third gun waits in the pocket until the next Deep Pockets
 refreshStats(a);bus.emit('z:lose',{a,id})}
export function loseAll(a){for(const id of(a?.drinks||[]).slice())lose(a,id)}
const ups=new Map(),alone=()=>team().length<2;
/** How fast somebody helps a friend up: 2 with Buddy Brew, else 1. */
export const helpSpeed=a=>has(a,'buddy')?2:1;
/** Down and alone: does Buddy Brew lift them? Counts one of three. Works before and after the drink wore off. */
export function pickup(a){const n=ups.get(a)||0;if(!alone()||n>=ALONE_UPS||!(has(a,'buddy')||a.selfUp))return false;a.selfUp=false;ups.set(a,n+1);return true}
export const costOf=id=>id==='buddy'&&alone()?ALONE:D[id].cost;

// ---------------------------------------------------------------- the machines in the building
let scene=null;const made=[],sips=[],spare=new Map(),eye=V(),t1=V(),t2=V(),q1=new THREE.Quaternion(),e1=new THREE.Euler();
const sipping=a=>sips.some(s=>s.a===a&&s.t<DONE);
export function init(sc){scene=sc;
 bus.on('z:down',e=>{if(!Z.on)return;for(const s of sips)if(s.a===e.a&&!s.did){s.did=true;s.t=Math.max(s.t,DONE);Z.parts?.tickets?.give?.(s.a,s.paid,'refund',s.a.pos)}loseAll(e.a)});   // knocked over before the first gulp: tickets back
 bus.on('z:out',e=>{if(Z.on)loseAll(e.a)});
 bus.on('land',e=>{if(Z.on&&e.speed>7.6&&has(e.a,'splash'))flop(e.a,clamp(e.speed/15,.5,1))});
 bus.on('slide',e=>{if(Z.on&&e.on&&has(e.a,'splash'))flop(e.a,.45)});
 bus.on('explode',e=>{const a=e.a;if(!Z.on||e.wave||!a?.alive||!has(a,'splash'))return;const k=a.flop||={t:-9};k.vx=a.vel.x;k.vz=a.vel.z;k.keep=true});          // your own blast is about to throw you: remember how fast you ran
 beforeView(s=>{if(!Z.on)return;for(const p of sips)pose(p,s);for(const g of ghosts)if(g)g.o.visible=g.seat===s&&g.n>0})}
function flop(a,k){const f=a.flop||={t:-9};if(G.time-f.t<.9&&G.time>=f.t)return;f.t=G.time;const r=2.2+1.9*k,p=t1.set(a.pos.x,a.pos.y+.35,a.pos.z).clone();
 explode(p,r,RULES.HP(Math.max(1,Z.round))*(.35+.6*k),{a,def:null,color:0x4aa8ff,wave:true,mult:.6+k});
 burst({pos:p,kind:'ring',n:1,size:.5,size2:r*2,life:.35,colors:[0xbfe6ff],dir:V(0,1,0),glow:1.4});burst({pos:p,kind:'drop',n:Math.round(10+14*k),speed:5+4*k,size:.07,life:.7,colors:[0x6fc4ff,0x2f86e8,0xeaf7ff],dir:V(0,1,0),spread:.6,gravity:14,jitter:.5});
 playFn(v=>v.thump(.7*k+.25,115,.22).noise({type:'lowpass',f:2600,f2:300,t:.34,g:.4}).tone({f:240,f2:80,t:.16,g:.25}),{pos:p,vol:.9})}
export function start(){clear();ups.clear();for(const a of team()){a.drinks=[];a.pockets=0;a.kept=null;a.selfUp=false;join(a)}
 for(const p of Z.plan?.drinks||[]){if(!D[p.id])continue;const k=made.some(m=>m.id===p.id)?null:spare.get(p.id),m=k||machine(p.id,0);if(!k&&!spare.has(p.id))spare.set(p.id,m);
  m.g.position.set(p.x,p.y||0,p.z);m.g.rotation.y=p.ry||0;m.g.updateMatrixWorld(true);scene?.add(m.g);m.at=p;m.buy=0;m.power=0;m.ph=rand(9);m.look={x:0,y:0};
  m.mouth=V(0,.5,-.62).applyMatrix4(m.g.matrixWorld);const w=m.id==='buddy'?1.5:1.25;
  try{m.gate=G.world?.gate?.(p.x,p.y||0,p.z,w,2.2,1.1,p.ry||0);G.nav?.shut?.('drink-'+p.id,{x:p.x,y:p.y||0,z:p.z,w,h:2.2,d:1.1,ry:p.ry||0})}catch(e){console.error('drinks wall',e)}
  m.use=addUse({id:'drink-'+p.id,kind:'drink',drink:p.id,pos:V(0,1,-.75).applyMatrix4(m.g.matrixWorld),ry:p.ry||0,r:1.9,hold:.25,label:a=>label(m,a),act:a=>buy(m,a)});made.push(m)}}
function label(m,a){const d=D[m.id],solo=m.id==='buddy'&&alone(),icon=ICONS[m.id],cost=costOf(m.id);if(sipping(a))return null;
 if(has(a,m.id))return{text:`You have ${d.name}`,icon,ok:false,why:'have'};
 if(m.id!=='buddy'&&!Z.power)return{text:`${d.name} needs power`,icon,ok:false,why:'power'};
 if(solo&&(ups.get(a)||0)>=ALONE_UPS)return{text:`${d.name} is sold out`,icon,ok:false,why:'have'};
 const n=a.drinks?.length||0;if(n>=holds(a)){const p=POCKETS[a.pockets||0];if(p&&Z.round>=LATE)return{text:`${n===4?'Fifth':'Sixth'} pocket for drinks`,cost:p,icon,pocket:true};return{text:`${['Four','Five','Six'][n-4]||n} drinks are enough`,icon,ok:false,why:'full'}}
 return{text:`${d.name}: ${solo?d.alone:d.short}`,cost,icon}}
function buy(m,a){const l=label(m,a);if(!l||l.ok===false||a.down||!a.alive)return false;
 if(l.pocket){a.pockets=(a.pockets||0)+1;m.buy=1;playFn(v=>{for(let i=0;i<4;i++)v.tone({type:'triangle',f:620+i*170,f2:640+i*170,t:.09,g:.2,delay:i*.07})},{pos:m.mouth});burst({pos:m.mouth,kind:'puff',n:8,size:.2,speed:1.6,life:.6,colors:[D[m.id].color,0xffffff]});bus.emit('z:buy',{a,what:'pocket',id:'pocket'+a.pockets,cost:l.cost});return true}
 m.buy=1;sips.push({a,id:m.id,t:0,m,from:m.mouth.clone(),can:null,did:false,paid:l.cost,gulp:0,spin:rand(6),v:V()});
 playFn(v=>{v.thump(.6,120,.12).sample('wood',{g:.5,rate:.8});for(let i=0;i<4;i++)v.tone({type:'triangle',f:900-i*90,f2:500,t:.05,g:.16-.025*i,delay:.07+i*.06}).noise({f:3200,t:.03,g:.12,delay:.07+i*.06})},{pos:m.mouth});
 burst({pos:m.mouth,kind:'puff',n:4,size:.18,speed:1.2,life:.5});bus.emit('z:buy',{a,what:'drink',id:m.id,cost:l.cost});return true}
// ---- the sip. t 0: out of the hatch · SIP: at your mouth · GULP: it works · DONE - .25: burp, the empty can flies off
const lift=t=>smooth(clamp((t-.2)/.18,0,1))*(1-smooth(clamp((t-(DONE-.28))/.28,0,1)));
function stepSip(s,dt){const a=s.a,d=D[s.id],t0=s.t,seat=seatOf(a);s.t+=dt;const past=x=>t0<x&&s.t>=x,snd=(f,vol=1)=>playFn(f,seat?{seat,vol}:{pos:a.pos,vol:vol*.7});
 if(!s.can){s.can=can(s.id);scene?.add(s.can);}
 const k=a.alive&&!a.down?lift(s.t):0;
 if(seat){const r=seat.rig,g=seat.vm;if(r?.fp){r.fp.x=.2*smooth(clamp((s.t-.34)/.3,0,1))*k;r.fp.v=0}if(g?.dy){g.dy.x=-.36*k;g.dy.v=0}}
 if(!a.alive||a.down){if(s.t<DONE)s.t=DONE;return}
 if(past(SIP))snd(v=>v.noise({type:'highpass',f:5200,f2:2600,t:.16,g:.3}).tone({f:1900,f2:1200,t:.03,g:.2}),.8);
 for(let i=0;i<3;i++)if(past(.46+i*.14))snd(v=>v.tone({f:190-i*22,f2:330-i*30,t:.07,g:.5}).tone({f:120,f2:70,t:.09,g:.4,delay:.05}).noise({f:700,f2:300,t:.05,g:.14}),.9);
 if(!s.did&&s.t>=GULP){s.did=true;give(a,s.id)}
 if(past(DONE-.24)){const i=DRINKS.indexOf(d),f=[92,150,128,175,108,84,72,140][i];snd(v=>v.tone({type:'sawtooth',f,f2:f*.72,t:.34,g:.42,fm:{f:27+i*2,d:f*.3},lp:900,drive:.35}).noise({f:420,f2:240,t:.3,g:.16}),.85);   // everybody burps in their own key
  const e=eye.set(a.pos.x,a.pos.y+a.eye-.12,a.pos.z),fw=t2.set(-Math.sin(a.yaw)*Math.cos(a.pitch),Math.sin(a.pitch)+.15,-Math.cos(a.yaw)*Math.cos(a.pitch));e.addScaledVector(fw,.55);
  burst({pos:e,kind:'puff',n:4,size:.09,size2:.3,speed:1.6,dir:fw.clone(),spread:.2,life:.6,colors:[d.color,0xffffff],opacity:.5});burst({pos:e,kind:'glow',n:7,size:.045,speed:1.8,dir:fw.clone(),spread:.35,life:.8,gravity:-1.2,colors:[d.color,0xffffff],glow:1.2});
  s.v.set(Math.cos(a.yaw)*2.6+a.vel.x,2.4,-Math.sin(a.yaw)*2.6+a.vel.z);s.from.copy(eye).addScaledVector(fw,-.2);s.from.y-=.2;s.off=0}
 if(s.off>=0){s.off+=dt;s.v.y-=15*dt;s.from.addScaledVector(s.v,dt);const y=G.world?.ground?.(s.from.x,s.from.y+.5,s.from.z);if(y!=null&&s.from.y<y+.07&&s.v.y<0){s.from.y=y+.07;if(s.v.y<-2)playFn(v=>v.tone({type:'triangle',f:1500,f2:1100,t:.06,g:.2}).noise({f:4000,t:.03,g:.1}),{pos:s.from});s.v.y*=-.42;s.v.x*=.6;s.v.z*=.6}}}
/** Where the can is, for one pair of eyes: in front of your own mouth, or in the air before somebody else's face. */
function pose(s,seat){const c=s.can,a=s.a;if(!c)return;if(s.off>=0){c.visible=true;c.scale.setScalar(1);c.position.copy(s.from);c.rotation.set(s.spin+s.off*13,.4,HALF+s.off*4);c.updateMatrixWorld();return}
 const own=seat?.actor===a&&!seat.rig?.third,u=clamp(s.t/SIP,0,1),tip=smooth(clamp((s.t-.36)/.2,0,1)),gl=tip*.012*Math.sin(s.t*45);c.visible=s.t<DONE;
 if(own){const m=seat.camera,x=lerp(.13,.035,tip),y=lerp(-.2,-.135,tip)+gl,z=lerp(-.42,-.3,tip);t1.set(x,y,z).applyQuaternion(m.quaternion).add(m.position);e1.set(lerp(.25,1.75,tip),lerp(.5,.1,tip),lerp(-.2,.08,tip));q1.setFromEuler(e1).premultiply(m.quaternion);c.scale.setScalar(.8)}
 else{const h=a.pos.y+a.eye-.14,f=lerp(.5,.36,tip)*(a.scale||1);t1.set(a.pos.x-Math.sin(a.yaw)*f,h+gl,a.pos.z-Math.cos(a.yaw)*f);e1.set(lerp(0,1.9,tip),a.yaw,0,'YXZ');q1.setFromEuler(e1);c.scale.setScalar(1.15)}
 if(u<1){const b=smooth(u);t2.copy(s.from);t2.y+=Math.sin(u*Math.PI)*.35-.1*(1-u);t1.lerpVectors(t2,t1,b);e1.set(u*9,s.m.at.ry||0,HALF*(1-b));q1.slerp(new THREE.Quaternion().setFromEuler(e1),1-b)}
 c.position.copy(t1);c.quaternion.copy(q1);c.updateMatrixWorld()}
/** Before anybody moves: no shooting while you drink, faster hands, no braking by your own blasts. */
export function pre(dt){for(const s of sips)if(s.t<DONE-.1){const i=s.a.intent,w=s.a.weapon;if(i){i.fire=i.fireHeld=i.ads=i.reload=i.melee=false}if(w){w.reload=-1;w.equip=Math.min(w.equip??1,.4)}}
 for(const a of team()){if(!a.drinks)join(a);if(!a.drinks.length)continue;
  const f=a.flop;if(f?.keep){f.keep=false;const n=Math.hypot(f.vx,f.vz),v=a.vel;if(n>1&&(v.x*f.vx+v.z*f.vz)/n<n){v.x=f.vx;v.z=f.vz}}}}
export function step(dt){for(let i=sips.length-1;i>=0;i--){const s=sips[i];stepSip(s,dt);if(s.t>DONE+1.1||s.t>=DONE&&!(s.off>=0)){s.can?.removeFromParent();sips.splice(i,1)}}
 for(const m of made){const want=m.id==='buddy'||Z.power?1:0;m.power=clamp(m.power+(want?dt/1.1:-dt*3),0,1);const p=m.power,t=G.time+m.ph;m.buy=Math.max(0,m.buy-dt/1.1);
  const flick=p<1?(p>.05&&Math.sin(t*37)*Math.sin(t*23)>.2-p*.9?.4+p*.6:0):.94+.04*Math.sin(t*3)+(m.buy>0?.25*Math.sin(t*40)*m.buy:0);m.light1(flick);                       // the tubes stutter before they catch
  let at=null;if(m.id==='eagle'){let b=81,n=null;for(const a of team()){const d=a.pos.distanceToSquared(m.g.position);if(d<b&&a.alive){b=d;n=a}}if(n&&p>.5){t1.copy(n.pos).setY(n.pos.y+1.3);m.body.worldToLocal(t1);const d=Math.max(.5,t1.length());m.look.x+=(clamp(t1.x/d*1.3,-1,1)-m.look.x)*Math.min(1,dt*7);m.look.y+=(clamp((t1.y-1.74)/d*1.3,-1,.6)-m.look.y)*Math.min(1,dt*7);at=m.look}}
  if(p>0||m.buy>0)m.move(t,m.buy,p,at);const b=m.buy,j=b*b;m.body.scale.set(1-.05*Math.sin(b*26)*j,1+.07*Math.sin(b*26)*j,1-.05*Math.sin(b*26)*j);m.body.rotation.z=.035*Math.sin(b*34)*j}
 stepGhosts(dt)}
export function clear(){for(const m of made){m.g.removeFromParent();m.gate?.set?.(false);G.nav?.open?.('drink-'+m.id);if(m.use)dropUse(m.use)}made.length=0;for(const s of sips)s.can?.removeFromParent();sips.length=0;for(const g of ghosts)if(g)g.o.visible=false;for(const a of G.actors){if(a.drinks?.length&&a.stats){a.drinks=[];refreshStats(a)}a.drinks=null}}

// ---------------------------------------------------------------- Eagle Eyes: zombies near you that a wall hides, as a soft mint shape, only in the view of whoever drank it
const ghosts=[],MAXG=40,FAR=15,dummy=new THREE.Object3D();let shape=null,ink=null;
function ghost(seat){let g=ghosts[seat.i];if(g){g.seat=seat;return g}
 shape||=(()=>{const b=bake(K.group([[cap(.27,.62,10),0,.72,0,0],[ball(.27,14),0,1.38,0,0],[cap(.085,.42,8),-.24,1.02,-.3,HALF],[cap(.085,.42,8),.24,1.02,-.3,HALF]].map(([q,x,y,z,r])=>mesh(q,K.matte(0xffffff),x,y,z,r))));return b.children[0].geometry})();
 ink||=new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'varying vec3 vN,vE;varying float vF;void main(){vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);vN=normalize(normalMatrix*mat3(instanceMatrix)*normal);vE=normalize(-p.xyz);vF=instanceColor.r;gl_Position=projectionMatrix*p;}',
  fragmentShader:'varying vec3 vN,vE;varying float vF;void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vE))),1.6);gl_FragColor=vec4(vec3(.35,1.,.78)*(f*.85+.1)*vF,1.);}'});
 const o=new THREE.InstancedMesh(shape,ink,MAXG);o.setColorAt(0,col.set(0));o.frustumCulled=false;o.renderOrder=30;o.visible=false;o.castShadow=o.receiveShadow=false;scene?.add(o);return ghosts[seat.i]={o,seat,n:0,see:new Map()}}
function stepGhosts(dt){for(const s of G.seats){const a=s.actor;if(!has(a,'eagle')){if(ghosts[s.i])ghosts[s.i].n=0;continue}
  const g=ghost(s);if(g.o.parent!==scene)scene?.add(g.o);let n=0;eye.set(a.pos.x,a.pos.y+a.eye,a.pos.z);
  for(const v of Z.horde){if(!v.alive||n>=MAXG)continue;const d=v.pos.distanceTo(a.pos);if(d>FAR){g.see.delete(v);continue}let q=g.see.get(v);if(!q)g.see.set(v,q={t:rand(.2),hid:false,f:0});
   q.t-=dt;if(q.t<=0){q.t=.2;q.hid=!(G.world?.los?.(eye,t1.set(v.pos.x,v.pos.y+v.height*.62,v.pos.z))??true)}q.f=clamp(q.f+(q.hid?dt*4:-dt*6),0,1);if(q.f<=0)continue;
   dummy.position.copy(v.pos);dummy.rotation.set(0,v.yaw||0,0);dummy.scale.setScalar((v.height||1.65)/1.65);dummy.updateMatrix();g.o.setMatrixAt(n,dummy.matrix);g.o.setColorAt(n,col.setScalar(q.f*smooth(clamp((FAR-d)/4,0,1))));n++}
  if(g.see.size>60)for(const v of g.see.keys())if(!v.alive)g.see.delete(v);
  g.n=n;g.o.count=n;if(n){g.o.instanceMatrix.needsUpdate=true;g.o.instanceColor.needsUpdate=true}}}
