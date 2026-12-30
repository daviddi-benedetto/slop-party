// The small record book of whoever plays at this computer: best run, longest shot, favourite gun, days in a row. Nothing in it has to be earned, it only remembers.
// results.js calls keep() once at the end of a Rounds match and shows what comes back. Saved as slop.records; book() reads it.
import {save,load} from '../util.js';
const NEW={n:0,wins:0,run:0,shot:0,guns:{},day:'',days:0};
const dayOf=(t,back=0)=>{const d=new Date(t);d.setDate(d.getDate()-back);return`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`};
/** {n matches, wins, run best knockouts in one life, shot metres, guns {id:knockouts}, days in a row} */
export const book=()=>{const b={...NEW,...load('records',{})};b.guns={...b.guns};return b};
/** The gun with the most knockouts: {id,n} or null. */
export const favourite=b=>{let id=null,n=0;for(const k in b.guns)if(b.guns[k]>n){n=b.guns[k];id=k}return id&&{id,n}};
/** Writes one match down. fun = the numbers match.js counts for this person, name(id) = what a gun is called.
 *  Returns {book,news,fresh}: news = the one line worth saying (or null), fresh = which cells are new: run, shot, gun, days. */
export function keep({fun:f={},won=false,name=id=>id,now=Date.now(),dry=false}={}){
 const b=book(),first=!b.n,was={run:b.run,shot:b.shot,fav:favourite(b)},fresh=new Set(),L=[],say=(w,text)=>L.push({w,text}),run=f.best|0,shot=Math.round(f.longest||0),today=dayOf(now);
 b.n++;if(won)b.wins++;for(const k in f.koBy||{})b.guns[k]=(b.guns[k]||0)+f.koBy[k];
 if(run>b.run){b.run=run;if(!first&&run>2){fresh.add('run');say(8,`Your best run ever: ${run} in a row`)}}
 if(shot>b.shot){b.shot=shot;if(!first&&shot>=12){fresh.add('shot');say(7,`Your longest shot ever: ${shot} m`+(was.shot?`, it was ${was.shot}`:''))}}
 const fav=favourite(b);if(fav&&was.fav&&fav.id!==was.fav.id&&b.n>2){fresh.add('gun');say(4,`New favourite: ${name(fav.id)}`)}
 for(const k of[50,100,250,500,1000])if(fav&&fav.n>=k&&(was.fav?.id===fav.id?was.fav.n:0)<k){fresh.add('gun');say(5,`${k} knockouts with the ${name(fav.id)}`)}
 if(b.day!==today){b.days=b.day===dayOf(now,1)?b.days+1:1;b.day=today;if(b.days>1){fresh.add('days');say(3,`Day ${b.days} in a row`)}}
 if(won&&b.wins===1)say(9,first?'First match, first win':'Your first win');else if(won&&[10,25,50,100].includes(b.wins))say(6,`Win number ${b.wins}`);
 if(!L.length&&!first){if(was.run>3&&run===was.run-1)say(2,'One short of your best run');else if(was.shot>=20&&shot<was.shot&&shot>=was.shot*.85)say(2,`${was.shot-shot} m short of your longest shot`)}
 if(!dry)save('records',b);L.sort((p,q)=>q.w-p.w);return{book:b,news:L[0]?.text||null,fresh}}
