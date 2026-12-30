// Takes the box photo of every card and gun once and puts it into img/cards/, so the game never has to. Needs tools/shotd.mjs running. Three to nine minutes, all in one go. Two sizes:
//   toys-N.*.webp   all toys small (256 px) on 6 sheets: the book, the HUD, the end screen. Opened in the menu.
//   big-*.webp      every toy large (768 px) in a file of its own: the dealt cards and the detail page. Only opened when that very card is shown.
//   sheets.json     what lies where, and how much of its picture each toy really fills (so the draft can let it stand out of its frame)
//   node tools/mkcards.mjs            after changing or adding a model in js/cards or js/weapons
//   node tools/mkcards.mjs --check    no browser: says which model files changed since the pictures were taken (exit code 1 if any)
//   options: --size 768 (pixels of a large picture)  --small 256  --q 0.9 (webp quality of the small ones)  --max 7000 (KB for everything: the large ones take the best quality that fits)
import fs from 'fs';import path from 'path';import http from 'http';import {createHash} from 'crypto';
const root=path.resolve(import.meta.dirname,'..'),dir=path.join(root,'img/cards'),book=path.join(dir,'sheets.json'),arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:+process.argv[i+1]};
const BIG=arg('size',768),SIZE=arg('small',256),Q=arg('q',.9),MAX=arg('max',7000),ACROSS=6,SHEETS=6,sum=b=>createHash('sha256').update(b).digest('hex').slice(0,8);
const models=()=>Object.fromEntries(['js/kit.js',...['cards','weapons'].flatMap(d=>fs.readdirSync(path.join(root,'js',d)).filter(f=>/\.js$/.test(f)&&f!=='index.js').sort().map(f=>`js/${d}/${f}`))].map(f=>[f,sum(fs.readFileSync(path.join(root,f)))]));
if(process.argv.includes('--check')){const was=JSON.parse(fs.readFileSync(book,'utf8')).from,now=models(),d=[...new Set([...Object.keys(was),...Object.keys(now)])].filter(f=>was[f]!==now[f]);
 console.log(d.length?'changed since the pictures were taken (a change of numbers only does no harm):\n  '+d.join('\n  '):'the pictures are up to date');process.exit(d.length?1:0)}
const from=models(); // before the shoot: a file saved meanwhile counts as changed
// runs in the page: photograph large, shrink for the sheets, lay out, encode
const inPage=async(SIZE,BIG,Q,MAX,ACROSS,SHEETS)=>{const QS=[.86,.8,.72,.66,.6],text=b=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result.slice(f.result.indexOf(',')+1));f.readAsDataURL(b)});const P=await import('/js/ui/cardpics.js'),{WEAPONS}=await import('/js/weapons/index.js');await P.loadArt();const t=performance.now(),good=[],bad=[],cut=[];
 for(const k of [...Object.keys(WEAPONS).map(i=>'w:'+i),...Object.keys(P.ART).sort().map(i=>'c:'+i)]){const had=k[0]==='w'||P.ART[k.slice(2)],c=await P.photograph(k,BIG);
  if(!c||had&&k[0]==='c'&&!P.ART[k.slice(2)])bad.push(k);else{const s=new OffscreenCanvas(SIZE,SIZE),g=s.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,SIZE,SIZE);const a=g.getImageData(0,0,SIZE,SIZE).data;let ink=0,x0=SIZE,x1=0,y0=SIZE,y1=0;for(let i=3,n=0;i<a.length;i+=4,n++)if(a[i]>200){ink++;const x=n%SIZE,y=n/SIZE|0;x0=Math.min(x0,x);x1=Math.max(x1,x+1);y0=Math.min(y0,y);y1=Math.max(y1,y+1)}let rim=0;for(let i=0;i<SIZE;i++)for(const at of[i,(SIZE-1)*SIZE+i,i*SIZE,i*SIZE+SIZE-1])rim+=a[at*4+3]>200;if(rim)cut.push(k);ink<SIZE*SIZE*.04?bad.push(k+' (empty)'):good.push([k,s,[x0,y0,x1,y1].map(v=>+(v/SIZE).toFixed(3)),await Promise.all(QS.map(q=>new Promise(r=>c.toBlob(r,'image/webp',q))))])}}
 const per=Math.ceil(good.length/SHEETS/ACROSS)*ACROSS,out=[];let small=0;
 for(let i=0;i<good.length;i+=per){const l=good.slice(i,i+per),c=new OffscreenCanvas(ACROSS*SIZE,Math.ceil(l.length/ACROSS)*SIZE),g=c.getContext('2d');l.forEach(([,s],n)=>g.drawImage(s,n%ACROSS*SIZE,(n/ACROSS|0)*SIZE));
  const b=await c.convertToBlob({type:'image/webp',quality:Q}),u=await text(b);small+=b.size;out.push({has:l.map(x=>x[0]),type:b.type,data:u})}
 const sizes=QS.map((_,i)=>good.reduce((n,x)=>n+x[3][i].size,small)),at=sizes.findIndex(v=>v<=MAX*1024),big=[];for(const[k,,box,b]of good)big.push({key:k,box,data:await text(b[at<0?QS.length-1:at])});
 return{out,big,q:QS.at(at),sizes:sizes.map(v=>v>>10),bad,cut,ms:Math.round(performance.now()-t)}};
