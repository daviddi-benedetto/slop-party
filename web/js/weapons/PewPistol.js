// Pew Pistol: the starter. A chunky retro ray pistol.
export default {id:'PewPistol',name:'Pew Pistol',desc:'Trusty ray gun\nfast red laser bolts',tier:0,cls:'pistol',
 auto:false,rpm:420,damage:30,head:2,mag:12,reload:1.2,equip:.25,spread:.6,pellets:1,knock:.4,range:90,
 proj:{kind:'bolt',color:0xff4030,speed:120,radius:.06,length:1.1},
 hip:[.2,-.19,-.42],adsDist:.34,kick:.8,
 build(k){const {C,rbox,cylZ,torus,mesh,plastic,metal,glow,THREE}=k,g=new THREE.Group();
  g.add(mesh(rbox(.05,.065,.2,.02),plastic(C.red),0,.03,-.06),mesh(cylZ(.02,.026,.12),metal(),0,.035,-.2),mesh(cylZ(.032,.024,.035),plastic(C.cream),0,.035,-.27),
   mesh(rbox(.04,.12,.055,.018),plastic(C.charcoal),0,-.05,.02,.25),mesh(torus(.024,.005),metal(C.charcoal),0,-.02,-.045,0,Math.PI/2),
   mesh(rbox(.012,.02,.02,.004),plastic(C.cream),0,.072,-.14),mesh(rbox(.03,.016,.018,.004),plastic(C.charcoal),0,.07,.03));
  const core=mesh(cylZ(.021,.021,.05),glow(0xff5030,3),0,.035,-.13);core.scale.x=1.35;g.add(core);
  g.userData.muzzle=new THREE.Vector3(0,.035,-.29);g.userData.sight=new THREE.Vector3(0,.088,0);g.userData.core=core;return g},
 anim(g,s){g.userData.core.scale.y=1+s.fire*.6},
 fire(v){v.tone({type:'square',f:1500,f2:260,t:.12,g:.22}).tone({type:'sawtooth',f:760,f2:120,t:.1,g:.2,drive:.3}).noise({f:3500,f2:900,t:.06,g:.35}).thump(.7,150,.12)}};
