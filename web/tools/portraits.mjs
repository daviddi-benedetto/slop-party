// A unique plush portrait for every agent: node tools/portraits.mjs out/dir [id,id…]  writes <id>.jpg (128 px) and <id>.png (96 px).
// The page side (animals, hats, props, light) and the list of people are in this one file; `--pack dir` builds the atlas.
if(typeof window==='undefined'){
 const {createRequire}=await import('module'),fs=await import('fs'),path=await import('path'),{chromium}=createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
 const root=path.resolve(import.meta.dirname,'..'),A=process.argv.slice(2),pack=A[0]==='--pack'&&A.shift(),dir=A[0],b=await chromium.launch({args:['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const page=async()=>{const p=await b.newPage({viewport:{width:400,height:400}});p.on('pageerror',e=>console.log('PAGEERROR',e.stack));p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,400)));
  await p.route('**/portraits.html',r=>r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./vendor/three.module.js"}}</script><body></body>'}));
  await p.goto('http://127.0.0.1:8123/portraits.html');await p.evaluate(async()=>{self.P=await import('./tools/portraits.mjs')});return p};
 try{if(pack){const ids=Object.keys(JSON.parse(fs.readFileSync(root+'/.swarm/people.json'))).filter(i=>fs.existsSync(`${dir}/${i}.png`)),p=await page(),o=root+'/js/ui/squeaker';fs.mkdirSync(o,{recursive:true});
   const r=await p.evaluate(([l,c])=>P.atlas(l,c),[ids.map(i=>fs.readFileSync(`${dir}/${i}.png`).toString('base64')),11]);fs.writeFileSync(o+'/faces.jpg',Buffer.from(r,'base64'));
   fs.writeFileSync(o+'/faces.json',JSON.stringify({cell:96,cols:11,rows:Math.ceil(ids.length/11),...Object.fromEntries(ids.map((id,i)=>[id,[i%11,i/11|0]]))}));console.log(ids.length,'faces packed')}
  else{fs.mkdirSync(dir,{recursive:true});const first=await page(),all=await first.evaluate(()=>Object.keys(P.PEOPLE)),Q=A[1]?A[1].split(','):all,ps=[first,await page(),await page()].slice(0,Math.min(3,Q.length));
   await Promise.all(ps.map(async p=>{for(let id;id=Q.shift();){const r=await p.evaluate(i=>P.portrait(i),id).catch(e=>(console.log(id,String(e).slice(0,500)),null));if(!r)continue;fs.writeFileSync(`${dir}/${id}.jpg`,Buffer.from(r.jpg,'base64'));fs.writeFileSync(`${dir}/${id}.png`,Buffer.from(r.png,'base64'))}}))}}
 finally{await b.close()}
}
const web=typeof window!=='undefined',THREE=web&&await import('three'),k=web&&await import('../js/kit.js'),pl=web&&await import('../js/characters/plush.js');
const {sin,cos,PI,sqrt,min,max,abs}=Math,T2=2*PI;
const{C,mat,plastic:PL,matte:MT,metal:ME,glow:GL,glass:GS,mesh:M,rbox,cyl,cylZ,ball,cap,torus,cone,lathe,extrude,tube,star,group:Gr}=k||{},{fur,blob,eyes,buildPlush}=pl||{};
const seq=(n,f)=>[...Array(n)].map((_,i)=>f(i,i/n*T2)),INK=0x1c1816,CR=0xfff1d6,ink=()=>mat(INK,{rough:.5}),at=(g,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1)=>{g.position.set(x,y,z);g.rotation.set(rx,ry,rz);g.scale.setScalar(s);return g};
const dome=(r,h,a=PI/2)=>new THREE.SphereGeometry(r,32,16,0,T2,0,a).scale(1,h/r,1),dk=(c,f=.6)=>new THREE.Color(c).multiplyScalar(f).getHex(),lt=(c,f=.4)=>new THREE.Color(c).lerp(new THREE.Color(0xffffff),f).getHex();
const disc=(r,h,b=.012,n=40)=>lathe([[0,-h/2],[r-b,-h/2],[r,-h/2+b],[r,h/2-b],[r-b,h/2],[0,h/2]],n);

// ---- hats: origin where the brim meets the head, radius about .29 ------------------------------------------------------------------------------------
const HAT={
 hard:(c,lamp)=>Gr(M(dome(.32,.27),PL(c)),M(disc(.37,.03),PL(c),0,0,-.03),...[-.1,0,.1].map(x=>M(new THREE.TorusGeometry(.3,.028,8,24,PI),PL(c),x,-.02+(x?-.015:.01),0,0,PI/2,0,[1,.92,1])),lamp&&Gr(M(cylZ(.085,.07,.08),ME(C.steel),0,.13,-.31),M(ball(.07),GL(0xfff0b0,2),0,.13,-.34,0,0,0,[1,1,.5]))),
 chef:()=>Gr(M(cyl(.26,.25,.2),MT(0xffffff),0,.08),...seq(7,(i,a)=>M(ball(.15),MT(0xffffff),sin(a)*.19,.27,cos(a)*.19)),M(ball(.2),MT(0xffffff),0,.36),...seq(12,(i,a)=>M(cap(.012,.13),MT(0xdfe3ea),sin(a)*.258,.08,cos(a)*.258))),
 beret:c=>at(Gr(M(ball(1),fur(c),.06,.09,.02,0,0,0,[.39,.13,.36]),M(torus(.26,.03),MT(dk(c)),0,.02,0,PI/2),M(cap(.02,.05),MT(dk(c)),.07,.23)),0,0,0,0,0,-.2),
 crown:(c=C.gold,j=C.red)=>Gr(M(cyl(.27,.25,.13,32),ME(c),0,.05),M(dome(.235,.14),MT(j),0,.08),...seq(7,(i,a)=>[M(cone(.115,.2,20),ME(c),sin(a)*.235,.17,cos(a)*.235,cos(a)*.12,0,-sin(a)*.12),M(ball(.05),PL(i%2?j:0x4db8ff),sin(a)*.25,.27,cos(a)*.25),M(ball(.032),PL(i%2?0x4db8ff:j),sin(a)*.265,.05,cos(a)*.265)]).flat()),
 party:(c,d)=>at(Gr(M(cone(.2,.46,28),PL(c),0,.21),...[.06,.2,.32].map(y=>M(torus(.2*(1-(y+.02)/.46)+.006,.018),PL(d),0,y,0,PI/2)),M(ball(.075,16),fur(d),0,.45),...seq(10,(i,a)=>M(ball(.035,10),fur(d),sin(a)*.2,-.01,cos(a)*.2))),0,.09,0,0,0,-.16),
 wizard:(c,d=C.gold)=>Gr(M(disc(.47,.035),MT(c),0,0,0),M(cyl(.14,.265,.3),MT(c),0,.14),M(cyl(.05,.142,.22),MT(c),-.03,.37,0,0,0,.28),M(cone(.052,.16),MT(c),-.115,.5,0,0,0,.8),M(torus(.258,.035),PL(d),0,.04,0,PI/2),M(extrude(star(.075,.035),.02,.008),GL(d,.7),.03,.17,-.225,.42),M(extrude(star(.05,.023),.02,.008),GL(d,.7),-.13,.24,-.12,.4,.8)),
 cowboy:(c,d=0x4a2616)=>{const b=new THREE.CylinderGeometry(.5,.5,.035,48,1),p=b.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setY(i,p.getY(i)+x*x*.75);p.setZ(i,p.getZ(i)*.82)}b.computeVertexNormals();return Gr(M(b,MT(c),0,-.01),M(cyl(.2,.265,.27),MT(c),0,.13),M(ball(1),MT(c),-.075,.27,0,0,0,0,[.135,.07,.2]),M(ball(1),MT(c),.075,.27,0,0,0,0,[.135,.07,.2]),M(torus(.258,.028),PL(d),0,.045,0,PI/2),M(extrude(star(.06,.028),.02,.006),ME(C.gold),0,.06,-.29))},
 wool:(c,d)=>Gr(M(dome(.315,.3),fur(c)),M(torus(.29,.065),fur(d),0,.02,0,PI/2),M(ball(.11,18),fur(d),0,.36)),
 top:(c=0x26262e,d=C.red)=>Gr(M(disc(.41,.035),PL(c)),M(cyl(.27,.24,.4),PL(c),0,.2),M(cyl(.252,.246,.09),PL(d),0,.06),M(disc(.27,.02),PL(c),0,.4)),
 captain:(c=0xffffff,d=0x223a6b)=>Gr(M(ball(1),MT(c),0,.17,.02,-.08,0,0,[.36,.1,.35]),M(cyl(.285,.265,.13),MT(d),0,.07),M(new THREE.CylinderGeometry(.31,.31,.025,32,1,false,PI/2,PI),PL(0x15151a),0,.02,-.1,-.25,PI/1,0,[1,1,1]),M(extrude(star(.06,.028),.02,.008),ME(C.gold),0,.09,-.29),M(torus(.275,.015),ME(C.gold),0,.03,0,PI/2)),
 mail:(c=C.blue,d=CR)=>Gr(M(ball(1),MT(c),0,.17,.02,-.08,0,0,[.36,.1,.35]),M(cyl(.285,.265,.13),MT(dk(c,.7)),0,.07),M(disc(.24,.025),PL(0x15151a),0,.0,-.2,-.2),M(rbox(.17,.11,.03,.01),PL(d),0,.1,-.29),M(tube([[-.075,.145,-.312],[0,.09,-.316],[.075,.145,-.312]],.009),PL(C.red))),
 cap:(c,d=c,back)=>at(Gr(M(dome(.32,.28),MT(c)),M(ball(1),PL(d),0,.02,-.36,.12,0,0,[.22,.025,.2]),M(ball(.03),PL(d),0,.28),M(ball(1),PL(d),0,.13,-.285,-.42,0,0,[.09,.075,.02])),0,0,0,0,back?PI:.25),
 race:(c,d=0xffffff)=>Gr(at(Gr(M(new THREE.SphereGeometry(.435,36,20,0,T2,0,1.25),PL(c)),...[-1,1].map(s=>M(new THREE.TorusGeometry(.434,.024,8,24,2.1).rotateZ(.36),PL(d),s*.05,0,0,0,PI/2,0)),M(torus(.41,.03),PL(0x222228),0,.14,0,PI/2),M(new THREE.SphereGeometry(.455,28,8,1.5*PI-.8,1.6,.72,.42),mat(0x232b3a,{rough:.08,clear:1}))),0,-.23,.02,.24)),
 knight:(c=0xb4bdca,d=C.red)=>Gr(at(Gr(M(new THREE.SphereGeometry(.44,36,20,0,T2,0,1.3),ME(c)),M(torus(.424,.032),ME(C.gold),0,.12,0,PI/2),M(new THREE.TorusGeometry(.44,.026,8,24,PI),ME(C.gold),0,0,0,0,PI/2)),0,-.22,.02,.22),...seq(7,i=>M(ball(.09-abs(i-2)*.009,14),fur(d),0,.27-.012*(i-2)**2,-.18+i*.085))),
 viking:(c=C.steel)=>Gr(M(dome(.33,.31),ME(c)),M(torus(.32,.04),ME(C.gold),0,.01,0,PI/2),M(new THREE.TorusGeometry(.325,.03,8,24,PI),ME(C.gold),0,0,0,0,PI/2,0,[1,.97,1]),...[-1,1].flatMap(s=>seq(9,i=>{const t=i/8;return M(ball(.085*(1-t*.8),14),PL(lt(0xf0dcae,t*.3)),s*(.32+.2*sin(t*1.7)),.1+.34*t*t+.02,0)}))),
 straw:(c=0xf1cf78,d=C.red)=>Gr(M(disc(.5,.035),MT(c)),M(dome(.28,.24),MT(c)),M(cyl(.285,.287,.07),PL(d),0,.045),...[.34,.42].map(r=>M(torus(r,.012,40),MT(dk(c,.8)),0,.018,0,PI/2))),
 grad:(c=0x23232c,d=C.gold)=>Gr(M(cyl(.27,.27,.15),MT(c),0,.05),at(Gr(M(rbox(.62,.035,.62,.015),MT(c)),M(ball(.03),PL(d),0,.03),M(tube([[0,.03,0],[-.2,.04,-.2],[-.31,.0,-.28],[-.32,-.16,-.29]],.013),PL(d)),M(cone(.045,.14),PL(d),-.32,-.22,-.29)),0,.14,0,-.1,.6)),
 wig:(c=0xf2efe8)=>Gr(M(dome(.36,.2,1.7),MT(c),0,-.02,.05),...[-1,1].flatMap(s=>seq(4,i=>M(cyl(.075,.075,.17,18),MT(c),s*(.38+.012*i),.02-.135*i,-.07,PI/2))),...[-1,1].flatMap(s=>seq(4,i=>M(torus(.045,.014,16),MT(dk(c,.72)),s*(.38+.012*i),.02-.135*i,-.16))),...seq(5,i=>M(cap(.05,.13),MT(c),(i-2)*.11,.15-abs(i-2)*.022,-.2,PI/2.3))),
 prop:(c,d)=>Gr(...seq(6,(i,a)=>M(new THREE.SphereGeometry(.32,8,12,a,T2/6,0,PI/2).scale(1,.85,1),PL(i%2?c:d))),M(cap(.02,.08),ME(),0,.32),...[-1,1].map(s=>M(ball(1),PL(C.yellow),s*.16,.38,0,s*.5,0,0,[.16,.025,.06])),M(ball(.035),PL(C.red),0,.39)),
 antenna:(c)=>Gr(...[-1,1].flatMap(s=>[M(tube([[s*.12,.02,0],[s*.15,.16,0],[s*.22,.27,0]],.018),ME()),M(ball(.075),GL(c,.9),s*.235,.32)]),M(new THREE.TorusGeometry(.37,.028,10,32,PI),PL(0x3a3f4a),0,-.23,0)),
 halo:(c=C.gold)=>M(torus(.25,.035),GL(c,.7),0,.26,0,PI/2-.25),
 sweat:(c,d=0xffffff)=>Gr(M(cyl(.325,.355,.11,40,1),fur(c),0,-.02),M(cyl(.339,.347,.035,40),fur(d),0,-.02)),
 night:(c,d=0xffffff)=>Gr(M(torus(.28,.06),fur(d),0,.01,0,PI/2),M(dome(.3,.26),MT(c)),M(ball(.2),MT(c),-.12,.2),M(ball(.14),MT(c),-.28,.2),M(ball(.1),MT(c),-.38,.1),M(ball(.08,16),fur(d),-.42,-.02)),
 bow:(c)=>at(Gr(...[-1,1].map(s=>M(ball(1),PL(c),s*.15,0,0,0,0,s*.3,[.16,.11,.07])),...[-1,1].map(s=>M(ball(1),PL(dk(c,.75)),s*.13,0,-.04,0,0,s*.3,[.08,.05,.05])),M(ball(.065),PL(c))),-.13,.13,-.12,-.3,0,-.3),
 flower:(c,d=C.yellow)=>at(Gr(...seq(6,(i,a)=>M(ball(1),PL(c),sin(a)*.1,cos(a)*.1,0,0,0,-a,[.065,.085,.035])),M(ball(.06),PL(d),0,0,-.03),M(ball(1),PL(C.green),.13,-.09,.03,0,0,.7,[.11,.05,.02])),-.22,.05,-.26,-.35,.5,0,1.25),
 sprout:(c=C.green)=>Gr(M(tube([[0,.1,0],[.01,.2,0],[0,.29,0]],.022),PL(c)),...[-1,1].map(s=>M(ball(1),PL(lt(c,s>0?.1:.25)),s*.13,.35,0,0,0,s*.45,[.15,.065,.09]))),
 bandana:(c)=>Gr(M(dome(.345,.26),MT(c),0,-.03),M(torus(.33,.03),MT(c),0,-.02,0,PI/2),...[[-.12,.14,-.26],[.12,.13,-.26],[0,.05,-.335],[-.23,.03,-.24],[.23,.03,-.24],[0,.2,-.17]].map(p=>M(ball(.03),MT(0xffffff),...p)),M(ball(.06),MT(c),-.33,-.02,.05),M(ball(1),MT(c),-.42,-.09,.05,0,0,.7,[.12,.04,.05]),M(ball(1),MT(c),-.4,-.17,.05,0,0,1.2,[.12,.04,.05])),
 tricorn:(c=0x2b2430)=>Gr(M(dome(.28,.22),MT(c)),...[0,1,2].map(i=>{const a=i*T2/3;return at(Gr(M(ball(1),MT(c),0,.09,-.3,.35,0,0,[.38,.14,.05]),M(tube([[-.36,.12,-.3],[-.2,.21,-.36],[0,.245,-.37],[.2,.21,-.36],[.36,.12,-.3]],.017),PL(C.gold))),0,0,0,0,a)}),M(ball(.055),PL(0xffffff),0,.12,-.38),...[-1,1].map(s=>M(cap(.018,.16),PL(0xffffff),0,.06,-.38,0,0,s*.9))),
 fez:(c=C.red)=>Gr(M(cyl(.18,.24,.28),MT(c),0,.14),M(tube([[0,.29,0],[-.1,.3,-.05],[-.2,.22,-.12],[-.22,.1,-.14]],.012),PL(INK)),M(cone(.03,.09),PL(INK),-.22,.05,-.14)),
 cone:()=>Gr(M(rbox(.5,.04,.5,.02),PL(0xff7a22)),M(cyl(.05,.2,.46),PL(0xff7a22),0,.24),M(cyl(.125,.155,.09),PL(0xffffff),0,.2),M(cyl(.075,.1,.07),PL(0xffffff),0,.36)),
 dot:(c)=>at(Gr(M(disc(.26,.05),PL(c)),M(ball(.035),PL(C.gold),0,.04)),0,.09,0,0,0,-.12),
 ushanka:(c,d)=>Gr(M(dome(.33,.27),MT(c)),M(rbox(.5,.17,.09,.05),fur(d),0,.08,-.29,-.15),...[-1,1].map(s=>M(ball(1),fur(d),s*.37,-.16,.0,0,0,s*.08,[.085,.24,.15])),M(ball(1),ME(C.gold),0,.09,-.345,0,0,0,[.035,.035,.02])),
 bucket:(c,d)=>Gr(M(lathe([[0,.26],[.2,.25],[.25,.2],[.28,.03],[.4,-.09],[.385,-.1],[.27,.0]].reverse(),36),mat(c,{rough:.7})),M(cyl(.272,.283,.05),MT(d),0,.055)),
 pan:()=>at(Gr(M(lathe([[0,.13],[.2,.125],[.29,.09],[.34,-.02],[.36,-.02],[.31,.12],[.2,.155],[0,.16]].reverse(),36),ME(0x5d6672)),M(cap(.03,.3),PL(C.red),-.5,.05,0,0,0,PI/2)),0,.03,0,0,.5,.1),
};
// ---- things on the face: a = anchors (eye x,y,z,r and nose y,z) ---------------------------------------------------------------------------------------
const rims=(a,R,f)=>[-1,1].map(s=>at(f(s),s*max(a.e.x,R*1.04),a.e.y,a.e.z-a.e.r-.035,0,-s*.12));
const arms=(a,R,m)=>[M(tube([[-R*.3,a.e.y+.01,a.e.z-a.e.r-.04],[0,a.e.y+.03,a.e.z-a.e.r-.055],[R*.3,a.e.y+.01,a.e.z-a.e.r-.04]],.013),m),...[-1,1].map(s=>M(tube([[s*(max(a.e.x,R)+R),a.e.y,a.e.z-a.e.r-.02],[s*.4,a.e.y+.01,-.12],[s*.4,a.e.y,.05]],.013),m))];
const FACE={
 glasses:(a,c)=>{const R=a.e.r*2.05;return Gr(...rims(a,R,()=>Gr(M(torus(R,.019),PL(c)),M(cylZ(R,R,.006),GS(0xffffff,.13)))),...arms(a,R,PL(c)))},
 square:(a,c)=>{const R=a.e.r*2;return Gr(...rims(a,R,()=>Gr(...[-1,1].flatMap(s=>[M(cap(.02,R*1.7),PL(c),0,s*R*.8,0,0,0,PI/2),M(cap(.02,R*1.5),PL(c),s*R*.95,0,0)]))),...arms(a,R,PL(c)))},
 shades:(a,c=0x16161c)=>{const R=a.e.r*2;return Gr(...rims(a,R,()=>M(rbox(R*2.1,R*1.6,.035,.045),PL(c))),...arms(a,R,PL(c)),...rims(a,R,()=>M(cap(.012,.06),PL(0xffffff),.03,.02,-.02,0,0,.7)))},
 three:a=>{const R=a.e.r*2;return Gr(...rims(a,R,s=>Gr(M(rbox(R*2.2,R*1.8,.03,.02),PL(0xffffff)),M(rbox(R*1.7,R*1.25,.03,.02),mat(s>0?0xff3344:0x22a8ff,{rough:.1,clear:1}),0,0,-.012))),...arms(a,R,PL(0xffffff)))},
 stars:(a,c)=>{const R=a.e.r*2.6;return Gr(...rims(a,R*.8,()=>M(extrude(star(R,R*.55),.02,.012),PL(c))),...rims(a,R*.8,()=>M(extrude(star(R*.6,R*.33),.02,.008),mat(0x24242c,{rough:.1,clear:1}),0,0,-.022)),...arms(a,R*.8,PL(c)))},
 weld:(a,c=C.wood,up)=>{const R=a.e.r*1.9;const g=Gr(...rims(a,R,()=>Gr(M(cylZ(R,R*1.12,.09),ME(C.gold)),M(cylZ(R*.8,R*.8,.02),mat(0x1f7a66,{rough:.08,clear:1}),0,0,-.045),M(cap(.012,.04),GL(0xffffff,.8),.025,.03,-.06,0,0,.7))),M(torus(.365,.035),MT(c),0,a.e.y,0,PI/2,0,0,[1.07,1.02,1]));return up?at(g,0,.17,.1,-.35):g},
 monocle:(a,c=C.gold)=>{const R=a.e.r*2.1;return at(Gr(M(torus(R,.022),ME(c)),M(cylZ(R,R,.006),GS(0xffffff,.2)),M(tube([[-R,0,0],[-R-.06,-.15,.0],[-R-.02,-.3,.03],[-R-.05,-.42,.08]],.009),ME(c))),-a.e.x,a.e.y,a.e.z-a.e.r-.035,0,.12)},
 patch:(a,c=INK)=>{const R=a.e.r*1.75;return Gr(M(ball(1),MT(c),-a.e.x,a.e.y,a.e.z-a.e.r*.5,0,.35,0,[R,R*1.1,.05]),a.e.y<.5&&M(torus(max(.27,sqrt(.1296-(a.e.y-.26)**2)+.013),.014),MT(c),0,a.e.y+.03,0,PI/2,.22,0,[1.07,1.01,1]))},
 mous:(a,c)=>Gr(...[-1,1].flatMap(s=>seq(7,i=>{const t=i/6;return M(ball(.052*(1-t*.72)+.01,14),fur(c),s*(.03+.2*t),a.n.y-.055-.05*sin(t*2.6)+.09*t*t,a.n.z-.0+.09*t)}))),
 beard:(a,c)=>Gr(...seq(11,i=>{const t=(i/10-.5)*2;return M(ball(.11-.02*abs(t),14),fur(c),t*.3,a.n.y-.17+.16*t*t,a.n.z+.1+.14*t*t)}),...[-.12,0,.12].map(x=>M(ball(.1,14),fur(c),x,a.n.y-.27+abs(x)*.4,a.n.z+.1))),
 snorkel:a=>{const z=a.e.z-a.e.r-.03;return Gr(M(torus(.125,.021),PL(C.orange),0,a.e.y,z,0,0,0,[2.2,1,1.6]),M(ball(1),mat(0x9fe6ff,{rough:.05,clear:1,opacity:.22}),0,a.e.y,z,0,0,0,[.26,.115,.02]),M(torus(.365,.025),PL(C.charcoal),0,a.e.y,.05,PI/2,0,0,[1.07,1,1]),M(tube([[-.12,a.n.y-.09,a.n.z],[-.36,a.n.y-.05,-.25],[-.45,.4,-.1],[-.45,.72,-.04]],.032),PL(C.orange)),M(cyl(.045,.045,.1),PL(C.yellow),-.45,.74,-.035))},
 smudge:(a,c,d=C.sky)=>Gr(...[[-.25,.16,.07,c],[-.2,.12,.04,c],[.26,.42,.06,d]].map(([x,y,r,m])=>{const z=-sqrt(max(0,1-(x/.39)**2-((y-.26)/.36)**2))*.36;return M(ball(1),PL(m),x,y,z-.005,(y-.26)*2,-x*2.4,.5,[r*1.3,r*.7,.02])})),
 aid:a=>{const x=.22,y=.44,z=-.24;return at(Gr(M(rbox(.17,.065,.025,.03),MT(0xf3bd8a)),M(rbox(.06,.06,.03,.01),MT(0xffe2c2),0,0,-.003)),x,y,z,.45,-.65,.5)},
 visor:(a,c)=>at(Gr(M(rbox(.56,max(.17,a.e.r*3.5),.12,.08),PL(0xf4f4f8),0,a.e.y,a.e.z-a.e.r-.03),M(rbox(.48,max(.1,a.e.r*2.3),.05,.045),GL(c,.75),0,a.e.y,a.e.z-a.e.r-.085),M(torus(.37,.035),PL(0x33363f),0,a.e.y,0,PI/2,0,0,[1.07,1,1])),0,a.e.r>.07?.05:0),
 loupe:(a,c=C.gold)=>{const R=a.e.r*1.7;return Gr(at(Gr(M(cylZ(R*.75,R*1.1,.17),PL(0x24242c),0,0,-.05),M(torus(R*.76,.016),ME(c),0,0,-.135),M(cylZ(R*.65,R*.65,.02),mat(0x8fd8ff,{rough:.05,clear:1}),0,0,-.13)),-a.e.x,a.e.y,a.e.z-a.e.r*.6),M(torus(.375,.013),ME(c),0,a.e.y+.02,0,PI/2,.1,0,[1.07,1,1]))},
 lash:a=>Gr(...[-1,1].flatMap(s=>[-.2,.35,.9].map(q=>M(cap(.0085,.045),ink(),s*(a.e.x+a.e.r*1.35*sin(q)),a.e.y+a.e.r*1.5*cos(q),a.e.z-a.e.r*.45,-.4,0,-s*q)))),
};
// ---- round the neck (body space) and at the ears (head space) ----------------------------------------------------------------------------------------
const chain=(m,y=.24)=>M(tube([[-.2,.5,-.1],[-.17,.4,-.29],[0,y+.05,-.395],[.17,.4,-.29],[.2,.5,-.1]],.013),m);
const NECK={
 bowtie:c=>at(Gr(...[-1,1].map(s=>M(cone(.095,.17,20),PL(c),s*.085,0,0,0,0,s*PI/2,[1,1,.55])),M(ball(.045),PL(dk(c,.75)))),0,.43,-.35,0,0,0,1.35),
 tie:(c,d)=>Gr(M(extrude([[-.045,.04],[.045,.04],[.03,-.03],[.075,-.24],[0,-.33],[-.075,-.24],[-.03,-.03]],.03,.012),PL(c),0,.4,-.38,.12),...[0,1,2].map(i=>M(cap(.012,.07),PL(d),0,.31-i*.07,-.41+i*-.006,0,0,PI/2-.5)),...[-1,1].map(s=>M(ball(1),MT(0xffffff),s*.1,.47,-.31,0,0,-s*.55,[.11,.045,.05]))),
 whistle:c=>Gr(chain(PL(c)),at(Gr(M(cylZ(.06,.06,.06).rotateY(PI/2),ME(C.gold)),M(rbox(.13,.05,.055,.01),ME(C.gold),-.08,.035)),0,.27,-.41,0,0,-.2,1.4)),
 medal:(c,m=C.gold)=>Gr(...[-1,1].map(s=>M(rbox(.07,.24,.02,.008),PL(c),s*.055,.36,-.385,.1,0,s*.42)),M(disc(.1,.035).rotateX(PI/2),ME(m),0,.21,-.42),M(extrude(star(.06,.028),.015,.006),PL(lt(m,.5)),0,.21,-.44)),
 camera:c=>Gr(chain(MT(0x4a2616)),at(TOY.camera(c),0,.24,-.43,0,0,0,.75)),
 watch:c=>Gr(chain(ME(C.steel)),at(TOY.stopwatch(c),0,.23,-.42,0,0,0,.75)),
 key:()=>Gr(chain(PL(C.red)),at(TOY.key(),0,.19,-.42,0,0,.2,.7)),
 scarf:(c,d)=>Gr(M(torus(.25,.08),fur(c),0,.47,-.02,PI/2,0,0,[1.05,1.05,1]),M(rbox(.13,.3,.06,.03),fur(c),-.13,.3,-.34,.15,0,-.08),M(rbox(.135,.07,.065,.03),fur(d),-.12,.2,-.365,.15,0,-.08)),
 pearls:(c=0xfffaf0)=>Gr(...seq(15,i=>{const a=(i/14-.5)*2.9;return M(ball(.04,14),PL(c),sin(a)*.27,.45-.1*cos(a)**2,-cos(a)*.33-.02)})),
 ruff:(c=0xffffff)=>Gr(...seq(18,(i,a)=>M(ball(1),MT(c),sin(a)*.3,.49,cos(a)*.3,0,a,0,[.055,.05,.11]))),
 lei:(c,d)=>Gr(...seq(13,i=>{const a=(i/12-.5)*3.2;return M(ball(.062,12),PL([c,d,0xffffff][i%3]),sin(a)*.29,.46-.13*cos(a)**2,-cos(a)*.34-.02)})),
};
const EAR={
 phones:c=>Gr(M(new THREE.TorusGeometry(.415,.035,10,36,PI),PL(0x2a2c35),0,.26,.02,0,0,0,[1,1.05,1]),...[-1,1].flatMap(s=>[M(cyl(.135,.135,.09,28),PL(c),s*.42,.25,.02,0,0,PI/2),M(torus(.1,.045),MT(0x2a2c35),s*.385,.25,.02,0,PI/2),M(cyl(.075,.075,.02),PL(lt(c,.5)),s*.47,.25,.02,0,0,PI/2)])),
 mic:c=>Gr(EAR.phones(c),M(tube([[.43,.2,-.04],[.38,.06,-.3],[.2,.04,-.46]],.014),PL(0x2a2c35)),M(ball(.045),PL(0x2a2c35),.19,.04,-.47)),
 pencil:(c=C.yellow)=>at(Gr(M(cyl(.034,.034,.38,6),PL(c)),M(cone(.034,.08,6),MT(0xf0cfa0),0,.23),M(cone(.014,.034,6),MT(INK),0,.26),M(cyl(.036,.036,.05),ME(),0,-.2),M(cap(.03,.03),PL(C.pink),0,-.24)),-.36,.42,-.17,.5,0,-.95,1.2),
 brush:(c)=>at(TOY.brush(c),-.38,.46,-.13,.4,0,-.9,.75),
 flower:c=>at(HAT.flower(c),-.12,.42,-.03),
};
// ---- things to hold: about .4 m, front toward -Z ---------------------------------------------------------------------------------------------------------
const TOY={
 magnifier:(c=C.red)=>Gr(M(torus(.15,.03),ME(C.gold),0,.12),M(cylZ(.14,.14,.02),GS(0xbfeaff,.4),0,.12),M(cap(.02,.07),GL(0xffffff,.7),-.05,.17,-.03,0,0,-.7),M(cap(.036,.2),PL(c),0,-.17)),
 clipboard:(c=C.wood)=>Gr(M(rbox(.34,.44,.03,.03),PL(c)),M(rbox(.28,.35,.02,.01),MT(0xffffff),0,-.02,-.015),M(rbox(.14,.06,.05,.02),ME(),0,.2,-.02),...[.09,-.02,-.13].flatMap((y,i)=>[M(rbox(.05,.05,.02,.01),PL([C.green,C.green,C.red][i]),.09,y,-.025),M(cap(.011,.11),MT(0x8a93a2),-.04,y,-.026,0,0,PI/2)])),
 envelope:(c=0xffffff,s=C.red)=>Gr(M(rbox(.44,.3,.05,.02),PL(c)),M(tube([[.2,.13,-.03],[0,-.03,-.036],[-.2,.13,-.03]],.012),PL(dk(c,.65))),M(tube([[.2,-.13,-.028],[.05,.01,-.03]],.009),PL(dk(c,.75))),M(tube([[-.2,-.13,-.028],[-.05,.01,-.03]],.009),PL(dk(c,.75))),M(ball(1),PL(s),0,-.02,-.035,0,0,0,[.055,.055,.025])),
 brush:(c=C.red)=>Gr(M(cap(.028,.28),PL(C.wood),0,-.12),M(cyl(.036,.032,.08),ME(C.gold),0,.08),M(ball(1),PL(c),0,.18,0,0,0,0,[.05,.1,.04])),
 roller:c=>Gr(M(cap(.03,.2),PL(C.red),0,-.17),M(tube([[0,-.05,0],[0,.04,0],[.17,.06,0],[.17,.16,0]],.012),ME()),M(cyl(.075,.075,.3).rotateZ(PI/2),fur(c),0,.16)),
 wrench:(c=C.steel)=>Gr(M(extrude([[-.04,-.26],[.04,-.26],[.04,.1],[.12,.2],[.1,.31],[.05,.33],[.045,.2],[-.045,.2],[-.05,.33],[-.1,.31],[-.12,.2],[-.04,.1]],.05,.014),ME(c)),M(rbox(.1,.2,.08,.03),PL(C.red),0,-.17)),
 gavel:()=>Gr(M(cyl(.1,.1,.28).rotateZ(PI/2),PL(C.wood),0,.15),...[-1,1].map(s=>M(cyl(.115,.115,.06).rotateZ(PI/2),PL(C.darkwood),s*.14,.15)),...[-1,1].map(s=>M(torus(.103,.012),ME(C.gold),s*.08,.15,0,0,PI/2)),M(cap(.03,.34),PL(C.wood),0,-.1)),
 mic:(c=C.steel)=>Gr(M(ball(.105),ME(c),0,.15),M(torus(.1,.02),ME(C.gold),0,.12,0,PI/2),M(cyl(.075,.05,.32),PL(0x23232b),0,-.05)),
 palette:()=>{const s=new THREE.Shape();s.absellipse(0,0,.25,.19,0,T2);const h=new THREE.Path();h.absellipse(.1,-.08,.035,.035,0,T2);s.holes.push(h);return Gr(M(extrude(s,.03,.012),PL(C.wood)),...[[-.15,.03,C.red],[-.09,.1,C.yellow],[0,.12,C.green],[.1,.09,C.blue],[-.1,-.07,C.pink]].map(([x,y,c])=>M(ball(1),PL(c),x,y,-.03,0,0,0,[.045,.04,.025])))},
 gamepad:(c=0xf2f2f6)=>Gr(M(rbox(.36,.19,.08,.07),PL(c)),...[-1,1].map(s=>M(cap(.06,.09),PL(c),s*.16,-.09,0,0,0,s*.35)),...[-1,1].map(s=>M(cyl(.04,.045,.05).rotateX(PI/2),PL(0x2c2e38),s*.075,-.04,-.05)),...[[0,.035,C.yellow],[0,-.035,C.green],[.035,0,C.blue],[-.035,0,C.red]].map(([x,y,q])=>M(ball(.02),PL(q),-.12+x,.045+y,-.045)),M(rbox(.09,.03,.03,.01),PL(0x2c2e38),.12,.045,-.045),M(rbox(.03,.09,.03,.01),PL(0x2c2e38),.12,.045,-.045)),
 stopwatch:(c=C.red)=>Gr(M(disc(.17,.07).rotateX(PI/2),PL(c)),M(disc(.135,.03).rotateX(PI/2),MT(0xffffff),0,0,-.035),M(cyl(.035,.035,.07),ME(),0,.2),M(rbox(.09,.04,.05,.015),PL(c),0,.245),...seq(12,(i,a)=>M(ball(.011,8),ink(),sin(a)*.11,cos(a)*.11,-.053)),M(cap(.012,.08),PL(C.red),-.03,.035,-.058,0,0,.7),M(ball(.02),ink(),0,0,-.056)),
 trophy:()=>Gr(M(lathe([[0,-.2],[.12,-.2],[.12,-.16],[.04,-.12],[.035,-.05],[.09,.0],[.15,.1],[.165,.23],[.14,.23],[.12,.1],[0,.02]],32),ME(C.gold)),M(cyl(.14,.15,.07),PL(C.darkwood),0,-.22),...[-1,1].map(s=>M(new THREE.TorusGeometry(.075,.02,8,20),ME(C.gold),s*.18,.12)),M(extrude(star(.07,.033),.02,.008),PL(0xffffff),0,.11,-.15)),
 map:(c=0xf3dfae)=>Gr(...[-1,0,1].map(i=>M(rbox(.15,.34,.02,.006),MT(i?c:dk(c,.88)),i*.142,0,0,0,(i||.0)*.0+(i%2?.3:-.3))),M(tube([[.16,-.1,-.04],[.08,.02,-.035],[-.02,-.03,-.035],[-.09,.08,-.04]],.012),PL(C.blue)),...[-1,1].map(s=>M(cap(.014,.08),PL(C.red),-.14,.1,-.045,0,0,s*.8))),
 camera:(c=0x2c2e38)=>Gr(M(rbox(.36,.22,.12,.03),PL(c)),M(rbox(.36,.05,.125,.02),ME(),0,.085),M(rbox(.12,.06,.1,.02),PL(c),0,.13),M(cylZ(.085,.09,.1),ME(),0,-.01,-.09),M(cylZ(.065,.065,.02),mat(0x2a6fc4,{rough:.05,clear:1}),0,-.01,-.14),M(ball(.018),GL(0xffffff,.8),.025,.02,-.155),M(cyl(.025,.025,.03),PL(C.red),.12,.125)),
 megaphone:(c=C.red)=>at(Gr(M(cylZ(.18,.05,.3),PL(c),0,0,-.05),M(torus(.18,.02),PL(0xffffff),0,0,-.2),M(cylZ(.055,.055,.12),PL(0xffffff),0,0,.14),M(cap(.025,.1),PL(0x2c2e38),0,-.12,.06),M(cylZ(.15,.03,.02),mat(dk(c,.5)),0,0,-.16)),0,0,0,.15,-.7),
 book:(c=C.blue)=>Gr(M(rbox(.3,.4,.03,.015),PL(c),0,0,-.05),M(rbox(.27,.37,.09,.01),MT(0xfff6e0),-.005,0,0),M(rbox(.3,.4,.03,.015),PL(c),0,0,.05),M(rbox(.04,.4,.12,.015),PL(c),.14,0,0),M(extrude(star(.07,.033),.015,.006),ME(C.gold),0,.04,-.075),M(rbox(.17,.02,.02,.006),ME(C.gold),0,-.1,-.068)),
 spring:(c=C.red)=>Gr(M(tube(seq(60,i=>[cos(i*.55)*.11,-.16+i*.0055,sin(i*.55)*.11]),.021,200),ME(c)),M(disc(.14,.04),PL(C.yellow),0,-.19),M(disc(.14,.04),PL(C.yellow),0,.19)),
 magnet:(c=C.red)=>at(Gr(M(new THREE.TorusGeometry(.13,.055,14,24,PI),PL(c)),...[-1,1].flatMap(s=>[M(cyl(.055,.055,.12),PL(c),s*.13,-.06),M(cyl(.057,.057,.08),ME(),s*.13,-.15)])),0,0,0,0,0,PI),
 bulb:(c=0xffe08a)=>Gr(M(ball(.15),GL(c,.9),0,.1),M(cyl(.13,.07,.1),GL(c,.9),0,-.02),M(cyl(.075,.07,.1),ME(),0,-.11),...[-.08,-.12].map(y=>M(torus(.076,.01),ME(0x8a93a2),0,y,0,PI/2)),M(ball(.045),PL(INK),0,-.17)),
 bricks:(c=0xc85a3c)=>Gr(...[[-.11,-.09,0],[.11,-.09,0],[0,.02,0],[0,.13,.0]].map((p,i)=>M(rbox(.21,.1,.12,.02),MT(i%2?c:lt(c,.15)),...p,0,i===3?.4:0))),
 trowel:()=>Gr(M(extrude([[0,.28],[.13,.02],[.05,-.03],[-.05,-.03],[-.13,.02]],.015,.008),ME()),M(tube([[0,0,0],[0,-.06,-.04],[0,-.1,-.04]],.014),ME()),M(cap(.035,.12),PL(C.wood),0,-.2,-.04)),
 bolt:(c=C.yellow)=>M(extrude([[.03,.28],[-.13,-.02],[-.02,-.02],[-.05,-.28],[.13,.06],[.02,.06],[.1,.28]],.06,.02),PL(c)),
 note:(c=C.pink)=>Gr(...[-1,1].flatMap(s=>[M(ball(1),PL(c),s*.12-.03,-.16,0,0,0,.4,[.085,.065,.05]),M(cap(.018,.3),PL(c),s*.12+.035,.0)]),M(rbox(.28,.07,.05,.02),PL(c),.035,.17,0,0,0,0)),
 drum:(c=C.red)=>Gr(M(cyl(.18,.18,.2),PL(c)),...[-1,1].flatMap(s=>[M(torus(.185,.022),PL(0xffffff),0,s*.1,0,PI/2)]),M(cyl(.175,.175,.02),MT(CR),0,.105),...seq(8,(i,a)=>M(cap(.009,.18),ME(C.gold),sin(a)*.188,0,cos(a)*.188,0,0,(i%2?1:-1)*.25)),...[-1,1].map(s=>Gr(M(cap(.014,.28),PL(C.wood),s*.1,.22,-.05,0,0,-s*.7),M(ball(.035),PL(CR),s*.0,.13,-.05)))),
 horn:()=>at(Gr(M(lathe([[.02,-.3],[.022,.0],[.04,.12],[.09,.21],[.15,.25],[.14,.25],[.03,.12]],32),ME(C.gold)),M(torus(.075,.018),ME(C.gold),.07,-.08,0,0,0,0,[1,1.3,1]),...[0,1,2].map(i=>M(cap(.016,.09),ME(),.1,-.08+i*.05,0,0,0,PI/2)),M(ball(.03),ME(),0,-.31)),0,0,0,0,0,-.5),
 speaker:(c=C.teal)=>Gr(M(rbox(.28,.42,.2,.04),PL(c)),...[[-.07,.1],[.1,.065]].flatMap(([y,r])=>[M(torus(r,.018),ME(),0,y,-.1),M(cylZ(r*.3,r,.03),MT(0x23232b),0,y,-.095),M(ball(r*.35),PL(0xffffff),0,y,-.1)])),
 flag:(c=0x1c1c22)=>Gr(M(cap(.018,.5),PL(C.wood),.17,-.02),...seq(20,i=>{const x=i%5,y=i/5|0;return M(rbox(.082,.072,.022,.004),MT((x+y)%2?0xffffff:c),.12-x*.08,.2-y*.07,.018*sin(x*1.3))})),
 sign:(c=C.pink,d=C.sky)=>Gr(M(cap(.022,.46),ME(),0,-.08),M(extrude([[-.2,-.06],[.1,-.06],[.2,.0],[.1,.06],[-.2,.06]],.04,.012),PL(0x2a2c38),0,.14),M(tube([[-.17,.11,-.04],[.09,.11,-.04],[.15,.14,-.04],[.09,.17,-.04],[-.17,.17,-.04],[-.17,.11,-.04]],.012,50),GL(c,1.3)),M(tube([[-.12,.14,-.045],[.06,.14,-.045]],.012),GL(d,1.3))),
 globe:()=>Gr(M(ball(.17),GS(0xd8f2ff,.14),0,.06),M(disc(.17,.09),PL(C.red),0,-.12),M(ball(1),MT(0xffffff),0,-.03,0,0,0,0,[.14,.06,.14]),...[0,1,2].map(i=>M(cone(.085-.022*i,.09),PL(C.green),0,.02+.055*i)),...seq(9,(i,a)=>M(ball(.012,8),MT(0xffffff),sin(a)*.1,.08+.06*cos(a*2),-.08+.05*cos(a)))),
 torch:(c=C.yellow)=>Gr(M(cyl(.05,.05,.24),PL(c),0,-.08),M(cyl(.1,.055,.1),PL(c),0,.08),M(torus(.1,.02),ME(),0,.13,0,PI/2),M(ball(1),GL(0xfff2c0,1.6),0,.13,0,0,0,0,[.09,.05,.09]),M(rbox(.03,.06,.03,.01),PL(C.red),0,-.04,-.05)),
 compass:()=>Gr(M(disc(.17,.06).rotateX(PI/2),ME(C.gold)),M(disc(.14,.03).rotateX(PI/2),MT(CR),0,0,-.028),M(cone(.032,.12),PL(C.red),.035,.045,-.055,0,0,-.65),M(cone(.032,.12),PL(C.blue),-.035,-.045,-.055,0,0,-.65+PI),M(torus(.045,.014),ME(C.gold),0,.21)),
 stick:(c=C.red)=>Gr(M(rbox(.32,.12,.26,.04),PL(0x2c2e38),0,-.15),M(cyl(.02,.02,.24),ME(),0,.0),M(ball(.085),PL(c),0,.15),M(cyl(.035,.035,.03),PL(C.yellow),-.1,-.08,-.06)),
 cog:(c=C.amber)=>{const s=new THREE.Shape();seq(32,i=>{const a=i/32*T2,r=(i%4)<2?.2:.145;s[i?'lineTo':'moveTo'](cos(a)*r,sin(a)*r)});s.closePath();const h=new THREE.Path();h.absellipse(0,0,.065,.065,0,T2);s.holes.push(h);return M(extrude(s,.06,.012),PL(c))},
 bomb:()=>Gr(M(ball(.17),PL(0x24262f),0,-.03),M(cyl(.05,.055,.06),ME(),0,.14),M(tube([[0,.17,0],[.02,.23,0],[.09,.25,0]],.012),MT(CR)),M(ball(.045),GL(0xffa020,2),.1,.255),M(ball(1),PL(0xffffff),.06,.05,-.135,0,0,.7,[.035,.02,.02])),
 feather:(c=C.sky)=>Gr(M(ball(1),MT(c),0,.06,0,0,0,0,[.09,.24,.025]),M(cap(.011,.5),MT(CR),0,-.02,-.02)),
 die:(c=C.red)=>at(Gr(M(rbox(.28,.28,.28,.05),PL(c)),...[[0,0],[.08,.08],[-.08,-.08],[.08,-.08],[-.08,.08]].map(([x,y])=>M(ball(1),PL(0xffffff),x,y,-.14,0,0,0,[.03,.03,.01])),...[[.06,.06],[-.06,-.06]].map(([x,y])=>M(ball(1),PL(0xffffff),.14,x,y,0,0,0,[.01,.03,.03])),M(ball(1),PL(0xffffff),0,.14,0,0,0,0,[.04,.01,.04])),0,0,0,-.35,-.6),
 needle:(c=C.red)=>Gr(...[-1,1].map(s=>M(disc(.13,.04),PL(C.wood),0,s*.13)),M(cyl(.095,.095,.24),PL(c)),...seq(6,i=>M(torus(.097,.014),PL(lt(c,.15)),0,-.09+i*.036,0,PI/2)),M(cap(.012,.42),ME(),-.17,.03,-.05,0,0,-.35),M(tube([[-.09,0,-.06],[-.18,-.1,-.1],[-.26,.0,-.08],[-.24,.21,-.05]],.009),PL(c))),
 button:(c=C.red)=>Gr(M(disc(.18,.05).rotateX(PI/2),PL(c)),M(torus(.145,.02),PL(lt(c,.25)),0,0,-.025),...[[1,1],[1,-1],[-1,1],[-1,-1]].map(([x,y])=>M(cylZ(.022,.022,.02),ink(),x*.042,y*.042,-.026)),...[-1,1].map(s=>M(cap(.011,.09),PL(CR),0,0,-.036,0,0,s*PI/4))),
 robot:(c=C.sky)=>Gr(M(rbox(.34,.27,.24,.05),PL(c)),M(rbox(.27,.15,.05,.04),PL(0x20232d),0,.01,-.11),...[-1,1].map(s=>M(ball(.032),GL(0x9dffcf,1.6),s*.065,.015,-.135)),...[-1,1].map(s=>M(cyl(.05,.05,.05).rotateZ(PI/2),ME(),s*.19,0)),M(cap(.012,.08),ME(),0,.18),M(ball(.032),GL(C.red,1.2),0,.24)),
 target:(c=C.red)=>Gr(...[[.2,c],[.15,0xffffff],[.1,c],[.05,0xffffff]].map(([r,q],i)=>M(disc(r,.05).rotateX(PI/2),PL(q),0,0,-i*.012))),
 heart:(c=C.red)=>{const s=new THREE.Shape();s.moveTo(0,-.18);s.bezierCurveTo(-.06,-.1,-.22,-.02,-.2,.1);s.bezierCurveTo(-.18,.2,-.05,.2,0,.09);s.bezierCurveTo(.05,.2,.18,.2,.2,.1);s.bezierCurveTo(.22,-.02,.06,-.1,0,-.18);return M(extrude(s,.07,.03),PL(c))},
 banner:(c=C.red,d=C.yellow)=>Gr(M(cap(.02,.46),PL(C.wood),0,.2,0,0,0,PI/2),M(extrude([[-.19,.19],[.19,.19],[.19,-.2],[0,-.09],[-.19,-.2]],.02,.008),PL(c)),M(extrude(star(.09,.042),.02,.008),PL(d),0,.06,-.02)),
 sparkle:(c=C.yellow)=>Gr(M(extrude(star(.2,.09),.05,.02),PL(c)),...[[-.2,.17,.05],[.21,.15,.04],[.17,-.2,.05]].map(([x,y,r])=>M(extrude(star(r,r*.45,4),.02,.008),GL(0xffffff,.8),x,y))),
 bubble:(c=C.sky)=>Gr(M(ball(.2),mat(c,{rough:.03,opacity:.45,clear:1}),0,0),M(torus(.2,.014),GL(c,1)),M(cap(.018,.06),GL(0xffffff,1),.08,.1,-.14,0,0,.8),M(extrude(star(.085,.04),.03,.012),PL(C.yellow),0,-.01)),
 football:()=>Gr(M(ball(.19),PL(0xffffff)),...[[0,0,-1],[.75,.45,-.5],[-.75,.45,-.5],[.45,-.8,-.4],[-.45,-.8,-.4],[0,.95,-.2]].map(p=>{const v=new THREE.Vector3(...p).normalize(),m=M(new THREE.CylinderGeometry(.062,.068,.02,5).rotateX(PI/2),PL(0x202028),v.x*.183,v.y*.183,v.z*.183);m.lookAt(v.clone().multiplyScalar(9));return m})),
 house:(c=0xf6e2b5)=>at(Gr(M(rbox(.28,.22,.24,.015),MT(c),0,-.08),M(extrude([[-.2,0],[.2,0],[0,.17]],.26,.012),MT(0xc8372f),0,.03),M(rbox(.07,.13,.03,.01),PL(C.blue),0,-.125,-.12),M(rbox(.06,.06,.03,.008),GL(0xffe08a,.7),.09,-.05,-.12),M(rbox(.05,.12,.05,.01),MT(0xb0573c),-.1,.15,0)),0,0,0,.1,.35),
 castle:(c=0xc9bfae)=>Gr(M(cyl(.12,.14,.32,20),MT(c),0,-.05),M(cyl(.155,.13,.07,20),MT(c),0,.12),...seq(7,(i,a)=>M(rbox(.06,.07,.05,.012),MT(c),sin(a)*.135,.18,cos(a)*.135,0,a)),M(rbox(.08,.14,.03,.03),PL(C.darkwood),0,-.13,-.125),M(cap(.01,.16),PL(C.wood),0,.27),M(extrude([[0,.05],[-.13,0],[0,-.05]],.012,.005),PL(C.red),0,.31)),
 key:(c=C.gold)=>Gr(M(torus(.09,.03),ME(c),0,.15),M(cap(.028,.24),ME(c),0,-.05),M(rbox(.09,.04,.04,.01),ME(c),.05,-.16),M(rbox(.07,.04,.04,.01),ME(c),.045,-.09)),
 box:(c=C.purple)=>at(Gr(M(rbox(.32,.24,.3,.03),PL(c),0,-.06),M(rbox(.35,.08,.33,.03),PL(lt(c,.2)),0,.09),M(rbox(.07,.34,.34,.02),PL(C.gold),0,-.03),...[-1,1].map(s=>M(torus(.06,.024),PL(C.gold),s*.06,.17,0,0,0,0,[1.2,.8,1]))),0,0,0,-.15,.5),
 mask:()=>Gr(...[[-.1,.04,0xffd84a,1],[.1,-.04,0x8a5cf0,-1]].map(([x,y,c,s],i)=>at(Gr(M(ball(1),PL(c),0,0,0,0,0,0,[.14,.17,.06]),...[-1,1].map(q=>M(ball(1),ink(),q*.05,.045,-.055,0,0,0,[.026,.034,.015])),M(new THREE.TorusGeometry(.065,.014,8,16,PI),ink(),0,s>0?-.03:-.1,-.058,0,0,s>0?PI:0)),x,y,-i*.05,0,0,s*.2))),
 slate:()=>Gr(M(rbox(.38,.26,.04,.015),PL(0x25262e),0,-.05),at(Gr(M(rbox(.38,.07,.045,.012),PL(0x25262e)),...[-1,0,1].map(i=>M(rbox(.055,.075,.05,.005),PL(0xffffff),i*.12,0,0,0,0,.45))),.0,.14,0,0,0,-.18),M(extrude([[-.05,.06],[-.05,-.06],[.06,0]],.015,.006),PL(C.amber),0,-.05,-.028)),
 slider:()=>Gr(M(rbox(.36,.36,.05,.04),PL(CR)),...[[.1,.06,C.red],[0,-.07,C.blue],[-.1,.03,C.green]].flatMap(([y,x,c])=>[M(cap(.014,.24),MT(0x7f8794),0,y,-.028,0,0,PI/2),M(ball(.036),PL(c),x,y,-.035)])),
 cards:()=>Gr(...[-1,0,1].map((i,n)=>at(Gr(M(rbox(.2,.3,.018,.02),PL(0xffffff)),M(rbox(.165,.265,.02,.015),PL([C.green,C.blue,C.purple][n]),0,0,-.002),M(extrude(star(.055,.026),.012,.005),PL(C.yellow),0,0,-.018)),-i*.1,-abs(i)*.03,-n*.025,0,0,i*.32))),
 chart:()=>Gr(M(rbox(.42,.34,.04,.03),PL(0xffffff)),...[[.12,.1,C.red],[.02,.16,C.amber],[-.08,.23,C.green]].map(([x,h,c])=>M(rbox(.075,h,.04,.012),PL(c),x,-.12+h/2,-.03))),
 screen:(c=C.teal)=>Gr(M(rbox(.44,.32,.06,.04),PL(0x2c2e38)),M(rbox(.38,.26,.03,.02),mat(0x17303a,{rough:.2}),0,0,-.025),M(torus(.075,.013),GL(c,1.4),0,0,-.045),...[[0,.1],[0,-.1],[.1,0],[-.1,0]].map(([x,y])=>M(cap(.01,.04),GL(c,1.4),x,y,-.045,0,0,x?PI/2:0)),M(rbox(.14,.025,.02,.008),GL(C.red,1),.1,-.1,-.045)),
 leaf:(c=C.green)=>Gr(...[-.5,0,.5].map((a,i)=>M(extrude([[-.02,-.2],[-.05,0],[0,.24+(i===1?.05:0)],[.05,0],[.02,-.2]],.015,.012),PL(i%2?lt(c,.2):c),-a*.18,0,-.02*i,0,0,a)),M(ball(.04),PL(0xffffff),.14,.2),M(ball(.03),PL(C.red),.14,.2,-.03)),
 snow:(c=0xe4f6ff)=>Gr(...seq(6,(i,a)=>at(Gr(M(cap(.022,.15),PL(c),0,.1),...[-1,1].map(s=>M(cap(.017,.05),PL(c),s*.035,.13,0,0,0,-s*.8))),0,0,0,0,0,a)),M(ball(.05),PL(c))),
 bone:(c=CR)=>at(Gr(M(cap(.045,.22),PL(c)),...[-1,1].flatMap(s=>[-1,1].map(q=>M(ball(.065),PL(c),q*.05,s*.15)))),0,0,0,0,0,.6),
 bird:(c=C.sky)=>Gr(M(ball(1),fur(c),0,-.02,0,0,0,0,[.15,.16,.15]),M(ball(1),fur(CR),0,-.06,-.06,0,0,0,[.11,.11,.1]),...[-1,1].map(s=>M(ball(.024),PL(INK),s*.055,.045,-.13)),M(cone(.035,.08).rotateX(-PI/2),PL(C.orange),0,.01,-.18),...[-1,1].map(s=>M(ball(1),fur(dk(c,.8)),s*.15,-.03,0,0,0,s*.4,[.04,.1,.08])),M(ball(1),fur(c),0,.15,0,0,0,.4,[.025,.06,.025])),
 balloon:(c=C.red)=>Gr(M(ball(1),PL(c),0,.1,0,0,0,0,[.15,.18,.15]),M(cone(.03,.05),PL(c),0,-.09),M(tube([[0,-.1,0],[.03,-.18,0],[-.02,-.26,0],[.01,-.34,0]],.008),MT(CR)),M(ball(1),PL(0xffffff),.06,.18,-.115,0,0,.7,[.035,.018,.015])),
 pillow:(c=C.pink)=>M(rbox(.4,.3,.16,.08),fur(c)),
 swatch:()=>Gr(...[C.red,C.amber,C.green,C.blue].map((c,i)=>at(Gr(M(rbox(.12,.36,.015,.01),PL(0xffffff),0,.12),M(rbox(.1,.24,.018,.008),PL(c),0,.16)),0,-.16,-i*.018,0,0,.6-i*.38))),
 saw:()=>at(Gr(M(extrude([[-.28,.02],[.1,.07],[.1,-.07],...seq(12,i=>[.08-i*.03,-.07+(i%2?-.022:0)+i*.0035]),[-.28,-.03]],.012,.004),ME()),M(rbox(.13,.17,.05,.03),PL(C.wood),.16,0)),0,0,0,0,0,-.5),
 anvil:()=>Gr(M(rbox(.34,.1,.15,.03),ME(0x5d6672),0,.1),M(cone(.07,.18).rotateZ(-PI/2),ME(0x5d6672),.23,.11),M(rbox(.14,.14,.12,.03),ME(0x5d6672),0,-.02),M(rbox(.28,.08,.16,.03),ME(0x5d6672),0,-.12)),
};

// ---- animals: the eight from the game with their own hats off, and cousins sewn on the same body -----------------------------------------------------------
const std=(x=.14,y=.3,z=-.31,r=.054)=>({e:{x,y,z,r},n:{y:.2,z:-.43},h:{y:.485,z:0,s:1}});
const AN={
 Bear:{f:[0xa8683a,0xe8c08a,0x7a4625],a:{...std(.13,.32),n:{y:.238,z:-.45}}},
 Cat:{f:[0xf0862c,0xfff4d2,0xbd5316],a:{...std(.158,.272,-.3,.064),n:{y:.2,z:-.43}}},
 Bunny:{f:[0xf3d3a4,0xfffaf2,0xb5733f],a:{...std(.15,.295,-.3,.057),n:{y:.2,z:-.42}}},
 Fox:{f:[0xdd6826,0xffecca,0x3b2620],a:{...std(.155,.285,-.3,.056),n:{y:.21,z:-.5}},off:(P)=>P.head.children.filter(o=>{let y=0;o.traverse(m=>{if(m.isMesh&&m.material.color.getHex()===0x4a2f22)y=1});return y})},
 Panda:{f:[0xfffaf0,0xfff0d2,0x25222a],a:{...std(.138,.285,-.335,.046),n:{y:.2,z:-.43}},off:P=>[P.jiggle[0]]},
 Frog:{f:[0x86c440],a:{e:{x:.203,y:.512,z:-.2,r:.095},n:{y:.27,z:-.45},h:{y:.55,z:.05,s:.95}},off:P=>[P.jiggle[0],...P.head.children.filter(m=>m.isMesh&&(abs(m.material.roughness-.34)<.01||m.material.color.getHex()===0xffc53a))]},
 Duck:{f:[0xffdc6e,0xfff0c4],a:{...std(.158,.375,-.3,.056),n:{y:.24,z:-.6}},off:P=>[P.jiggle[0]]},
 Croc:{f:[0x7da231,0xf7dc92,0x456f2c],a:{e:{x:.155,y:.535,z:-.232,r:.074},n:{y:.33,z:-.78},h:{y:.5,z:.1,s:.95}},cut:true},
 Pig:{f:[0xf7a6b0,0xffd0d0],b:'Bunny',a:{...std(.15,.33),n:{y:.16,z:-.5}},head(h,F,L){for(const s of[-1,1]){h.add(M(ball(1),F,s*.24,.55,-.04,-.5,-s*.3,-s*.6,[.12,.15,.045]),M(ball(1),L,s*.24,.545,-.07,-.5,-s*.3,-s*.6,[.075,.1,.04]),M(ball(1),mat(INK,{rough:.6}),s*.045,.21,-.485,0,0,0,[.02,.034,.015]))}h.add(M(cylZ(.125,.135,.17,30),L,0,.2,-.4,0,0,0,[1.1,.85,1]),M(torus(.122,.022),F,0,.2,-.475,0,0,0,[1.1,.85,1]),M(tube([[-.08,.08,-.36],[0,.06,-.37],[.08,.08,-.36]],.009),ink()))}},
 Mouse:{f:[0x9aa3b2,0xffb3b8],b:'Cat',a:{...std(.13,.31),n:{y:.16,z:-.5}},head(h,F,L){for(const s of[-1,1])h.add(M(ball(1),F,s*.3,.56,.03,-.05,-s*.25,0,[.21,.21,.05]),M(ball(1),L,s*.3,.555,-.005,-.05,-s*.25,0,[.15,.15,.04]),...[0,1].map(i=>M(cap(.007,.16),ink(),s*.21,.17-i*.05,-.4,0,s*.4,PI/2-s*(.1-.2*i))),M(rbox(.036,.06,.02,.008),PL(0xffffff),s*.019,.08,-.42));h.add(M(ball(1),fur(lt(F.color.getHex(),.35)),0,.17,-.35,0,0,0,[.13,.1,.15]),M(ball(.045),PL(0xff7f92),0,.21,-.5))}},
 Koala:{f:[0x99a4b0,0xf2efe8],b:'Panda',a:{...std(.16,.31),n:{y:.13,z:-.46}},head(h,F,L){for(const s of[-1,1])for(const[x,y,r]of[[.37,.42,.17],[.46,.36,.12],[.43,.5,.12],[.33,.54,.11]])h.add(M(ball(r),F,s*x,y,.02,0,0,0,[1,1,.55]),M(ball(r*.62),L,s*x,y,-.04,0,0,0,[1,1,.55]));h.add(M(ball(1),mat(0x2a2830,{rough:.3,clear:.6}),0,.24,-.4,0,0,0,[.075,.115,.07]),M(ball(1),L,0,.11,-.3,0,0,0,[.13,.08,.08]),M(tube([[-.07,.11,-.375],[0,.09,-.385],[.07,.11,-.375]],.009),ink()))}},
 Lion:{f:[0xf0b148,0xffe9bd,0xa8501e],b:'Bear',a:{...std(.13,.32),n:{y:.2,z:-.47}},head(h,F,L,D){seq(15,(i,a)=>h.add(M(ball(1),D,sin(a)*.4,.26+cos(a)*.4,.06,0,0,-a,[.13,.17,.13])));seq(11,(i,a)=>h.add(M(ball(1),D,sin(a+.3)*.32,.28+cos(a+.3)*.34,.2,0,0,0,[.16,.16,.16])));for(const s of[-1,1])h.add(M(ball(.095),F,s*.26,.56,-.02,0,0,0,[1,1,.6]),M(ball(.055),L,s*.26,.56,-.06,0,0,0,[1,1,.6]),M(ball(1),L,s*.055,.165,-.36,0,0,0,[.09,.075,.09]));h.add(M(extrude([[-.05,.03],[.05,.03],[0,-.035]],.02,.012),mat(0x7a3524,{rough:.3,clear:.6}),0,.24,-.43),M(ball(1),L,0,.09,-.32,0,0,0,[.07,.05,.07]))}},
 Dog:{f:[0xf3e3c8,0xffffff,0x8a5230],b:'Fox',a:{...std(.14,.32),n:{y:.22,z:-.48}},head(h,F,L,D){for(const s of[-1,1])h.add(M(ball(1),D,s*.37,.3,.0,0,0,s*.22,[.075,.25,.14]),M(ball(1),L,s*.06,.16,-.35,0,0,0,[.1,.085,.11]));h.add(M(ball(1),D,.15,.35,-.235,.1,-.4,0,[.12,.135,.1]),M(ball(1),mat(INK,{rough:.15,clear:1}),0,.235,-.45,0,0,0,[.062,.044,.04]),M(ball(1),PL(0xff7f92),0,.07,-.38,.25,0,0,[.05,.075,.02]),M(tube([[-.09,.14,-.45],[-.045,.11,-.46],[0,.14,-.46],[.045,.11,-.46],[.09,.14,-.45]],.009),ink()))}},
 Owl:{f:[0x8a6248,0xf6e3c0],b:'Duck',a:{e:{x:.15,y:.31,z:-.33,r:.078},n:{y:.18,z:-.44},h:{y:.5,z:.02,s:1}},big:1,head(h,F,L){for(const s of[-1,1])h.add(M(ball(1),L,s*.15,.31,-.26,0,-s*.35,0,[.17,.18,.1]),M(cone(.1,.24,20),F,s*.25,.61,.0,0,0,-s*.4));h.add(M(cone(.055,.13,16),PL(0xf29a2e),0,.2,-.42,PI+.35))}},
 Sheep:{f:[0x4c4550,0xfff8ea],b:'Bunny',a:{...std(.13,.3),n:{y:.16,z:-.42},h:{y:.56,z:0,s:1}},head(h,F,L){for(const[n,y,r]of[[13,.44,.3],[9,.57,.2],[1,.64,0]])seq(n,(i,a)=>h.add(M(ball(.115,16),L,sin(a)*r,y,cos(a)*r+.03)));seq(9,i=>{const a=(i/8-.5)*3.6+PI;h.add(M(ball(.125,16),L,-sin(a)*-.33,.25,-cos(a)*.3))});for(const s of[-1,1])h.add(M(ball(1),F,s*.43,.35,-.03,0,0,-s*.35,[.15,.065,.05]));h.add(M(ball(1),fur(lt(F.color.getHex(),.25)),0,.15,-.32,0,0,0,[.13,.1,.1]),M(ball(1),PL(0xffa0aa),0,.2,-.415,0,0,0,[.04,.024,.02]),M(tube([[-.05,.12,-.415],[0,.1,-.425],[.05,.12,-.415]],.009),ink()))}},
 Elephant:{f:[0x93a7c4,0xf5bcc4],b:'Panda',a:{...std(.15,.33),n:{y:.1,z:-.44}},head(h,F,L){for(const s of[-1,1])h.add(M(ball(1),F,s*.45,.32,.06,0,-s*.3,s*.12,[.25,.3,.05]),M(ball(1),L,s*.44,.31,.015,0,-s*.3,s*.12,[.18,.22,.04]),M(cap(.03,.08),PL(0xfffbe8),s*.14,.08,-.36,.6,0,s*.25));seq(16,i=>{const t=i/15;h.add(M(ball(.095-.04*t,18),F,-.14*max(0,t-.45)*2,.23-.34*sin(t*2.1),-.34-.2*t))})}},
 Monkey:{f:[0x7a4a2c,0xf3cfa0],b:'Bear',a:{...std(.115,.33),n:{y:.17,z:-.44}},head(h,F,L){for(const s of[-1,1])h.add(M(ball(1),F,s*.41,.29,.02,0,0,0,[.12,.13,.06]),M(ball(1),L,s*.42,.29,-.03,0,0,0,[.08,.09,.04]),M(ball(1),L,s*.105,.33,-.265,0,-s*.3,0,[.13,.15,.09]),M(ball(1),ink(),s*.024,.225,-.425,0,0,0,[.012,.01,.01]));h.add(M(ball(1),L,0,.16,-.3,0,0,0,[.2,.135,.13]),M(tube([[-.11,.15,-.4],[-.05,.11,-.43],[.05,.11,-.43],[.11,.15,-.4]],.01),ink()),...[-.5,0,.5].map(a=>M(ball(1),F,a*.1,.65,-.03,0,0,-a,[.035,.075,.035])))}},
 Penguin:{f:[0x2b3448,0xffffff],b:'Duck',a:{...std(.13,.31),n:{y:.18,z:-.46}},head(h,F,L){for(const s of[-1,1])h.add(M(ball(1),L,s*.12,.27,-.225,0,-s*.3,s*.15,[.155,.2,.13]),M(ball(1),mat(0xffa27a,{rough:.9}),s*.24,.16,-.27,0,-s*.7,0,[.045,.03,.02]));h.add(M(ball(1),L,0,.1,-.24,0,0,0,[.2,.12,.12]),M(ball(1),PL(0xff9a2e),0,.215,-.4,.1,0,0,[.075,.032,.1]),M(ball(1),PL(0xe07a1c),0,.19,-.39,.1,0,0,[.06,.025,.08]))}},
};
const isFur=m=>m.customProgramCacheKey?.()==='plushfur',tri=(m,keep)=>{const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone(),p=g.attributes.position,I=[];for(let i=0;i<p.count;i+=3)if(keep((p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3))I.push(i,i+1,i+2);g.setIndex(I);m.geometry=g};
async function animal(kind,f,team,orig){const A=AN[kind],base=A.b||kind,t=(await import(`../js/characters/${base}.js`)).default.build({team}),P=t.parts,H=P.head,B=AN[base];
 if(!orig)for(const o of B.off?.(P)||[])o.removeFromParent();
 if(B.cut&&!orig)H.traverse(m=>{if(!m.isMesh||m.parent===P.eyes?.open)return;const c=m.material.color.getHex(),r=m.material.roughness;if(c===team||(c===0xfff6e0&&r>.6))m.visible=false;else if(c===0xf7dc92||c===0xffc53a)tri(m,(x,y)=>y<.45&&abs(x)<.36)});
 const F=f||A.f,main=F[0],light=F[1]??A.f[1],dark=F[2]??(f?dk(main,.55):A.f[2]);
 if(A.head){for(const c of[...H.children])H.remove(c);H.add(...buildPlush({fur:main,team}).parts.head.children);H.userData={R:.36,fur:fur(main)};const h=Gr();A.head(h,fur(main),fur(light),fur(dark??dk(main,.55)));H.add(h);
  P.eyes=eyes(H,{...A.a.e,r:A.big?.062:A.a.e.r,color:F[3]??0x2a1a10,white:!!A.big})}
 const from=B.f,to=[main,light,dark];if(f||A.b)t.root.traverse(m=>{if(!m.isMesh)return;if(isFur(m.material)){const i=from.indexOf(m.material.color.getHex());if(i>=0&&to[i]!==undefined&&!(A.head&&m.parent&&inside(m,H)))m.material=fur(to[i]);else if(base==='Panda'&&i<0&&m.material.color.getHex()===0x6a5a62&&dark)m.material=fur(lt(dark,.25))}
  else if(kind==='Frog'&&m.material.vertexColors&&abs(m.material.roughness-.46)<.01){m.geometry=m.geometry.clone();const c=m.geometry.attributes.color,q=new THREE.Color(),n=new THREE.Color(main),h={},a=new Float32Array(c.count*3);const hb=new THREE.Color(0x86c440),lb=.2126*hb.r+.7152*hb.g+.0722*hb.b;for(let i=0;i<c.count;i++){q.fromBufferAttribute(c,i);q.getHSL(h);if(h.h>.17&&h.h<.45&&h.s>.3){const l=(.2126*q.r+.7152*q.g+.0722*q.b)/lb;q.copy(n).multiplyScalar(min(1.5,l))}q.toArray(a,i*3)}m.geometry.setAttribute('color',new THREE.BufferAttribute(a,3))}});
 return{...t,A,main}}
const inside=(m,g)=>{for(let o=m;o;o=o.parent)if(o===g)return true;return false};

// ---- the stage ---------------------------------------------------------------------------------------------------------------------------------------------------
let S;const PX=288;
async function stage(){if(S)return S;const {RoomEnvironment}=await import('../vendor/addons/RoomEnvironment.js'),r=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(PX,PX);r.setClearColor(0,0);r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.12;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
 const s=new THREE.Scene();s.environment=new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(),.04).texture;s.environmentIntensity=.6;
 const sun=new THREE.DirectionalLight(0xffe9c8,3.1);sun.position.set(-2.2,4.4,-3.6);sun.target.position.set(0,1.1,0);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-1.2,right:1.2,top:1.2,bottom:-1.2,near:1,far:10});sun.shadow.radius=5;sun.shadow.bias=-.0006;sun.shadow.normalBias=.015;
 const rim=new THREE.DirectionalLight(0xffffff,3);rim.position.set(3,3.4,3.4);const rim2=new THREE.DirectionalLight(0xdfeaff,1.6);rim2.position.set(-3.4,1.6,2.6);const fill=new THREE.DirectionalLight(0xcfe0ff,.6);fill.position.set(3,1,-3);
 s.add(sun,sun.target,rim,rim2,fill,new THREE.HemisphereLight(0xffffff,0xd8c0a0,.45));return S={r,s,cam:new THREE.PerspectiveCamera(20,1,.1,30)}}
