// Lake ice: big angular plates in clear blue, a white crack between them with a frosted wing on one side, trapped bubbles, wind-swept snow dust. Polished where clear, dull where frosted. Pale blue: tints cleanly.
import{N,A,rng,noise,blur,layer,wrap,ramp,paint,normals,clamp,smooth}from'./grass.js';
export default{size:6,rough:.6,bump:.7,build(THREE,canvasTex){const r=rng(29),big=noise(3,3,17,2),dust=noise(3,14,8,4,.6),und=noise(5,5,2,2),jx=noise(14,14,3,2),jy=noise(14,14,4,2),K=11,S=[];
 for(let i=0;i<K;i++)S.push([(i*.618+r()*.12)%1*N,(i+.5+r()*.5)/K*N,r()]);
 // plates: nearest and second nearest seed; their difference is the distance to the crack
 const e=new Float32Array(A),id=new Uint8Array(A),side=new Uint8Array(A),H=N/2;for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i++){const X=x+jx[i]*11,Y=y+jy[i]*11;let a=1e9,b=1e9,p=0,q=0;for(let k=0;k<K;k++){let u=Math.abs(X-S[k][0]),v=Math.abs(Y-S[k][1]);if(u>H)u=N-u;if(v>H)v=N-v;const D=u*u+v*v;if(D<a){b=a;q=p;a=D;p=k}else if(D<b){b=D;q=k}}e[i]=Math.sqrt(b)-Math.sqrt(a);id[i]=p;side[i]=p<q?1:0}
 const d=layer(g=>{g.lineJoin='miter';g.lineCap='round';g.globalCompositeOperation='lighter';
  for(let k=0;k<26;k++){const x=r()*N,y=r()*N;let a=r()*6.3,X=0,Y=0;const p=[[0,0]],n=2+r()*4|0;for(let s=0;s<n;s++){a+=(r()-.5)*1.3;const l=26+r()*60;X+=Math.cos(a)*l;Y+=Math.sin(a)*l;p.push([X,Y])}
   wrap(g,x,y,400,g=>{for(let q=4;q>=0;q--){g.strokeStyle=q?'rgb(0,14,0)':'rgb(150,30,0)';g.lineWidth=q?q*9:1.6;g.beginPath();p.forEach((v,i)=>g[i?'lineTo':'moveTo'](v[0]+q*3,v[1]+q*4));g.stroke()}})}
  for(let k=0;k<20;k++){const x=r()*N,y=r()*N,n=4+r()*7|0;for(let j=0;j<n;j++){const R=2+r()*r()*9,X=x+(r()-.5)*80,Y=y+(r()-.5)*80;wrap(g,X,Y,14,g=>{g.fillStyle='rgb(0,0,50)';g.beginPath();g.arc(0,0,R,0,6.3);g.fill();g.strokeStyle='rgb(0,0,110)';g.lineWidth=1.4;g.stroke();g.fillStyle='rgb(0,0,150)';g.beginPath();g.arc(-R*.3,-R*.35,R*.28,0,6.3);g.fill()})}}});
 const h=new Float32Array(A),f=new Float32Array(A),cr=new Float32Array(A),edge=new Float32Array(A);for(let i=0;i<A;i++){const w=e[i],heal=smooth(-.75,.1,big[i]+jx[i]*.35),c=(1-smooth(.6,3.4,w))*(.25+.75*heal),wing=side[i]?Math.exp(-w/38)*(.55+.45*heal):0;cr[i]=c;edge[i]=side[i]?0:Math.exp(-w/9)*heal;f[i]=clamp(wing*.62+smooth(.35,1.3,dust[i]+big[i]*.3)*.34);h[i]=und[i]*.22+S[id[i]][2]*.1+smooth(0,26,w)*.22-c*.18-d[i*4]/255*.1+f[i]*.05}
 const R=ramp([[0,0x3f8fc4],[.3,0x69b3dc],[.6,0xa2d7ee],[.85,0xdaf2fa],[1,0xfbffff]]);
 return{map:paint(canvasTex,(i,c)=>{const v=clamp(.2+S[id[i]][2]*.2+big[i]*.1+f[i]*.62+cr[i]*.55-edge[i]*.2+d[i*4]/255*.6+d[i*4+1]/255*.7+d[i*4+2]/255*.5)*255|0;c[0]=R[v*3];c[1]=R[v*3+1];c[2]=R[v*3+2]}),normalMap:normals(canvasTex,h,4),
  roughnessMap:paint(canvasTex,(i,c)=>{c[0]=c[1]=c[2]=255*clamp(.2+f[i]*.75+cr[i]*.4+d[i*4+1]/255*.5)},{linear:true})}}};
