// Heavy woven cloth: fat over-and-under threads, soft folds, and a raised double-stitched seam every 2 m that gathers the cloth round it. For awnings, tents, banners and cushions.
import{S,M,sat,smooth,rng,field,paint}from'./planks.js';
export default{size:2,rough:1,bump:1,build(THREE,canvasTex){
 const R=rng(3),a=field(3,2,41),b=field(6,5,42),puck=field(8,44,43),wob=field(20,20,44),U=Float32Array.from({length:128},R),V=Float32Array.from({length:128},R),hump=Float32Array.from({length:8},(_,i)=>Math.sin((i+.5)/8*Math.PI));
 return paint(THREE,canvasTex,(x,y,o)=>{const i=y*S+x,w=(wob[i]-.5)*3,c=x-512+w*.6,ac=Math.abs(c),pull=ac<150?Math.exp(-ac/46):0,X=x+w+S&M,Y=y+w+S&M,cx=X>>3,cy=Y>>3,over=cx+cy&1,hu=hump[X&7],hv=hump[Y&7];
  const th=over?hu*(.55+.45*hv):hv*(.55+.45*hu),tone=over?U[cx]:V[cy],fold=a[i]*.65+b[i]*.35,pk=puck[i];
  let v=(.83+.13*th+.035*tone)*(.86+.24*fold)*(1-.13*pull*(1-pk)),h=th*2+fold*60+pull*pk*9,ro=.9,cr=1,cb=.955;
  const band=1-smooth(24,29,ac);if(ac<40){h+=band*7;v*=1-.22*(1-smooth(28,38,ac))*(1-band);v+=band*(.03+.07*smooth(20,25,ac))}
  if(ac>8&&ac<21){const l=(y+(c>0?16:0))&31,dy=Math.abs(l-15.5)-7.5,dx=ac-14.5,d=Math.sqrt(dx*dx+(dy>0?dy*dy:0)),st=1-smooth(2.6,4.4,d),hole=(1-smooth(4,8,d))*(1-st);v*=1-.36*hole;v=v*(1-st)+.99*st;cb=.955-.05*st;h+=st*3.6-hole*2.5;ro=.9-.18*st}
  o[0]=sat(v*cr);o[1]=sat(v*.985);o[2]=sat(v*cb);o[3]=h;o[4]=ro},.62)}};