/** Centre, scale to `size`, turn, and put a thing in front of the chest, on the right of the picture. */
function hold(o,size,rot,pos){const g=new THREE.Group();g.add(o);o.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(o),d=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3()),k=size/max(d.x,d.y,d.z);o.position.sub(c);const w=new THREE.Group();w.add(g);g.scale.setScalar(k);g.rotation.set(0,rot[1],0);w.rotation.set(rot[0],0,rot[2]);w.position.set(...pos);return w}
async function build(id){const p=PEOPLE[id],t=await animal(p.a,p.f,p.t??C.red,p.orig),{head,body,armR,armL}=t.parts,a=t.A.a;const add=(par,o)=>o&&par.add(o);
 if(p.hat){const h=HAT[p.hat[0]](...p.hat.slice(1)),w=Gr(h);at(w,0,a.h.y+(p.hy||0),a.h.z,0,0,0,a.h.s);head.add(w)}
 for(const x of p.face||[])head.add(FACE[x[0]](a,...x.slice(1)));for(const x of p.ear||[])head.add(EAR[x[0]](...x.slice(1)));for(const x of p.neck||[])body.add(NECK[x[0]](...x.slice(1)));
 const E=t.parts.eyes,ez=a.e,skin=(x,y)=>-.36*sqrt(max(.1,1-(x/.39)**2-((y-.26)/.36)**2)),bz=p.a==='Frog'||p.a==='Croc'?-.27:null;
 const brow=(rz,dy=0)=>{for(const s of[-1,1]){const y=ez.y+ez.r*1.72+dy;head.add(M(cap(.02,.085),mat(t.A.f&&new THREE.Color(t.main).getHSL({}).l<.3?0xe8dccb:0x2a1c16,{rough:.8}),s*ez.x,y,(bz??skin(ez.x,y))-.022,0,-s*.3,PI/2+s*rz))}};
 if(p.look==='strict')brow(.42,-.012);if(p.look==='up')brow(-.3,.02);if(p.look==='sly'){brow(.25)}
 if(p.look==='happy'||p.look==='wink'){const sides=p.look==='wink'?[1]:[-1,1];if(p.look==='happy')E.open.visible=false;else E.open.traverse(m=>m.isMesh&&tri(m,x=>x<0));
  for(const s of sides)head.add(M(new THREE.TorusGeometry(ez.r*1.05,.017,8,18,PI),ink(),s*ez.x,ez.y-.02,(bz?ez.z-.03:min(ez.z,skin(ez.x,ez.y))-.02),0,-s*.3))}
 if(p.look==='half'||p.look==='sly')for(const s of[-1,1])head.add(M(new THREE.SphereGeometry(1,20,10,0,T2,0,1.35),fur(dk(t.main,.86)),s*ez.x,ez.y,ez.z+.0,-.12,-s*.3,0,[ez.r*1.42,ez.r*1.5,ez.r*1.15]));
 // hand: a weapon, a card toy or a prop
 if(p.gun){const w=(await import(`../js/weapons/${p.gun}.js`)).default,g=w.build(k);w.anim?.(g,{t:.4,fire:0,spin:0,reload:-1,ammo:1,charge:0},.016);t.root.add(hold(g,p.gs||.8,[0,PI/2+(p.gy??.35),p.gr??-.95],p.gp||[-.34,.95,-.52]));armR.rotation.x=1.2;armL.rotation.set(1.15,0,.1)}
 if(p.card){const[f,n]=p.card,c=(await import(`../js/cards/art_${f}.js`)).default;const o0=c[n||Object.keys(c)[0]].build(k);t.root.add(hold(o0,p.gs||.6,[0,PI+(p.gy??-.25),p.gr??0],p.gp||[-.33,.94,-.54]));armR.rotation.x=1.2}
 if(p.toy){const o=TOY[p.toy[0]](...p.toy.slice(1));const l=p.left?-1:1;t.root.add(hold(Gr(o),p.gs||.54,[0,l*(p.gy??.25),p.gr??-.2*l],p.gp||[-.33*l,.93,-.54]));(p.left?armL:armR).rotation.x=1.25}
 return{t,p}}
