// Two-metre wooden panels: a thick mitred frame held by big screws round a sheet with sweeping arched grain. Good for crates, sheds and stage sets.
import{S,M,sat,smooth,rng,field,paint}from'./planks.js';
export default{size:4,rough:1,bump:1,build(THREE,canvasTex){
 const R=rng(5),low=field(6,6,21),wob=field(30,30,22),gh=field(8,170,23),gv=field(170,8,24),blot=field(11,9,25),P=[];
 for(let i=0;i<4;i++)P.push({v:.86+R()*.14,t:R()-.5,c:(R()-.5)*150,f:i%3?1:-1,o:R()*S|0,k:2.4+R()*1.2,s:[0,0,0,0].map(()=>.88+R()*.14),a:[0,0,0,0].map(()=>R()*3.14)});
 const F=62; // frame width in pixels (24 cm)
 return paint(THREE,canvasTex,(x,y,o)=>{const i=y*S+x,X=x+256&M,Y=y+256&M,p=P[(Y>>9)*2+(X>>9)],lx=X&511,ly=Y&511,ex=Math.min(lx,511-lx),ey=Math.min(ly,511-ly),w=(wob[i]-.5)*4;
  const q=22,cx=q-Math.min(ex,q),cy=q-Math.min(ey,q),e=q-Math.sqrt(cx*cx+cy*cy)-3+w*.5,m=Math.min(ex,ey),side=ex<ey?(lx<256?0:1):(ly<256?2:3),inn=m-F+w*.4;
  let v,h,ro,gap=smooth(-2,1.5,e);
  if(inn<0){const k=((y+p.o&M)*S)+(x+p.o&M),g=side<2?gv[k]:gh[k],gg=smooth(.3,.75,g),mit=Math.abs(ex-ey),mt=mit<5?1-smooth(1,4.5,mit):0,ed=Math.min(e,-inn),rim=smooth(0,4,ed)*(1-smooth(5,14,ed));
   v=p.v*p.s[side]*(.86+.13*gg)+rim*.13;v*=1-.45*mt;h=smooth(0,14,e)*8+smooth(0,12,-inn)*7+gg*1.1-mt*3;ro=.6+.16*(1-gg)-rim*.12;
   const dx=ex-31,dy=ey-31,d=Math.sqrt(dx*dx+dy*dy);if(d<21){const a=p.a[(lx>255?1:0)+(ly>255?2:0)],c=Math.cos(a),s=Math.sin(a),u=Math.abs(dx*c+dy*s),n=Math.abs(dy*c-dx*s),hd=1-smooth(11,13,d),ri=1-smooth(12,20,d),slot=d<9.5&&Math.min(u,n)<2.6?1:0;
    v*=1-.4*ri*(1-hd);v=v*(1-hd)+hd*(.62+.2*sat(1-d/12)-slot*.36);h+=hd*(2+4*Math.sqrt(sat(1-d*d/170)))-slot*3-ri*(1-hd)*2;ro=ro*(1-hd)+.36*hd}
  }else{const u=(lx-256-p.c+(low[i]-.5)*70)/150,t=(p.f>0?ly:511-ly)/512,f=(u*u*p.k*(1+.25*t)+t*4.2+(low[(y+300&M)*S+x]-.5)*1.6+(wob[i]-.5)*.1)*2.1,fr=f-Math.floor(f),ln=smooth(0,.55,fr)*(1-smooth(.86,1,fr)),k=(y+p.o&M)*S+x,g=gv[k];
   v=p.v*(.82+.12*ln+.06*g)*(.94+.12*blot[i]);v*=1-.42*(.7*Math.exp(-inn/7)+.3*Math.exp(-inn/40));h=ln*1.5+g*.8;ro=.7+.14*(1-ln)}
  const d=1-gap,t=p.t*.06;o[0]=sat((v+t)*gap+.2*d);o[1]=sat(v*.965*gap+.135*d);o[2]=sat((v*.905-t)*gap+.1*d);o[3]=h;o[4]=ro},.6)}};
