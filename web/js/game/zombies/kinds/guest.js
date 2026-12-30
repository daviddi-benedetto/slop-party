// The party guest, first grey stand-in by the swarm lead: a slow stiff toy with arms out. zguests replaces it.
export default {id:'guest',name:'Party guest',hp:1,damage:1,tickets:1,speed:[2.2,7.4],height:1.65,radius:.38,reach:1.5,swing:.9,first:1,weight:()=>1,looks:1,
 build(k){const g=k.group(),P={},j=(n,x,y,z,m,on)=>{const q=P[n]=k.group(m);q.position.set(x,y,z);if(on){q.userData.on=on;P[on].add(q)}else g.add(q);return q},skin=k.matte(0x9fbf8a),top=k.matte(0xc95a4a),leg=k.matte(0x3d4a63);
  j('body',0,.72,0,k.mesh(k.cap(.22,.42),top,0,.28,0));j('head',0,.62,0,k.group(k.mesh(k.cap(.16,.2),skin,0,.16,0),k.mesh(k.ball(.035),k.glow(0xffd24a),-.06,.2,-.15),k.mesh(k.ball(.035),k.glow(0xffd24a),.06,.2,-.15)),'body');
  for(const[s,n]of[[-1,'armL'],[1,'armR']])j(n,s*.25,.48,0,k.mesh(k.cap(.065,.4),skin,0,-.24,0),'body');for(const[s,n]of[[-1,'legL'],[1,'legR']])j(n,s*.11,.72,0,k.mesh(k.cap(.085,.5),leg,0,-.36,0));return{root:g,parts:P}}};
