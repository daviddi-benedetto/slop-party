// The second reel: every screen that is not the match.  node tools/reelmenu.mjs /tmp/reel/ [part]   parts: menu, custom, set
import fs from 'fs';import {start} from './tests/lib.mjs';const D=process.argv[2]||'/tmp/reel/',P=(process.argv[3]||'menu,custom,set').split(',');fs.mkdirSync(D,{recursive:true});
const say=t=>{console.log(t);fs.appendFileSync(D+'reel.txt',t+'\n')};
for(const part of P){const g=await start('index.html',{w:1280,h:720}),p=g.p,run=n=>p.evaluate(n=>{for(let i=0;i<n;i++){M.stage.renderStage(1/30);M.ui.menu.update?.(1/30)}},n).catch(e=>say('ERR '+e.message.slice(0,200)));
 const snap=async(f,w=700)=>{await run(12);await p.waitForTimeout(w);await p.screenshot({path:D+f+'.jpg',type:'jpeg',quality:84,timeout:60000});say(`${f}.jpg  ${part}`)},ev=js=>p.evaluate(js).catch(e=>say('ERR '+e.message.slice(0,300)));
 say(`\n## ${part}: menus at 1280x720, boot ${g.boot} ms ${JSON.stringify(g.flush()).slice(0,600)}`);await run(30);await p.waitForTimeout(3000);
 if(part==='menu'){await snap('menu-1');await ev(`import('/js/game/seats.js').then(S=>{for(let i=0;i<3;i++)S.join({kind:'pad',pad:i})})`);await run(40);await snap('menu-4people',2500);await ev(`import('/js/game/seats.js').then(S=>{for(let i=3;i<5;i++)S.join({kind:'pad',pad:i})})`);await run(40);await snap('menu-6people',2500);
  for(const m of await p.evaluate(()=>[...document.querySelectorAll('.mn-mode,[class*=mn-mode] button')].length?[1,2]:[])){await ev(`[...document.querySelectorAll('[class*=mn-mode] button,.mn-mode')][${m}]?.click()`);await run(20);await snap('menu-mode'+m)}}
 if(part==='custom'){await ev(`document.querySelector('.mn-cz').click()`);await p.waitForTimeout(3000);await run(30);await p.waitForTimeout(4000);await snap('cz-first');const C=`import('/js/ui/customize.js').then(C=>{const s=G.seats[0];`;
  for(const r of ['bear','cat','dog','duck']){await ev(C+`C.turnInto(s,'${r}')})`);await run(30);await snap('cz-'+r,2500)}
  const T=await ev(`[...document.querySelectorAll('[class*=cz-] button,button[class*=cz-]')].map(b=>b.className+'|'+(b.getAttribute('aria-label')||b.title||b.textContent).slice(0,24)).slice(0,60)`);say('buttons: '+JSON.stringify(T).slice(0,1500));
  for(const w of ['Face','Fur','Hair','Wear','Looks']){await ev(`[...document.querySelectorAll('button')].find(b=>(b.getAttribute('aria-label')||b.title||b.textContent).trim().startsWith('${w}'))?.click()`);await snap('cz-tab-'+w,2500)}}
 if(part==='set'){await ev(`import('/js/ui/settings.js').then(S=>S.openSettings())`);await p.waitForTimeout(800);await snap('set-1');const n=await p.evaluate(()=>[...document.querySelectorAll('[role=tab],[class*=tab]')].filter(e=>e.tagName==='BUTTON').length);
  for(let i=1;i<n;i++){await ev(`[...document.querySelectorAll('[role=tab],[class*=tab]')].filter(e=>e.tagName==='BUTTON')[${i}]?.click()`);await snap('set-'+(i+1),1500)}}
 say('logs '+JSON.stringify(g.flush()).slice(0,800));await g.b.close()}
