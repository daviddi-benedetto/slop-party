// Bot navigation for any map, worked out from the collision triangles alone. buildNav(level) -> Nav.
// 1) every triangle is sampled on a 25 cm grid: all floors in each column, headroom, exact distance to walls;
// 2) each 1 m cell keeps one node per floor (its roomiest spot), linked by walking, jumps, double jumps, drops and jump pads;
// 3) A* over the nodes, then the walking parts are pulled straight on the fine grid.
import {Vector3} from 'three';
const F=.25,CELL=4,BODY=1.68,WALL=.36,STEP=.42,FLOOR_NY=.64,GRAV=15.7;                // fine cell, fine cells per node cell, headroom, wall clearance, step up, steepest floor
const WALK=0,JUMP=1,DOUBLE=2,DROP=3,PAD=4,NAME=['walk','jump','jump','drop','pad'];
const D4=[1,0,-1,0,0,1,0,-1];
export function buildNav(level,world){return new Nav(level,world)}

export class Nav{
 constructor(level){const t=performance.now();this.pads=level?.pads||[];this.killY=level?.killY??-12;
  this._scan(level);this._floors();this._walls();this._edges();this._nodes();this._walkLinks();this._leaps();this._padLinks();this._prune(level?.spawns||[]);this._pack();
  this.ms=performance.now()-t}

