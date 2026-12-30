// The front door before a release: main menu, Customize drawers, settings with the music credit. node tools/tests/front.mjs /tmp/out/
import {start} from './lib.mjs';const D=process.argv[2]||'/tmp/rc/';const g=await start('index.html',{w:1100,h:640}),p=g.p;
const run=async n=>p.evaluate(n=>{for(let i=0;i<n;i++){M.stage.renderStage(1/30);M.ui.menu.update?.(1/30)}},n),snap=async f=>{await run(30);await p.waitForTimeout(400);await p.screenshot({path:D+f,type:'jpeg',quality:82,timeout:60000})};
console.log('boot',g.boot,g.flush());await run(40);await p.waitForTimeout(6000);await snap('menu.jpg');
await p.click('.mn-cz',{timeout:20000});await p.waitForTimeout(3000);await run(40);await p.waitForTimeout(5000);await snap('cz-1.jpg');console.log('customize',g.flush());
const tabs=await p.evaluate(()=>[...document.querySelectorAll('[class*=cz-] button,button[class*=cz-]')].map(b=>b.className+'|'+(b.getAttribute('aria-label')||b.title||b.textContent).slice(0,24)).slice(0,60));console.log(tabs.join('\n'));
await g.b.close();
