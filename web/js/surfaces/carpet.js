// Deep plush carpet: thousands of combed tufts that lean with the nap, and an ogee pattern carved into the pile.
import{S,M,sat,smooth,rng,field,paint}from'./planks.js';
export default{size:3,rough:1,bump:1,build(THREE,canvasTex){
 const R=rng(17),nap=field(4,5,51),nap2=field(9,8,52),clump=field(70,70,53),H=new Float32Array(S*S),T=new Float32Array(S*S);
 // splat tufts: each is a small leaning dome, the tallest wins
 for(let j=0;j<128;j++)for(let k=0;k<128;k++){const cx=k*8+R()*8,cy=j*8+R()*8,n=nap[((cy|0)&M)*S+((cx|0)&M)],an=n*5+1,ca=Math.cos(an),sa=Math.sin(an),top=.68+R()*.32,tone=R();
  for(let dy=-7;dy<=7;dy++)for(let dx=-7;dx<=7;dx++){const u=(dx*ca+dy*sa)/7.4,v=(dy*ca-dx*sa)/5.2,q=u*u+v*v;if(q>=1)continue;const h=top*Math.sqrt(1-q)*(1+.22*u),i=(((cy|0)+dy)&M)*S+(((cx|0)+dx)&M);if(h>H[i]){H[i]=h;T[i]=tone}}}
 const A=59,wv=Float32Array.from({length:S},(_,y)=>A*Math.cos(y*Math.PI*6/S)),sl=Float32Array.from({length:S},(_,y)=>1/Math.hypot(1,A*Math.PI*6/S*Math.sin(y*Math.PI*6/S)));
 return paint(THREE,canvasTex,(x,y,o)=>{const i=y*S+x,k=Math.floor(x/128),w=wv[y];let d=99;for(let c=k-1;c<=k+2;c++){const q=Math.abs(x-c*128-(c&1?-w:w));if(q<d)d=q}d*=sl[y];{const c=x>>7,yy=((y+(c&1?170.667:0))%341.3334)-170.667,q=Math.abs(x-c*128-64)*1.25+Math.abs(yy);if(q<60){const g=Math.abs(q-20);if(g<d)d=g+3}}
  const cut=1-smooth(5,13,d),lip=smooth(9,14,d)*(1-smooth(15,30,d)),t=H[i],n=nap[i]*.6+nap2[i]*.4,v=(.5+.4*t+.1*T[i])*(.84+.22*n)*(.95+.1*clump[i])*(1-.24*cut)+lip*.05;
  o[0]=sat(v*1.03);o[1]=sat(v);o[2]=sat(v*.97);o[3]=t*6*(1-.3*cut)-cut*9+lip*2+clump[i]*2;o[4]=.96},.5)}};