 // ---- 1. fine grid -------------------------------------------------------------------------------------------------
 _scan(level){const P=level?.collision?.attributes?.position?.array||[],ix=level?.collision?.index?.array,n=ix?ix.length:P.length/3;this.P=P;this.ix=ix;this.n=n;
  let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(let i=0;i<P.length;i+=3){if(P[i]<x0)x0=P[i];if(P[i]>x1)x1=P[i];if(P[i+2]<z0)z0=P[i+2];if(P[i+2]>z1)z1=P[i+2]}
  // scenery can reach far beyond the arena: stay within 30 m of the places that matter
  const S=[...(level?.spawns||[]),...this.pads,...(level?.shrines||[]),...(level?.healths||[])];if(S.length){const a=k=>S.map(s=>s[k]);x0=Math.max(x0,Math.min(...a('x'))-30);x1=Math.min(x1,Math.max(...a('x'))+30);z0=Math.max(z0,Math.min(...a('z'))-30);z1=Math.min(z1,Math.max(...a('z'))+30)}
  if(!(x1>x0)){x0=z0=0;x1=z1=1}
  this.x0=x0-.0137;this.z0=z0-.0171;this.nx=Math.ceil((x1-this.x0)/F/CELL+.01)*CELL;this.nz=Math.ceil((z1-this.z0)/F/CELL+.01)*CELL;   // odd offsets: samples never sit exactly on an edge
  this._fence(level,S);const N=this.nx*this.nz,off=this.off,head=this.hHead=new Int32Array(N).fill(-1),hy=this.hy=[],hk=this.hk=[],hn=this.hn=[];this.wHead=new Int32Array(N).fill(-1);this.w0=[];this.w1=[];this.wn=[];this.steep=[];
  for(let t=0;t<n;t+=3){const a=(ix?ix[t]:t)*3,b=(ix?ix[t+1]:t+1)*3,c=(ix?ix[t+2]:t+2)*3,ax=P[a],ay=P[a+1],az=P[a+2],bx=P[b],by=P[b+1],bz=P[b+2],cx=P[c],cy=P[c+1],cz=P[c+2];
   const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az,X=uy*vz-uz*vy,Y=uz*vx-ux*vz,Z=ux*vy-uy*vx,L=Math.hypot(X,Y,Z);if(L<1e-9)continue;const ny=Y/L;
   if(Math.abs(ny)<FLOOR_NY)this.steep.push(ax,ay,az,bx,by,bz,cx,cy,cz);
   if(Math.abs(ny)<.02)continue;const kind=ny>=FLOOR_NY?1:ny>0?2:0;                    // 1 floor, 2 too steep, 0 ceiling
   const i0=Math.max(0,Math.ceil((Math.min(ax,bx,cx)-this.x0)/F-.5)),i1=Math.min(this.nx-1,Math.floor((Math.max(ax,bx,cx)-this.x0)/F-.5)),j0=Math.max(0,Math.ceil((Math.min(az,bz,cz)-this.z0)/F-.5)),j1=Math.min(this.nz-1,Math.floor((Math.max(az,bz,cz)-this.z0)/F-.5)),q=1/Y;
   for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const px=this.x0+(i+.5)*F-ax,pz=this.z0+(j+.5)*F-az,u=(pz*vx-px*vz)*q,v=(px*uz-pz*ux)*q;if(u<-1e-6||v<-1e-6||u+v>1.000001)continue;
    const k=j*this.nx+i;if(off&&off[k])continue;hy.push(ay+u*uy+v*vy);hk.push(kind);hn.push(head[k]);head[k]=hy.length-1}}}
 /** Nobody ever gets past the invisible map border: the columns beyond it are left out. Fills from the starts outward; a border that hangs in the air (over a gate) does not count. */
 _fence(level,S){this.off=null;const tag=level?.collision?.userData?.ghost;if(!tag||!S.length)return;const{P,ix,n,nx,nz}=this,low=Math.min(...S.map(s=>s.y))+1,m=new Uint8Array(nx*nz).fill(1),q=[];let any=0;       // 1 unseen, 2 border, 0 inside
  for(let t=0;t<n;t+=3){const a=ix?ix[t]:t;if(!tag[a/3|0])continue;const V=[a,ix?ix[t+1]:t+1,ix?ix[t+2]:t+2];if(Math.min(...V.map(v=>P[v*3+1]))>low)continue;any=1;
   for(let e=0;e<3;e++){const u=V[e]*3,w=V[(e+1)%3]*3,x=P[u],z=P[u+2],dx=P[w]-x,dz=P[w+2]-z,k=Math.ceil(Math.hypot(dx,dz)/(F*.4));for(let i=0;i<=k;i++){const c=this._col(x+dx*i/(k||1),z+dz*i/(k||1));if(c>=0)m[c]=2}}}
  if(!any)return;const go=c=>{if(m[c]===1){m[c]=0;q.push(c)}};for(const s of S){const c=this._col(s.x,s.z);if(c>=0)go(c)}
  while(q.length){const c=q.pop(),i=c%nx;if(i)go(c-1);if(i<nx-1)go(c+1);if(c>=nx)go(c-nx);if(c<nx*(nz-1))go(c+nx)}
  for(let c=0;c<m.length;c++)if(m[c]===2)m[c]=0;this.off=m}
 /** Standable floors of every column, highest first. */
 _floors(){const N=this.nx*this.nz,st=this.st=new Int32Array(N+1),sy=[],sc=[],o=[],{hy,hk,hn}=this;
  for(let k=0;k<N;k++){st[k]=sy.length;o.length=0;for(let h=this.hHead[k];h>=0;h=hn[h])o.push(h);
   if(o.length>1)o.sort((a,b)=>{const d=hy[b]-hy[a];return Math.abs(d)<.02?(hk[a]?1:0)-(hk[b]?1:0)||d:d});           // touching faces: the ceiling counts as the higher one
   for(let i=0;i<o.length;i++){const h=o[i];if(hk[h]!==1||hy[h]<this.killY+.5)continue;if(i){const u=o[i-1];if(hk[u]||hy[u]-hy[h]<BODY)continue}sy.push(hy[h]);sc.push(k)}}
  st[N]=sy.length;this.sy=Float32Array.from(sy);this.sc=Int32Array.from(sc);this.dw=new Float32Array(sy.length).fill(9)}
 /** Slices every steep triangle: remembers what each column is blocked by, and how far each floor sample is from the wall. */
 _walls(){const T=this.steep,p=[0,0,0,0,0,0],{sy,st,dw,nx,nz}=this,H=.13;
  for(let t=0;t<T.length;t+=9){const ex=Math.max(T[t],T[t+3],T[t+6])-Math.min(T[t],T[t+3],T[t+6]),ez=Math.max(T[t+2],T[t+5],T[t+8])-Math.min(T[t+2],T[t+5],T[t+8]),A=ex>=ez?0:2,B=2-A,lo=Math.min(T[t+A],T[t+3+A],T[t+6+A]),hi=Math.max(T[t+A],T[t+3+A],T[t+6+A]);
   const gl=A?this.z0:this.x0,gh=gl+(A?nz:nx)*F,a0=Math.max(lo,gl),a1=Math.min(hi,gh);if(a1<a0)continue;const n=Math.max(1,Math.ceil((a1-a0)/H));
   for(let i=0;i<=n;i++){let s=a0+(a1-a0)*i/n;if(i===0)s+=1e-4;if(i===n)s-=1e-4;let m=0;                          // cut the triangle with the plane A = s
    for(let e=0;e<3&&m<6;e++){const a=t+e*3,b=t+(e+1)%3*3,da=T[a+A]-s,db=T[b+A]-s;if((da<0)===(db<0))continue;const f=da/(da-db);p[m++]=T[a+B]+(T[b+B]-T[a+B])*f;p[m++]=T[a+1]+(T[b+1]-T[a+1])*f}
    if(m<4)continue;const w=Math.abs(p[2]-p[0]),c=Math.max(1,Math.ceil(w/H));
    for(let j=0;j<c;j++){const b=(p[0]+(p[2]-p[0])*(j+.5)/c),ya=p[1]+(p[3]-p[1])*j/c,yb=p[1]+(p[3]-p[1])*(j+1)/c;this._mark(A?b:s,A?s:b,Math.min(ya,yb),Math.max(ya,yb))}}}
  this.steep=null}
 _mark(x,z,y0,y1){const {nx,nz,st,sy,dw,off}=this,gx=(x-this.x0)/F,gz=(z-this.z0)/F,i=Math.floor(gx),j=Math.floor(gz);
  if(i>=0&&j>=0&&i<nx&&j<nz){const k=j*nx+i;if(off&&off[k])return;const {w0,w1,wn}=this;let h=this.wHead[k],n=0;for(;h>=0&&n<3;h=wn[h],n++)if(w0[h]<=y1&&w1[h]>=y0){if(y0<w0[h])w0[h]=y0;if(y1>w1[h])w1[h]=y1;break}       // the same wall again: one longer stretch instead of a list of slices
   if(h<0||n>2){w0.push(y0);w1.push(y1);wn.push(this.wHead[k]);this.wHead[k]=w0.length-1}}
  const a0=Math.max(0,i-3),a1=Math.min(nx-1,i+3);for(let b=Math.max(0,j-3),b1=Math.min(nz-1,j+3);b<=b1;b++){const v=(b+.5-gz)*(b+.5-gz);for(let a=a0;a<=a1;a++){const k=b*nx+a,e=st[k+1];let s=st[k];if(s===e)continue;const d=Math.sqrt((a+.5-gx)*(a+.5-gx)+v)*F;for(;s<e;s++)if(d<dw[s]&&y1>sy[s]+.4&&y0<sy[s]+1.6)dw[s]=d}}}
 /** Floor sample of column (i,j) you can step to from height y, or -1. */
 _at(i,j,y,step=STEP){if(i<0||j<0||i>=this.nx||j>=this.nz)return -1;const k=j*this.nx+i;for(let s=this.st[k];s<this.st[k+1];s++)if(Math.abs(this.sy[s]-y)<=step&&this.dw[s]>=WALL)return s;return -1}
 /** edge: 0 = next to a ledge or on a jump pad, 1 = a step away, 2 = safe. Walls do not count: they cannot be fallen off. */
 _edges(){const {sy,sc,nx,dw,st}=this,n=sy.length,E=this.ledge=new Uint8Array(n).fill(2),any=(i,j,y)=>{if(i<0||j<0||i>=nx||j>=this.nz)return false;const k=j*nx+i;for(let s=st[k];s<st[k+1];s++)if(Math.abs(sy[s]-y)<=.6)return true;return false};
  for(let s=0;s<n;s++){if(dw[s]<WALL)continue;const i=sc[s]%nx,j=sc[s]/nx|0;for(let d=0;d<8;d+=2)if(!any(i+D4[d],j+D4[d+1],sy[s])){if(dw[s]>.62||!this._blocked(i+D4[d],j+D4[d+1],sy[s]))E[s]=0;break}}
  for(const p of this.pads)for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){if(i*i+j*j>20)continue;const s=this._at(Math.floor((p.x-this.x0)/F)+i,Math.floor((p.z-this.z0)/F)+j,p.y,.7);if(s>=0)E[s]=0}
  for(let s=0;s<n;s++)if(E[s]===2&&dw[s]>=WALL){const i=sc[s]%nx,j=sc[s]/nx|0;for(let d=0;d<8;d+=2){const q=this._at(i+D4[d],j+D4[d+1],sy[s]);if(q>=0&&E[q]===0){E[s]=1;break}}}}
 _blocked(i,j,y){if(i<0||j<0||i>=this.nx||j>=this.nz)return true;return !this._free(j*this.nx+i,y+.4,y+1.6)}
 /** Nothing solid in this column between heights a and b. */
 _free(k,a,b){for(let w=this.wHead[k];w>=0;w=this.wn[w])if(this.w1[w]>a&&this.w0[w]<b)return false;for(let h=this.hHead[k];h>=0;h=this.hn[h])if(this.hy[h]>a&&this.hy[h]<b)return false;return true}
 _x(s){return this.x0+(this.sc[s]%this.nx+.5)*F} _z(s){return this.z0+((this.sc[s]/this.nx|0)+.5)*F}
 _col(x,z){const i=Math.floor((x-this.x0)/F),j=Math.floor((z-this.z0)/F);return i<0||j<0||i>=this.nx||j>=this.nz?-1:j*this.nx+i}

 // ---- 2. nodes and links -------------------------------------------------------------------------------------------
 /** One node per connected patch of floor in each 1 m cell, standing at its roomiest sample. */
 _nodes(){const {nx,nz,st,sy,dw,ledge:edge}=this,sn=this.sn=new Int32Array(sy.length).fill(-1),ns=this.ns=[],stack=[];
  for(let cj=0;cj<nz;cj+=CELL)for(let ci=0;ci<nx;ci+=CELL)for(let j=cj;j<cj+CELL;j++)for(let i=ci;i<ci+CELL;i++){const k=j*nx+i;for(let s=st[k];s<st[k+1];s++){if(sn[s]>=0||dw[s]<WALL)continue;
   const id=ns.length;let best=s,bs=-1;sn[s]=id;stack.push(s);
   while(stack.length){const q=stack.pop(),a=this.sc[q]%nx,b=this.sc[q]/nx|0,v=Math.min(dw[q],.8)*2+edge[q]*.6-Math.hypot(a-ci-1.5,b-cj-1.5)*.12;if(v>bs){bs=v;best=q}
    for(let d=0;d<8;d+=2){const x=a+D4[d],y=b+D4[d+1];if(x<ci||y<cj||x>=ci+CELL||y>=cj+CELL)continue;const r=this._at(x,y,sy[q]);if(r>=0&&sn[r]<0){sn[r]=id;stack.push(r)}}}
   ns.push(best)}}
  this.links=ns.map(()=>[])}
 _cost(s){return 1+(this.ledge[s]===0?.7:this.ledge[s]===1?.15:0)+(this.dw[s]<.5?.15:0)}
 _walkLinks(){const {nx,sy,sc,sn,ns,links}=this,seen=new Map(),M=ns.length;
  const add=(a,b,via)=>{const A=ns[a],B=ns[b];let c;const l={to:b,type:WALK,cost:0,t:-1,l:-1};if(via<0||this._line(A,B,0))c=Math.hypot(this._x(A)-this._x(B),this._z(A)-this._z(B),sy[A]-sy[B]);
   else{l.t=via;c=Math.hypot(this._x(A)-this._x(via),this._z(A)-this._z(via),sy[A]-sy[via])+Math.hypot(this._x(via)-this._x(B),this._z(via)-this._z(B),sy[via]-sy[B])}l.cost=c*(this._cost(A)+this._cost(B))/2;links[a].push(l);links[b].push({...l,to:a})};
  for(let s=0;s<sy.length;s++){const a=sn[s];if(a<0)continue;const i=sc[s]%nx,j=sc[s]/nx|0;for(let d=0;d<8;d+=4){const r=this._at(i+D4[d],j+D4[d+1],sy[s]);if(r<0||sn[r]===a)continue;const key=Math.min(a,sn[r])*M+Math.max(a,sn[r]),old=seen.get(key),v=this.ledge[s]+Math.min(this.dw[s],.8);if(!old||v>old.v)seen.set(key,{v,s,a,b:sn[r]})}}   // the roomiest crossing between two cells
  for(const e of seen.values())add(e.a,e.b,e.s);
  const J=CELL*nx,at=(i,j,y)=>{for(let b=0;b<CELL;b++)for(let a=0;a<CELL;a++){const r=this._at(i+a,j+b,y,1.1);if(r>=0)return sn[r]}return -1};   // diagonals, when the straight line is clear
  for(let n=0;n<M;n++){const c=sc[ns[n]],i=(c%nx/CELL|0)*CELL,j=((c/nx|0)/CELL|0)*CELL;for(const q of[CELL,-CELL]){const m=at(i+q,j+CELL,sy[ns[n]]);if(m>=0&&m!==n&&!seen.has(Math.min(n,m)*M+Math.max(n,m))&&this._line(ns[n],ns[m],1))add(n,m,-1)}}}
 /** Can you walk in a straight line from floor sample a to b? safe = lowest ledge value allowed on the way; wide keeps clear of corners when both ends have the room. */
 _line(a,b,safe,wide=false){if(this.gates?.length){const A=[this._x(a),this.sy[a],this._z(a)],C=[this._x(b),this.sy[b],this._z(b)];for(const q of this.gates)if(this._cuts(q,A,C))return false}
  const {sy,dw,ledge:edge}=this,room=wide?Math.min(.55,dw[a]-.06,dw[b]-.06):0,x=this._x(a),z=this._z(a),dx=this._x(b)-x,dz=this._z(b)-z,n=Math.ceil(Math.hypot(dx,dz)/.17);let s=a;
  for(let i=1;i<=n;i++){const c=this._col(x+dx*i/n,z+dz*i/n);if(c===this.sc[s])continue;const r=this._at(c%this.nx,c/this.nx|0,sy[s]);if(r<0||(i<n&&(edge[r]<safe||dw[r]<room)))return false;s=r}return s===b}
 /** Body-wide check of a leap: up at a, across at height top, down at b. */
 _leap(a,b,top){const x=this._x(a),z=this._z(a),dx=this._x(b)-x,dz=this._z(b)-z,d=Math.hypot(dx,dz)||1,n=Math.ceil(d/.2),px=-dz/d*.27,pz=dx/d*.27;
  if(!this._free(this.sc[a],this.sy[a]+.3,top+1.6)||!this._free(this.sc[b],this.sy[b]+.3,top+1.6))return false;
  for(let k=0;k<3;k++){const u=k?(k-1.5)*2*px:-dx/d*.27,w=k?(k-1.5)*2*pz:-dz/d*.27,c=this._col(x+u,z+w);if(c<0||!this._free(c,this.sy[a]+.5,top+1.6))return false}        // room to rise
  if(top-this.sy[b]>.6)for(let k=0;k<8;k+=2){const c=this._col(x+dx+D4[k]*.36,z+dz+D4[k+1]*.36);if(c<0||!this._free(c,this.sy[b]+.5,top+1.6))return false}                   // room to fall: no hanging on the ledge
  for(let i=0;i<=n;i++)for(let k=-1;k<=1;k++){const c=this._col(x+dx*i/n+px*k,z+dz*i/n+pz*k);if(c<0||!this._free(c,top+.03,top+1.6))return false}return true}
 /** From every node near a ledge or a wall, look 16 ways for something to jump onto, across to, or drop down to. */
 _leaps(){const {ns,sy,sc,nx,st,sn,ledge:edge,dw,links}=this,out=[];this._search(ns.length);const wa=this.wa=new Int32Array(ns.length+1);let wm=0;for(let n=0;n<ns.length;n++){wa[n]=wm;wm+=links[n].length}wa[ns.length]=wm;const wt=this.wt=new Int32Array(wm),wc=this.wc=new Float32Array(wm);wm=0;for(const l of links)for(const e of l){wt[wm]=e.to;wc[wm++]=e.cost}
  for(let n=0;n<ns.length;n++){const o=ns[n],ox=this._x(o),oz=this._z(o),found=new Map();
   for(let k=0;k<16;k++){const ang=k*Math.PI/8,cx=Math.cos(ang),cz=Math.sin(ang);let T=o,t=.2;
    for(;t<1.3;t+=.2){const c=this._col(ox+cx*t,oz+cz*t);if(c<0)break;if(c===sc[T])continue;const r=this._at(c%nx,c/nx|0,sy[T]);if(r<0)break;T=r}if(t>=1.3)continue;       // t: where the floor ends
    const ty=sy[T],tx=this._x(T),tz=this._z(T),tries=[0,0,0,0,0];let hop=0,drop=0,dbl=0;
    for(let g=.4;g<5.2&&!(hop&&drop);g+=.2){const c=this._col(tx+cx*g,tz+cz*g);if(c<0)break;
     for(let s=st[c];s<st[c+1];s++){if(dw[s]<WALL)continue;const dy=sy[s]-ty;let type=0,top=0;
      if(dy>2.7)continue;if(dy>1.15){if(dbl||hop||g>3.2)continue;type=DOUBLE;top=sy[s]+.12}else if(dy>-.6){if(hop||g>4.6)continue;type=JUMP;top=Math.max(sy[s],ty)+.12}else{if(drop||g>2.4||dy<-14)break;type=DROP;top=ty+.1}
      if(++tries[type]>5)continue;const m=this._at(Math.floor((tx+cx*(g+.3)-this.x0)/F),Math.floor((tz+cz*(g+.3)-this.z0)/F),sy[s]),L=m>=0&&edge[m]>=edge[s]?m:s;                                       // land a little further in when there is room
      if(!this._leap(T,L,top)){if(type===DOUBLE||!this._leap(T,L,ty+1.2))continue;if(type===DROP)type=JUMP}                                                                                            // over a railing
      const to=sn[L];if(to===n){break}if(dy>1.15)dbl=1;else if(dy>-.6)hop=1;else drop=1;
      let tight=0;if(type===DROP)for(let q=g;q<2.8&&!tight;q+=.2){const e=this._col(tx+cx*q,tz+cz*q);if(e<0||!this._free(e,ty-1.2,ty+.1))tight=4}                    // a narrow gap: at running speed you fly right over it
      const gap=Math.hypot(this._x(L)-tx,this._z(L)-tz),cost=Math.hypot(tx-ox,tz-oz)+gap+tight+(type!==DROP&&edge[L]===0?2:0)+(type===DROP?.6+Math.min(3,-dy*.25):type===DOUBLE?3.5:1.6)+Math.hypot(this._x(L)-this._x(ns[to]),this._z(L)-this._z(ns[to])),w=found.get(to);if(!w||cost<w.cost)found.set(to,{to,type,cost,t:T,l:L});break}}}
   if(!found.size)continue;let far=0;for(const l of found.values())far=Math.max(far,l.cost);this._flood(n,far*1.5+1.5,found);                                                                                  // only worth it when walking there is clearly longer
   for(const l of found.values())if(this.stamp[l.to]!==this.run||this.gs[l.to]>l.cost*1.5+1.5)out.push([n,l])}
  for(const [n,l] of out)links[n].push(l);this.wa=this.wt=this.wc=null}
 _padLinks(){const {ns,sy}=this;for(const p of this.pads){const s=this._near(p.x,p.y,p.z,1.6);if(s<0)continue;const from=this.sn[s],v=Math.sqrt(2*GRAV*p.h),px=p.push?.[0]||0,pz=p.push?.[1]||0,sect=new Map();
   for(let b=0;b<ns.length;b++){const B=ns[b],dy=sy[B]-p.y,flat=!px&&!pz;if(dy>p.h-.5||(flat&&dy<1)||this.ledge[B]===0)continue;const t=v/GRAV+Math.sqrt(2*(p.h-dy)/GRAV),bx=this._x(B),bz=this._z(B),d=Math.hypot(bx-p.x-px*t,bz-p.z-pz*t);
    if(d>(flat?Math.min(9,5*t):3.5))continue;const key=(Math.floor((Math.atan2(bz-p.z,bx-p.x)/Math.PI+1)*3.999))+'|'+Math.round(sy[B]/1.5),w=sect.get(key);if(w&&w.d<=d)continue;if(!this._leap(s,B,Math.max(sy[B],p.y)+.4))continue;sect.set(key,{d,b,B,t})}
   for(const e of sect.values())if(e.b!==from)this.links[from].push({to:e.b,type:PAD,cost:Math.max(3+e.t*4,e.d*.6),t:s,l:e.B,pad:p})}}
 /** Keep only places you can reach from a spawn and also come back from. */
 _prune(spawns){const N=this.ns.length,back=Array.from({length:N},()=>[]);this.links.forEach((l,a)=>l.forEach(e=>back[e.to].push(a)));
  const reach=(from,next)=>{const f=new Uint8Array(N),q=[...from];for(const a of q)f[a]=1;while(q.length)for(const b of next(q.pop()))if(!f[b]){f[b]=1;q.push(b)}return f},fwd=a=>this.links[a].map(e=>e.to),bwd=a=>back[a];
  let seeds=[...new Set(spawns.map(s=>this._near(s.x,s.y,s.z,2)).filter(s=>s>=0).map(s=>this.sn[s]))],best=null,size=0;if(!seeds.length)for(let i=0;i<8&&N;i++)seeds.push(i*N/8|0);
  for(const s of seeds){if(best?.[s])continue;const f=reach([s],fwd),b=reach([s],bwd);let c=0;for(let i=0;i<N;i++)c+=f[i]&=b[i];if(c>size){size=c;best=f}}      // the largest loop-connected area
  this.keep=best||new Uint8Array(N);this.lost=spawns.filter(s=>{const q=this._near(s.x,s.y,s.z,2);return q<0||!this.keep[this.sn[q]]})}
 _pack(){const {keep,links,sn}=this,N=links.length;for(let s=0;s<sn.length;s++)if(sn[s]>=0&&!keep[sn[s]])sn[s]=-1;
  const L=this.L=[],at=this.at=new Int32Array(N+1);for(let n=0;n<N;n++){at[n]=L.length;if(keep[n])for(const l of links[n])if(keep[l.to])L.push(l)}at[N]=L.length;
  this.lt=Int32Array.from(L,l=>l.to);this.lc=Float32Array.from(L,l=>l.cost);this.live=[];for(let n=0;n<N;n++)if(keep[n])this.live.push(n);this.roomy=this.live.filter(n=>this.ledge[this.ns[n]]===2);if(!this.roomy.length)this.roomy=this.live;
  this.nX=Float32Array.from(this.ns,s=>this._x(s));this.nZ=Float32Array.from(this.ns,s=>this._z(s));this.nY=Float32Array.from(this.ns,s=>this.sy[s]);this.links=null;this._search(N);
  this.stats={nodes:this.live.length,walk:0,jump:0,double:0,drop:0,pad:0};for(const l of L)this.stats[['walk','jump','double','drop','pad'][l.type]]++}

 // ---- 3. search ----------------------------------------------------------------------------------------------------
 _search(N){this.gs=new Float32Array(N);this.fs=new Float32Array(N);this.par=new Int32Array(N);this.stamp=new Int32Array(N);this.done=new Int32Array(N);this.run=0;this.heap=[]}
 _push(n){const h=this.heap,f=this.fs;let i=h.length;h.push(n);while(i){const p=i-1>>1;if(f[h[p]]<=f[n])break;h[i]=h[p];i=p}h[i]=n}
 _pop(){const h=this.heap,f=this.fs,r=h[0],n=h.pop(),l=h.length;if(l){let i=0;for(;;){let c=i*2+1;if(c>=l)break;if(c+1<l&&f[h[c+1]]<f[h[c]])c++;if(f[h[c]]>=f[n])break;h[i]=h[c];i=c}h[i]=n}return r}
 /** Walking distances from a, up to max; stops as soon as every place in want is settled. */
 _flood(a,max,want){const R=++this.run,{gs,fs,stamp,done,wa,wt,wc}=this;let open=want.size;this.heap.length=0;gs[a]=fs[a]=0;stamp[a]=R;this._push(a);
  while(this.heap.length){const n=this._pop();if(done[n]===R)continue;done[n]=R;if(want.has(n)&&!--open)return;for(let i=wa[n],e=wa[n+1],b=gs[n];i<e;i++){const m=wt[i],g=b+wc[i];if(g>max||(stamp[m]===R&&gs[m]<=g))continue;stamp[m]=R;gs[m]=fs[m]=g;this._push(m)}}}
 /** Nearest floor sample within r metres; prefers the floor under your feet. -1 if none. */
 _near(x,y,z,r=3){const ci=Math.floor((x-this.x0)/F),cj=Math.floor((z-this.z0)/F),R=Math.ceil(r/F);let best=-1,bs=1e9;
  for(let q=0;q<=R;q++){if(q*F*q*F>bs)break;for(let j=-q;j<=q;j++)for(let i=-q;i<=q;i+=(j===-q||j===q)?1:2*q||1){const a=ci+i,b=cj+j;if(a<0||b<0||a>=this.nx||b>=this.nz)continue;const k=b*this.nx+a;
   for(let s=this.st[k];s<this.st[k+1];s++){if(this.sn[s]<0)continue;const dy=this.sy[s]-y,e=(i*i+j*j)*F*F+(dy>.6?dy*dy*4+2:dy*dy*.3);if(e<bs){bs=e;best=s}}}}return best}
 _snap(p){const s=this._near(p.x,p.y,p.z);if(s>=0)return s;let b=-1,bd=1e9;for(const n of this.live){const d=(this.nX[n]-p.x)**2+(this.nZ[n]-p.z)**2+(this.nY[n]-p.y)**2;if(d<bd){bd=d;b=n}}return b<0?-1:this.ns[b]}
 _point(s,link=WALK,l){const p=new Vector3(this._x(s),this.sy[s],this._z(s));p.link=NAME[link];p.double=link===DOUBLE;p.pad=l?.pad||null;p.takeoff=null;return p}
 /** Route as Vector3 points after the start. p.link says how to reach p from the point before it: 'walk' | 'jump' (p.double: needs the double jump) | 'drop' | 'pad'.
  *  p.takeoff names the leap that starts at p (a pad throws you from up to 1 m away, before you are quite there).
  *  vary 0..1: detours of your own, so bots do not queue up (same vseed = same taste, so a bot that re-plans does not dither). If the search budget runs out you get the way to the closest spot found (path.partial). */
 path(from,to,vary=0,vseed=Math.random()*1e6,budget=12000){const out=[];out.partial=false;if(!from||!to)return out;const S=this._snap(from),E=this._snap(to);if(S<0||E<0)return out;
  const {sn,at,lt,lc,gs,fs,par,stamp,done,nX,nY,nZ}=this,a=sn[S],b=sn[E],ex=nX[b],ey=nY[b],ez=nZ[b],R=++this.run,seed=vseed|0;
  if(a===b||this._line(S,E,1)){out.push(this._point(E));return out}
  const h=n=>Math.hypot(nX[n]-ex,nY[n]-ey,nZ[n]-ez);let best=a,bh=h(a),left=budget;this.heap.length=0;gs[a]=0;fs[a]=bh;par[a]=-1;stamp[a]=R;this._push(a);
  while(this.heap.length&&left-->0){const n=this._pop();if(done[n]===R)continue;done[n]=R;if(n===b){best=b;break}
   for(let l=at[n];l<at[n+1];l++){const m=lt[l];if(done[m]===R)continue;let c=lc[l];if(vary){const q=Math.imul((nX[m]/5|0)*73856093^(nZ[m]/5|0)*19349663^seed,2654435761)>>>0;c*=1+vary*(q/4294967296)}   // whole 5 m patches get dearer
    const g=gs[n]+c;if(g===Infinity||stamp[m]===R&&gs[m]<=g)continue;const d=h(m);stamp[m]=R;gs[m]=g;fs[m]=g+d;par[m]=l;if(d<bh){bh=d;best=m}this._push(m)}}
  if(best!==b)out.partial=true;
  const chain=[];for(let n=best;n!==a;){const l=par[n];chain.push(l);n=this._owner(l)}
  let run=[S];const flush=soft=>{for(let i=0;i<run.length-1;){let j=i+1;for(let k=i+2;k<run.length&&k<j+4;k++)if(this._line(run[i],run[k],soft&&k===run.length-1?0:1,true))j=k;if(run[j]!==run[i])out.push(this._point(run[j]));i=j}};                    // pull the walking stretch straight; a take-off spot may be on the very edge
  run.push(this.ns[a]);for(let i=chain.length-1;i>=0;i--){const l=this.L[chain[i]];if(l.type===WALK){if(l.t>=0)run.push(l.t);run.push(this.ns[l.to])}else{run.push(l.t);flush(true);if(out.length)out[out.length-1].takeoff=NAME[l.type];out.push(this._point(l.l,l.type,l));run=[l.l,this.ns[l.to]]}}
  if(best===b)run.push(E);flush();return out}
 _owner(l){let a=0,b=this.at.length-1;while(b-a>1){const m=a+b>>1;if(this.at[m]<=l)a=m;else b=m}return a}
 /** A closed door: no route leads through the box {x,z,w,d,ry,y,h} until open(id). Ask for it after building the map (the floor under a door counts as free). */
 shut(id,b){const cs=Math.cos(b.ry||0),sn=Math.sin(b.ry||0),q={id,b,cs,sn,l:[]};(this.gates||=[]).push(q);for(let n=0;n<this.at.length-1;n++)for(let l=this.at[n];l<this.at[n+1];l++){const m=this.lt[l],e=this.L[l],pts=[[this.nX[n],this.nY[n],this.nZ[n]]];
   for(const s of[e.t,e.l])if(s>=0)pts.push([this._x(s),this.sy[s],this._z(s)]);pts.push([this.nX[m],this.nY[m],this.nZ[m]]);if(pts.some((p,i)=>i&&this._cuts(q,pts[i-1],p)))q.l.push(l)}
  this._cost2()}
 open(id){const g=this.gates;if(!g)return;const i=g.findIndex(q=>q.id===id);if(i>=0){g.splice(i,1);this._cost2()}}
 _cost2(){this.lc0||=this.lc.slice();this.lc.set(this.lc0);for(const q of this.gates)for(const l of q.l)this.lc[l]=Infinity;this.ver=(this.ver||0)+1}
 _cuts(q,a,c){const b=q.b;if(Math.max(a[1],c[1])<b.y-1.5||Math.min(a[1],c[1])>b.y+b.h)return false;const ax=a[0]-b.x,az=a[2]-b.z,cx=c[0]-b.x,cz=c[2]-b.z,x0=ax*q.cs-az*q.sn,z0=ax*q.sn+az*q.cs,dx=cx*q.cs-cz*q.sn-x0,dz=cx*q.sn+cz*q.cs-z0;let t0=0,t1=1;
  for(const[o,d,r]of[[x0,dx,b.w/2+.15],[z0,dz,b.d/2+.15]]){if(Math.abs(d)<1e-6){if(Math.abs(o)>r)return false;continue}const u=(-r-o)/d,v=(r-o)/d;t0=Math.max(t0,Math.min(u,v));t1=Math.min(t1,Math.max(u,v))}return t0<=t1}
 /** Nearest place to stand (Vector3), or null on an empty map. */
 near(pos){const s=pos?this._snap(pos):-1;return s<0?null:this._point(s)}
 /** A random roomy place to stand; with pos, between min and max metres from it when possible. */
 random(pos,min=0,max=1e9){const r=this.roomy;if(!r?.length)return new Vector3();let n=0;for(let i=0;i<24;i++){n=r[Math.random()*r.length|0];if(!pos)break;const d=Math.hypot(this.nX[n]-pos.x,this.nZ[n]-pos.z);if(d>=min&&d<=max)break}return this._point(this.ns[n])}
 /** A shared map of walking distances toward one place, for crowds: `f=nav.field(pos)` once per target, `f.aim(pos)` when it moved, `f.step(n)` works off at most n spots (true when a fresh map just went live). Then `f.left(p)` and `f.way(p,out)` cost next to nothing for everybody. */
 field(pos=null){this._back();const f=new Field(this);if(pos){f.aim(pos);while(!f.step(1e4));}return f}
 /** Links sorted by where they lead, for searching backwards; made once. */
 _back(){if(this.bl)return;const M=this.lt.length,N=this.at.length-1,lf=this.lf=new Int32Array(M),bat=this.bat=new Int32Array(N+1),bl=this.bl=new Int32Array(M);for(let n=0;n<N;n++)for(let l=this.at[n];l<this.at[n+1];l++){lf[l]=n;bat[this.lt[l]+1]++}
  for(let n=0;n<N;n++)bat[n+1]+=bat[n];const w=bat.slice();for(let l=0;l<M;l++)bl[w[this.lt[l]]++]=l;this.lk=Uint8Array.from(this.L,l=>l.type)}
 /** Where a floor sample is. */
 spot(s,out){return out.set(this._x(s),this.sy[s],this._z(s))}
 /** Number of the graph spot under (or next to) a point, -1 when there is none within r. */
 node(p,r=1.6){const s=this._near(p.x,p.y,p.z,r);return s<0?-1:this.sn[s]}
 /** True when you can walk straight from a to b without a wall, a ledge or a jump pad in the way. */
 walk(a,b){const s=this._near(a.x,a.y,a.z,.8),e=this._near(b.x,b.y,b.z,.8);return s>=0&&e>=0&&Math.hypot(this._x(e)-b.x,this._z(e)-b.z)<.6&&this._line(s,e,1)}
 /** True next to a ledge or a jump pad, or off the walkable floor. */
 edge(pos){const s=this._near(pos.x,pos.y,pos.z,.4);return s<0||this.ledge[s]===0}
}

