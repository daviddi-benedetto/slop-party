// Snow: pillowy drifts with soft overlapping wind lips, blue in the hollows, warm on the rims, a few glints. Near-white: tints cleanly.
import{N,A,rng,noise,blur,layer,wrap,ramp,paint,normals,clamp,smooth}from'./grass.js';
export default{size:6,rough:.8,bump:1,build(THREE,canvasTex){const r=rng(5),w=noise(2,2,3,2,.4),w2=noise(5,5,9,2),b=noise(6,7,14,3,.45),fade=noise(3,3,44,2),fine=noise(96,96,6,2);
 let h=new Float32Array(A);for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i++){let p=(y*6+x*2)/N+w[i]*1.05+w2[i]*.24+9;p-=p|0;const f=.4+.6*smooth(-.6,.3,fade[i]);h[i]=(p<.56?smooth(-.1,.56,p):1-smooth(.56,1.03,p))*f*.62+b[i]*.3+fine[i]*.008}
 const d=layer(g=>{for(let k=0;k<420;k++){g.fillStyle=`rgba(255,0,0,${.4+r()*.6})`;g.beginPath();g.arc(3+r()*(N-6),3+r()*(N-6),.7+r()*1.1,0,6.3);g.fill()}});
 h=blur(h,3);const lo=blur(h,44),lo2=blur(h,12),R=ramp([[0,0x86a9d8],[.3,0xb4cdeb],[.6,0xdce8f5],[.82,0xf4f7fa],[1,0xfffdf6]]);
 return{map:paint(canvasTex,(i,c)=>{const v=clamp(.55+(h[i]-lo[i])*.8+(h[i]-lo2[i])*.8+fine[i]*.03)*255|0,s=d[i*4]*.4;for(let k=0;k<3;k++)c[k]=R[v*3+k]+s}),normalMap:normals(canvasTex,h,11)}}};
