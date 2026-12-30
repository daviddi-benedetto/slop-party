// Thick scalloped clay roof tiles. Rows step down along -v (so they point down a wall or roof slope), each tile overlaps the next and throws a painted shadow on it.
import{S,M,sat,smooth,rng,field,paint}from'./planks.js';
export default{size:3.2,rough:1,bump:1,build(THREE,canvasTex){
 const R=rng(8),T=[],wob=field(40,40,31),brush=field(90,26,32),blot=field(7,7,33),grit=field(200,200,34),D=58;for(let i=0;i<64;i++){const a=R();T.push({v:a<.16?.7+R()*.08:.84+R()*.16,t:R()-.5,tilt:(R()-.5)*7,chip:R()<.22?R()*1.4-.7:9,o:R()*S|0,lift:R()*2})}
 const C=new Float32Array(257);for(let i=0;i<=256;i++){const u=i/128-1;C[i]=D*(1-Math.sqrt(Math.max(0,1-Math.pow(Math.abs(u),2.5))))} // curve of the rounded lower edge
 return paint(THREE,canvasTex,(x,y,o)=>{const i=y*S+x,w=(wob[i]-.5)*5;let r=y>>7,ly=y&127,X=x+(r&1?64:0)&M,c=X>>7,lx=X&127,t=T[r*8+c],lip=126-C[lx*2]+(lx-64)/64*t.tilt*.5+w*.4,over=99,e=lip-ly;
  if(t.chip<9){const q=(lx-64)/64-t.chip,s=1-q*q*30;if(s>0)e-=s*(7+w)}
  if(e<0){over=-e;r=r+1&7;ly-=128;X=x+(r&1?64:0)&M;c=X>>7;lx=X&127;t=T[r*8+c];lip=126-C[lx*2];e=lip-ly}
  const u=(lx-63.5)/64,side=(1-Math.abs(u))*64-2.2+w*.3,down=(ly+D)/(128+D),edge=Math.min(e,side*1.3),rim=smooth(1,5,e)*(1-smooth(6,15,e)),gr=smooth(.25,.8,brush[(y+t.o&M)*S+(x+t.o&M)]),gap=smooth(-1,2.5,side);
  let v=t.v*(.83+.1*down+.08*gr)*(.93+.14*blot[i])+(grit[i]-.5)*.035;v+=rim*.17*(1-u*u*.5);v*=1-.22*(1-smooth(2,16,side));v*=1-.62*Math.exp(-over/13);v*=.35+.65*gap;
  o[0]=sat(v+t.t*.05);o[1]=sat(v*.955);o[2]=sat(v*.91-t.t*.07);o[3]=smooth(0,16,e)*13+down*12+t.lift+smooth(0,26,side)*7+(1-u*u)*7+gr*.7+grit[i]*.6;o[4]=.56+.16*(1-gr)-rim*.1+.2*(1-gap)},.62)}};