const css=c=>'#'+new THREE.Color(c).getHexString();
/** Background: one clean colour, a soft light behind the head, and one big quiet shape so no two backdrops match. */
function back(g,n,c,d,kind){const G=g.createRadialGradient(n*.45,n*.36,n*.05,n*.5,n*.5,n*.78);G.addColorStop(0,css(lt(c,.26)));G.addColorStop(.55,css(c));G.addColorStop(1,css(dk(c,.66)));g.fillStyle=G;g.fillRect(0,0,n,n);if(!kind)return;g.fillStyle=css(d);g.globalAlpha=.9;
 if(kind==='sun'){g.beginPath();g.arc(n*.5,n*.47,n*.4,0,7);g.fill()}
 if(kind==='rays')for(let i=0;i<12;i++){const a=i/12*T2;g.beginPath();g.moveTo(n/2,n*.5);g.lineTo(n/2+n*cos(a),n*.5+n*sin(a));g.lineTo(n/2+n*cos(a+T2/24),n*.5+n*sin(a+T2/24));g.fill()}
 if(kind==='split'){g.beginPath();g.moveTo(0,n);g.lineTo(n,n*.12);g.lineTo(n,n);g.fill()}
 if(kind==='bars')for(let i=0;i<4;i++)g.fillRect(n*(.02+i*.26),0,n*.12,n);
 if(kind==='dots')for(let y=0;y<5;y++)for(let x=0;x<6;x++){g.beginPath();g.arc(n*(x*.22+(y%2?.0:.11)-.03),n*(y*.22+.06),n*.052,0,7);g.fill()}
 if(kind==='hill'){g.beginPath();g.ellipse(n*.5,n*1.0,n*.75,n*.45,0,0,7);g.fill()}
 g.globalAlpha=1}