const ask=o=>new Promise((ok,no)=>{const q=http.request({host:'127.0.0.1',port:8123,method:'POST'},r=>{let b='';r.setEncoding('utf8');r.on('data',d=>b+=d);r.on('end',()=>{try{ok(JSON.parse(b))}catch(e){no(e)}})});q.on('error',no);q.end(JSON.stringify(o))});
const a=await ask({url:'view.html?kind=ui&file=cardpics&wait=1',w:320,h:200,steps:[{js:`(${inPage})(${SIZE},${BIG},${Q},${MAX},${ACROSS},${SHEETS})`}]}),r=a.res?.[0];
if(a.logs?.length)console.log(a.logs.join('\n'));if(!r?.out?.length||r.out.some(s=>s.type!=='image/webp')){console.error('no pictures taken, nothing changed:',a.error||(typeof r==='string'?r:'the browser cannot write webp'));process.exit(1)}
if(r.cut.length)console.log('careful, cut off at the edge of the picture: '+r.cut.join(', '));
if(r.bad.length){console.error('these did not come out, nothing changed: '+r.bad.join(', '));process.exit(1)}
fs.mkdirSync(dir,{recursive:true});let all=0;
const sheets=r.out.map((s,i)=>{const b=Buffer.from(s.data,'base64'),file=`toys-${i}.${sum(b)}.webp`;all+=b.length;fs.writeFileSync(path.join(dir,file),b);return{file,has:s.has}});   // the name changes with the picture, so no browser shows an old one
const big={},boxes={};for(const x of r.big){const b=Buffer.from(x.data,'base64'),file=`big-${x.key.replace(':','-')}.${sum(b)}.webp`;all+=b.length;fs.writeFileSync(path.join(dir,file),b);big[x.key]=file;boxes[x.key]=x.box}
fs.writeFileSync(book,JSON.stringify({size:SIZE,across:ACROSS,sheets,bigSize:BIG,big,boxes,from})+'\n');const keep=new Set([...sheets.map(s=>s.file),...Object.values(big)]);for(const f of fs.readdirSync(dir))if(/^(toys|big)-.*\.webp$/.test(f)&&!keep.has(f))fs.unlinkSync(path.join(dir,f));
console.log(`${r.big.length} toys: ${sheets.length} sheets of ${SIZE} px, ${r.big.length} pictures of ${BIG} px (quality ${r.q}; all qualities would be ${r.sizes} KB), together ${(all/1024).toFixed(0)} KB, taken in ${(r.ms/1000).toFixed(0)} s`);
