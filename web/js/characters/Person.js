// A toy person built from a look (see look.js): big head, chunky body, no arms (the gun floats in front, as in the Unreal game). Same rig as the animals.
import {THREE,torus} from '../kit.js';import {sanitize,hexOf} from './look.js';import {buildHead} from './people/head.js';import {buildHair} from './people/hair.js';import {buildHat,covers} from './people/hats.js';import {torso,dress} from './people/clothes.js';import {put} from './people/sculpt.js';
/** Head size per build: small bodies carry the biggest heads. */
const HEAD={regular:1.06,round:1.08,slim:1.02,chunky:1.06,pear:1.02,buff:.94,tiny:1.2};
export default {id:'Person',name:'You',build({team=0xef4b3f,look}={}){const l=sanitize(look),g=(x,y,z,p)=>{const o=new THREE.Group();o.position.set(x,y,z);p?.add(o);return o},root=g(0,0,0),hips=g(0,.4,0,root),body=g(0,0,0,hips),head=g(0,.55,0,body),B=torso(l),
  parts={hips,body,head,armL:g(-.29,.36,-.02,body),armR:g(.29,.36,-.02,body),legL:g(-B.gap,.42,0,root),legR:g(B.gap,.42,0,root),hand:g(.24,.2,-.36,body),jiggle:[]};parts.armL.rotation.z=-.35;parts.armR.rotation.z=.35;
  dress(l,B,parts,team);const {S,K,hc}=buildHead(l,HEAD[l.build],parts),top=buildHair(l,S,K,hc,parts,covers(l.hat,l.hair));buildHat(l,S,top,parts,team);
  if(l.extra==='earrings')for(const s of[-1,1]){const e=g(s*(S.W+.036),S.cy-.075,.004,head);e.name='earring';put(e,torus(.036,.0095,20).rotateY(Math.PI/2*.8),'metal',0xffc53a,0,-.036,0);parts.jiggle.push(e)}
  return{root,parts,look:l,name:l.name,colors:{skin:hexOf(l,'skin'),hair:hc}}}};