export async function portrait(id){const{r,s,cam}=await stage(),{t,p}=await build(id),R=t.root,H=t.parts.head;R.rotation.y=p.yaw??.2;H.rotation.set(p.nod??-.02,(p.turn??0),p.tilt??.06);s.add(R);R.updateMatrixWorld(true);
 const b=new THREE.Box3().setFromObject(H),top=min(b.max.y,p.top??2.02),bot=p.bot??.7,h=max(.5,(top-bot)/2*1.05)*(p.zoom||1),y=(top+bot)/2+(p.y||0);const X=p.x??(p.toy||p.gun||p.card?-.075:0),d=h/Math.tan(10*PI/180);cam.position.set(X,y+.28,-d);cam.lookAt(X,y,0);cam.position.y=y+.3;cam.lookAt(X,y,0);
 r.render(s,cam);s.remove(R);
 const c=document.createElement('canvas');c.width=c.height=PX;const g=c.getContext('2d');back(g,PX,p.bg[0],p.bg[1]??lt(p.bg[0],.2),p.bg[2]);
 g.save();g.shadowColor='rgba(20,12,24,.42)';g.shadowBlur=PX*.045;g.shadowOffsetY=PX*.012;g.drawImage(r.domElement,0,0);g.restore();
 const out=(n,type,q)=>{const a=document.createElement('canvas');a.width=a.height=n;const x=a.getContext('2d');x.imageSmoothingQuality='high';x.filter='saturate(1.08) contrast(1.04)';x.drawImage(c,0,0,n,n);return a.toDataURL(type,q).split(',')[1]};
 return{jpg:out(128,'image/jpeg',.84),png:out(96,'image/png')}}
