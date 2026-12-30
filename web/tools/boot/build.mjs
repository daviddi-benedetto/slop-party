// node tools/boot/build.mjs   (after changing logo.js, jokes.js or the list of modules)  Assembles index.html: boot picture first (no script, no stylesheet file needed), then the module list, then the game.
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';const D=fileURLToPath(new URL('.',import.meta.url)),W=path.join(D,'../../');
let logo=fs.readFileSync(D+'logo.html','utf8'),from='mine';
const defsS='<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="lg-s" x2="0" y2="1"><stop stop-color="#a5ee5a"/><stop offset="1" stop-color="#66cd45"/></linearGradient></defs></svg>';
const LG=await import(W+'js/ui/logo.js').catch(e=>(console.log('logo.js',e.message),{}));
if(LG.LOGO_HTML){from='LOGO_HTML';
 const L=LG.LOGO_HTML,b=[...L.matchAll(/<b data-k="[^"]*" style="left:([\d.]+)%;top:([\d.]+)%/g)].map(m=>[+m[1],+m[2]]),low=Math.min(...b.map(x=>x[1]))+25,ord=[...b.keys()].sort((p,q)=>(b[p][1]>low)-(b[q][1]>low)||b[p][0]-b[q][0]);let i=0;
 logo=`<style>${LG.LOGO_CSS}</style>`+defsS+`<div class="bt-logo">${/<b[^>]*--i:/.test(L)?L:L.replace(/<b data-k="[^"]*" style="/g,m=>m+`--i:${ord.indexOf(i++)};`)}</div>`}
else if(LG.LOGO_SVG){from='LOGO_SVG';const vb=LG.LOGO_SVG.match(/viewBox="([^"]+)"/)[1],[,,w,h]=vb.split(' ').map(Number),g=LG.LOGO_SVG.replace(/<\/svg>$/,'').split(/(?=<g transform="translate\(\d+ \d+\) rotate)/).slice(1);
 const at=g.map(x=>x.match(/translate\((\d+) (\d+)\)/).slice(1).map(Number)),order=[...at.keys()].sort((a,b)=>(at[a][1]>500)-(at[b][1]>500)||at[a][0]-at[b][0]);
 logo=defsS+`<div class="bt-logo" style="aspect-ratio:${w}/${h}" role="img" aria-label="Slop Party"><div class="bt-l">${g.map((x,i)=>`<i style="--i:${order.indexOf(i)};transform-origin:${(at[i][0]/w*100).toFixed(1)}% ${(at[i][1]/h*100).toFixed(1)}%"><svg viewBox="${vb}">${x}</svg></i>`).join('')}</div></div>`}
