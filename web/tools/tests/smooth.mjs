// Benchmark smoke test: plays with real (software) drawing for a few seconds, prints the report. node tools/tests/smooth.mjs [Map] [seconds] [bots]
import {start} from './lib.mjs';const [,,map='Castle',sec='12',bots='3']=process.argv;
const g=await start(`index.html?bench=${sec}&map=${map}&bots=${bots}&quality=low`,{w:480,h:270});
await g.p.evaluate(()=>{G.engine.render=self.__R;self.__hold=0});await g.p.waitForFunction('self.__report',null,{timeout:200000}).catch(()=>console.log('no report'));
const r=await g.p.evaluate(()=>self.__report);if(r){r.hitches=r.hitches.slice(0,6);console.log(JSON.stringify(r,null,1))}
await g.p.screenshot({path:'/tmp/smooth/bench.jpg',type:'jpeg'});console.log(g.flush());await g.b.close();
