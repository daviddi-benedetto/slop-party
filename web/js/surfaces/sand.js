// Beach sand: soft wind ripples that fork, fade and return over low dunes, a few pebbles and shell chips. Warm sand colour of its own: use a white or pale tint.
import{N,A,rng,noise,blur,layer,wrap,ramp,paint,normals,clamp,smooth}from'./grass.js';
export default{size:5,rough:.93,bump:1,build(THREE,canvasTex){const r=rng(19),w1=noise(3,3,31,2),w2=noise(7,7,4,2),fade=noise(4,4,12,2),big=noise(2,2,6,3),grain=noise(128,128,2,2);
 const d=layer(g=>{for(let k=0;k<70;k++){const x=r()*N,y=r()*N,R=2.5+r()*r()*7,t=r()*255|0,a=r()*6;wrap(g,x,y,14,g=>{g.rotate(a);g.scale(1,.7);g.fillStyle=`rgb(150,${t},255)`;g.beginPath();g.arc(0,0,R,0,6.3);g.fill();g.fillStyle=`rgb(240,${t},255)`;g.beginPath();g.arc(-R*.15,-R*.2,R*.6,0,6.3);g.fill()})}});
 const h=new Float32Array(A);for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i++){let p=(y*17+x*4)/N+w1[i]*1.15+w2[i]*.3;p-=Math.floor(p);const s=p<.68?smooth(0,.68,p):1-smooth(.68,1,p),f=.5+.5*smooth(-.55,.35,fade[i]);h[i]=s*f*.5+big[i]*.35+grain[i]*.012+d[i*4]/255*.12}
 const lo=blur(h,16),R=ramp([[0,0xbd8648],[.38,0xdcae6b],[.7,0xefcb8b],[1,0xffe7b4]]);
 return{map:paint(canvasTex,(i,c)=>{const v=clamp(.56+(h[i]-lo[i])*1.1+big[i]*.14+grain[i]*.045)*255|0,p=d[i*4+2]/255,t=d[i*4+1]/255;for(let k=0;k<3;k++)c[k]=R[v*3+k]*(1-p)+p*(t>.5?[250,238,218][k]:[188,140,104][k])*(.75+d[i*4]/1000)}),normalMap:normals(canvasTex,h,8)}}};