// ---- 4. fields: one search backwards from a target, shared by a whole crowd -----------------------------------------------
const NB=128,BW=.5,MAXC=60;                                     // buckets, metres per bucket, dearest single link (NB*BW must stay above it)
export class Field{
 constructor(nav){const N=nav.at.length-1;this.nav=nav;this.N=N;this.d=new Float32Array(N).fill(Infinity);this.nx=new Int32Array(N).fill(-1);this.d2=new Float32Array(N);this.nx2=new Int32Array(N);     // d = metres left, nx = the link to take; *2 = the one being worked out
  this.hd=new Int32Array(NB);this.fw=new Int32Array(N);this.bk=new Int32Array(N);this.in=new Int16Array(N);this.goal=this.goal2=-1;this.live=this.busy=false;this.pos=new Vector3(1e9,0,0);this.ver=-1;this.tax=null}      // tax: optional Float32Array, extra cost factor of every spot
 /** Start working out the way to a new place. The old map stays in use until the new one is finished. false = nowhere near a floor. */
 aim(p){const v=this.nav,s=v._snap(p);if(s<0)return false;this.pos.copy(p);this.goal2=s;this.d2.fill(Infinity);this.nx2.fill(-1);this.hd.fill(-1);this.in.fill(-1);const n=v.sn[s];this.d2[n]=0;this.cur=0;this.gap=0;this._put(n,0);this.busy=true;this.ver2=v.ver||0;return true}
 _put(n,b){const{hd,fw,bk}=this;this.in[n]=b;bk[n]=-1;fw[n]=hd[b];if(hd[b]>=0)bk[hd[b]]=n;hd[b]=n}
 _cut(n){const b=this.in[n],f=this.fw[n],k=this.bk[n];if(k>=0)this.fw[k]=f;else this.hd[b]=f;if(f>=0)this.bk[f]=k;this.in[n]=-1}
 step(budget){if(!this.busy)return false;const v=this.nav,{lc,lf,lk,bl,bat}=v,{d2,nx2,hd,tax}=this;
  while(budget>0){const n=hd[this.cur];if(n<0){this.cur=(this.cur+1)%NB;if(++this.gap>NB){this._swap();return true}continue}
   this.gap=0;budget--;this._cut(n);const g=d2[n];
   for(let i=bat[n],e=bat[n+1];i<e;i++){const l=bl[i],m=lf[l];let c=lc[l];if(c===Infinity)continue;if(lk[l])c+=1.5;if(tax)c*=1+tax[m];if(c>MAXC)c=MAXC;const q=g+c;if(q>=d2[m]-1e-3)continue;d2[m]=q;nx2[m]=l;if(this.in[m]>=0)this._cut(m);this._put(m,(q/BW|0)%NB)}}
  return false}
 _swap(){let t=this.d;this.d=this.d2;this.d2=t;t=this.nx;this.nx=this.nx2;this.nx2=t;this.goal=this.goal2;this.ver=this.ver2;this.busy=false;this.live=true}
 /** Metres left to walk from a point (Infinity = no way). */
 left(p){const n=this.nav.node(p);return n<0?Infinity:this.d[n]}
 /** What to do next on the way from p: writes the point to walk to into out (as far ahead as you can see in a straight line) and returns the metres left; Infinity = no way.
  *  out.leap = null, or the jump, drop or pad that starts at out: {type,l (floor number of the landing: nav.spot(l,v)),t}. */
 way(p,out,look=7){out.leap=null;const v=this.nav,s=v._near(p.x,p.y,p.z,1.6);if(s<0)return Infinity;const a=v.sn[s],D=this.d[a];if(D===Infinity)return D;let n=a,far=-1;
  for(let k=0;k<look;k++){const l=this.nx[n];if(l<0){if(!k||v._line(s,this.goal,0,true))far=this.goal;break}const L=v.L[l];
   if(L.type!==WALK){if(!k||L.t===s||v._line(s,L.t,0)){far=L.t;out.leap=L}break}
   const e=v.ns[L.to];if(v._line(s,e,0,k>0))far=e;else{if(!k)far=L.t>=0&&L.t!==s?L.t:e;break}n=L.to}
  if(far<0)far=this.goal;v.spot(far,out);return D}
}
