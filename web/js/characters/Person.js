// A toy built from a look (see look.js), human or animal: people are slender on long legs with neck and head in one and no arms (the gun floats in front, as in the Unreal game);
// animals wear the same wardrobe on a shorter, rounder body with a big plush head, small arms, paws and a tail (people/races.js). One rig for all.
import {THREE,torus} from '../kit.js';import {sanitize,hexOf,defaultOf,RACES} from './look.js';import {raceOf,addTail} from './people/races.js';import {buildHair} from './people/hair.js';import {buildHat,covers} from './people/hats.js';import {torso,dress} from './people/clothes.js';import {put,step,FIN} from './people/sculpt.js';
/** Head size per build: nearly the same for all, only the tiny ones carry a bigger one. */
const HEAD={regular:1,round:1.03,slim:.98,chunky:1.03,pear:1,buff:.97,tiny:1.07};
/** The neck narrows below the collar, so it never pokes through a shirt. */
const tuck=head=>{for(const m of head.children)if(m.isMesh&&m.material===FIN.skin){const p=m.geometry.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);if(y<.03){const q=1-.32*step(.03,-.09,y);p.setX(i,p.getX(i)*q);p.setZ(i,p.getZ(i)*q)}}}};
const Person={id:'Person',name:'You',build({team=0xef4b3f,look}={}){const l=sanitize(look),wild=!!l.coat,g=(x,y,z,p)=>{const o=new THREE.Group();o.position.set(x,y,z);p?.add(o);return o},B=torso(l),root=g(0,0,0),hips=g(0,B.hip,0,root),body=g(0,0,0,hips),head=g(0,.5,0,body),
  parts={hips,body,head,armL:g(-.24,.36,-.02,body),armR:g(.24,.36,-.02,body),legL:g(-B.gap,B.lg,0,root),legR:g(B.gap,B.lg,0,root),hand:g(.24,.2,-.36,body),jiggle:[]};parts.armL.rotation.z=-.35;parts.armR.rotation.z=.35;
  dress(l,B,parts,team);addTail(l,B,parts,team);const {S,K,hc}=raceOf(l).head(l,HEAD[l.build],parts,team),top=buildHair(l,S,K,hc,parts,covers(l.hat,l.hair));if(!wild)tuck(head);buildHat(l,S,top,parts,team);
  if(l.extra==='earrings')for(const s of[-1,1]){const b=wild?S.big*.6:S.big,e=g(s*(S.ear[0]+.012*b),S.ear[1]-.066*b,S.ear[2]-.012*b,head);e.name='earring';put(e,torus(.034,.0085,20).rotateY(Math.PI/2-s*.42),'metal',0xffc53a,0,-.029,0);parts.jiggle.push(e)}
  return{root,parts,look:l,name:l.name,colors:{skin:hexOf(l,'skin'),hair:hc}}}};
export default Person;
/** The old file of an animal as a thin door: export default door('bear'). Without a look of that race it wears the race's classic one. */
export const door=race=>({id:RACES[race].char,name:RACES[race].look.name,build:({team,look}={})=>Person.build({team,look:look?.race===race?look:defaultOf(race)})});
