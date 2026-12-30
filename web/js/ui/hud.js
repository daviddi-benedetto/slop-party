// HUD, one per person inside seat.el: live portrait and health bottom left; dash, shield, jetpack and ammo bottom right; the crosshair ring, scope, hit arcs, prompts and
// friends' names, your cards as the toys you picked. The score race at the top is shared by everybody. Sizes: --p is one pixel of a 1080p picture, a bit less in a split view. Writes to the page only when a value changed.
// Also exports face(char): round face as SVG text (moods as a class on any parent: mood-hurt, mood-happy, mood-blink).
import {bus,clamp,damp,wrapPi,Spring,DEG,TAU,load,save} from '../util.js';import {G} from '../game/state.js';import {TIERS,WEAPONS} from '../weapons/index.js';import {seatOf} from '../game/seats.js';
import {badge} from './customize.js';   // a person's badge is a photo of the real face
let kit={},stats={},combat={},pics={};
const INK='#2e333d',CREAM='#fff1d6',AMBER='#ffb52e',RED='#ff5a45',GREY='#d9dde2',hex=c=>'#'+(c>>>0).toString(16).padStart(6,'0');
const RAR={common:'#4fb35c',rare:'#3a98e8',epic:'#a85cda'};

/* ---------- animal faces ---------- */
const el=(x,y,rx,ry,f,o='')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${o}/>`,two=f=>f(-1)+f(1),X=(s,d)=>32+s*d;
const eyesAt=(d,y,r=4)=>`<g class="eo">${two(s=>el(X(s,d),y,r,r*1.15,'#1d1815')+el(X(s,d)+r*.32,y-r*.45,r*.36,r*.36,'#fff'))}</g><g class="eh" fill="none" stroke="#1d1815" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${two(s=>`<path d="M${X(s,d+3.6)} ${y-4}L${X(s,d-3)} ${y}L${X(s,d+3.6)} ${y+4}"/>`)}</g><g class="ey" fill="none" stroke="#1d1815" stroke-width="3" stroke-linecap="round">${two(s=>`<path d="M${X(s,d)-4.4} ${y+2}q4.4 -6.4 8.8 0"/>`)}</g>`;
const nose=(y,c='#1d1815',w=4)=>el(32,y,w,w*.72,c)+el(31,y-w*.25,w*.32,w*.2,'#fff','opacity=".55"'),smile=(y,w=5,c='#1d1815')=>`<path d="M${32-w} ${y}q${w/2} ${w*.7} ${w} 0q${w/2} ${w*.7} ${w} 0" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`;
const head=(c,rx=22,ry=19.5,y=37)=>el(32,y,rx,ry,c),blush=(y,d=16)=>two(s=>el(X(s,d),y,3.6,2.4,'#ff8f7d','opacity=".5"'));
const FACES={
 Bear:()=>two(s=>el(X(s,17),19,8.5,8.5,'#a8683a')+el(X(s,17),20,4.8,4.8,'#e8c08a'))+head('#a8683a')+el(32,44,11,8.6,'#e8c08a')+eyesAt(10.5,33)+nose(40,'#1d1815',4.6)+smile(45),
 Cat:()=>two(s=>`<path d="M${X(s,5)} 22L${X(s,19)} 7Q${X(s,22)} 6 ${X(s,22)} 10L${X(s,22)} 32Z" fill="#f0913c" stroke="#f0913c" stroke-width="3" stroke-linejoin="round"/><path d="M${X(s,11)} 21L${X(s,18)} 13L${X(s,18.5)} 25Z" fill="#ffc2b0"/>`)+head('#fbeccd')+`<path d="M10.3 34Q12 18 30 17.6L25 30Q18 36 10.3 34ZM53.7 34Q52 18 34 17.6L39 30Q46 36 53.7 34Z" fill="#f0913c"/>`+blush(43)+eyesAt(10.5,35)+nose(41,'#e8746a',3)+smile(44.5,4.5),
 Bunny:()=>two(s=>`<g transform="rotate(${s*26} ${X(s,9)} 22)">${el(X(s,11),13,6.6,14,'#f3e7dc')+el(X(s,11),14,3.4,10,'#f7a9a8')}</g>`)+head('#f3e7dc',21,19)+blush(43)+eyesAt(10,35)+nose(41,'#ea7f86',3.2)+smile(44.5,4.5)+`<rect x="29" y="47" width="6" height="5.4" rx="1.6" fill="#fff" stroke="#c9b8ab" stroke-width=".8"/>`,
 Fox:()=>two(s=>`<path d="M${X(s,5)} 22L${X(s,20)} 5Q${X(s,23.5)} 4 ${X(s,23.5)} 9L${X(s,22)} 33Z" fill="#e8692a" stroke="#e8692a" stroke-width="3" stroke-linejoin="round"/><path d="M${X(s,17)} 9L${X(s,20)} 6Q${X(s,23)} 5 ${X(s,23)} 9L${X(s,22.6)} 17Z" fill="#3a2a26" stroke="#3a2a26" stroke-width="2" stroke-linejoin="round"/>`)+`<path d="M9 33Q12 18 32 18T55 33Q54 44 42 50Q36 57 32 57T22 50Q10 44 9 33Z" fill="#e8692a"/><path d="M9.4 37Q20 34 27 41L32 44L37 41Q44 34 54.6 37Q52 45 42 50Q36 57 32 57T22 50Q12 45 9.4 37Z" fill="#fff2df"/>`+eyesAt(10.5,33.5,3.7)+nose(46.5,'#1d1815',4.2)+smile(50.5,4),
 Panda:()=>two(s=>el(X(s,17),18.5,8.4,8.4,'#2c2b30'))+head('#fbf6ec')+two(s=>el(X(s,10.5),35,7,8,'#2c2b30',`transform="rotate(${s*-24} ${X(s,10.5)} 35)"`))+`<g class="pn">${eyesAt(10,34.5,3.6)}</g>`+nose(43,'#2c2b30',4)+smile(47,4.5),
 Frog:()=>two(s=>el(X(s,13),20,9.6,9.6,'#67b544')+el(X(s,13),19.4,6.8,6.8,'#fffbe8'))+head('#67b544',23.5,17.5,38)+el(32,47,17,7.4,'#cfe79a')+eyesAt(13,19.6,4.2)+blush(38,17)+`<path d="M16 42Q32 53 48 42" fill="none" stroke="#2d5a22" stroke-width="2.6" stroke-linecap="round"/>`+two(s=>el(X(s,2.6),35.5,1,1.3,'#2d5a22')),
 Duck:()=>`<path d="M29 18Q26 8 34 7Q31 11 36 11Q35 14 35 18Z" fill="#ffd23f"/>`+head('#ffd23f',21,20.5,36)+eyesAt(11,31)+blush(39,16)+el(32,45.5,13,6.4,'#e87d1a')+el(32,42.4,13.4,6,'#ff9a2e')+two(s=>el(X(s,3),40,1,1.3,'#b85a0c'))+el(28,39.4,4,1.2,'#fff','opacity=".4"'),
 Croc:()=>two(s=>el(X(s,11.5),20,7.6,7.6,'#4c9a4e'))+head('#4c9a4e',21,17,34)+el(32,45,18.5,10.5,'#66b35f')+eyesAt(11.5,21,3.9)+two(s=>el(X(s,6),39.4,2,1.6,'#2c5e31'))+`<path d="M16.5 47Q32 54 47.5 47" fill="none" stroke="#2c5e31" stroke-width="2.4" stroke-linecap="round"/>`+[20.5,27.4,34.4,41].map((x,i)=>`<path d="M${x} ${48.4+(i%3?1.6:0)}h4l-2 4.4z" fill="#fffbe8" stroke="#fffbe8" stroke-width="1.4" stroke-linejoin="round"/>`).join('')};
const FC={};
/** Round animal face badge, SVG text. face('Bear') or face('Bear',0x2f8bff) for a team-coloured backing. */
export function face(char,team,look){if(look||char==='Person')return badge(look,team);const k=char+(team??'');return FC[k]||=`<svg class="face" viewBox="0 0 64 64" aria-hidden="true">${team!==undefined?`<circle cx="32" cy="32" r="31" fill="${hex(team)}"/><circle cx="32" cy="32" r="31" fill="url(#hudBall)"/>`:''}<g ${team!==undefined?'transform="translate(5.4 4.6) scale(.83)"':''}>${(FACES[char]||FACES.Bear)()}<ellipse cx="26" cy="25" rx="11" ry="5" fill="#fff" opacity=".17" transform="rotate(-18 26 25)"/></g></svg>`}

/* ---------- styles ---------- */
const FACECSS=`.face{display:block;width:100%;height:100%}.face .eh,.face .ey{display:none}.mood-hurt .eo,.mood-happy .eo,.mood-blink .eo{display:none}.mood-hurt .eh,.mood-happy .ey,.mood-blink .ey{display:inline}.pn .eh,.pn .ey{stroke:#fff}`,BALL='<radialGradient id="hudBall" cx=".36" cy=".24" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></radialGradient>',
 DEFS=`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${BALL}</defs></svg>`;
export const p=n=>`calc(var(--p)*${n})`;
const CSS=`
${FACECSS}
/* --s1 keys and counts, --s2 names, --s3 prompts: the only three sizes of words (2.4, 2.9 and 3.3% of a full picture; never under 14 px). --nk: the big numbers give way a little in half-height views */
.hud{--s1:max(14px,${p(26)});--s2:max(14px,${p(31)});--s3:max(15px,${p(36)});--mx:max(14px,calc(var(--vw,1vw)*4.2));--my:max(12px,calc(var(--vh,1vh)*5));position:absolute;inset:0;pointer-events:none;font:600 var(--s1)/1.15 Fredoka,system-ui,sans-serif;color:#fffaf0;overflow:hidden;contain:strict;opacity:0;visibility:hidden;transition:opacity .16s,visibility 0s .16s}
.hud.on{opacity:1;visibility:visible;transition:opacity .16s}.hud *{box-sizing:border-box}
.big{font-family:"Lilita One",Fredoka,sans-serif;font-weight:400;letter-spacing:.01em;font-variant-numeric:tabular-nums}
.ol{-webkit-text-stroke:max(2.5px,${p(6)}) ${INK};paint-order:stroke fill;text-shadow:0 ${p(2)} 0 ${INK},0 ${p(4)} ${p(6)} rgba(20,22,30,.35)}
.live{transition:opacity .15s,transform .25s cubic-bezier(.2,1.3,.4,1)}.dead .live{opacity:0;transform:translateY(${p(30)})}.dead .mid{opacity:0}.fallen .dials{visibility:hidden}
.bl{position:absolute;left:calc(var(--mx) + env(safe-area-inset-left));bottom:var(--my)}.hrow{display:flex;align-items:center}
.badge{position:relative;flex:none;width:${p(100)};height:${p(100)};border-radius:50%;background:${CREAM};border:max(2px,${p(4)}) solid ${INK};box-shadow:0 ${p(3)} 0 ${INK},0 ${p(6)} ${p(10)} rgba(20,22,30,.3);padding:${p(4)};z-index:2}
.badge::after{content:"";position:absolute;inset:${p(-5)};border-radius:50%;border:${p(5)} solid #8be4ff;opacity:0;transition:opacity .2s}.safe .badge::after{opacity:1}
.hp{margin-left:${p(10)};width:${p(230)}}
.hpn{display:flex;align-items:center;gap:${p(8)};height:calc(${p(60)}*var(--nk,1))}.hpn b{font-size:calc(${p(66)}*var(--nk,1));line-height:1;transform-origin:0 80%;display:inline-block}.crit .hpn b{color:#ff9a8a}
.chip{display:none;width:${p(44)};height:${p(44)};border-radius:50%;border:max(1px,${p(3)}) solid ${INK};padding:${p(4)};color:#fff}.chip.on{display:block}.chip svg{display:block;width:100%;height:100%}
.bar{position:relative;height:${p(24)};border-radius:${p(12)};background:${INK};padding:max(2px,${p(4)});margin-top:${p(6)};box-shadow:0 ${p(4)} ${p(7)} rgba(20,22,30,.3)}
.bar>i{position:relative;display:block;height:100%;overflow:hidden;border-radius:${p(8)};background:#4b515e}
.bar u{position:absolute;inset:0;border-radius:0 ${p(6)} ${p(6)} 0;transform-origin:0 50%}.ghost{background:#fff3d8;transition:transform .55s cubic-bezier(.5,0,.3,1) .22s}
.fill{background:linear-gradient(#fff5 0 30%,#fff0 31%),var(--hc,#5cc95a);transition:transform .09s,background-color .2s}
.cards{display:flex;gap:${p(6)};margin:0 0 ${p(16)} ${p(1)};height:${p(54)}}.cards:empty{display:none}
.cd{position:relative;flex:none;display:flex;align-items:center;width:${p(54)};height:${p(54)};border-radius:${p(13)};background:linear-gradient(#fff5,#fff0 50%),var(--c);border:max(1px,${p(3)}) solid ${INK};box-shadow:0 ${p(3)} ${p(6)} rgba(20,22,30,.3);color:#fff;transform-origin:50% 90%;transition:filter .25s,opacity .25s}.cd canvas{display:block;flex:none;width:${p(56)};height:${p(56)};margin:${p(-4)}}.cd svg{display:block;width:${p(32)};height:${p(32)};margin:auto}
.cd>s{position:absolute;inset:0;border-radius:${p(9)};background:rgba(24,26,33,.74);transform:scaleY(0);transform-origin:50% 0}.cd b{position:absolute;right:${p(-3)};bottom:${p(-7)};font-size:var(--s1);line-height:1}.cd b:empty{display:none}.cd.tx{width:auto;padding-right:${p(8)}}.cd.tx b{position:static}.cd.off{filter:grayscale(1) brightness(.72);opacity:.6}.cd.hot{box-shadow:0 0 0 ${p(3)} #fff1d6,0 0 ${p(14)} ${p(4)} #ffc53d}
.cd.more{width:auto;background:${INK};font-size:var(--s1);padding:0 ${p(9)}}
.mine{position:absolute;left:${p(-12)};bottom:${p(-12)};font-size:max(15px,${p(44)});line-height:1;transform-origin:50% 60%}.mine:empty{display:none}
/* a goo bomb on you: slime runs into the corners of the picture and the face gets a green ring, as long as the fuse burns */
.goo{position:absolute;inset:0;visibility:hidden}.goo.on{visibility:visible}.goo svg{position:absolute;width:calc(var(--vh,1vh)*38);height:calc(var(--vh,1vh)*38);overflow:visible;filter:drop-shadow(0 ${p(5)} ${p(6)} rgba(20,30,16,.4))}.goo svg+svg{right:0;top:0;transform:scaleX(-1)}.gooed .badge::after{opacity:1;border-color:#7be82a;transition:none}
.br{position:absolute;right:calc(var(--mx) + env(safe-area-inset-right));bottom:var(--my);display:flex;flex-direction:column;align-items:flex-end}
.wn{display:flex;align-items:center;gap:${p(11)};font-size:var(--s2);line-height:1.15;white-space:nowrap}.wn i{width:${p(18)};height:${p(18)};border-radius:${p(4)};transform:rotate(45deg);background:linear-gradient(135deg,#fff7,#fff0 55%),var(--tc);border:max(1px,${p(2.5)}) solid ${INK}}
.mag{display:flex;justify-content:flex-end;gap:${p(3)};height:${p(19)};margin-top:${p(7)}}.mag[hidden]{display:none}.mag i{width:var(--pw);height:100%;border-radius:${p(4)} ${p(4)} ${p(2)} ${p(2)};background:rgba(46,51,61,.55);border:max(1px,${p(2)}) solid ${INK}}.mag i.f{background:linear-gradient(90deg,#fff8,#fff0 45%,#0002),var(--tc)}
.mag.long{height:${p(15)}}.mag.long>s{position:relative;display:block;width:${p(210)};height:100%;overflow:hidden;border-radius:${p(8)};background:rgba(46,51,61,.7);border:max(1px,${p(2.5)}) solid ${INK}}.mag.long u{position:absolute;inset:0;transform-origin:100% 50%;background:linear-gradient(#fff6 0 35%,#fff0 36%),var(--tc)}
.rrow{display:flex;align-items:center;gap:${p(20)};margin-top:${p(8)};height:${p(74)}}
.am{display:flex;align-items:baseline;line-height:${p(74)}}.am b{display:inline-block;font-size:calc(${p(76)}*var(--nk,1));transform-origin:70% 62%;transition:color .12s}.am span{font-size:calc(${p(36)}*var(--nk,1));margin-left:${p(5)};color:#f3dfb8}
.am span.none{color:${RED}}.am.inf{align-items:center}.am.inf svg{display:block;width:${p(80)};overflow:visible;filter:drop-shadow(0 ${p(2)} 0 ${INK})}.low b{color:${AMBER}}.empty b{color:${RED}}.rel b{color:#d9dbe0}.nomag .am,.nomag .mag{display:none}
.dials{display:flex;gap:${p(12)}}.dial{position:relative;width:${p(68)};height:${p(68)}}
.face2{position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 38% 28%,#fffaf0,${CREAM} 45%,#e8d3ab);border:max(1px,${p(3)}) solid ${INK};box-shadow:0 ${p(3)} 0 ${INK},0 ${p(5)} ${p(8)} rgba(20,22,30,.3);transition:filter .15s}
.ring{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg)}.dial circle{fill:none;stroke-width:10}.rb{stroke:#cdb98f}.rf{stroke:var(--dc,${AMBER})}
.ic{position:absolute;inset:25%;color:${INK};transition:opacity .12s}.ic svg{display:block;width:100%;height:100%}.wait .ic{opacity:.38}.wait .face2{filter:brightness(.8) saturate(.6)}
.key[hidden]{display:none}.key{display:inline-grid;place-items:center;min-width:1.42em;height:1.42em;padding:0 .3em;border-radius:.34em;background:#fffaf0;color:${INK};border:max(1px,${p(2.5)}) solid ${INK};font:600 var(--s1)/1 Fredoka,sans-serif;white-space:nowrap}.dial .key{position:absolute;left:50%;top:calc(100% - ${p(12)});transform:translateX(-50%);transition:opacity .6s,transform .6s}.dial .key.gone{opacity:0;transform:translate(-50%,60%) scale(.6)}
.key.pd{padding:0;border-radius:50%;color:#fffaf0;background:linear-gradient(#fff5,#fff0 55%),var(--kc,${INK})}.key.pd svg{width:.8em;height:.8em;fill:none;stroke:#fffaf0;stroke-width:3.6;stroke-linejoin:round;stroke-linecap:round}
.sw{display:flex;flex-direction:column;align-items:flex-end;gap:${p(6)};margin-bottom:${p(8)};font-size:var(--s1);white-space:nowrap;opacity:0;transform:translateX(${p(16)});transition:opacity .25s,transform .25s}.sw.on{opacity:1;transform:none;transition-duration:.07s}.sw div{display:flex;align-items:center;gap:${p(8)};opacity:.85}
.xh{position:absolute;left:50%;top:50%}
.pr{position:absolute;left:50%;top:64%;display:flex;align-items:center;gap:${p(12)};padding:${p(8)} ${p(14)} ${p(8)} ${p(10)};border-radius:${p(20)};background:${CREAM};color:${INK};border:max(1px,${p(3)}) solid ${INK};box-shadow:0 ${p(4)} 0 ${INK},0 ${p(8)} ${p(14)} rgba(20,22,30,.3);font-size:var(--s3);white-space:nowrap;opacity:0;transform:translateX(-50%) scale(.8);transition:opacity .12s,transform .2s cubic-bezier(.3,1.7,.5,1)}.pr.on{opacity:1;transform:translateX(-50%)}
.pr b{font-weight:600;padding:${p(2)} ${p(12)};border-radius:${p(11)};background:var(--tc);color:#fff;text-shadow:0 1px 2px #000a}.pr .key,.rl .key{font-size:var(--s2)}.pr.wait{padding-left:${p(14)}}.pr.wait .key{display:none}
.rl{position:absolute;left:50%;top:58%;transform:translateX(-50%);display:flex;align-items:center;gap:${p(10)};font-size:var(--s3);white-space:nowrap;opacity:0;transition:opacity .1s}.rl.on{opacity:1}
.edge{position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse 76% 78% at 50% 50%,#d92a1c00 62%,#d92a1c80 88%,#b81c12d0 108%)}
.scope{--d:min(calc(var(--vh,1vh)*100),calc(var(--vw,1vw)*100));position:absolute;inset:0;opacity:0;visibility:hidden}.scope svg{position:absolute;left:50%;top:50%;width:var(--d);height:var(--d);margin:calc(var(--d)*-.5) 0 0 calc(var(--d)*-.5);overflow:visible}
.tag{position:absolute;left:0;top:0;opacity:0;will-change:transform;transition:opacity .15s}.tag.on{opacity:1}.tag span{display:block;transform:translate(-50%,-100%);font-size:var(--s2);line-height:1.1;white-space:nowrap;text-align:center}.tag span::after{content:"";display:block;width:0;margin:${p(3)} auto 0;border:${p(9)} solid transparent;border-top-color:var(--t);border-bottom:0;filter:drop-shadow(0 1px 0 ${INK})}
.touch{--tl:calc(3.45*clamp(44px,13.4vmin,66px) + env(safe-area-inset-left));--my:9px}.touch .bl{left:var(--tl)}.touch .bl .cards{position:absolute;left:0;bottom:100%;margin-bottom:${p(8)}}.touch .badge{width:${p(84)};height:${p(84)}}.touch .bl .hp{width:${p(160)}}.touch .hpn{height:${p(46)}}.touch .hpn b{font-size:${p(54)}}.touch .dials,.touch .mag,.touch .sw,.touch .key{display:none!important}
.touch .br{right:auto;left:calc(var(--tl) + ${p(284)});align-items:flex-start}.touch .rrow{height:${p(52)};margin-top:0}.touch .am{line-height:${p(52)}}.touch .am b{font-size:${p(58)}}
/* the shared strip at the top: ends above 13% of the screen, where the banners begin */
.race{position:absolute;left:50%;top:max(16px,calc(4.6vh + env(safe-area-inset-top)));width:${p(580)};margin-left:${p(-290)};height:${p(56)};transition:transform .45s cubic-bezier(.3,1.2,.5,1)}
.tk{position:absolute;left:0;right:0;top:${p(21)};height:${p(14)};border-radius:${p(7)};background:rgba(255,241,214,.92);border:max(1px,${p(3)}) solid ${INK}}
.nt{position:absolute;top:${p(24)};width:max(1px,${p(3)});height:${p(8)};margin-left:${p(-1.5)};background:#b99a66}
.goal{position:absolute;left:calc(100% - ${p(12)});top:${p(4)};min-width:${p(56)};height:${p(48)};padding:0 ${p(10)};border-radius:${p(15)};background:linear-gradient(#ffd272,${AMBER} 45%);border:max(1.5px,${p(3.5)}) solid ${INK};box-shadow:0 ${p(3)} 0 ${INK};color:${INK};font-size:${p(36)};line-height:${p(41)};text-align:center}
.tok{position:absolute;left:${p(-23)};top:${p(5)};width:${p(46)};height:${p(46)};transition:transform .45s cubic-bezier(.3,1.5,.5,1)}.tok>div{width:100%;height:100%;border-radius:50%;box-shadow:0 0 0 max(1px,${p(3)}) ${INK}}
.tok.me{left:${p(-29)};top:${p(-1)};width:${p(58)};height:${p(58)}}.tok.me>div{box-shadow:0 0 0 ${p(3)} #fffaf0,0 0 0 ${p(6)} ${INK}}.tok.out>div{filter:saturate(.25) brightness(.72)}
.cr{position:absolute;left:50%;top:${p(-23)};width:${p(34)};height:${p(27)};margin-left:${p(-17)};display:none}.lead .cr{display:block}.cr svg{display:block;width:100%;height:100%}.tok .sc{position:absolute;left:50%;top:${p(51)};transform:translateX(-50%);font-size:${p(34)};line-height:1;display:none}.tok.me .sc{top:${p(57)}}.tok.num .sc{display:block}
.tally{position:absolute;left:50%;top:max(16px,calc(4.6vh + env(safe-area-inset-top)));transform:translateX(-50%);display:flex;align-items:center;gap:${p(26)}}.tl{position:relative;display:flex;align-items:center;gap:${p(11)}}.tl>div{width:${p(54)};height:${p(54)};border-radius:50%;box-shadow:0 0 0 max(1px,${p(3)}) ${INK}}.tl .cr{left:${p(27)};top:${p(-23)}}.tl b{font-size:${p(48)};line-height:1}.tl.skull{gap:${p(8)}}.tl.skull>div{box-shadow:none;width:${p(44)};height:${p(44)}}.tl svg{display:block;width:100%;height:100%}.six .race,.six .tally{top:max(8px,1.4vh)}.six .race{height:${p(48)}}
@media (prefers-reduced-motion:reduce){.tok{transition-duration:.01s}}`;

/* ---------- small helpers ---------- */
/** Zombies: the name of a gun (the Slopinator gives it a new one) and the bullets left in the bag (Infinity = never runs out). */
const SLOP='#b9ee4e';export const gunName=(d,lv,a)=>{const m=lv?G.Z?.parts?.slopinator:null,s=m&&(a&&m.nameOf?.(a,d.id)||m.SLOPPED?.[d.id]);return(s&&(s.name||s))||d.name},bagOf=(a,d)=>{const r=a.reserve?.[d.id];return r>=0&&r<1e5?Math.round(r):Infinity};
/** Remembers what is on the page, so that nothing is written twice. */
export function memory(){const m=new Map(),put=(k,v,f)=>{if(m.get(k)!==v){const o=m.get(k);m.set(k,v);f(v,o)}};return{m,put,text:(e,v)=>put(e,v,x=>e.textContent=x),cls:(e,c,on)=>put(e.dataset.k+c,!!on,x=>e.classList.toggle(c,x))}}
export const pop=(e,s=1.25,ms=180,y=0)=>e.animate([{transform:`scale(${s}) translateY(${y}%)`},{transform:'none'}],{duration:ms,easing:'cubic-bezier(.2,1.6,.4,1)'});
export const shakeEl=(e,px=5,ms=220)=>e.animate([0,-1,.8,-.5,.25,0].map(k=>({transform:`translateX(${k*px}px)`})),{duration:ms});
const OWN={flame:'<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z" fill="currentColor"/>',ice:'<path d="M12 2v20M3.4 7l17.2 10M20.6 7L3.4 17M9 3.6l3 2.6 3-2.6M9 20.4l3-2.6 3 2.6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',poison:'<path d="M12 2.5c3 4.6 6.4 7.6 6.4 11.8a6.4 6.4 0 0 1-12.8 0C5.600 10 9 7 12 2.500z" fill="currentColor"/>',
 dash:'<path d="M12 4.500L20 12l-8 7.500M4 4.500L12 12l-8 7.500" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',shield:'<path d="M12 2l8.500 3v6.500c0 5-3.500 8.700-8.500 10.500-5-1.800-8.500-5.500-8.500-10.500V5z" fill="currentColor"/>',jump:'<path d="M12 3l8 9h-4.500v8h-7v-8H4z" fill="currentColor" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round"/>',star:'<path d="M12 2.500l2.900 6 6.600.9-4.800 4.600 1.200 6.500L12 17.400l-5.900 3.100 1.200-6.500L2.500 9.400l6.600-.9z" fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-width="1.500"/>',
 skull:'<path d="M12 2.500c5.500 0 9 3.600 9 8.200 0 2.800-1.300 4.600-3 5.800v3.300c0 1-.8 1.700-1.700 1.700H7.700c-1 0-1.700-.7-1.700-1.700v-3.300c-1.700-1.200-3-3-3-5.800 0-4.600 3.500-8.200 9-8.200z" fill="#fffaf0" stroke="#2e333d" stroke-width="2"/><circle cx="8.500" cy="11.500" r="2.400" fill="#2e333d"/><circle cx="15.500" cy="11.500" r="2.400" fill="#2e333d"/>'};
const make=h=>{const t=document.createElement('template');t.innerHTML=h;return t.content.firstElementChild};
const own=n=>`<svg viewBox="0 0 24 24">${OWN[n]||OWN.star}</svg>`,icon=n=>{if(OWN[n]&&n!=='star')return own(n);try{const s=kit.icon?.(n);if(s)return typeof s==='string'?s:s.outerHTML}catch{}return own(n)};
const INF=`<svg viewBox="0 0 60 34"><path d="M30 17C24 8 19 6 15 6a11 11 0 0 0 0 22c4 0 9-2 15-11S41 6 45 6a11 11 0 0 1 0 22c-4 0-9-2-15-11z" fill="none" stroke="${INK}" stroke-width="12"/><path d="M30 17C24 8 19 6 15 6a11 11 0 0 0 0 22c4 0 9-2 15-11S41 6 45 6a11 11 0 0 1 0 22c-4 0-9-2-15-11z" fill="none" stroke="#fffaf0" stroke-width="6.4"/></svg>`;
const crown='<svg viewBox="0 0 25 20"><path d="M2.500 5l5.500 4.500L12.500 2l4.500 7.500L22.500 5l-2 12.500h-16z" fill="#ffc53d" stroke="#2e333d" stroke-width="2.600" stroke-linejoin="round"/></svg>';

export const key=(act,d,seat)=>{try{return G.input?.prompt?.(act,seat)||d}catch{return d}};
/** Key caps leave once learned: how often each person has used a move with this device lies in the save. Three uses or three matches, then the icon stands alone; another device starts anew. */
let taps=null;const tapKey=(s,act)=>((s?.device?.kind==='any'?G.input?.device:s?.device?.kind)||'keys')+(s?.i||'')+'.'+act,tapped=(s,act)=>(taps||=load('hudkeys',{})||{})[tapKey(s,act)]||0,tap=(s,act)=>{const n=tapped(s,act);if(n<4){taps[tapKey(s,act)]=n+1;save('hudkeys',taps)}};
const SIGN={SQUARE:'<path d="M5 5h14v14H5z"/>',CROSS:'<path d="M5 5l14 14M19 5L5 19"/>',CIRCLE:'<circle cx="12" cy="12" r="7.500"/>',TRIANGLE:'<path d="M12 4l8.500 15h-17z"/>'},CAP={X:'#3b85de',A:'#4fa83c',B:'#dd4a3c',Y:'#e09a17'},onPad=s=>(s?.device?.kind==='any'?G.input?.device:s?.device?.kind)==='pad';
/** Write a key or a pad button into a .key box: letters stay a keycap, A B X Y become the round coloured button, SQUARE and friends the sign on it. */
export const cap=(e,k,s)=>{const pad=onPad(s),t=k+(pad?'*':'');if(e.__cap===t)return;e.__cap=t;const round=pad&&(SIGN[k]||CAP[k]);e.classList.toggle('pd',!!round);if(round&&CAP[k])e.style.setProperty('--kc',CAP[k]);else e.style.removeProperty('--kc');if(k==='SPACE')e.innerHTML='<svg viewBox="0 0 40 20" style="width:1.6em;height:.8em"><path d="M4 7v7h32V7" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';else if(SIGN[k])e.innerHTML=`<svg viewBox="0 0 24 24">${SIGN[k]}</svg>`;else e.textContent=k};
export const sheet=t=>{const e=document.createElement('style');e.textContent=t;return e};
/** A box whose styles cannot leak in or out. */
export function shell(html){const host=document.createElement('div'),root=document.createElement('div'),E={};host.style.cssText='position:absolute;inset:0;pointer-events:none';root.className='hud';root.setAttribute('aria-hidden','true');root.innerHTML=DEFS+html;
 for(const e of root.querySelectorAll('[data-e]')){E[e.dataset.e]=e;e.dataset.k=e.dataset.e}root.dataset.k='root';host.attachShadow({mode:'open'}).append(sheet(CSS),root);return{host,root,E}}
/** One design pixel: 1 on a 1080p picture; a split view shrinks it less than the view itself, so letters stay at least 13 px high there. */
export const SHRINK=[1,1,.9,.78,.78,.72,.72],base=()=>clamp(Math.min(innerHeight/1080,innerWidth/1700),.6,3);
/** The player's own text size (Settings writes --text on the page, .9 to 1.3): the whole HUD grows with it, as far as n views leave room. */
let own1=1;export const textScale=n=>Math.min(own1,n>4?1.1:n>2?1.2:1.3);const readText=()=>own1=clamp(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--text'))||1,.8,1.3);

/* ---------- one person's HUD ---------- */
export const showing=()=>!curtain&&(G.phase==='play'||G.phase==='countdown')&&!G.paused&&!home0.classList.contains('pg-open');
let curtain=false;                                                                     // Zombies: the last ride over the lost palace has no HUD
export const hudFor=s=>huds.get(s);
const huds=new Map(),hudOf=a=>{const s=seatOf(a);return s&&huds.get(s)};
const SLIME='<svg viewBox="0 0 100 100"><defs><linearGradient id="gm" x1="0" y1="0" x2=".55" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="#10300a" stop-opacity="0"/><stop offset="1" stop-color="#10300a" stop-opacity=".5"/></linearGradient></defs>'+[['var(--g,#7be82a)','#24401a','1.2'],['url(#gm)','none','0']].map(([f,o,w])=>`<path d="M-4-4H78C84 0 79 8 71 8C63 8 61 13 61 19C61 27 51 28 50 20C49 14 43 13 42 19C40 29 40 38 41 46C42 57 29 57 30 46C31 37 30 30 25 30C19 30 20 39 19 45C17 54 9 52 10 43C11 36 8 37 7 45L5 68C4 76-4 74-4 74Z" fill="${f}" stroke="${o}" stroke-width="${w}"/>`).join('')+'<g fill="#fff"><ellipse cx="33.400" cy="44" rx="1.700" ry="5" opacity=".75"/><ellipse cx="13" cy="43" rx="1.300" ry="3.600" opacity=".75"/><ellipse cx="53.600" cy="18" rx="1.300" ry="3" opacity=".75"/><ellipse cx="2.400" cy="60" rx="1" ry="5" opacity=".6"/></g></svg>';
const LIVE=/^(BubbleShield|SecondWind|Rampage|Adrenaline|Empower)$/;                    // cards that tell something all the time: never hidden behind "+3"
function makeHud(seat){
 const dial=(n,i)=>`<div class="dial" data-e="${n}"><div class="face2"></div><svg class="ring" viewBox="0 0 100 100"><circle class="rb" cx="50" cy="50" r="39"/><circle class="rf" data-e="${n}R" cx="50" cy="50" r="39" pathLength="100" stroke-dasharray="100 200"/></svg><div class="ic">${icon(i)}</div><span class="key" data-e="${n}K"></span></div>`;
 const{host,root,E}=shell(`<div class="edge" data-e="edge"></div><div class="scope" data-e="scope">${scopeSvg()}</div><div class="goo" data-e="goo">${SLIME+SLIME}</div><div data-e="tags"></div><canvas class="xh mid" data-e="xh"></canvas>
 <div class="rl mid" data-e="rl"><span class="key" data-e="rlK"></span><span class="ol" data-e="rlT"></span></div>
 <div class="pr" data-e="pr"><span class="key" data-e="prK"></span><span data-e="prT"></span><b data-e="prW"></b></div>
 <div class="bl live" data-e="bl"><div data-e="zl"></div><div class="cards" data-e="cards"></div><div class="hrow"><div class="badge" data-e="badge"><div data-e="bface"></div><b class="mine big ol" data-e="mine"></b></div><div class="hp" data-e="hp"><div class="hpn"><b class="big ol" data-e="hpN"></b><span class="chip" data-e="cBurn" style="background:#ff7a2b">${own('flame')}</span><span class="chip" data-e="cFrost" style="background:#4db8ec">${own('ice')}</span><span class="chip" data-e="cPoison" style="background:#6cb53c">${own('poison')}</span></div><div class="bar"><i><u class="ghost" data-e="ghost"></u><u class="fill" data-e="fill"></u></i></div></div></div></div>
 <div class="br live" data-e="br"><div data-e="zr"></div><div class="sw" data-e="sw"></div><div class="wn"><i></i><span class="ol" data-e="wn"></span></div><div class="mag" data-e="mag"></div><div class="rrow"><div class="dials" data-e="dials">${dial('dDash','dash')}${dial('dShield','shield')}${dial('dJet','jump')}</div><div class="am" data-e="am"><b class="big ol" data-e="ammo"></b><span class="big ol" data-e="magN"></span></div></div></div>`);
 E.dJet.style.setProperty('--dc','#ff8a4a');host.className='hud-seat';
 const{m:cache,put,text,cls}=memory(),pen=E.xh.getContext('2d'),tags=new Map(),chips=new Map(),fight=new Map();
 const M={slow:0,need:{dash:1,shield:1,jump:1},fresh:true,fuel:0,burn:false,low:0,eq:0,near:0,goo:0,goo1:1,stuck:0,gaveT:-1,hit:0,hs:0,ko:0,block:0,dmg:0,kick:new Spring(420,24),flash:0,arcs:[],mood:0,happy:0,sw:0,aimT:0,lastYaw:0,sx:new Spring(160,16),sy:new Spring(160,16),lastPitch:0,blink:2,turn:0,faceYaw:0,range:0,shotF:0,hurtF:0};
 let W=0,C=1,room=320,sig='',shown=8,VW=0,VH=0,head=null,headAt='';
 const reset=()=>{M.arcs.length=0;M.hit=M.hs=M.ko=M.block=M.dmg=M.flash=M.mood=M.happy=M.goo=M.low=M.stuck=0};
 /** A card pays off: its picture jumps, at most once per gap seconds. Cards you do not have are simply not there. */
 const pay=(id,gap=.5,s=1.5)=>{const k=chips.get(id);if(!k||Math.abs(G.time-(k.t??-9))<gap)return;k.t=G.time;pop(k.e,s,360,-16);k.e.animate([{filter:'brightness(1.6)'},{filter:'brightness(1)'}],{duration:360})};
 const on={
  shot(e){if(e.last)pay('LastRound');if(e.empower)pay('Empower');const k=e.def?.kick||1;M.kick.kick(26*Math.min(k,2.4));if(!M.shotF){M.shotF=1;pop(E.ammo,1.12+.08*Math.min(k,3),150)}},
  gave(e){const q=e.kind;M.gaveT=G.time;if(e.v?.isMe)fight.set(e.v.id,G.time);if(chips.size){if(q==='thorns')pay('Thorns');else if(q==='chain'){if(e.def?.proj?.kind!=='chain')pay('ChainLightning',.8);pay('ShockGuard')}else if(q==='stomp')pay('GoombaStomp');else if(q==='drone')pay('BuddyDrone',1.5);else if(q==='explode'){pay('ExplosiveRounds',1);pay('StickyRounds',1)}
   if(e.bank){pay('Ricochet');pay('Bouncy')}if(e.back)pay('Backstab');if(chips.has('GiantSlayer')&&stats.isLeader?.(e.v))pay('GiantSlayer',1.5)}
   M.hit=1;M.dmg=Math.min(80,(M.dmg||0)+(e.dmg||0));if(e.head)M.hs=1},
  took(e,me){const d=e.dmg||0;if(d<=0)return;M.flash=Math.min(1,M.flash+.25+d/70);M.mood=.4;if(!M.hurtF){M.hurtF=1;shakeEl(E.bl,(2+d*.07)*C);pop(E.hpN,1.2,200)}
   const q=e.a&&e.a!==me?e.a.pos:null;if(q){if(e.a.isMe)fight.set(e.a.id,G.time);const w=Math.atan2(me.pos.x-q.x,me.pos.z-q.z);let r=M.arcs.find(r=>r.id===e.a.id);if(!r){if(M.arcs.length>5)M.arcs.shift();M.arcs.push(r={id:e.a.id,n:0,w:0,t:0})}r.w=w;r.t=1;r.life=Math.abs(wrapPi(w-me.yaw))>1.75?1.8:1.25;r.n=Math.min(60,r.n+d)}},
  ko(e){M.ko=1;M.happy=1.3;pop(E.badge,1.16,320);pop(E.mine,1.9,420,-12);for(const id of['Scavenger','FreshMag','ChainReaction','Rampage'])pay(id);if(e.melee)pay('Bloodthirst')},blocked(){M.block=1},
  guard(e){if(e.bubble){pay('BubbleShield',.1,1.7);return}if(e.protect)return;if(e.parry){pay('Parry');return}pop(E.dShield,1.2,220);pay('HealingGuard')},ghosted(){pay('GhostDash')},slam(){pay('GroundSlam')},jump(e){if(e.n>2)pay('DoubleJump')},dry(){shakeEl(E.am,5*C)},early(){shakeEl(E.am,3*C,140)},
  shield(e){if(!e.on)return;tap(seat,'shield');for(const id of['BlinkGuard','FrostGuard','VacuumGuard','RadiantGuard','EchoGuard','ReloadGuard'])pay(id)},dash(e){if(!e.blink)tap(seat,'dash')},
  nodash(){shakeEl(E.dDash,7*C,200);E.dDashR.animate([{stroke:RED},{stroke:RED,offset:.5},{}],{duration:320})},                      // still loading: the dial shakes its head
  stuck(e,me){if(e.v!==me){M.stuck=1;return}M.goo=M.goo1=Math.max(.2,e.fuse||.9);const c=e.def?.proj?.color;if(typeof c==='number')E.goo.style.setProperty('--g',hex(c));E.goo.getAnimations().forEach(x=>x.cancel());E.goo.animate([{transform:'translateY(-34%)'},{transform:'translateY(5%)',offset:.6},{transform:'none'}],{duration:190,easing:'ease-out'});shakeEl(E.badge,9*C,260);if(!(me.dash?.cd>0))pop(E.dDash,1.35,300)},
  unstuck(){if(!M.goo)return;M.goo=0;tap(seat,'goo');E.goo.animate([{visibility:'visible',transform:'none'},{visibility:'visible',transform:'translateY(110%)'}],{duration:260,easing:'ease-in'})},reloaded(){pop(E.ammo,1.28,260)},
  heal(e){if(e.wind)pay('SecondWind',.1,1.9);else if(!e.tin&&!e.rest&&M.gaveT===G.time)pay('Vampire',1);if((e.amount||0)<5)return;pop(E.hpN,1.25,260);E.fill.animate([{filter:'brightness(1.7)'},{filter:'none'}],{duration:380})},
  equip(e){M.eq=4;pop(E.wn,1.15,220);const s=e.a.slots||[];if(s.length<2)return;if(G.mode!=='zombies')M.sw=1.5;const i=s.indexOf(e.def?.id),nums=G.seats.length<2&&G.input?.device!=='pad';if(i>=0)E.sw.innerHTML=[-1,1].map(o=>(i+o+s.length)%s.length).filter((n,j,a)=>a.indexOf(n)===j&&n!==i).map(n=>`<div><span class="ol">${WEAPONS[s[n]]?.name||s[n]}</span>${nums&&n<9?`<span class="key">${n+1}</span>`:''}</div>`).join('')},
  spawn:reset,level(){reset();cache.clear();tags.forEach(t=>t.e.remove());tags.clear();sig='';M.fresh=true;fight.clear()}};

 function update(dt,show){const a=seat.actor;show=show&&!!a;cls(root,'on',show);if(!show)return;
  M.shotF=M.hurtF=0;const alive=a.alive,v=seat.view,n=G.seats.length;cls(root,'dead',!alive||!!seat.draft||seat.el.classList.contains('drafting'));cls(root,'touch',n<2&&G.input?.device==='touch');cls(root,'fallen',!!a.down);
  put('size',innerWidth+'/'+innerHeight+'/'+v.w+'/'+v.h+'/'+n+'/'+devicePixelRatio+'/'+own1,()=>{const q=base();VW=innerWidth*v.w;VH=innerHeight*v.h;root.style.setProperty('--p',q*(SHRINK[n]||.72)*textScale(n)+'px');root.style.setProperty('--nk',v.h<1?.88:1);room=Math.max(140,(VW-2*Math.max(14,VW*.042))/(q*(SHRINK[n]||.72)*textScale(n))-120-(v.h<1?440:500));v.h<1?root.style.setProperty('--my',`calc(var(--vh)*6.4)`):root.style.removeProperty('--my');cache.delete('hpw');C=q*(v.h<1?.72:1);const css=Math.round(288*C),d=Math.min(devicePixelRatio||1,2);W=Math.round(css*d);S=W/288;E.xh.width=E.xh.height=W;E.xh.style.cssText=`width:${css}px;height:${css}px;margin:${-css/2}px 0 0 ${-css/2}px`;sig=''});
  portrait(a,dt);health(a,dt);if(alive){ammo(a,dt);dials(a,dt)}if(alive&&!root.classList.contains('dead'))cards(a,dt);text(E.mine,n>1&&G.mode!=='zombies'?a.kos||0:'');prompts(a,alive,dt);friends(a,dt);goo(a,dt,alive);cross(a,dt,alive)}

 /** The face lives: it blinks, winces, grins, leans into turns and nods along while you run. */
 function portrait(a,dt){put('face',a.char+a.team+(a.look?JSON.stringify(a.look):''),()=>{E.bface.innerHTML=face(a.char,a.team,a.look);head=E.bface.querySelector('svg>g');headAt=head?.getAttribute('transform')||'';cache.delete('lean')});
  M.mood=Math.max(0,M.mood-dt);M.happy=Math.max(0,M.happy-dt);if((M.blink-=dt)<-.12)M.blink=1.6+Math.random()*3.4;const hurt=M.mood>0||!a.alive,glad=!hurt&&M.happy>0;
  cls(E.badge,'mood-hurt',hurt);cls(E.badge,'mood-happy',glad);cls(E.badge,'mood-blink',!hurt&&!glad&&M.blink<0);
  const dy=dt>0?wrapPi(a.yaw-M.faceYaw)/dt:0;M.faceYaw=a.yaw;M.turn=damp(M.turn,clamp(dy*-.9,-4,4),9,dt);const run=a.onGround?Math.min(1,Math.hypot(a.vel.x,a.vel.z)/10):0,x=Math.round(M.turn*2)/2,y=Math.round((Math.abs(Math.sin(G.time*8.5))*-2.4*run+(a.onGround?0:-2))*2)/2;
  if(head)put('lean',x+' '+y,v=>head.setAttribute('transform',`translate(${v}) rotate(${x*1.6} 32 40) ${headAt}`))}

 function health(a,dt){const max=a.maxHp||100,f=clamp(a.hp/max,0,1),low=clamp((.36-f)/.3,0,1)*(a.alive&&!a.down?1:0);text(E.hpN,Math.max(0,Math.ceil(a.hp)));
  put('hp',Math.round(f*400),v=>{const t=`translateX(${(v/4-100).toFixed(2)}%)`;E.fill.style.transform=t;E.ghost.style.transform=t});put('hc',f>.6?'#5cc95a':f>.33?AMBER:RED,c=>E.fill.style.setProperty('--hc',c));
  put('hpw',Math.round(Math.min(clamp(230*Math.sqrt(max/100),190,320),room)),w=>E.hp.style.width=root.classList.contains('touch')?'':p(w));
  cls(E.bl,'safe',a.protect>0);const s=a.status||{};cls(E.cBurn,'on',s.burn>0);cls(E.cFrost,'on',s.frostT>0);cls(E.cPoison,'on',s.poisonT>0||s.poison>0&&s.poisonT===undefined);cls(E.hp,'crit',f<=.33);
  M.flash=Math.max(0,M.flash-dt*2.6);put('edge',Math.round(50*clamp(M.flash*.42+low*(.62+.16*Math.sin(G.time*(5+low*3))),0,.85)),v=>E.edge.style.opacity=v/50)}

 function ammo(a,dt){const w=a.weapon||{},d=w.def;if(!d)return;const tier=TIERS[d.tier]||TIERS[0],melee=d.cls==='melee'||!(d.mag>0),max=Math.max(1,Math.round(a.stats?.mag||d.mag||1)),inf=w.ammo===Infinity||(G.mode==='practice'&&a.isMe),re=w.reload>=0,n=inf?max:clamp(Math.ceil(w.ammo||0),0,999),show=re?Math.max(n,Math.floor(max*clamp(w.reload,0,1))):n;
  const lv=a.slop?.[d.id]|0;put('wn',d.id+lv,()=>{E.wn.textContent=gunName(d,lv,a);E.wn.style.color=lv?SLOP:'';E.br.style.setProperty('--tc',tier.c)});M.sw=Math.max(0,M.sw-dt);cls(E.sw,'on',M.sw>0);cls(E.br,'nomag',melee);if(melee)return;
  put('inf',inf,v=>{E.am.classList.toggle('inf',v);E.mag.hidden=v;cache.delete(E.ammo);if(v)E.ammo.innerHTML=INF});if(!inf)text(E.ammo,show);const bag=a.reserve?bagOf(a,d):-1;text(E.magN,inf?'':'/'+(bag<0?max:bag===Infinity?'\u221e':bag));cls(E.magN,'none',bag===0);cls(E.br,'rel',re);cls(E.br,'empty',!inf&&!re&&n===0);const low=!inf&&!re&&n>0&&n<=Math.max(1,max*.34)&&max>2;cls(E.br,'low',low);put('lowp',d.id+low,(v,o)=>{if(low&&o===d.id+false)M.low=1});
  const pips=max<=16&&max>1;put('magk',max,()=>{E.mag.classList.toggle('long',!pips);E.mag.style.display=max<2?'none':'';E.mag.style.setProperty('--pw',p(max<=8?17:13));E.mag.innerHTML=pips?'<i></i>'.repeat(max):'<s><u></u></s>';cache.delete('magf')});
  put('magf',pips?show:Math.round((re?w.reload:n/max)*200),(v,o)=>{if(!pips){E.mag.firstChild.firstChild.style.transform=`scaleX(${v/200})`;return}
   const k=E.mag.children;for(let i=0;i<max;i++)k[i].classList.toggle('f',i>=max-v);if(o!==undefined&&v<o&&k[max-o])k[max-o].animate([{transform:'translateY(-55%) scale(1.25)',background:'#fff'},{transform:'none'}],{duration:190})})}

 function dialTo(n,ready,frac,active,k,d){const e=E[n];put(n+'f',Math.round(clamp(frac,0,1)*60),v=>E[n+'R'].setAttribute('stroke-dasharray',v/.6+' 200'));cls(e,'wait',!ready&&!active);put(n+'r',ready,(v,o)=>{if(v&&o===false)pop(e,1.22,260)});const q=M.need[k];cls(E[n+'K'],'gone',!q);if(q)cap(E[n+'K'],key(k,d,seat),seat)}
 function dials(a,dt){const s=a.stats||{},dc=s.dashCd||3,bc=s.blockCd||4,bt=s.blockTime||1.5,sh=a.shield||{},jet=s.jetpack||0;if(M.fresh&&G.phase==='play'){M.fresh=false;tap(seat,'match')}
  if((M.slow-=dt)<=0){M.slow=.1;const q=tapped(seat,'match')<4;for(const k in M.need)M.need[k]=q&&tapped(seat,k)<3}                    // each key cap leaves on its own, once you know it
  dialTo('dDash',!(a.dash?.cd>0),1-(a.dash?.cd||0)/dc,a.dash?.t>0,'dash','Q');
  dialTo('dShield',!sh.on&&!(sh.cd>0),sh.on?clamp(sh.t/(sh.max||bt),0,1):1-(sh.cd||0)/bc,sh.on,'shield','E');put('shc',!!sh.on,v=>E.dShield.style.setProperty('--dc',v?'#4db8ec':AMBER));
  put('jet',jet>0,v=>{E.dJet.style.display=v?'':'none'});if(jet>0){const b=a.fuel<M.fuel-1e-4;if(b&&!M.burn)tap(seat,'jump');M.burn=b;M.fuel=a.fuel}if(jet>0)dialTo('dJet',a.fuel>.05,a.fuel/jet,false,'jump','SPACE')}

 /** Your cards in the order you got them, as the toys you picked: copies counted, grey while this gun cannot use them, a cover that lifts while the bubble grows back, the number of Rampage. */
 function cards(a,dt){const c=a.cards||[];put('cards',c.length+':'+(c[c.length-1]||'')+a.id+G.seats.length,(v,o)=>{const m=new Map();for(const id of c)m.set(id,(m.get(id)||0)+1);const L=[...m];let over=L.length-(G.seats.length>1?5:6),cut=0;const V=L.filter(([id])=>over<1||LIVE.test(id)||(over--,cut++,false));
  for(const[id,k]of chips){cache.delete(k.s);cache.delete(k.b);for(const q of['off','hot','tx'])cache.delete('cd'+id+q)}chips.clear();
  E.cards.replaceChildren(...cut?[make(`<div class="cd more big">+${cut}</div>`)]:[],...V.map(([id,n])=>{const d=stats.cardById?.(id)||{},R=stats.RARITY?.[d.rarity],col=typeof R==='number'?hex(R):typeof R==='string'?R:R?.c||R?.color||RAR[d.rarity]||RAR.common;
   const e=make(`<div class="cd" style="--c:${typeof col==='number'?hex(col):col}"><s></s><b class="big ol"></b></div>`),k={e,s:e.firstChild,b:e.lastChild,n};let im=null;try{im=pics.cardImage?.(id,96)}catch{}if(im)e.prepend(im);else e.insertAdjacentHTML('afterbegin',icon(d.icon||'star'));e.dataset.k='cd'+id;chips.set(id,k);return e}));M.cardT=0;
  if(o===undefined||c.length<=parseInt(o))return;const k=chips.get(c[c.length-1]);if(k){k.t=G.time;k.e.style.zIndex=1;k.e.animate([{transform:'translateY(60%) scale(.3)'},{transform:'translateY(-12%) scale(2.5)',offset:.16},{transform:'translateY(-8%) scale(2.2)',offset:.3},{transform:'translateY(-8%) scale(2.2)',offset:.72,easing:'cubic-bezier(.5,0,.3,1.3)'},{transform:'none'}],{duration:1500,easing:'ease-out'})}});   // the new one stands up large, long enough to be seen after the respawn
  if((M.cardT-=dt)>0)return;M.cardT=.1;const s=a.stats||{},st=a.status||{};
  for(const[id,k]of chips){const now=stats.cardNow?.(a,id)||{},bub=id==='BubbleShield'&&s.bubble>0,up=st.bubble>0,wind=id==='SecondWind',run=id==='Rampage'?now.text:'';cls(k.e,'off',now.asleep||wind&&!(st.winds>0));cls(k.e,'tx',!!run);
   text(k.b,run||(wind&&k.n>1?''+(st.winds||0):k.n>1?''+k.n:''));cls(k.e,'hot',id==='Empower'&&!!st.empower||id==='Adrenaline'&&stats.haste?.(a)>1||!!run);
   put(k.s,bub&&!up?Math.round((1-clamp((st.bubbleT||0)/s.bubble,0,1))*24):0,v=>k.s.style.transform=`scaleY(${v/24})`);if(bub)put('bub',up,(v,o)=>{if(v&&o===false)pay(id,.1,1.7)})}}

 /** goo bomb: the fuse runs, the face has a green ring; the hand and the picture tremble elsewhere (viewmodel.js, camera.js). */
 function goo(a,dt,alive){M.goo=alive?Math.max(0,M.goo-dt):0;const on=M.goo>0;cls(E.goo,'on',on);cls(E.bl,'gooed',on);if(on)put('goos',Math.round(20*(.72+.28*(1-M.goo/M.goo1))),v=>E.goo.style.opacity=v/20)}
 function prompts(a,alive,dt){let n=alive?seat.near??(G.seats[0]===seat?G.near:null):null;const d=n?.def,go=d&&n.ready!==false;M.eq=Math.max(0,M.eq-dt);M.near=n&&!go?M.near+dt:0;if(n&&!go&&(M.near<.6||M.eq>0))n=null;cls(E.pr,'on',!!n);if(n){cls(E.pr,'wait',!go);if(go)cap(E.prK,key('use','F',seat),seat);text(E.prT,go?'Take':'Back in '+Math.ceil(n.left||0));put('prw',go?d.id:'',v=>{E.prW.style.display=v?'':'none';if(v){E.prW.textContent=d.name;E.prW.style.setProperty('--tc',TIERS[d.tier]?.c||INK)}})}
  const w=a.weapon||{},empty=alive&&G.mode!=='practice'&&w.def&&w.def.mag>0&&w.reload<0&&w.ammo<=0;const out=empty&&!!a.reserve&&bagOf(a,w.def)===0;const g=alive&&M.goo>0;cls(E.rl,'on',g||empty&&!n&&!seat.prompt);
  if(g){const q=!(a.dash?.cd>0);E.rlK.hidden=!q||tapped(seat,'goo')>2;text(E.rlT,q?'Shake it off!':'It\'s on you!');if(!E.rlK.hidden)cap(E.rlK,key('dash','Q',seat),seat)}else if(empty){E.rlK.hidden=out;text(E.rlT,out?'No bullets left':'Reload');if(!out)cap(E.rlK,key('reload','R',seat),seat)}}

 /** Names over the toys of the other people on this sofa. In Zombies always while you see them; against each other only for whoever you look at (6 degrees) or fought in the last 2 seconds: a name must not give anybody away. */
 function friends(a,dt){if(G.seats.length<2){if(tags.size){tags.forEach(t=>t.e.remove());tags.clear()}return}const cam=seat.camera;if(!cam)return;cam.updateMatrixWorld();
  for(const s of G.seats){const b=s.actor;if(s===seat||!b)continue;let t=tags.get(s.i);if(!t){const e=document.createElement('div');e.className='tag';e.innerHTML='<span class="ol"></span>';e.dataset.k='tag'+s.i;E.tags.append(e);tags.set(s.i,t={e,wait:Math.random()*.2,see:false,v:cam.position.clone(),eye:cam.position.clone(),mid:cam.position.clone()})}
   text(t.e.firstChild,s.name||b.name||'');put('tc'+s.i,b.team,c=>t.e.style.setProperty('--t',hex(c)));
   if((t.wait-=dt)<=0){t.wait=t.see?.03:.1;const d=cam.position.distanceTo(b.pos);t.eye.copy(b.pos);t.eye.y+=b.height*.85;t.see=b.alive&&!b.down&&d<60&&(!G.world?.los||G.world.los(cam.position,t.eye))}
   if(b.puppet?.tagAt)b.puppet.tagAt(t.v);else{t.v.copy(b.pos);t.v.y+=b.height+.28*(b.scale||1)}t.v.project(cam);const P=cam.projectionMatrix.elements;t.mid.copy(b.pos);t.mid.y+=b.height*.55;const far=cam.position.distanceTo(t.mid);t.mid.project(cam);
   const aim=G.mode==='zombies'||Math.abs(G.time-(fight.get(b.id)??-9))<2||t.mid.z<1&&Math.hypot(t.mid.x/P[0],t.mid.y/P[5])<.105+.4/Math.max(1,far),vis=a.alive&&t.see&&aim&&t.v.z<1&&Math.abs(t.v.x)<.97&&t.v.y<.95&&t.v.y>-1;cls(t.e,'on',vis);if(vis||t.see&&t.v.z<1)t.e.style.transform=`translate(${((t.v.x+1)/2*VW).toFixed(1)}px,${((1-t.v.y)/2*VH).toFixed(1)}px)`}
  if(tags.size>G.seats.length-1)for(const[i,t]of tags)if(!G.seats.some(s=>s.i===i)){t.e.remove();tags.delete(i);cache.delete('tag'+i+'on');cache.delete('tc'+i)}}

 function cross(a,dt,alive){const w=a.weapon||{},d=w.def,ads=a.ads||0,k=M.kick;k.update(dt);
  M.hit=Math.max(0,M.hit-dt*4.2);M.ko=Math.max(0,M.ko-dt*2.3);M.block=Math.max(0,M.block-dt*4);if(!M.hit){M.dmg=M.hs=0}for(let i=M.arcs.length;i--;){const q=M.arcs[i];if((q.t-=dt/(q.life||1.25))<=0)M.arcs.splice(i,1)}
  const sc=alive&&d?.aim==='scope'?clamp((ads-.55)/.35,0,1):0;scope(a,sc,dt);cls(root,'scoped',sc>.5);
  if(!alive||!d){if(sig!=='off'){sig='off';pen.setTransform(1,0,0,1,0,0);pen.clearRect(0,0,W,W)}return}
  if(sc&&(M.aimT-=dt)<=0){M.aimT=.1;M.range=rangeOf(a,seat.camera)}                       // the scope shows the distance
  const cam=seat.camera,want=ringOf(a,cam);shown=damp(shown,want,want>shown?45:16,dt);   // jumps open with the shot, settles softly
  // The ring sits on the line the bullets really take, also while the picture shakes around it.
  let ox=0,oy=0;const e=cam?.rotation;if(e?.order==='YXZ'&&!seat.rig?.third){const h=VH/2/C/Math.tan((cam.fov||60)*DEG/2),X=-Math.tan(clamp(wrapPi(a.yaw-e.y),-.5,.5))*h,Y=Math.tan(clamp(a.pitch-e.x,-.5,.5))*h,c=Math.cos(e.z),n=Math.sin(e.z);ox=clamp(X*c+Y*n,-60,60);oy=-clamp(Y*c-X*n,-60,60)}
  M.low=Math.max(0,M.low-dt/.26);M.stuck=Math.max(0,M.stuck-dt*2);const r=shown+Math.sin(Math.PI*M.low)*(shown>15?-6:6),re=w.reload>=0?w.reload:-1,vis=(1-sc)*(d.aim==='sight'?1-.35*ads:1),red=!!a.stats?.redDot&&ads>.5&&sc<.5;
  const s=[r.toFixed(1),vis.toFixed(2),re.toFixed(2),ox.toFixed(1),oy.toFixed(1),red?1:0,M.hit.toFixed(2),M.ko.toFixed(2),M.block.toFixed(2),M.arcs.length?a.yaw.toFixed(3)+M.arcs.map(q=>q.t.toFixed(2)):''].join();if(s===sig)return;sig=s;
  cx=pen;S=W/288;cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,W,W);cx.translate(W/2+ox*S,W/2+oy*S);cx.lineCap='round';if(vis>.02)sightRing(r,vis,re,red);
  marks(sc>.5?10:r,M);cx.translate(-ox*S,-oy*S);for(const q of M.arcs)hitArc(q,a.yaw)}

 function scope(a,s,dt){const dy=wrapPi(a.yaw-M.lastYaw),dp=a.pitch-M.lastPitch;M.lastYaw=a.yaw;M.lastPitch=a.pitch;put('sc',Math.round(s*50),v=>{E.scope.style.visibility=v?'visible':'hidden';E.scope.style.opacity=v/50;E.scope.style.transform=v<50?`scale(${1.35-.35*v/50})`:'none'});if(!s)return;
  M.sx.kick(clamp(dy,-.2,.2)*260);M.sy.kick(clamp(dp,-.2,.2)*260);const x=clamp(M.sx.update(dt),-6,6),y=clamp(M.sy.update(dt)-Math.max(0,M.kick.x)*1.5,-6,6);put('rim',x.toFixed(2)+' '+y.toFixed(2),v=>E.rim.setAttribute('transform',`translate(${v})`));put('rng',M.range>0?Math.round(M.range)+' m':'',v=>E.rng.textContent=v)}
 return{host,root,E,M,on,update,place(){if(seat.el&&host.parentNode!==seat.el)seat.el.prepend(host)}}}   // first in the box: cards and messages of this person lie on top

/* ---------- the crosshair: one thin light grey ring, and nothing else ---------- */
let cx,S=1;                                                                            // the pen of whoever draws right now; S = canvas pixels per 1080p pixel
const line=(w,c,f)=>{cx.lineWidth=w*S;cx.strokeStyle=c;cx.beginPath();f();cx.stroke()},duo=(w,c,f,d=1.5,k=.5)=>{const g=cx.globalAlpha;cx.globalAlpha=g*k;line(w+d,'#16181e',f);cx.globalAlpha=g;line(w,c,f)};     // a hair of dark first, colour on top
const arc=(r,a,b)=>{cx.moveTo(Math.cos(a)*r*S,Math.sin(a)*r*S);cx.arc(0,0,r*S,a,b)};
/** True size -> size on screen (radius in pixels of a 1080p picture). Up to 11 it is exactly the cone the bullets use; above that it is squeezed, so wide guns still breathe but never pass 22. */
export const squeeze=x=>x<=11?Math.max(5,x):11+11*(1-Math.exp(-(x-11)/24));
function ringOf(a,cam){const d=a.weapon.def;if(d.cls==='melee'||d.proj?.kind==='melee')return 7;const deg=combat.ringOf?.(a)||(d.spread??1)*(1+(a.weapon.bloom||0));return squeeze(Math.tan(deg*DEG)/Math.tan((cam?.fov||60)*DEG/2)*540)}
function sightRing(r,vis,re,red){const R=re>=0?Math.max(r,12):r;cx.globalAlpha=vis*(re>=0?.4:.85);duo(2.1,red?'#ff8f80':GREY,()=>arc(R,0,TAU),3,.8);   // a real dark hair on both sides, so it stays visible on sky and snow; the Red Dot card tints the ring instead of adding a dot
 if(re>=0){cx.globalAlpha=vis;line(3,AMBER,()=>arc(R,-Math.PI/2,-Math.PI/2+TAU*clamp(re,.001,1)))}cx.globalAlpha=1}              // reloading: the ring itself fills up
/** Every answer is a ring that runs outward from the crosshair and leaves the middle free. Hit white, headshot gold and wider, knockout red, heavy and with an echo; a blocked shot is a blue ring falling inward. */
function marks(b,M){const go=t=>1-(1-t)**3,wave=(from,to,t,w,c,al)=>{if(t<=0||t>=1)return;cx.globalAlpha=al*Math.min(1,(1-t)*1.8);duo(w*(1-.65*t),c,()=>arc(from+(to-from)*go(t),0,TAU),2)};
 if(M.ko>0){const t=1-M.ko;wave(b+5,b+42,t*1.25,7.5,RED,1);wave(b+3,b+27,(t-.14)*1.5,3.5,'#fff',.9)}
 else if(M.hit>0){const t=1-M.hit,g=M.dmg/80;if(M.hs){wave(b+5,b+29+g*9,t,6,'#ffc53d',1);wave(b+3,b+16,t*1.2-.2,2.6,'#ffc53d',.9)}else wave(b+4,b+17+g*12,t,4+g*2.6,M.stuck?'#8df03a':'#fff',1)}
 if(M.block>0)wave(b+26,b+4,1-M.block,4.2,'#7fd6ff',1);cx.globalAlpha=1}
/** A fat rounded arc on the side the hit came from; it stays put in the world while you turn. */
function hitArc(q,yaw){const m=-Math.PI/2-wrapPi(q.w-yaw),n=q.n/60,h=.28+n*.3,R=112+Math.max(0,q.t-.84)*70,w=12+n*8;cx.globalAlpha=Math.min(1,q.t*2.4);line(w+7,'rgba(24,26,33,.85)',()=>arc(R,m-h,m+h));line(w,RED,()=>arc(R,m-h,m+h));line(w*.4,CREAM,()=>arc(R,m-h,m+h));cx.globalAlpha=1}
let vec;
function rangeOf(a,cam){const wd=G.world;if(!wd?.actorRay||!cam?.position?.clone)return 0;vec||=[cam.position.clone(),cam.position.clone()];const[o,v]=vec,c=Math.cos(a.pitch),R=Math.min(a.weapon.def?.range||80,120);o.set(a.pos.x,a.pos.y+a.eye,a.pos.z);v.set(-Math.sin(a.yaw)*c,Math.sin(a.pitch),-Math.cos(a.yaw)*c);
 try{const w=wd.ray(o,v,200),h=wd.actorRay(o,v,w?Math.min(R,w.dist):R,a,.05);return h?h.dist:w?w.dist:0}catch{return 0}}

/* ---------- sniper scope ---------- */
function scopeSvg(){let t='';for(let i=1;i<=5;i++){const w=i%5?1:1.8;t+=`<path d="M${-w} ${i*5}H${w}"/>`+(i<5?`<path d="M${i*5} -1V1M${-i*5} -1V1"/>`:'')}
 let n='';for(let i=0;i<48;i++)n+=`<rect x="-.55" y="-51.600" width="1.100" height="2.500" rx=".5" transform="rotate(${i*7.5})"/>`;
 return`<svg viewBox="-50 -50 100 100"><defs><radialGradient id="hsV" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="46"><stop offset=".72" stop-color="#0c0e13" stop-opacity="0"/><stop offset=".93" stop-color="#0c0e13" stop-opacity=".45"/><stop offset="1" stop-color="#0c0e13" stop-opacity=".95"/></radialGradient><linearGradient id="hsB" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#ffe3a1"/><stop offset=".4" stop-color="#c98f35"/><stop offset=".7" stop-color="#7c5420"/><stop offset="1" stop-color="#e0ad55"/></linearGradient><linearGradient id="hsG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
 <g data-e="rim"><path fill-rule="evenodd" fill="#14161c" d="M-400-400H400V400H-400ZM0-44.500A44.500 44.500 0 1 0 0 44.500 44.500 44.500 0 1 0 0-44.500Z"/><circle r="46" fill="url(#hsV)"/><circle r="47.200" fill="none" stroke="#2e333d" stroke-width="5.600"/><circle r="44.600" fill="none" stroke="url(#hsB)" stroke-width="1.300"/><circle r="50.300" fill="none" stroke="#3d434f" stroke-width="3.800"/><g fill="#20242c">${n}</g><path d="M-36-22A42 42 0 0 1-8-41.500L-4-38A38 38 0 0 0-32-20Z" fill="url(#hsG)"/></g>
 <g fill="none" stroke="#14161c" stroke-linecap="round"><path stroke-width="1.700" d="M-43 0H-27M43 0H27M0 43V29"/><path stroke-width=".3" d="M-27 0H-2.400M27 0H2.400M0 29V2.400M0-2.400V-43"/><g stroke-width=".34">${t}</g></g><circle r="1.05" stroke="#14161c" stroke-width=".62" fill="none" opacity=".6"/><circle r="1.05" stroke="#d9dde2" stroke-width=".3" fill="none"/>
 <text data-e="rng" x="8" y="17" fill="#fffaf0" stroke="#14161c" stroke-width=".8" paint-order="stroke" font-family="Lilita One,sans-serif" font-size="3.600"></text></svg>`}

/* ---------- the shared strip at the top: a race to the goal, or just the counts when there is no goal ---------- */
let top=null;const tokens=new Map(),LEN=500,X0=38;                                       // track: from X0 to X0+LEN; whoever has no point yet queues up behind the start
function strip(show){if(!top){if(!home0)return;top={...shell(`<div class="race" data-e="race"><div class="tk"></div><div data-e="notch"></div><div class="goal big" data-e="goal"></div><div data-e="toks"></div></div><div class="tally" data-e="tally"></div>`),...memory()};top.host.id='hud';home0.append(top.host)}
 const{root,E,put,cls}=top,n=G.seats.length,mt=G.match,goal=mt?.target||0,zom=G.mode==='zombies';show=show&&!zom&&n!==3&&n!==5&&!(n<2&&root0scoped());cls(root,'six',n>4);cls(root,'on',show);if(!show)return;   // Zombies bring their own strip; with three or five people the free cell shows the whole table (results.js)
 put('size',innerWidth+'/'+innerHeight+'/'+n+'/'+own1,()=>root.style.setProperty('--p',base()*(n>4?.62:n>2?.88:1)*Math.min(own1,1.15)+'px'));put('kind',goal>0,v=>{E.race.style.display=v?'':'none';E.tally.style.display=v?'none':''});goal>0?race(goal):tally()}
const root0scoped=()=>{const a=G.seats[0].actor;return a?.alive&&a.weapon?.def?.aim==='scope'&&a.ads>.7};
const leader=L=>{const m=Math.max(0,...L.map(a=>a.kos||0));return G.match?.leader||(m>0?L.find(a=>a.kos===m):null)};
function race(t){const{E,put}=top,L=G.actors,six=G.seats.length>4;let sig=t+(six?'!':'|');for(const a of L)sig+=a.id+','+(a.kos||0)+(a.alive?'':'x')+';';
 put('race',sig,()=>{put('goal',t,()=>{E.goal.textContent=t;const s=t>20?5:1;let h='';for(let i=s;i<t;i+=s)h+=`<i class="nt" style="left:${p((X0+LEN*i/t).toFixed(1))}"></i>`;E.notch.innerHTML=h});
  for(const[id,k]of tokens)if(!L.some(a=>a.id===id)){k.e.remove();tokens.delete(id)}
  // Everybody stands at their score, but nobody hides another: from the front to the back each head keeps its distance to the one before. Numbers: people here and the leader, once per score.
  const lead=leader(L),V=L.filter(a=>!six||seatOf(a)||a===lead).sort((a,b)=>(b.kos||0)-(a.kos||0)||!!seatOf(b)-!!seatOf(a)||(b===lead)-(a===lead)||a.id-b.id);let x=1e4,was=null,said=-1;for(const[id,k]of tokens)k.e.style.display=V.some(a=>a.id===id)?'':'none';   // six views: only the people here and whoever leads
  V.forEach((a,i)=>{let k=tokens.get(a.id);if(!k){const e=document.createElement('div');e.className='tok';e.innerHTML=`<div>${face(a.char,a.team,a.look)}</div><span class="cr">${crown}</span><b class="sc big ol"></b>`;E.toks.append(e);tokens.set(a.id,k={e,s:0})}
   const e=k.e,n=a.kos||0,me=!!seatOf(a),num=(me||a===lead&&n>0)&&n!==said,gap=me&&was?.me?46:me||was?.me?40:30;x=Math.min(X0+LEN*Math.min(n/t,1),x-(num&&said>=0?Math.max(gap,n>9?52:44):gap));if(num)said=n;was={me};
   e.classList.toggle('me',me);e.classList.toggle('num',num);e.classList.toggle('lead',a===lead&&n>0);e.classList.toggle('out',!a.alive);e.style.zIndex=60-i;e.style.transform=`translateX(${p(x.toFixed(1))})`;
   if(num)e.lastChild.textContent=n;if(n>k.s)pop(e.firstChild,1.45,380,-22);k.s=n});
  put('mid',Math.round(Math.max(0,20-x)/2),v=>E.race.style.transform=v?`translateX(${p(v)})`:'none')})}   // the queue counts too: heads and track together stand in the middle
/** Endless: the leader with a crown, and everybody at this screen with their count. Alone in the Playground: only your own knockouts. */
function tally(){const{E,put}=top,L=G.actors,play=G.mode==='practice',lead=play?null:leader(L),V=L.filter(a=>seatOf(a)||a===lead);if(!play)V.sort((a,b)=>(b===lead)-(a===lead)||(b.kos||0)-(a.kos||0)||a.id-b.id);let sig='';for(const a of V)sig+=a.id+','+(a.kos||0)+';';
 put('tally',sig+(lead?.id||''),(v,o)=>{E.tally.innerHTML=play&&V.length<2?V.map(a=>`<div class="tl skull"><div>${own('skull')}</div><b class="big ol">${a.kos||0}</b></div>`).join(''):V.map(a=>`<div class="tl${a===lead?' lead':''}"><div>${face(a.char,a.team,a.look)}</div><span class="cr">${crown}</span><b class="big ol">${a.kos||0}</b></div>`).join('');if(o!==undefined&&E.tally.lastChild)pop(E.tally,1.12,240)})}

/* ---------- start, events, every picture ---------- */
let home0=null,ready=0;
export async function init(r){[pics,kit,stats,combat]=await Promise.all([import('./cardpics.js').catch(()=>({})),import('./kit.js').catch(()=>({})),import('../game/stats.js').catch(()=>({})),import('../game/combat.js').catch(()=>({}))]);
 document.head.append(sheet(FACECSS));r.insertAdjacentHTML('beforeend',DEFS);home0=r;readText();listen();ready=1}   // both for face() used by other screens
function listen(){const to=(name,who,fn)=>bus.on(name,e=>{const h=hudOf(who(e));if(h)h.on[fn](e,who(e))}),A=e=>e.a;
 to('shot',A,'shot');to('dry',A,'dry');to('reloaded',A,'reloaded');to('heal',A,'heal');to('equip',A,'equip');to('spawn',A,'spawn');to('block',A,'guard');for(const n of['ghosted','slam','jump','early','nodash','shield','dash'])to(n,A,n);to('stuck',e=>e.v,'stuck');to('stuck',e=>e.a!==e.v?e.a:null,'stuck');to('unstuck',e=>e.v,'unstuck');
 bus.on('hit',e=>{if(e.a!==e.v)hudOf(e.a)?.on.gave(e);hudOf(e.v)?.on.took(e,e.v)});bus.on('ko',e=>{if(e.a!==e.v)hudOf(e.a)?.on.ko(e)});bus.on('block',e=>{if(e.by!==e.a)hudOf(e.by)?.on.blocked(e)});
 bus.on('spawn',e=>{if(e.first&&e.a.char==='Person')face('Person',e.a.team,e.a.look)});   // people sit for their badge photo behind the loading picture
 bus.on('settings',()=>setTimeout(readText));                                                   // a tick later: Settings may write the page's --text in its own listener
 bus.on('z:over',()=>{curtain=true});bus.on('z:start',()=>{curtain=false});
 bus.on('levelready',()=>{curtain=false;readText();for(const h of huds.values())h.on.level();if(top){top.m.clear();for(const k of tokens.values())k.e.remove();tokens.clear()}});
 bus.on('lead',e=>{const t=tokens.get(e.a?.id);if(t)pop(t.e.firstChild,1.5,420)})}
export function update(dt){if(!ready)return;const show=showing();
 for(const s of G.seats){if(!s.el)continue;let h=huds.get(s);if(!h){huds.set(s,h=makeHud(s));h.on.level()}h.place();h.update(dt,show)}strip(show)}

/* ---------- preview (view.html only): state=normal|low|hit|scope|reload|prompt|practice|endless|touch|faces|sheet, &n=1..6 people ---------- */
let run=0;
export async function preview(state,people){const[{makeActor},{join,layout,seats}]=await Promise.all([import('../game/state.js'),import('../game/seats.js')]),st=await import('../game/stats.js'),N=people||+new URLSearchParams(location.search).get('n')||1,mine=++run,chars=Object.keys(FACES),cols=[0xef4b3f,0x2f8bff,0xffc629,0x3fb950,0x9a5bd6,0xff8a2b,0x20b8b0,0xf26aa8];
 if(state==='faces'){home0.insertAdjacentHTML('beforeend',['','mood-hurt','mood-happy'].map(m=>`<div class="${m}" style="display:flex;gap:12px;padding:12px">${chars.map((c,i)=>`<div style="width:${innerWidth/8-16}px">${face(c,cols[i])}</div>`).join('')}</div>`).join(''));ready=0;return}
 const arm=(a,id)=>{const d=WEAPONS[id];a.weapon.def=d;a.stats=st.computeStats(d,a.cards);a.weapon.ammo=a.stats.mag||d.mag};
 if(state==='sheet'){ready=0;const ids=Object.keys(WEAPONS),c=document.createElement('canvas'),w=innerWidth/4,h=innerHeight/7,a=makeActor({alive:true,isMe:true,onGround:true});c.width=innerWidth;c.height=innerHeight;c.style.cssText='position:absolute;inset:0';home0.append(c);cx=c.getContext('2d');S=1;const out=[];
  ids.forEach((id,i)=>{const X=(i%4)*w,Y=(i/4|0)*h;arm(a,id);cx.setTransform(1,0,0,1,0,0);cx.globalAlpha=1;cx.fillStyle=['#f3f7fb','#8fc7ee','#6d9b4a','#3b4049'][((i/4|0)+i)%4];cx.fillRect(X,Y,w,h);cx.fillStyle=((i/4|0)+i)%4===3?'#fff':'#1d2129';cx.font='600 13px Fredoka';cx.fillText(WEAPONS[id].name,X+8,Y+17);const R=[];
   [[0,0,0],[10,0,0],[10,1,0],[0,0,1]].forEach(([v,b,ad],j)=>{a.vel.x=v;a.ads=ad;a.weapon.bloom=b*(a.stats.bloomMax||.6);const r=ringOf(a,{fov:58});R.push(+r.toFixed(1));cx.setTransform(1,0,0,1,X+w*(j+.5)/4,Y+h*.58);sightRing(r,1,-1,false)});out.push(id+' '+R.join('/'))});self.__rings=out;return}
 while(seats.length<N)join({kind:'pad',pad:seats.length});let box=document.getElementById('views');if(!box){box=document.createElement('div');box.id='views';box.style.cssText='position:absolute;inset:0';home0.append(box)}layout(box);seats[0].near=null;
 G.phase='play';G.mode=state==='practice'?'practice':state==='zombies'?'zombies':'rounds';G.match={target:state==='endless'||state==='practice'?0:10};G.time=1;
 const guns=['PewPistol','Minigun','GumballCannon','StormStaff','LaserKatana','AssaultRifle'];G.actors=chars.map((c,i)=>makeActor({name:['Red','Blue','Gold','Green','Purple','Orange','Teal','Pink'][i],char:c,team:cols[i],alive:i<N||i!==6,kos:[6,8,3,3,3,0,1,6][i],isMe:i<N}));
 seats.forEach((s,i)=>{const a=s.actor=G.actors[i];s.camera.fov=58;s.camera.rotation.set(0,0,0);a.cards=['BiggerMag','HollowPoints','HollowPoints','QuickHands','Vampire','Ricochet','Homing'].slice(0,7-i);arm(a,guns[i]);a.hp=[78,100,41,22,90,64][i];a.weapon.ammo=Math.ceil(a.stats.mag*.75);a.onGround=true;a.shield.cd=i%2?0:1.4;a.dash.cd=i===2?2:0});
 const me=G.me=G.actors[0];if(state==='low'){me.hp=17;me.weapon.ammo=2;me.status.burn=2;me.status.poisonT=1;me.dash.cd=1.2}if(state==='practice'){me.slots=['PewPistol','BananaBlaster','Minigun'];me.stats.jetpack=1;me.fuel=.6}if(state==='scope'){arm(me,'Longshot');me.ads=1}if(state==='reload'){me.weapon.ammo=0;me.weapon.reload=.55}if(state==='touch')G.input={device:'touch',prompt:()=>''};if(state==='prompt'){me.weapon.ammo=0;seats[0].near={def:WEAPONS.RayGun,ready:true}}
 bus.emit('levelready',{});update(.016);if(state==='practice')bus.emit('equip',{a:me,def:me.weapon.def});if(state==='hit')me.hp=52;
 const loop=()=>{if(state==='hit')Object.assign(huds.get(seats[0]).M,{hit:.8,dmg:40,flash:.8,mood:1,arcs:[{id:1,w:.9,t:.8,n:20},{id:2,w:-2.2,t:.7,n:55}]});update(.016);if(mine===run)requestAnimationFrame(loop)};loop()}