export async function atlas(list,cols){const c=document.createElement('canvas');c.width=cols*96;c.height=Math.ceil(list.length/cols)*96;const g=c.getContext('2d');for(let i=0;i<list.length;i++){const m=new Image();m.src='data:image/png;base64,'+list[i];await m.decode();g.drawImage(m,i%cols*96,(i/cols|0)*96)}return c.toDataURL('image/jpeg',.86).split(',')[1]}

// ---- the people: a animal · f fur [main, light, dark] · t outfit · bg [colour, second, pattern] · hat face ear neck · gun card toy · look -------------------------
export const PEOPLE={
lead:{a:'Lion',t:0x2f8bff,bg:[0x2b5fb8,0x4c86e0,'rays'],hat:['crown'],neck:[['whistle',0xef4b3f]],look:'up',yaw:-.12,tilt:-.05},
criticfeel:{a:'Cat',f:[0x6f7a8c,0xf3f1ec,0x454e60],t:0x8a2f3f,bg:[0xd9b04a,0xf0cf78,'split'],hat:['wig'],toy:['gavel'],look:'strict',yaw:.15,tilt:.04},
criticlook:{a:'Fox',f:[0xf4f3f0,0xffffff,0x9aa4b5],t:0x26262e,bg:[0xb8324a,0xd14d63,'sun'],face:[['monocle']],hat:['beret',0x26262e],look:'strict',yaw:-.2,tilt:.1},
criticui:{a:'Panda',f:[0xd9743c,0xffe6c8,0x40231a],t:0x1fb5a3,bg:[0x14695f,0x1f8a7d,'bars'],face:[['square',0xffffff]],toy:['clipboard'],look:'strict',tilt:-.08},
criticperf:{a:'Bear',f:[0x2e2b33,0xb89a80,0x1d1b22],t:0xef4b3f,bg:[0xc9ced6,0xffffff,'sun'],hat:['ushanka',0x5a4636,0xb08a62],toy:['stopwatch',0xef4b3f],look:'strict'},
criticcards:{a:'Owl',f:[0x5a4a86,0xe9dcff],t:0x6b3aa8,bg:[0xf2c14e,0xf8da8a,'rays'],face:[['glasses',0xffc53a]],toy:['cards'],look:'strict',tilt:.05},
clouds:{a:'Bear',f:[0xf3f1ee,0xffffff,0xb9c6d8],t:0x4db8ff,bg:[0x4f9ddb,0xbfe0f7,'hill'],hat:['prop',0x4db8ff,0xffd84a],look:'up',yaw:-.18,tilt:.12},
people:{a:'Monkey',f:[0xc98a5a,0xf6dcc0,0x7a4a2e],t:0x6b4a34,bg:[0xd7c3a5,0xefe0c6,'sun'],hat:['bandana',0xe26d3f],face:[['smudge',0xc98a5a,0xf6dcc0]],look:'happy',tilt:-.1},
wobble:{a:'Frog',f:[0xff7fb6],t:0x7f5bd6,bg:[0xb9f0d0,0x8be0b4,'dots'],hat:['party',0x7f5bd6,0xffd84a],look:'happy',tilt:.26},
customizer:{a:'Cat',f:[0xffd9e6,0xffffff,0xd98aa8],t:0x26262e,bg:[0xe8508a,0xf58cb4,'bars'],hat:['bow',0xffd84a],face:[['lash']],look:'wink',tilt:-.14},
musicback:{a:'Dog',f:[0x4a5a8c,0xdfe6ff,0x2b3560],t:0xffb52e,bg:[0x2a2440,0x5a3f9a,'rays'],face:[['shades']],neck:[['bowtie',0xffb52e]],look:'up',yaw:.24,tilt:.1},
gunplay:{a:'Croc',f:[0x8a7a4a],t:0x3a4050,bg:[0xe8603a,0xf59a6a,'split'],hat:['cowboy',0x3a2a22],gun:'Magnum',gs:.62,look:'sly'},
balance:{a:'Owl',f:[0xc9a26a,0xfff0d8],t:0x2f7a4c,bg:[0x9ad0a8,0xc9ecd0,'sun'],hat:['grad'],face:[['three']],neck:[['tie',0xef4b3f]],look:'strict',tilt:-.04},
desktop:{a:'Penguin',f:[0x3a4a5c,0xf6f6f4],t:0xff8a2a,bg:[0x8a94a8,0xc3cad8,'bars'],hat:['hard',0xffffff,true],look:'up',tilt:.08},
smooth:{a:'Fox',f:[0x58c4c0,0xf4fffd,0x2a7a78],t:0xef4b3f,bg:[0xfff1d6,0xffd257,'rays'],hat:['race',0xef4b3f],toy:['stopwatch',0x2f8bff],look:'sly',tilt:.05},
feedrelay5:{a:'Duck',t:0x2f7a4c,bg:[0x5c8a5a,0x8fbf86,'hill'],hat:['mail',0x2f7a4c],toy:['envelope'],yaw:-.2,tilt:-.08},
dof:{a:'Bunny',f:[0xb9c4d6,0xffffff,0x7b89a5],t:0x3b4a6b,bg:[0x7fb8a0,0xa9d6c2,'dots'],toy:['camera'],look:'wink',tilt:.12},
squeaker:{a:'Mouse',f:[0xf6efe2,0xff9fae],t:0xffb52e,bg:[0x2aa7e8,0x6cc8f5,'split'],toy:['megaphone',0xef4b3f],gy:1.75,gr:-.45,gs:.6,look:'happy',tilt:-.1},
portraits:{a:'Bunny',f:[0x7a4a35,0xf6ddc0,0x4d2b1e],t:0xef4b3f,bg:[0xf6a6b8,0xffd0da,'sun'],hat:['beret',0xef4b3f],face:[['smudge',0xffd84a,0x4db8ff]],toy:['palette'],look:'up',tilt:.1},
feedrelay4:{a:'Frog',f:[0x3f8f5c],t:0x2f6fc4,bg:[0xf0e2bd,0xd9c48c,'hill'],hat:['mail',0x2f6fc4],toy:['envelope'],yaw:-.15,tilt:.05},
plush:{a:'Bear',f:[0xf08fb0,0xffe3ec,0xc65a84],t:0x1fb5a3,bg:[0xf7e3bd,0xf0c98a,'dots'],hat:['flower',0xffffff],toy:['needle',0xef4b3f],look:'happy',tilt:.1},
PewPistol:{a:'Dog',t:0xef4b3f,bg:[0x58b7ea,0x8fd2f5,'sun'],hat:['cowboy',0x9a6234],gun:'PewPistol',look:'sly',gs:.62},
BananaBlaster:{a:'Monkey',t:0xff7fb6,bg:[0x1c8f86,0x33b3a6,'rays'],hat:['flower',0xff7fb6],gun:'BananaBlaster',look:'happy'},
PopcornSMG:{a:'Penguin',t:0xef4b3f,bg:[0xfff0d8,0xe2503f,'bars'],hat:['fez'],gun:'PopcornSMG',look:'up'},
Zapper:{a:'Cat',f:[0x2c2c36,0xd7d9e6,0x16161c],t:0xffd84a,bg:[0x2fb6d6,0x7adcf0,'split'],hat:['antenna',0xffd84a],gun:'Zapper',tilt:-.1},
PlasmaRifle:{a:'Koala',f:[0x8d7bd0,0xeee6ff],t:0x35d0e0,bg:[0x1e2c55,0x2f4587,'sun'],face:[['visor',0x39e6ff]],gun:'PlasmaRifle'},
GumballCannon:{a:'Pig',t:0x4db8ff,bg:[0x8fdcc0,0xc4f0de,'dots'],hat:['party',0x8a5cf0,0xffd84a],gun:'GumballCannon',look:'happy'},
Flamethrower:{a:'Croc',f:[0xd8452f,0xffd49a,0x8a2018],t:0xffb52e,bg:[0x3a3338,0x57464a,'rays'],face:[['weld',0x7a4625]],gun:'Flamethrower'},
PumpShotgun:{a:'Bear',f:[0x9d8f82,0xe6dccd,0x6b5f55],t:0x7a4625,bg:[0x2f6b46,0x468a5e,'hill'],hat:['cap',0xc2402f],face:[['mous',0xf3efe6]],gun:'PumpShotgun',look:'strict'},
LaserKatana:{a:'Fox',f:[0x3c3752,0xf0e8ff,0x211e30],t:0xef4b3f,bg:[0xf29ab5,0xf9c4d3,'split'],hat:['sweat',0xef4b3f],gun:'LaserKatana',gs:1.05,gr:-1.2,gp:[-.4,.98,-.46],look:'strict'},
Longshot:{a:'Owl',f:[0xf0f1f6,0xffffff],t:0x5b7a4a,bg:[0x6f8f5b,0x8cac74,'bars'],hat:['bucket',0x5b7a4a,0x3c5432],gun:'Longshot',gs:1,gp:[-.34,.9,-.5],look:'half'},
Minigun:{a:'Elephant',t:0x3fc16b,bg:[0xf08a30,0xf8ab60,'rays'],face:[['aid']],hat:['bandana',0xef4b3f],gun:'Minigun',look:'strict'},
AssaultRifle:{a:'Dog',f:[0x5b4636,0xe3cfb4,0x33261d],t:0x6b8e4a,bg:[0xe6cf9a,0xd4b676,'split'],hat:['cap',0x5d7a3e,0x3c5228,1],gun:'AssaultRifle'},
PirateCannon:{a:'Croc',t:0xef4b3f,bg:[0x2a9fb8,0x57c3d6,'hill'],hat:['tricorn'],hy:.13,face:[['patch']],gun:'PirateCannon'},
WarHammer:{a:'Lion',f:[0xe0a070,0xffe6cc,0xd84a20],t:0x2f6fc4,bg:[0x7f95ad,0xa7b9cc,'sun'],hat:['viking'],gun:'WarHammer',gs:.95,gr:-1.15,gp:[-.36,.94,-.5],look:'strict'},
RocketLauncher:{a:'Pig',f:[0xb8705c,0xf0b8a4],t:0xff8a2b,bg:[0xffd23f,0xffe588,'split'],hat:['race',0x2f7fea],gun:'RocketLauncher',gs:.9},
FrostStaff:{a:'Penguin',f:[0x6fb8e6,0xffffff],t:0xffffff,bg:[0x27509a,0x3a6cc0,'dots'],hat:['wool',0xffffff,0x9fd8f7],gun:'FrostStaff',gs:1.15,gr:-1.35,gp:[-.4,.86,-.45],look:'half'},
FlameStaff:{a:'Lion',f:[0xffc04a,0xfff0c4,0xe03a1c],t:0x8a2018,bg:[0x5a1f26,0x8a2f2c,'rays'],gun:'FlameStaff',gs:1.15,gr:-1.2,gp:[-.31,.9,-.52],look:'sly',face:[['glasses',0x2a1a16]]},
StormStaff:{a:'Elephant',f:[0x6470b8,0xc9b8f0],t:0xffc93a,bg:[0xffcf3a,0xffe27a,'rays'],hat:['wizard',0x2b3270],gun:'StormStaff',gs:1.2,gr:-1.2,gp:[-.36,.92,-.5]},
Vortex:{a:'Cat',f:[0x7a58c4,0xe8dcff,0x4a3486],t:0x2a2440,bg:[0x15132b,0x6b5bd0,'dots'],hat:['wizard',0x5a38a8],gun:'Vortex',look:'up'},
ThrowingKnives:{a:'Fox',f:[0x7f8ea6,0xf0f3f8,0x3a4354],t:0x26262e,bg:[0xc8372f,0xe05a4c,'bars'],face:[['patch',0x1c1816]],hat:['bandana',0x26262e],gun:'ThrowingKnives',gs:.6,look:'sly'},
Twins:{a:'Bunny',f:[0xfbe7c0,0xffffff,0xe08a3c],t:0x24407a,bg:[0x29b0a4,0x67d0c5,'sun'],hat:['cowboy',0xd8402f,0xffffff],gun:'Twins',gs:.7,look:'wink',tilt:-.1},
Magnum:{a:'Koala',t:0x8a5a34,bg:[0xf07a3a,0xf9a55c,'hill'],hat:['cowboy',0x26222a,0xc9a24a],gun:'Magnum',gs:.65,look:'strict'},
Tripler:{a:'Mouse',t:0x35d0e0,bg:[0x8447c2,0xa670dd,'rays'],face:[['stars',0xffd84a]],gun:'Tripler'},
Sticky:{a:'Frog',f:[0xf08c2e],t:0x3fc16b,bg:[0x3c9a4e,0x62b870,'dots'],hat:['bucket',0x2f7a8a,0xffd84a],gun:'Sticky'},
Ripper:{a:'Croc',f:[0x3f86cc,0xe4f0fa,0x285a92],t:0xffb52e,bg:[0xb5552e,0xd07848,'split'],hat:['hard',0xffc62e,1],gun:'Ripper'},
Spear:{a:'Monkey',f:[0xc98a3c,0xffe6bc],t:0x1fb5a3,bg:[0xb94a34,0xd66f52,'sun'],hat:['sweat',0x2e9d5c,0xffd84a],gun:'Spear',gs:1.05,gr:-1.12,gp:[-.33,1.0,-.52]},
Cluster:{a:'Sheep',t:0xef4b3f,bg:[0xb7a0e8,0xd3c4f5,'split'],hat:['hard',0xff7a22],gun:'Cluster',look:'up'},
RayGun:{a:'Duck',f:[0xff9ec4,0xffe6f0],t:0xaab4c2,bg:[0x22306b,0xd8dcff,'dots'],hat:['antenna',0x7dff9a],gun:'RayGun',gs:.62},
art00:{a:'Elephant',f:[0xf0a4b8,0xffdbe4],t:0x2f8bff,bg:[0xf5d96b,0xfbeaa4,'sun'],ear:[['pencil']],card:['00','GlassCannon'],look:'happy'},
art01:{a:'Dog',f:[0xffffff,0xffffff,0x2a2a32],t:0xef4b3f,bg:[0xe0483c,0xf07466,'dots'],hat:['beret',0x2f6fd0],card:['01','GoombaStomp']},
art02:{a:'Owl',f:[0x2f9c98,0xe0f7ee],t:0xffb52e,bg:[0xf27a62,0xf9a48f,'rays'],hat:['flower',0xffd84a,0x7a4625],card:['02','GroundSlam']},
art03:{a:'Cat',f:[0x8a5638,0xffe9d2,0x4a2a1a],hat:['bandana',0xffc93a],t:0x3fc16b,bg:[0x3a6fd0,0x6493e6,'hill'],ear:[['brush',0xef4b3f]],face:[['smudge',0xef4b3f,0x4db8ff]],card:['03','Deadeye']},
art04:{a:'Fox',t:0x2e8b57,bg:[0x9fd17a,0xc3e6a6,'rays'],hat:['bow',0x1f8a50],card:['04','BubbleShield'],look:'wink'},
art05:{a:'Bear',f:[0x5a3a28,0xd8ad80,0x38241a],t:0xffd84a,bg:[0xf5a52e,0xfbc468,'bars'],face:[['glasses',0xef4b3f]],ear:[['pencil',0x3fa9f0]],card:['05','SpringLegs']},
art06:{a:'Bunny',f:[0xffffff,0xffffff,0xf2a6b8],t:0xff78b9,bg:[0x6cc3f0,0xa9dff8,'hill'],hat:['bow',0xff5f9e],card:['06','BigBullets'],look:'happy'},
art07:{a:'Duck',f:[0xffffff,0xf2f2f2],t:0x7c4bc4,bg:[0x177a78,0x2b9c98,'split'],hat:['beret',0x7c4bc4],card:['07','LuckyDraw'],look:'half'},
art08:{a:'Frog',f:[0xd8442f],t:0xffffff,bg:[0xffd766,0xffe9a4,'rays'],hat:['straw',0xf1cf78,0x2e9d5c],card:['08','VacuumGuard']},
art09:{a:'Koala',f:[0xd9b48a,0xfff4e0],t:0xa65cf0,bg:[0x7a2f5c,0x9c4a7b,'sun'],face:[['smudge',0x35d0e0,0xffd84a]],hat:['beret',0xffc93a],card:['09',0],look:'up'},
art10:{a:'Owl',f:[0x8a6248,0xf6e3c0],t:0xef4b3f,bg:[0x8adbb0,0xb9eed0,'sun'],hat:['sprout'],card:['10','BuddyDrone'],look:'happy'},
art11:{a:'Mouse',f:[0xa06a44,0xf6b8a0],t:0x2f8bff,bg:[0xff9c5a,0xffbd8c,'dots'],hat:['beret',0x2f7d4a],card:['11','Homing'],tilt:-.08},
surf0:{a:'Sheep',f:[0x57503f,0x9ed65a],t:0xffffff,bg:[0xcfe9f7,0xffffff,'hill'],hat:['flower',0xffffff],toy:['snow',0x8fd0f5],look:'happy'},
surf1:{a:'Elephant',f:[0xa8a49c,0xd8c4b4],t:0xb5533a,bg:[0xa8452f,0xc76a50,'split'],hat:['hard',0xffffff],toy:['trowel']},
surf2:{a:'Bear',f:[0xd9a35e,0xfbe3b8,0xa8703a],t:0x3f8f5c,bg:[0x5d3b26,0x7c543a,'bars'],hat:['wool',0xe8b23a,0x3f8f5c],toy:['saw'],gs:.62,look:'wink'},
surf3:{a:'Panda',f:[0xb9bec8,0xe6e8ee,0x4a4f5c],t:0xff8a2b,bg:[0x4b515e,0xffc62e,'bars'],hat:['cone'],toy:['anvil'],look:'strict'},
Bear:{a:'Bear',orig:1,t:0x2f8bff,bg:[0xffc24d,0xffdb91,'sun'],look:'happy',yaw:.3,tilt:.12},
Cat:{a:'Cat',orig:1,t:0xa65cf0,bg:[0xffb3a0,0xffd2c6,'rays'],look:'wink',tilt:-.12},
Bunny:{a:'Bunny',orig:1,t:0x3fc16b,bg:[0xf3e6ff,0xd9bdf5,'dots'],tilt:-.08,look:'up'},
Fox:{a:'Fox',orig:1,t:0x2f8bff,bg:[0x3f3a78,0x5d57a6,'split'],look:'sly',yaw:.35},
Panda:{a:'Panda',orig:1,t:0xef4b3f,bg:[0x6fbf6a,0x9ada92,'bars'],tilt:.1},
Frog:{a:'Frog',orig:1,t:0xffc93a,bg:[0x5b8fb8,0x8fb8d6,'bars'],tilt:.08},
Duck:{a:'Duck',orig:1,t:0x2f5fc4,bg:[0xf06a54,0xf9958a,'sun'],look:'up'},
Croc:{a:'Croc',orig:1,t:0xa65cf0,bg:[0xc9e05a,0xe2f09a,'split'],yaw:.3},
mapCastle:{a:'Dog',f:[0x9aa0ae,0xf2f3f6,0x5c6272],t:0xa8433a,bg:[0x6a4a9c,0x8a68be,'hill'],hat:['knight'],toy:['castle'],gs:.62},
mapNeonYard:{a:'Cat',f:[0xffffff,0xffffff,0x35c9e6],t:0xff5fa8,bg:[0x1b1a2e,0x3b2f66,'bars'],face:[['shades']],toy:['sign'],gs:.62},
mapFrostLine:{a:'Penguin',f:[0x39404f,0xffffff],t:0xef4b3f,bg:[0xf0a898,0xfbd2c4,'hill'],hat:['wool',0xd8402f,0xffffff],toy:['globe'],gp:[-.28,.98,-.57]},
mapSuburb:{a:'Duck',f:[0x3f7f58,0xf3ead2],t:0xff78b9,gs:.46,gy:-.12,gp:[-.29,.98,-.56],bg:[0x8fd0f2,0x74c26a,'hill'],hat:['straw'],toy:['house'],look:'happy'},
mapStadium:{a:'Monkey',f:[0x4a3a34,0xe8bf94],t:0xffc93a,bg:[0x3aa35a,0x54bd72,'bars'],hat:['cap',0xffffff,0xef4b3f],toy:['football'],look:'up'},
physics:{a:'Owl',f:[0x7d8798,0xe9edf4],t:0x2f6fc4,bg:[0xef8fae,0xf7b8cb,'split'],face:[['square',0x24242c]],toy:['magnet']},
movement:{a:'Bunny',f:[0xf2934a,0xfff0dc,0xb8551e],t:0x2f8bff,bg:[0xd9f0ff,0x8cc8f2,'rays'],hat:['sweat',0xffffff,0xef4b3f],neck:[['medal',0x2f6fd0]],look:'strict',yaw:-.25},
stats:{a:'Elephant',f:[0x4fae9e,0xc4f0e2],t:0xa65cf0,bg:[0xe6d2ff,0xcdaef5,'dots'],face:[['glasses',0x4a2616]],toy:['chart']},
combat:{a:'Croc',f:[0x5a616e,0xd7dbe2,0x363c47],t:0xef4b3f,bg:[0xd9dfe6,0xef6a5c,'rays'],face:[['patch',0xb8322a]],toy:['target'],look:'strict'},
match:{a:'Duck',f:[0xf08a3a,0xffe0b8],t:0x24407a,bg:[0xfff0b8,0xffd84a,'split'],hat:['cap',0x24407a],neck:[['whistle',0xef4b3f]],toy:['flag'],gs:.6},
nav:{a:'Dog',f:[0xc4d4e4,0xffffff,0x3f6a92],t:0xc9b07a,bg:[0xf0883a,0xf8ad6c,'hill'],hat:['bucket',0xcdb27c,0x6b4a2a],toy:['compass'],look:'up'},
bot:{a:'Mouse',f:[0x8fd6bd,0xffc4c4],t:0x5b6270,bg:[0x56607a,0x737fa0,'dots'],hat:['antenna',0xff5a4a],toy:['robot'],look:'half'},
puppet:{a:'Cat',f:[0xe6cfae,0xfffaf0,0x8a6a50],t:0x26262e,bg:[0x8f1f36,0xb23a50,'bars'],hat:['beret',0x8f1f36],toy:['mask'],look:'happy'},
viewmodel:{a:'Bear',f:[0x7d5a86,0xe9d4ee,0x553a5e],t:0xffb52e,bg:[0x9ad0d6,0xc2e6ea,'split'],hat:['hard',0x2f7fea],face:[['mous',0x3a2430]],toy:['wrench'],gs:.6},
camera:{a:'Frog',f:[0x35b4c4],t:0x26262e,bg:[0xf59a8a,0xfcc0b4,'sun'],hat:['cap',0x26262e,0x26262e,1],toy:['slate']},
shrine:{a:'Owl',f:[0x3d3558,0xd8c8f5],t:0xffc93a,bg:[0xa858c8,0xc684e0,'dots'],hat:['wizard',0xb8306a],toy:['box',0xef4b3f],look:'up'},
engine:{a:'Lion',f:[0xf6dca0,0xfff6e0,0xc89a4a],t:0x26262e,bg:[0x3b3b48,0xffd766,'sun'],toy:['bulb'],look:'happy'},
input:{a:'Pig',f:[0xffc9a8,0xffe4d2],t:0x8a5cf0,bg:[0x5a48b8,0x7a68d8,'split'],ear:[['mic',0x35d0a0]],toy:['gamepad'],look:'up'},
particles:{a:'Bunny',f:[0xc79be8,0xfaf0ff,0x8a5cc0],t:0xff78b9,bg:[0xffe27a,0xfff2ba,'sun'],hat:['halo'],toy:['sparkle',0xff9130],look:'happy',tilt:-.12},
muzzle:{a:'Croc',f:[0xf0a02e,0xfff0c8,0xb86a14],t:0x3a3f4a,bg:[0x8a2a2a,0xb84436,'dots'],hat:['hard',0x3a3f4a],toy:['torch',0xef4b3f],gs:.58},
shots:{a:'Fox',f:[0x9a5a38,0xffe4c4,0x4a2818],t:0xffd84a,bg:[0x36b3a0,0x6fd0c0,'rays'],hat:['cap',0xffd84a,0xef4b3f],toy:['bolt'],look:'sly'},
impacts:{a:'Penguin',f:[0x7a4a3a,0xffe8d0],t:0x6b8e4a,bg:[0xc2b59a,0xdad0ba,'dots'],hat:['pan'],toy:['bricks'],look:'strict'},
blast:{a:'Fox',f:[0xf27aa6,0xffeaf2,0x8f2a58],t:0x2a2a34,bg:[0xffb02e,0xffd27a,'rays'],face:[['weld',0x4a2616,1]],toy:['bomb'],look:'wink'},
hits:{a:'Dog',f:[0xe07a4a,0xffeeda,0xb04a22],t:0x3fc16b,bg:[0xa9c4f0,0xcfdefa,'split'],face:[['aid']],toy:['heart'],look:'happy'},
trails:{a:'Duck',f:[0x5aa9e6,0xe2f3ff],t:0xffffff,bg:[0xf4d3b0,0xfbe8d2,'hill'],face:[['snorkel']],toy:['feather',0xef4b3f]},
auras:{a:'Sheep',f:[0x6a4f8a,0xf0d8ff],t:0x35d0e0,bg:[0x4f8fd8,0x7fb2ea,'sun'],hat:['halo'],toy:['bubble'],look:'happy',tilt:.12},
sfxmove:{a:'Koala',f:[0x7cb083,0xf0f7e6],t:0xff8a2b,bg:[0xf5c9a0,0xfbe0c6,'rays'],ear:[['phones',0xff8a2b]],toy:['spring'],look:'half'},
sfxcombat:{a:'Bear',f:[0xc2402f,0xffcfa8,0x7f2218],t:0x26262e,bg:[0x9fb4c8,0xc6d4e2,'rays'],ear:[['phones',0xffd84a]],toy:['drum',0x2f7fea],look:'happy'},
sfxui:{a:'Mouse',f:[0xe8b850,0xffd9b0],t:0x7c4bc4,bg:[0x2f7d5c,0x4a9c7a,'sun'],ear:[['phones',0xef4b3f]],neck:[['bowtie',0xef4b3f]],toy:['bird',0x4db8ff],look:'up'},
ambience:{a:'Frog',f:[0xb8d84a],t:0x7a4625,bg:[0x4a6a8f,0x6a8cb4,'dots'],hat:['night',0x8a5cf0],toy:['leaf',0x2f9c5a],look:'half'},
musicmenu:{a:'Cat',f:[0x58c0b0,0xf0fff8,0x2f8a80],t:0xffffff,bg:[0x9c5fd0,0xbd8ae6,'split'],neck:[['pearls']],hat:['bow',0xffd84a],toy:['note',0xff7fb6],look:'happy'},
musicbattle:{a:'Lion',f:[0xc9864a,0xffe2ba,0x4a2c22],t:0xef4b3f,bg:[0x2f8f6a,0x4fb08a,'bars'],face:[['shades']],toy:['horn'],gs:.62},
uikit:{a:'Mouse',f:[0xd8d2ea,0xffc0d0],t:0x1fb5a3,bg:[0xe8604a,0xf48a76,'hill'],face:[['glasses',0x24407a]],neck:[['pearls',0xffe0ea]],toy:['button',0xffb52e]},
menu:{a:'Penguin',f:[0x2b3448,0xffffff],t:0xffb52e,bg:[0xd8a24a,0xecc27c,'dots'],hat:['top'],face:[['mous',0x2a1c16]],neck:[['bowtie',0xef4b3f]],toy:['book',0x8f1f36]},
hud:{a:'Owl',f:[0xe0913a,0xfff0d0],t:0x24407a,bg:[0x24565c,0x37767c,'rays'],face:[['visor',0x5dffb0]],toy:['screen'],gp:[-.3,.97,-.56],look:'strict'},
draft:{a:'Fox',f:[0x5aa886,0xeafaf0,0x2a5c48],t:0xef4b3f,bg:[0x7a1f2a,0x9c3540,'dots'],hat:['fez',0x24407a],neck:[['bowtie',0xffd84a]],toy:['cards'],look:'wink'},
results:{a:'Sheep',f:[0xf6d0b8,0xffb8d6],t:0xffc93a,bg:[0x3aa0b8,0x67c0d4,'rays'],hat:['bow',0xef4b3f],toy:['trophy'],face:[['lash']],look:'up'},
playground:{a:'Monkey',f:[0x8f9bb0,0xffdcc4],t:0x3fc16b,bg:[0xffa6c9,0xffcde0,'bars'],hat:['prop',0xef4b3f,0x2f7fea],toy:['stick'],look:'happy'},
settings:{a:'Koala',f:[0x5f6a7c,0xe4e8ee],t:0xffd84a,bg:[0xa8c84a,0xc9de86,'sun'],face:[['loupe']],toy:['cog'],look:'half'},
banners:{a:'Croc',f:[0x8a5cc8,0xf3e2ff,0x5c3a92],t:0x3fc16b,bg:[0xf7efe0,0xf2c94c,'bars'],hat:['party',0xef4b3f,0xffffff],toy:['banner'],gs:.58},
feedrelay:{a:'Sheep',f:[0x3a3f52,0xffffff],t:0x2f6fc4,bg:[0x8fc7e8,0xc2e2f5,'bars'],hat:['mail',0x2f6fc4],face:[['glasses',0xef4b3f]],toy:['envelope',0xffe8a8]},
criticmodes:{a:'Penguin',f:[0x5a2f6a,0xffeefa],t:0x26262e,bg:[0xf2694a,0xf9967c,'split'],neck:[['whistle',0xffd84a]],hat:['cap',0xffffff,0x26262e],toy:['clipboard',0x2f7fea],look:'strict'},
feedrelay2:{a:'Duck',f:[0xffe04a,0xfff6c4],t:0xef4b3f,bg:[0x4a4a8a,0x6a6ab4,'rays'],hat:['mail',0xef4b3f],toy:['envelope',0xffffff,0x2f7fea],look:'happy'},
feedrelay3:{a:'Panda',f:[0xeaf4ff,0xffffff,0x3a6fc0],t:0x3fc16b,bg:[0xffc7a6,0xffe0cf,'dots'],hat:['mail',0x2e8b57],toy:['envelope',0xffd0e0],look:'wink'},
views:{a:'Croc',f:[0xe8a04a,0xfff0d8,0x9a5a20],t:0x2f8bff,bg:[0x1f6f8a,0x3f94b0,'rays'],face:[['shades']],toy:['screen'],gp:[-.3,.97,-.56],yaw:-0.11,tilt:0.07},
eyes:{a:'Owl',f:[0x8ab86a,0xf0f8e0,0x4a7434],t:0xffffff,bg:[0xd96a7a,0xf0a0aa,'dots'],neck:[['camera']],toy:['camera'],look:'up',yaw:0.08,tilt:0.11},
hands:{a:'Bear',f:[0xd88a5a,0xffecd8,0x8a4a2a],t:0xffb52e,bg:[0xe6d36a,0xf4e8a4,'hill'],hat:['cowboy',0x5a3a26],gun:'PewPistol',gs:.62,look:'sly',yaw:-0.14,tilt:-0.07},
pads:{a:'Monkey',f:[0xc85a4a,0xffe0d0,0x7f2a22],t:0x8a5a34,bg:[0xc05a34,0xdc8460,'bars'],toy:['gamepad'],hat:['cap',0x2f7fea,0xffffff],look:'happy',yaw:-0.16,tilt:-0.07},
hud6:{a:'Mouse',f:[0x5a4a42,0xdcc6b0,0x2e2622],t:0x1fb5a3,bg:[0xf0c4c0,0xfae0de,'sun'],face:[['square',0x24407a]],toy:['magnifier'],look:'strict',yaw:0.10,tilt:-0.10},
cards6:{a:'Bunny',f:[0xf0f0ee,0xffffff,0x8a94a4],t:0x3fc16b,bg:[0xf2a65a,0xf8c890,'split'],hat:['top'],toy:['cards'],look:'wink',yaw:0.01,tilt:-0.08},
words6:{a:'Duck',f:[0xb48ad8,0xf4e8ff,0x6a4494],t:0x24407a,bg:[0x40365c,0x65588a,'split'],hat:['beret',0x7c4bc4],ear:[['pencil']],toy:['megaphone'],yaw:-0.09,tilt:-0.01},
sparks6:{a:'Fox',f:[0x3f8a84,0xe0fff8,0x1f5450],t:0x26262e,bg:[0x2c5f4a,0x4b8a70,'rays'],face:[['weld']],toy:['sparkle'],look:'happy',yaw:0.15,tilt:0.04},
ears6:{a:'Elephant',f:[0x7a8a9c,0xeef2f6,0x4a5666],t:0xef4b3f,bg:[0x8fb0a4,0xbcd4ca,'dots'],ear:[['phones',0x3fc16b]],toy:['speaker'],look:'up',yaw:-0.21,tilt:-0.06},
referee:{a:'Penguin',f:[0xf2c2d2,0xffffff,0xc07a94],t:0xe8508a,bg:[0x7a6a4a,0xa49270,'hill'],neck:[['whistle',0xffd84a]],toy:['flag'],look:'strict',yaw:-0.16,tilt:0.12},
triggers:{a:'Dog',f:[0x9aa0c8,0xf2f4ff,0x565c8c],t:0x7c4bc4,bg:[0x5b8c5a,0x86b485,'bars'],hat:['race',0xef4b3f],toy:['target'],look:'sly',yaw:0.14,tilt:0.10},
fairplay:{a:'Koala',f:[0x6fb0d8,0xeaf6ff,0x2f6a94],t:0xef4b3f,bg:[0x9fd4ea,0xd0ecf8,'sun'],hat:['wig'],face:[['glasses',0xffc53a]],toy:['chart'],yaw:0.14,tilt:0.08},
frontdoor:{a:'Lion',f:[0xf4e2b0,0xffffff,0xb89a5a],t:0xe8508a,bg:[0xbca4e4,0xdccef6,'sun'],neck:[['key']],toy:['house'],look:'happy',yaw:0.20,tilt:0.10},
island:{a:'Bunny',f:[0xe8a04a,0xfff0d8,0x9a5a20],t:0x7c4bc4,bg:[0x334a78,0x5470a8,'split'],hat:['flower',0xffd84a],neck:[['lei']],toy:['globe'],look:'up',yaw:-0.11,tilt:0.11},
wardrobe:{a:'Cat',f:[0x8ab86a,0xf0f8e0,0x4a7434],t:0x2f8bff,bg:[0xf2a65a,0xf8c890,'rays'],neck:[['pearls']],face:[['lash']],toy:['button',0xef4b3f],look:'wink',yaw:-0.01,tilt:0.09},
knobs:{a:'Frog',f:[0xd88a5a,0xffecd8,0x8a4a2a],t:0xffffff,bg:[0x40365c,0x65588a,'dots'],face:[['loupe']],toy:['slider'],look:'half',yaw:0.03,tilt:-0.01},
toybox:{a:'Panda',f:[0xc85a4a,0xffe0d0,0x7f2a22],t:0xffb52e,bg:[0x2c5f4a,0x4b8a70,'hill'],hat:['prop',0xffd84a,0xef4b3f],toy:['bricks'],look:'happy',yaw:-0.06,tilt:-0.01},
sunrise:{a:'Lion',f:[0x5a4a42,0xdcc6b0,0x2e2622],t:0x8a5a34,bg:[0x8fb0a4,0xbcd4ca,'bars'],hat:['night',0x4db8ff],toy:['bulb'],look:'half',yaw:-0.08,tilt:-0.10},
warmup:{a:'Penguin',f:[0xf0f0ee,0xffffff,0x8a94a4],t:0x1fb5a3,bg:[0x7a6a4a,0xa49270,'bars'],hat:['sweat',0xef4b3f],neck:[['scarf',0xffb52e]],toy:['stopwatch',0x3fc16b],look:'happy',yaw:0.14,tilt:0.10},
wordmark:{a:'Fox',f:[0xb48ad8,0xf4e8ff,0x6a4494],t:0x3fc16b,bg:[0x5b8c5a,0x86b485,'sun'],hat:['beret',0xef4b3f],toy:['palette'],look:'sly',yaw:0.21,tilt:0.07},
badge:{a:'Sheep',f:[0x3f8a84,0xe0fff8,0x1f5450],t:0x24407a,bg:[0x9fd4ea,0xd0ecf8,'split'],face:[['three']],toy:['swatch'],look:'up',yaw:0.02,tilt:0.08},
skulls:{a:'Owl',f:[0x7a8a9c,0xeef2f6,0x4a5666],t:0x26262e,bg:[0xbca4e4,0xdccef6,'rays'],face:[['monocle']],toy:['mask'],look:'strict',yaw:-0.16,tilt:0.06},
smiles:{a:'Croc',f:[0xf2c2d2,0xffffff,0xc07a94],t:0x3fc16b,bg:[0x334a78,0x5470a8,'dots'],face:[['mous',0x3a2a22]],toy:['heart'],look:'happy',yaw:-0.02,tilt:-0.09},
bodies:{a:'Pig',f:[0x9aa0c8,0xf2f4ff,0x565c8c],t:0x24407a,bg:[0x1f6f8a,0x3f94b0,'hill'],hat:['sweat',0x2f7fea],toy:['spring'],look:'happy',yaw:-0.13,tilt:0.02},
barber:{a:'Dog',f:[0x6fb0d8,0xeaf6ff,0x2f6a94],t:0x26262e,bg:[0xd96a7a,0xf0a0aa,'hill'],face:[['mous',0x26262e]],neck:[['bowtie',0x2f7fea]],toy:['brush'],look:'wink',yaw:-0.11,tilt:-0.00},
diet:{a:'Mouse',f:[0xf4e2b0,0xffffff,0xb89a5a],t:0xef4b3f,bg:[0xe6d36a,0xf4e8a4,'bars'],hat:['wool',0x3fc16b],neck:[['scarf',0xffffff]],toy:['feather',0x4db8ff],yaw:0.05,tilt:-0.02},
feedrelay6:{a:'Koala',f:[0xe8a04a,0xfff0d8,0x9a5a20],t:0xe8508a,bg:[0xc05a34,0xdc8460,'sun'],hat:['mail',0xffb52e],toy:['envelope',0xffffff,0x3fc16b],look:'happy',yaw:-0.16,tilt:0.01},
zrounds:{a:'Owl',f:[0x8ab86a,0xf0f8e0,0x4a7434],t:0x7c4bc4,bg:[0xf0c4c0,0xfae0de,'split'],hat:['top'],face:[['patch']],toy:['slate'],look:'strict',yaw:-0.12,tilt:-0.07},
zbrain:{a:'Monkey',f:[0xd88a5a,0xffecd8,0x8a4a2a],t:0x2f8bff,bg:[0x5b8c5a,0x86b485,'rays'],hat:['grad'],face:[['square',0xffffff]],toy:['robot'],look:'up',yaw:-0.13,tilt:-0.03},
zhorde:{a:'Sheep',f:[0xc85a4a,0xffe0d0,0x7f2a22],t:0xffffff,bg:[0x9fd4ea,0xd0ecf8,'dots'],hat:['cap',0x8a5cf0,0xffffff],toy:['stick'],look:'happy',yaw:-0.19,tilt:0.06},
zguests:{a:'Cat',f:[0x5a4a42,0xdcc6b0,0x2e2622],t:0xffb52e,bg:[0xbca4e4,0xdccef6,'dots'],hat:['party',0xff7fb6,0x4db8ff],face:[['smudge',0x9ccf9a,0xdff0d8]],toy:['balloon'],look:'wink',yaw:0.20,tilt:-0.02},
zfreaks:{a:'Bear',f:[0xf0f0ee,0xffffff,0x8a94a4],t:0x8a5a34,bg:[0x334a78,0x5470a8,'hill'],face:[['aid'],['patch']],toy:['bone'],look:'strict',yaw:0.10,tilt:0.14},
zpinata:{a:'Bunny',f:[0xb48ad8,0xf4e8ff,0x6a4494],t:0x1fb5a3,bg:[0x1f6f8a,0x3f94b0,'bars'],hat:['straw'],neck:[['lei']],toy:['stick'],look:'happy',yaw:-0.20,tilt:-0.10},
zboss:{a:'Elephant',f:[0x3f8a84,0xe0fff8,0x1f5450],t:0xffb52e,bg:[0xd96a7a,0xf0a0aa,'sun'],hat:['crown'],neck:[['ruff']],toy:['balloon'],look:'sly',yaw:0.13,tilt:0.11},
ztickets:{a:'Fox',f:[0x7a8a9c,0xeef2f6,0x4a5666],t:0x8a5a34,bg:[0xe6d36a,0xf4e8a4,'split'],hat:['fez',0xef4b3f],toy:['book',0xffb52e],look:'wink',yaw:0.06,tilt:-0.09},
zarmory:{a:'Lion',f:[0xf2c2d2,0xffffff,0xc07a94],t:0x1fb5a3,bg:[0xc05a34,0xdc8460,'rays'],hat:['cowboy',0x26262e],gun:'PumpShotgun',gs:.62,look:'strict',yaw:-0.04,tilt:0.12},
zdrinks:{a:'Pig',f:[0x9aa0c8,0xf2f4ff,0x565c8c],t:0x3fc16b,bg:[0xf0c4c0,0xfae0de,'rays'],hat:['chef'],toy:['bubble'],look:'happy',yaw:0.17,tilt:0.10},
zslop:{a:'Frog',f:[0x6fb0d8,0xeaf6ff,0x2f6a94],t:0x24407a,bg:[0xf2a65a,0xf8c890,'dots'],face:[['weld']],hat:['hard',0x8fd63f],toy:['wrench'],look:'sly',yaw:-0.13,tilt:0.12},
zprize:{a:'Duck',f:[0xf4e2b0,0xffffff,0xb89a5a],t:0x26262e,bg:[0x40365c,0x65588a,'hill'],hat:['prop',0xef4b3f,0xffd84a],toy:['magnet'],look:'happy',yaw:-0.06,tilt:0.07},
zdrops:{a:'Panda',f:[0xe8a04a,0xfff0d8,0x9a5a20],t:0xef4b3f,bg:[0x2c5f4a,0x4b8a70,'bars'],hat:['captain'],toy:['bolt'],look:'up',yaw:-0.16,tilt:0.15},
zboards:{a:'Dog',f:[0x8ab86a,0xf0f8e0,0x4a7434],t:0xe8508a,bg:[0x8fb0a4,0xbcd4ca,'sun'],hat:['hard',0xffb52e],ear:[['pencil']],toy:['saw'],look:'happy',yaw:0.05,tilt:0.08},
zpower:{a:'Mouse',f:[0xd88a5a,0xffecd8,0x8a4a2a],t:0x7c4bc4,bg:[0x7a6a4a,0xa49270,'split'],hat:['hard',0xffffff,true],toy:['bulb'],look:'up',yaw:-0.13,tilt:0.05},
zdowns:{a:'Penguin',f:[0xc85a4a,0xffe0d0,0x7f2a22],t:0x2f8bff,bg:[0xd96a7a,0xf0a0aa,'split'],hat:['halo'],face:[['aid']],toy:['heart'],look:'happy',yaw:0.04,tilt:0.04},
zallies:{a:'Koala',f:[0x5a4a42,0xdcc6b0,0x2e2622],t:0xffffff,bg:[0xe6d36a,0xf4e8a4,'rays'],hat:['viking'],toy:['torch'],look:'happy',yaw:-0.06,tilt:0.08},
znight:{a:'Cat',f:[0xf0f0ee,0xffffff,0x8a94a4],t:0x7c4bc4,bg:[0xc05a34,0xdc8460,'dots'],hat:['wizard',0x24407a],toy:['compass'],look:'up',yaw:-0.07,tilt:-0.05},
zplan:{a:'Bear',f:[0xb48ad8,0xf4e8ff,0x6a4494],t:0x2f8bff,bg:[0xf0c4c0,0xfae0de,'hill'],face:[['glasses',0x26262e]],neck:[['tie',0x24407a]],toy:['trowel'],look:'strict',yaw:-0.15,tilt:0.07},
zdecor:{a:'Sheep',f:[0x3f8a84,0xe0fff8,0x1f5450],t:0xffffff,bg:[0xf2a65a,0xf8c890,'bars'],hat:['bandana',0xffb52e],toy:['roller'],look:'happy',yaw:-0.17,tilt:-0.07},
zyard:{a:'Croc',f:[0x7a8a9c,0xeef2f6,0x4a5666],t:0xffb52e,bg:[0x40365c,0x65588a,'sun'],hat:['cone'],toy:['sign'],look:'half',yaw:-0.19,tilt:0.05},
zspots:{a:'Owl',f:[0xf2c2d2,0xffffff,0xc07a94],t:0x8a5a34,bg:[0x2c5f4a,0x4b8a70,'sun'],hat:['tricorn',0x5a3a26],toy:['map'],look:'up',yaw:0.02,tilt:0.02},
zhud:{a:'Fox',f:[0x9aa0c8,0xf2f4ff,0x565c8c],t:0x1fb5a3,bg:[0x8fb0a4,0xbcd4ca,'split'],face:[['visor',0x4db8ff]],toy:['screen'],gp:[-.3,.97,-.56],yaw:-0.20,tilt:-0.01},
zend:{a:'Monkey',f:[0x6fb0d8,0xeaf6ff,0x2f6a94],t:0x3fc16b,bg:[0x7a6a4a,0xa49270,'rays'],neck:[['ruff']],toy:['mask'],look:'up',yaw:-0.07,tilt:-0.11},
zears:{a:'Dog',f:[0xf4e2b0,0xffffff,0xb89a5a],t:0x24407a,bg:[0x5b8c5a,0x86b485,'dots'],ear:[['phones',0x8fd63f]],neck:[['scarf',0x6b3aa8]],toy:['mic'],look:'sly',yaw:-0.22,tilt:0.16},
zfx:{a:'Frog',f:[0xe8a04a,0xfff0d8,0x9a5a20],t:0x26262e,bg:[0x9fd4ea,0xd0ecf8,'hill'],face:[['snorkel']],toy:['brush'],look:'happy',yaw:-0.17,tilt:-0.05},
zbalance:{a:'Lion',f:[0x8ab86a,0xf0f8e0,0x4a7434],t:0xef4b3f,bg:[0xbca4e4,0xdccef6,'bars'],face:[['three']],toy:['die'],look:'strict',yaw:-0.10,tilt:0.04},
photos:{a:'Duck',f:[0xd88a5a,0xffecd8,0x8a4a2a],t:0xe8508a,bg:[0x334a78,0x5470a8,'bars'],hat:['beret',0x26262e],neck:[['camera']],toy:['camera'],look:'wink',yaw:-0.19,tilt:0.00},
hitch:{a:'Elephant',f:[0xc85a4a,0xffe0d0,0x7f2a22],t:0x26262e,bg:[0x1f6f8a,0x3f94b0,'sun'],hat:['ushanka',0x8a94a8,0xe4e8ee],toy:['snow'],look:'strict',yaw:-0.06,tilt:0.11},
tailor:{a:'Pig',f:[0x5a4a42,0xdcc6b0,0x2e2622],t:0xef4b3f,bg:[0x40365c,0x65588a,'split'],neck:[['pearls',0xffe0ea]],hat:['bow',0xef4b3f],toy:['needle'],look:'happy',yaw:-0.22,tilt:-0.04},
feedrelay7:{a:'Bunny',f:[0xf0f0ee,0xffffff,0x8a94a4],t:0xe8508a,bg:[0x2c5f4a,0x4b8a70,'rays'],hat:['mail',0x7c4bc4],toy:['envelope',0xffe04a,0xef4b3f],look:'wink',yaw:-0.00,tilt:0.15},
zwindows:{a:'Fox',f:[0xda88c8,0xf4e0f0,0x59264d],t:0xc736e2,bg:[0x40a035,0x70d863,'sun'],hat:['hard',0x3ddf1f,0xefa8ba],face:[['three']],toy:['bricks'],look:'up',yaw:0.02,tilt:0.05},
zmoves:{a:'Monkey',f:[0x7e7e39,0xf4f4e0,0x595826],t:0xe2b536,bg:[0x353fa0,0x636ed8,'bars'],hat:['cap',0x1f51df,0xc2efa8],face:[['three']],toy:['bone'],look:'sly',yaw:0.04,tilt:0.12},
castle14:{a:'Croc',f:[0xcf61a6,0xf4e0ed,0x592645],t:0x3650e2,bg:[0xa07235,0xd8a563,'dots'],hat:['knight',0xdfc11f,0xdda8ef],toy:['castle'],look:'up',yaw:0.18,tilt:0.07},
suburb14:{a:'Panda',f:[0x2cb6ab,0xe0f4f3,0x265955],t:0x76e236,bg:[0x3935a0,0x6763d8,'split'],hat:['straw',0x971fdf,0xa8efcd],face:[['stars',0x75e830]],toy:['house'],look:'wink',yaw:-0.19,tilt:0.09},
neon14:{a:'Lion',f:[0x976934,0xf4ebe0,0x594126],t:0xe25336,bg:[0x57a035,0x88d863,'rays'],hat:['captain',0x1fbedf,0xeaefa8],face:[['monocle']],toy:['anvil'],look:'sly',yaw:-0.01,tilt:0.05},
frost14:{a:'Sheep',f:[0x3cb2d1,0xe0f0f4,0x264e59],t:0x36e2d2,bg:[0x35a083,0x63d8b8,'dots'],hat:['wool',0xdf1f31,0xa8b5ef],face:[['monocle']],toy:['snow'],look:'sly',yaw:-0.05,tilt:-0.01},
stadium14:{a:'Dog',f:[0x7995d3,0xe0e6f4,0x263559],t:0x369ae2,bg:[0x35a099,0x63d8d0,'rays'],hat:['cap',0xdf6f1f,0xbea8ef],face:[['mous',0x309be8]],toy:['football'],look:'half',yaw:-0.05,tilt:0.14},
crowd14:{a:'Cat',f:[0xa35348,0xf4e2e0,0x592c26],t:0x36e259,bg:[0x5135a0,0x8263d8,'sun'],hat:['party',0xdf1fb7,0xa8e8ef],face:[['mous',0x30e856]],toy:['megaphone'],look:'happy',yaw:0.06,tilt:-0.01},
dof14:{a:'Elephant',f:[0x5a7344,0xe9f4e0,0x3d5926],t:0xe25a36,bg:[0x35a058,0x63d88a,'split'],hat:['beret',0x1fb7df,0xe7efa8],face:[['shades']],toy:['camera'],look:'wink',yaw:0.01,tilt:0.09},
type14:{a:'Owl',f:[0x79393c,0xf4e0e1,0x592629],t:0xe23663,bg:[0xa07e35,0xd8b363,'split'],hat:['fez',0x1fdfad,0xefd5a8],face:[['square',0xe83060]],toy:['magnifier'],look:'wink',yaw:-0.15,tilt:-0.08},
front14:{a:'Mouse',f:[0x291f9a,0xe2e0f4,0x2a2659],t:0x6e36e2,bg:[0x36a035,0x64d863,'hill'],hat:['top',0xa0df1f,0xefa8df],face:[['three']],toy:['sign'],look:'up',yaw:0.00,tilt:0.10},
hud14:{a:'Frog',f:[0x50db6c,0xe0f4e4,0x265930],t:0xe2365f,bg:[0x35a056,0x63d887,'bars'],hat:['race',0x1fdfb1,0xefd7a8],toy:['target'],look:'strict',yaw:-0.22,tilt:0.04},
zhud14:{a:'Penguin',f:[0x4b836b,0xe0f4ec,0x265943],t:0xe29236,bg:[0x7a35a0,0xae63d8,'sun'],hat:['night',0x1f78df,0xd0efa8],toy:['heart'],look:'up',yaw:-0.12,tilt:-0.01},
cards14:{a:'Duck',f:[0x7abad2,0xe0eff4,0x264b59],t:0xb036e2,bg:[0x35a053,0x63d884,'bars'],hat:['wizard',0x57df1f,0xefa8c4],face:[['shades']],toy:['cards'],look:'up',yaw:-0.03,tilt:-0.11},
words14:{a:'Bear',f:[0xde9fe9,0xf1e0f4,0x512659],t:0xe24736,bg:[0x9da035,0xd4d863,'dots'],hat:['grad',0x1fcbdf,0xefefa8],face:[['square',0xe84330]],toy:['book'],look:'strict',yaw:0.08,tilt:0.02},
knobs14:{a:'Koala',f:[0xa06c59,0xf4e6e0,0x593426],t:0x7be236,bg:[0x35a064,0x63d897,'dots'],hat:['hard',0x911fdf,0xa8efcb],face:[['mous',0x7ae830]],toy:['slider'],look:'happy',yaw:0.24,tilt:0.04},
squeak14:{a:'Pig',f:[0x3548da,0xe0e2f4,0x262b59],t:0xe23688,bg:[0x9a35a0,0xd163d8,'rays'],hat:['bow',0x1fdf83,0xefc6a8],toy:['bird'],look:'half',yaw:0.21,tilt:-0.12},
breeds:{a:'Bunny',f:[0xc5a4d0,0xefe0f4,0x4d2659],t:0xe2c136,bg:[0x47a035,0x77d863,'bars'],hat:['flower',0x1f44df,0xbcefa8],face:[['monocle']],toy:['heart'],look:'sly',yaw:0.14,tilt:-0.00},
roomier14:{a:'Monkey',f:[0x3f7955,0xe0f4e8,0x265939],t:0x36e243,bg:[0x35a07d,0x63d8b2,'split'],hat:['cowboy',0xdf1fd0,0xa8efed],face:[['three']],toy:['map'],look:'half',yaw:-0.09,tilt:-0.08},
feedrelay8:{a:'Bear',f:[0xb0c6dd,0xe0eaf4,0x263f59],t:0xe25036,bg:[0xa03576,0xd863aa,'bars'],hat:['mail',0x1fc1df,0xebefa8],toy:['envelope'],look:'strict',yaw:-0.04,tilt:0.05},
catfox14:{a:'Mouse',f:[0xc93b56,0xf4e0e4,0x592630],t:0xc0e236,bg:[0x35a06c,0x63d89f,'sun'],hat:['bandana',0x451fdf,0xa8efaf],toy:['needle'],look:'sly',yaw:0.15,tilt:0.13},
bunnyduck14:{a:'Cat',f:[0x785296,0xebe0f4,0x422659],t:0xc4e236,bg:[0x9d35a0,0xd463d8,'hill'],hat:['sprout',0x401fdf,0xa8efad],toy:['leaf'],look:'strict',yaw:-0.22,tilt:-0.09},
pandafrog14:{a:'Panda',f:[0xc340d7,0xf2e0f4,0x522659],t:0x6ae236,bg:[0x355da0,0x638fd8,'rays'],hat:['bucket',0xa51fdf,0xa8efd3],face:[['monocle']],toy:['button'],look:'half',yaw:-0.20,tilt:0.06},
croc14:{a:'Fox',f:[0x896dc9,0xe6e0f4,0x352659],t:0xbde236,bg:[0x35a087,0x63d8bc,'hill'],hat:['cowboy',0x491fdf,0xa8efb0],toy:['bone'],look:'wink',yaw:-0.08,tilt:0.01},
fit14:{a:'Owl',f:[0xa92535,0xf4e0e2,0x59262c],t:0x3670e2,bg:[0xa05535,0xd88663,'dots'],hat:['bow',0xdf9d1f,0xd0a8ef],face:[['mous',0x306fe8]],toy:['mask'],look:'sly',yaw:0.19,tilt:0.01},
wardrobe14:{a:'Koala',f:[0xb1aa51,0xf4f3e0,0x595526],t:0x4636e2,bg:[0x3593a0,0x63c9d8,'hill'],hat:['crown',0xccdf1f,0xefa8ef],face:[['mous',0x4130e8]],toy:['mask'],look:'half',yaw:-0.16,tilt:0.08},
puppet14:{a:'Elephant',f:[0xd1a7a0,0xf4e3e0,0x592d26],t:0xe27a36,bg:[0x359ca0,0x63d3d8,'dots'],hat:['tricorn',0x1f92df,0xdaefa8],face:[['glasses',0xe87930]],toy:['stick'],look:'sly',yaw:0.04,tilt:0.09},
castle15:{a:'Pig',f:[0xbb78c5,0xf2e0f4,0x522659],t:0x8fe236,bg:[0x99a035,0xd0d863,'split'],hat:['viking',0x7b1fdf,0xa8efc3],face:[['lash']],toy:['flag'],look:'sly',yaw:-0.19,tilt:-0.13},
suburb15:{a:'Penguin',f:[0xa62589,0xf4e0f0,0x59264d],t:0x58e236,bg:[0x5ca035,0x8ed863,'sun'],hat:['cone',0xb91fdf,0xa8efda],face:[['square',0x54e830]],toy:['sign'],look:'sly',yaw:-0.10,tilt:-0.02},
neon15:{a:'Sheep',f:[0x95c4a4,0xe0f4e6,0x265936],t:0xe23641,bg:[0xa07e35,0xd8b263,'split'],hat:['captain',0x1fdfd2,0xefe3a8],face:[['stars',0xe8303c]],toy:['compass'],look:'up',yaw:-0.21,tilt:0.01},
frost15:{a:'Croc',f:[0x72a3b4,0xe0eff4,0x264c59],t:0x3687e2,bg:[0xa03541,0xd86370,'hill'],hat:['ushanka',0xdf841f,0xc6a8ef],face:[['square',0x3087e8]],toy:['snow'],look:'sly',yaw:0.16,tilt:-0.12},
stadium15:{a:'Bunny',f:[0x6d24bf,0xeae0f4,0x3e2659],t:0x36a7e2,bg:[0xa06f35,0xd8a363,'sun'],hat:['sweat',0xdf601f,0xb9a8ef],face:[['square',0x30a9e8]],toy:['trophy'],look:'sly',yaw:0.03,tilt:-0.05},
crowd15:{a:'Duck',f:[0x359097,0xe0f3f4,0x265559],t:0xe236a9,bg:[0x3544a0,0x6374d8,'dots'],hat:['top',0x1fdf5e,0xefb8a8],face:[['three']],toy:['drum'],look:'up',yaw:-0.02,tilt:0.13},
freeze14:{a:'Dog',f:[0x9533c5,0xeee0f4,0x482659],t:0xe25f36,bg:[0x354ba0,0x637bd8,'split'],hat:['wool',0x1fb1df,0xe5efa8],face:[['mous',0xe85c30]],toy:['bolt'],look:'sly',yaw:-0.14,tilt:0.01},
zhunt14:{a:'Frog',f:[0xa0daa7,0xe0f4e2,0x26592c],t:0xe2367a,bg:[0x4c35a0,0x7d63d8,'sun'],hat:['pan',0x1fdf93,0xefcca8],face:[['glasses',0xe83079]],toy:['torch'],look:'happy',yaw:-0.04,tilt:-0.04},
photos14:{a:'Duck',f:[0x87994b,0xf0f4e0,0x4d5926],t:0x89e236,bg:[0x82a035,0xb7d863,'hill'],hat:['beret',0x821fdf,0xa8efc6],face:[['square',0x88e830]],toy:['slate'],look:'half',yaw:0.13,tilt:-0.13},
feedrelay9:{a:'Owl',f:[0x5cb82c,0xe7f4e0,0x375926],t:0x36e236,bg:[0x70a035,0xa4d863,'sun'],hat:['mail',0xdf1fdf,0xa8efe8],face:[['glasses',0x30e830]],toy:['envelope'],look:'happy',yaw:0.02,tilt:0.09},
firstfive:{a:'Panda',f:[0x8392d2,0xe0e4f4,0x263059],t:0x36e2d5,bg:[0x5ba035,0x8dd863,'sun'],hat:['prop',0xdf1f2d,0xa8b4ef],face:[['square',0x30e8da]],toy:['gamepad'],look:'sly',yaw:-0.14,tilt:0.06},
flow14:{a:'Pig',f:[0x87d947,0xe9f4e0,0x3c5926],t:0xe23653,bg:[0xa03552,0xd86383,'dots'],hat:['cap',0x1fdfbf,0xefdca8],face:[['square',0xe8304f]],toy:['stopwatch'],look:'happy',yaw:-0.00,tilt:-0.03},
handguns:{a:'Lion',f:[0x49a99c,0xe0f4f2,0x265952],t:0xe23642,bg:[0x358ca0,0x63c1d8,'split'],hat:['cowboy',0x1fdfd1,0xefe3a8],face:[['three']],toy:['target'],look:'happy',yaw:0.14,tilt:-0.14},
bigguns:{a:'Penguin',f:[0x3dac44,0xe0f4e1,0x265929],t:0xe23661,bg:[0x6da035,0xa0d863,'hill'],hat:['hard',0x1fdfaf,0xefd6a8],face:[['mous',0xe8305e]],toy:['bomb'],look:'sly',yaw:0.13,tilt:-0.14},
magic14:{a:'Elephant',f:[0x5999c8,0xe0ecf4,0x264359],t:0xe28636,bg:[0xa03594,0xd863cb,'hill'],hat:['wizard',0x1f86df,0xd5efa8],toy:['torch'],look:'half',yaw:0.01,tilt:0.13},
balance14:{a:'Fox',f:[0x9f48b2,0xf1e0f4,0x502659],t:0x36e290,bg:[0xa0357d,0xd863b1,'split'],hat:['grad',0xdf1f7a,0xa8d1ef],face:[['mous',0x30e891]],toy:['chart'],look:'sly',yaw:0.10,tilt:-0.07},
cardsA:{a:'Mouse',f:[0x4fa527,0xe6f4e0,0x365926],t:0xe2b936,bg:[0x94a035,0xcbd863,'hill'],hat:['wig',0x1f4ddf,0xc0efa8],face:[['shades']],toy:['gavel'],look:'sly',yaw:0.08,tilt:-0.07},
cardsB:{a:'Cat',f:[0xda5a91,0xf4e0e9,0x59263c],t:0x36e287,bg:[0xa05835,0xd88963,'sun'],hat:['wig',0xdf1f84,0xa8d4ef],face:[['glasses',0x30e887]],toy:['book'],look:'sly',yaw:-0.22,tilt:-0.06},
cardshow:{a:'Koala',f:[0xeb9bbc,0xf4e0e8,0x59263b],t:0x3ee236,bg:[0xa04f35,0xd87f63,'rays'],hat:['top',0xd61fdf,0xa8efe5],face:[['lash']],toy:['sparkle'],look:'happy',yaw:0.11,tilt:0.02},
moves14:{a:'Bear',f:[0xc09ed5,0xede0f4,0x462659],t:0x36a3e2,bg:[0x7035a0,0xa363d8,'split'],hat:['sweat',0xdf651f,0xbba8ef],face:[['glasses',0x30a4e8]],toy:['spring'],look:'strict',yaw:0.15,tilt:0.03},
bots14:{a:'Bunny',f:[0xcda9ce,0xf4e0f4,0x582659],t:0x36b7e2,bg:[0xa04035,0xd86f63,'rays'],hat:['antenna',0xdf4f1f,0xb2a8ef],toy:['robot'],look:'half',yaw:-0.03,tilt:0.03},
castle16:{a:'Sheep',f:[0x88352e,0xf4e2e0,0x592a26],t:0xe2a036,bg:[0x3546a0,0x6376d8,'sun'],hat:['knight',0x1f69df,0xcaefa8],toy:['banner'],look:'sly',yaw:0.13,tilt:-0.05},
suburb16:{a:'Frog',f:[0x86d439,0xeaf4e0,0x3f5926],t:0xd136e2,bg:[0xa0354d,0xd8637e,'hill'],hat:['straw',0x32df1f,0xefa8b6],face:[['mous',0xd530e8]],toy:['box'],look:'half',yaw:0.14,tilt:0.00},
neon16:{a:'Elephant',f:[0x2f8b62,0xe0f4eb,0x265942],t:0xe23636,bg:[0x3582a0,0x63b7d8,'sun'],hat:['captain',0x1fdedf,0xefe8a8],face:[['three']],toy:['globe'],look:'happy',yaw:0.02,tilt:0.12},
frost16:{a:'Pig',f:[0x83d781,0xe0f4e0,0x275926],t:0xbc36e2,bg:[0x358da0,0x63c3d8,'bars'],hat:['ushanka',0x49df1f,0xefa8bf],face:[['glasses',0xbf30e8]],toy:['feather'],look:'half',yaw:-0.06,tilt:-0.10},
stadium16:{a:'Bunny',f:[0x9ed8b4,0xe0f4e8,0x265939],t:0xc936e2,bg:[0xa08335,0xd8b863,'sun'],hat:['cap',0x3adf1f,0xefa8b9],face:[['lash']],toy:['football'],look:'wink',yaw:-0.18,tilt:0.11},
zearly:{a:'Bear',f:[0x8dea9a,0xe0f4e3,0x26592d],t:0x4fe236,bg:[0xa06035,0xd89263,'split'],hat:['night',0xc31fdf,0xa8efde],face:[['lash']],toy:['bulb'],look:'wink',yaw:0.22,tilt:-0.07},
zlate14:{a:'Cat',f:[0xa95e7f,0xf4e0e9,0x59263c],t:0x3655e2,bg:[0xa03580,0xd863b5,'bars'],hat:['halo',0xdfbc1f,0xdba8ef],toy:['torch'],look:'wink',yaw:-0.18,tilt:-0.05},
zfriends:{a:'Koala',f:[0xa4d197,0xe5f4e0,0x325926],t:0x4de236,bg:[0x6935a0,0x9c63d8,'hill'],hat:['party',0xc51fdf,0xa8efde],face:[['square',0x49e830]],toy:['pillow'],look:'sly',yaw:0.20,tilt:-0.12},
hud15:{a:'Duck',f:[0x289cd5,0xe0eef4,0x264859],t:0xe2366d,bg:[0x357ea0,0x63b3d8,'hill'],hat:['fez',0x1fdfa2,0xefd1a8],face:[['glasses',0xe8306b]],toy:['magnifier'],look:'wink',yaw:-0.12,tilt:-0.01},
split14:{a:'Sheep',f:[0xcc8427,0xf4ebe0,0x594326],t:0x9736e2,bg:[0x35a08e,0x63d8c4,'bars'],hat:['race',0x73df1f,0xefa8ce],toy:['gamepad'],look:'wink',yaw:0.17,tilt:0.06},
menus14:{a:'Lion',f:[0xe7d98a,0xf4f1e0,0x595126],t:0x367ee2,bg:[0xa06c35,0xd89f63,'bars'],hat:['cap',0xdf8e1f,0xcaa8ef],face:[['lash']],toy:['gamepad'],look:'strict',yaw:0.18,tilt:-0.08},
dress14:{a:'Mouse',f:[0x5f579f,0xe2e0f4,0x2b2659],t:0x6fe236,bg:[0x358ca0,0x63c2d8,'split'],hat:['flower',0x9f1fdf,0xa8efd0],face:[['monocle']],toy:['swatch'],look:'strict',yaw:-0.01,tilt:-0.11},
toys14:{a:'Panda',f:[0x99e4bd,0xe0f4ea,0x26593f],t:0x36e27e,bg:[0x9ea035,0xd5d863,'hill'],hat:['bandana',0xdf1f8e,0xa8d8ef],toy:['bone'],look:'half',yaw:0.21,tilt:-0.07},
light14:{a:'Fox',f:[0xb937d9,0xf0e0f4,0x4f2659],t:0x6836e2,bg:[0x35a045,0x63d875,'dots'],hat:['beret',0xa7df1f,0xefa8e2],face:[['mous',0x6530e8]],toy:['bulb'],look:'wink',yaw:-0.02,tilt:0.08},
juice14:{a:'Penguin',f:[0xdbe56d,0xf3f4e0,0x555926],t:0xb5e236,bg:[0x5c35a0,0x8e63d8,'split'],hat:['party',0x521fdf,0xa8efb3],face:[['monocle']],toy:['balloon'],look:'strict',yaw:-0.02,tilt:-0.09},
sound14:{a:'Owl',f:[0xad7397,0xf4e0ec,0x592645],t:0x65e236,bg:[0xa03582,0xd863b7,'rays'],hat:['prop',0xaa1fdf,0xa8efd4],toy:['speaker'],look:'half',yaw:-0.16,tilt:0.12},
speed14:{a:'Dog',f:[0xd88caf,0xf4e0e9,0x59263d],t:0x3684e2,bg:[0xa0358e,0xd863c4,'bars'],hat:['race',0xdf881f,0xc8a8ef],toy:['stopwatch'],look:'half',yaw:-0.14,tilt:-0.09},
words15:{a:'Duck',f:[0x54a14a,0xe2f4e0,0x2c5926],t:0xe2dd36,bg:[0x6e35a0,0xa163d8,'split'],hat:['grad',0x1f25df,0xb1efa8],face:[['three']],toy:['brush'],look:'up',yaw:-0.03,tilt:-0.06},
ending14:{a:'Cat',f:[0x658240,0xebf4e0,0x435926],t:0x36c2e2,bg:[0x35a041,0x63d871,'bars'],hat:['crown',0xdf431f,0xaea8ef],face:[['lash']],toy:['trophy'],look:'strict',yaw:-0.10,tilt:0.03},
wishes14:{a:'Elephant',f:[0x6d52cb,0xe4e0f4,0x312659],t:0x3639e2,bg:[0xa0353e,0xd8636e,'hill'],hat:['bow',0xdfdb1f,0xe7a8ef],face:[['mous',0x3034e8]],toy:['clipboard'],look:'up',yaw:-0.15,tilt:-0.04},
dof16:{a:'Cat',f:[0xc9b7a0,0xf6efe4,0x6a5848],t:0xe8772e,bg:[0x16223a,0xf0953a,'dots'],hat:['wool',0xe8772e,0xffe0b0],face:[['loupe']],toy:['bulb'],look:'wink',yaw:0.12,tilt:-0.06},
freeze16:{a:'Penguin',f:[0x3d6f9e,0xeaf6ff,0x1f3c5a],t:0xef4b3f,bg:[0x9fd8f7,0xe6f6ff,'rays'],hat:['hard',0xef4b3f,1],face:[['square',0xffffff]],toy:['snow'],look:'strict',yaw:-0.14,tilt:0.05},
feedrelay10:{a:'Frog',f:[0xc885ae,0xf4e0ec,0x592645],t:0xe24236,bg:[0xa0355e,0xd86390,'dots'],hat:['mail',0x1fd0df,0xefeda8],face:[['three']],toy:['envelope'],look:'sly',yaw:0.13,tilt:-0.13},
};