const {JOKES}=await import(W+'js/ui/jokes.js');
const ten=['Loading. Pretend to talk to each other for a second.','We could load faster, but the bear is on the toilet and he brought a book.','Your aim is a weather forecast: thirty percent chance of hitting something.','If you can read this, your graphics card is still putting its trousers on.','Tip: go to the toilet now. The toys will wait. Your bladder will not.','Nobody asked the toys if they wanted this. They are full of fluff and rage.','Tip: your shield throws bullets back. Return to sender, dickhead.','You reload like you text back: late, and right when it stopped mattering.','The duck has seen some shit. Most of it was his.','Please hold. Your arse-kicking is important to us.'];
for(const j of ten)if(!JOKES.includes(j))throw Error('not in list: '+j);
const ls=d=>fs.readdirSync(W+d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?ls(d+'/'+e.name):/\.js$/.test(e.name)?[d+'/'+e.name]:[]);
// what the start really imports: follow static and literal dynamic imports from main.js, plus the lists main.js builds names from
const src=f=>{try{return fs.readFileSync(W+f,'utf8')}catch{return null}};
const all=new Set(ls('js')),main=src('js/main.js'),want=new Set(),bare={three:'vendor/three.module.js','three/examples/jsm/postprocessing/Pass.js':'vendor/addons/Pass.js',postprocessing:'vendor/postprocessing.js',n8ao:'vendor/n8ao.js','three-mesh-bvh':'vendor/three-mesh-bvh.js'};
const go=f=>{if(want.has(f))return;const s=src(f);if(s===null)return;want.add(f);for(const m of s.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\bopt\(\s*)['"]([^'"\n]+)['"]/g)){const p=m[1];if(bare[p])go(bare[p]);else if(/^\.\.?\//.test(p)&&/\.js$/.test(p))go(path.join(path.dirname(f),p))}};
go('js/main.js');go('js/ui/boot.js');go('js/ui/jokes.js');
const listed=(re)=>{const m=main.match(re);return m?[...m[1].matchAll(/'([^']+)'/g)].map(x=>x[1]):[]};
for(const x of listed(/FX=\[([^\]]*)\]/))go(`js/fx/${x}.js`);for(const x of listed(/UI=\[([^\]]*)\]/))go(`js/ui/${x}.js`);for(const x of listed(/SFX=\[([^\]]*)\]/))go(`js/${x}.js`);for(const x of listed(/MAPS=\[([^\]]*)\]/))go(`js/maps/${x}.js`);for(const x of [...listed(/CHARS=\[([^\]]*)\]/),'Person'])go(`js/characters/${x}.js`);
for(const f of all)if(/^js\/(weapons|surfaces|game\/zombies)\/[^\/]+$/.test(f)&&!/\/_/.test(f))go(f);for(const m of main.matchAll(/['"`]\.\/([\w\/]+)\.js['"`]/g))go(`js/${m[1]}.js`);for(const f of ['js/game/hold.js','js/game/fair.js','js/game/modes.js','js/ui/cursor.js','js/ui/logo.js','js/ui/mark.js'])if(all.has(f))go(f);
const list=[...want].sort(),rest=[...all].filter(f=>!want.has(f));
const cloud=(id,P)=>`<symbol id="${id}" viewBox="0 0 400 180" overflow="visible"><g fill="url(#ck-s)">${P.map(([x,y,r])=>`<circle cx="${x+4}" cy="${y+16}" r="${r*1.12|0}"/>`).join('')}</g><g fill="url(#ck-w)">${P.map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g></symbol>`;
const bank=(P,base)=>`<svg viewBox="0 0 1600 600"><g fill="url(#ck-s)">${P.map(([x,y,r])=>`<circle cx="${x+6}" cy="${y+34}" r="${r*1.18|0}"/>`).join('')}</g><g fill="url(#ck-w)">${P.map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g><path fill="url(#ck-${base[1]})" d="M-60 90H1660V600H-60z"/></svg>`;
const css=fs.readFileSync(D+'boot.css','utf8').trim(),js=fs.readFileSync(D+'boot-inline.js','utf8').trim(),tail=fs.readFileSync(D+'boot-tail.js','utf8').trim();
const C=[[1,64,8,26,150,-20,.85],[2,30,22,17,190,-120,.7],[1,46,2,20,170,-88,.75],[2,58,30,30,120,-64,.95],[1,34,41,15,210,-30,.6]];  // shape, width vw, top vh.. (kept small: five layers)
const clouds=[[1,40,-6,150,-20,.95],[2,24,12,190,-118,.8],[1,30,3,170,-96,.85],[2,34,30,125,-70,.9],[1,20,38,210,-160,.7]].map(([s,w,t,d,o,a])=>`<b class="bt-c" style="width:${w}vw;top:${t}vh;opacity:${a};--t:${d}s;--o:${o}s"><svg viewBox="0 0 400 180"><use href="#ck${s}"/></svg></b>`).join('');
const blob=`<svg viewBox="-30 -46 60 62"><ellipse cy="13" rx="20" ry="3" fill="#1f2a47" opacity=".18"/><path d="M-21 6c-2-14 6-29 21-29S23-8 21 6c0 5-4 7-8 5s-6-2-8 1-7 3-10 0-5-2-8-1-8 0-8-5z" fill="url(#lg-s)" stroke="#1f2a47" stroke-width="3.4" stroke-linejoin="round"/><path d="M-13-6c1-6 5-10 10-11" stroke="#fff" stroke-width="3.4" stroke-linecap="round" fill="none" opacity=".85"/><g stroke="#1f2a47" stroke-width="2.2" fill="#fff"><circle cx="0" cy="-7" r="5.4"/><circle cx="11" cy="-7.500" r="6"/></g><circle cx="1.800" cy="-6.500" r="2.700" fill="#1f2a47"/><circle cx="12.600" cy="-7" r="2.900" fill="#1f2a47"/><path d="M3 3q4 3.500 8 0" stroke="#1f2a47" stroke-width="2.2" stroke-linecap="round" fill="none"/><path d="M-9-21 2-43l9 21q-10 4-20 1z" fill="#ff7f73" stroke="#1f2a47" stroke-width="3" stroke-linejoin="round"/><path d="M-5-29q7 3 13 0M-2-35q4 2 7 0" stroke="#fffaf0" stroke-width="2.6" fill="none"/><circle cx="2" cy="-43" r="3.6" fill="#ffb52e" stroke="#1f2a47" stroke-width="2.4"/></svg>`;
const desc=(src('index.html').match(/<meta name="claude:search" content="([^"]*)"/)||[])[1]||'';
const html=`<!DOCTYPE html><html lang="en" data-boot><head><meta charset="utf-8"><title>Slop Party</title><meta name="claude:search" content="Slop Party, a silly first-person party shooter that runs in the browser. Toy animals and people knock each other out with toy guns on six maps, pick a new card after every knockout, or hold out against zombies at night. One to six people on one screen with keyboard and gamepads, computer rivals fill the rest. Bright toy look, blue sky, soft blur.">${fs.readFileSync(W+'img/icon/favicon-line.html','utf8').trim()}
<meta name="claude:search" content="Slop Party is a first-person party shooter for one to six people on one screen, played in the browser or as a Windows app: toy people and plush animals, 28 chunky toy weapons, wall runs and slides, and power-up cards that stack every time you are knocked out. Modes: Playground, Rounds and Zombies. Mouse and keyboard, gamepads or touch.">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><meta name="theme-color" content="#4f9fe0">
<link rel="preload" href="./fonts/LilitaOne.ttf" as="font" type="font/ttf" crossorigin><link rel="preload" href="./fonts/Fredoka.ttf" as="font" type="font/ttf" crossorigin>
<style>
${css}
</style>
<script type="importmap">{"imports":{"three":"./vendor/three.module.js","three/examples/jsm/postprocessing/Pass.js":"./vendor/addons/Pass.js","postprocessing":"./vendor/postprocessing.js","n8ao":"./vendor/n8ao.js","three-mesh-bvh":"./vendor/three-mesh-bvh.js"}}</script>
</head><body><canvas id="game"></canvas><div id="ui"></div>
<!-- The boot picture. No script and no other file is needed to show it, and only transform and opacity move, so it stays smooth while the page is busy. Every hopping letter is a layer of its own. -->
<div id="boot"><div class="bt-sky"><svg width="0" height="0" style="position:absolute"><defs><radialGradient id="ck-w"><stop stop-color="#fff"/><stop offset=".4" stop-color="#fff" stop-opacity=".92"/><stop offset=".72" stop-color="#fff" stop-opacity=".42"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><radialGradient id="ck-s"><stop stop-color="#b4d0ea"/><stop offset=".5" stop-color="#bcd6ed" stop-opacity=".85"/><stop offset="1" stop-color="#cfe2f2" stop-opacity="0"/></radialGradient><linearGradient id="ck-e" x2="0" y2="1"><stop stop-color="#e9f2f9" stop-opacity="0"/><stop offset=".3" stop-color="#edf3f7" stop-opacity=".95"/><stop offset="1" stop-color="#f4f3ee"/></linearGradient><linearGradient id="ck-f" x2="0" y2="1"><stop stop-color="#fdfbf6" stop-opacity="0"/><stop offset=".26" stop-color="#fcfaf5" stop-opacity=".97"/><stop offset="1" stop-color="#f1eee6"/></linearGradient></defs>${cloud('ck1',[[70,120,52],[128,92,66],[196,72,78],[262,92,64],[326,118,54],[160,126,60],[230,130,60]])}${cloud('ck2',[[60,122,44],[112,104,56],[182,112,60],[246,82,70],[308,104,56],[352,128,40]])}</svg>
${clouds}<b class="bt-bank bt-bank1">${bank([[30,170,120],[150,120,96],[250,140,150],[390,60,112],[500,96,170],[640,24,120],[760,70,190],[900,30,132],[1010,92,160],[1130,64,104],[1240,120,150],[1370,104,100],[1490,160,150],[1590,190,120]],"#e4eef6")}</b><b class="bt-bank bt-bank2">${bank([[20,80,170],[170,60,110],[280,130,150],[420,150,104],[560,170,170],[720,190,120],[860,176,176],[1020,170,110],[1140,120,160],[1290,70,120],[1420,40,170],[1570,90,150]],"#fbf8f1")}</b></div>
${logo}
<div class="bt-card" id="bt-card"><b>Joke</b><div>${ten.map((j,i)=>`<p style="--j:${i}">${j}</p>`).join('')}</div></div>
<div class="bt-load" role="status"><div class="bt-rail"><i class="bt-fill" id="bt-fill"></i></div><div class="bt-walk" id="bt-walk"><i>${blob}</i></div><h1>Starting up Slop Party<span aria-hidden="true"><i></i><i></i><i></i></span></h1><p id="bt-step">Opening the toy box</p></div>
</div>
<script>${js}</script>
<link rel="stylesheet" href="./js/ui/style.css">
<!-- every module at once, instead of one discovering the next. A line that is missing here only loads later; a line for a file that is gone costs one failed request -->
${list.map(f=>`<link rel="modulepreload" href="./${f}">`).join('\n')}
<script type="module">
${tail}
</script></body></html>
`;
fs.writeFileSync(process.argv[2]||W+'index.html',html);
const old=new Set([...src('index.html').matchAll(/modulepreload" href="\.\/([^"]+)/g)].map(m=>m[1]));
console.log('logo from',from,'bytes',html.length,'modules',list.length,'new:',list.filter(f=>!old.has(f)).join(' '),'\ngone:',[...old].filter(f=>!want.has(f)).join(' '),'\nnot at start:',rest.join(' '));
