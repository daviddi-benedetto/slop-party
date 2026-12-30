// HUD: health, ammo, dials, crosshair, scope, hit arcs, score race, owned cards, prompts. Writes to the page only when a value changed.
// Also exports face(char): round animal face as SVG text (moods: '', 'hurt', 'happy' as a class on any parent: mood-hurt, mood-happy).
import {bus,clamp,damp,wrapPi,Spring,DEG,TAU} from '../util.js';import {G} from '../game/state.js';import {TIERS,WEAPONS} from '../weapons/index.js';
let kit={},stats={},combat={};
const INK='#2e333d',DARK='rgba(24,26,33,.66)',CREAM='#fff1d6',AMBER='#ffb52e',RED='#ff5a45',hex=c=>'#'+(c>>>0).toString(16).padStart(6,'0');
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
export function face(char,team){const k=char+(team??'');return FC[k]||=`<svg class="face" viewBox="0 0 64 64" aria-hidden="true">${team!==undefined?`<circle cx="32" cy="32" r="31" fill="${hex(team)}"/><circle cx="32" cy="32" r="31" fill="url(#hudBall)"/>`:''}<g ${team!==undefined?'transform="translate(5.4 4.6) scale(.83)"':''}>${(FACES[char]||FACES.Bear)()}<ellipse cx="26" cy="25" rx="11" ry="5" fill="#fff" opacity=".17" transform="rotate(-18 26 25)"/></g></svg>`}

/* ---------- styles ---------- */
const FACECSS=`.face{display:block;width:100%;height:100%}.face .eh,.face .ey{display:none}.mood-hurt .eo,.mood-happy .eo{display:none}.mood-hurt .eh,.mood-happy .ey{display:inline}.pn .eh,.pn .ey{stroke:#fff}`,BALL='<radialGradient id="hudBall" cx=".36" cy=".24" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></radialGradient>',
 DEFS=`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${BALL}</defs></svg>`;
const CSS=`
${FACECSS}
.hud{--u:clamp(7px,min(1.389vh,.9vw),24px);position:absolute;inset:0;pointer-events:none;font:600 calc(var(--u)*1.8) Fredoka,system-ui,sans-serif;color:#fffaf0;overflow:hidden;contain:strict;opacity:0;visibility:hidden;transition:opacity .16s,visibility 0s .16s}
.hud.on{opacity:1;visibility:visible;transition:opacity .16s}.hud *{box-sizing:border-box}
.hud .big{font-family:"Lilita One",Fredoka,sans-serif;font-weight:400;letter-spacing:.01em;font-variant-numeric:tabular-nums}
.hud .ol{-webkit-text-stroke:min(.2em,calc(var(--u)*.62)) ${INK};paint-order:stroke fill;text-shadow:0 min(.09em,calc(var(--u)*.34)) 0 ${INK},0 calc(var(--u)*.5) calc(var(--u)*.7) rgba(20,22,30,.35)}
.hud .live{transition:opacity .15s,transform .25s cubic-bezier(.2,1.3,.4,1)}.hud.dead .live{opacity:0;transform:translateY(calc(var(--u)*3))}.hud.dead .mid{opacity:0}
.hud .bl{position:absolute;left:calc(var(--u)*2.2 + env(safe-area-inset-left));bottom:calc(var(--u)*2.2)}.hud .hrow{display:flex;align-items:flex-end}
.hud .badge{position:relative;width:calc(var(--u)*9);height:calc(var(--u)*9);border-radius:50%;background:${CREAM};border:calc(var(--u)*.3) solid ${INK};box-shadow:0 calc(var(--u)*.45) 0 ${INK},0 calc(var(--u)*.8) calc(var(--u)*1.2) rgba(20,22,30,.35);padding:calc(var(--u)*.42);z-index:2}
.hud .badge::after{content:"";position:absolute;inset:calc(var(--u)*-.3);border-radius:50%;border:calc(var(--u)*.42) solid #8be4ff;opacity:0;transition:opacity .2s}.hud .safe .badge::after{opacity:1}
.hud .hp{margin-left:calc(var(--u)*-1.6);width:calc(var(--u)*27)}
.hud .hpn{display:flex;align-items:baseline;height:calc(var(--u)*5);padding-left:calc(var(--u)*2.6);line-height:calc(var(--u)*5.4)}.hud .hpn b{font-size:calc(var(--u)*5.2);transform-origin:0 80%;display:inline-block}
.hud .crit .hpn b{color:#ff8a78}.hud .chips{display:flex;gap:calc(var(--u)*.5);margin-left:calc(var(--u)*1.1);align-self:center}.hud .chip{display:none;width:calc(var(--u)*2.9);height:calc(var(--u)*2.9);border-radius:50%;border:calc(var(--u)*.26) solid ${INK};padding:calc(var(--u)*.35);color:#fff;box-shadow:0 calc(var(--u)*.22) 0 ${INK}}.hud .chip.on{display:block}.hud .chip svg{display:block;width:100%;height:100%}
.hud .bar{position:relative;height:calc(var(--u)*3);border-radius:calc(var(--u)*1.5);background:${INK};padding:calc(var(--u)*.38);box-shadow:0 calc(var(--u)*.36) 0 #1f232b,0 calc(var(--u)*.7) calc(var(--u)*1.1) rgba(20,22,30,.35);transition:box-shadow .2s}
.hud .bar>i{position:relative;display:block;height:100%;overflow:hidden;border-radius:calc(var(--u)*1.15);background:#4b515e}
.hud .bar u{position:absolute;inset:0;border-radius:0 calc(var(--u)*.9) calc(var(--u)*.9) 0;transform-origin:0 50%}.hud .ghost{background:#fff3d8;transition:transform .55s cubic-bezier(.5,0,.3,1) .22s}
.hud .fill{background:linear-gradient(#fff6 0 16%,#fff0 17% 70%,#0002 71%),var(--hc,#5cc95a);transition:transform .09s,background-color .2s}
.hud .cards{display:flex;gap:calc(var(--u)*.55);margin:0 0 calc(var(--u)*1.3) calc(var(--u)*.3);height:calc(var(--u)*4.6)}
.hud .cd{position:relative;width:calc(var(--u)*3.4);height:calc(var(--u)*4.4);border-radius:calc(var(--u)*.75);background:linear-gradient(#fff4,#fff0 45%),var(--c);border:calc(var(--u)*.3) solid ${CREAM};box-shadow:0 0 0 calc(var(--u)*.2) ${INK},0 calc(var(--u)*.42) 0 calc(var(--u)*.12) ${INK};display:grid;place-items:center;color:#fff}.hud .cd svg{width:72%;height:auto;filter:drop-shadow(0 calc(var(--u)*.14) 0 #0005)}
.hud .cd b{position:absolute;right:calc(var(--u)*-.75);bottom:calc(var(--u)*-.75);min-width:calc(var(--u)*2);height:calc(var(--u)*2);padding:0 calc(var(--u)*.35);border-radius:calc(var(--u)*1);background:${INK};font-size:calc(var(--u)*1.45);line-height:calc(var(--u)*2);text-align:center}.hud .cd.more{background:${INK};font-size:calc(var(--u)*1.7)}
.hud .dials{display:flex;gap:calc(var(--u)*1.2);margin-left:calc(var(--u)*2)}.hud .dial{position:relative;width:calc(var(--u)*6.2);height:calc(var(--u)*6.2);margin-bottom:calc(var(--u)*1.1)}
.hud .dial .face2{position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 38% 28%,#fffaf0,${CREAM} 45%,#e8d3ab);border:calc(var(--u)*.28) solid ${INK};box-shadow:0 calc(var(--u)*.42) 0 ${INK},0 calc(var(--u)*.7) calc(var(--u)*1.1) rgba(20,22,30,.35);transition:filter .15s}
.hud .dial .ring{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg)}.hud .dial circle{fill:none;stroke-width:7}.hud .dial .rb{stroke:#cdb98f}.hud .dial .rf{stroke:var(--dc,${AMBER})}
.hud .dial .ic{position:absolute;inset:27%;color:${INK};transition:opacity .12s}.hud .dial .ic svg{display:block;width:100%;height:100%}.hud .dial.wait .ic{opacity:.38}.hud .dial.wait .face2{filter:brightness(.84) saturate(.7)}
.hud .key{display:inline-grid;place-items:center;min-width:calc(var(--u)*2.5);height:calc(var(--u)*2.3);padding:0 calc(var(--u)*.6);border-radius:calc(var(--u)*.6);background:#fffaf0;color:${INK};border:calc(var(--u)*.2) solid ${INK};box-shadow:0 calc(var(--u)*.3) 0 ${INK};font:600 calc(var(--u)*1.45)/1 Fredoka,sans-serif;white-space:nowrap}.hud .dial .key{position:absolute;left:50%;bottom:calc(var(--u)*-1.2);transform:translateX(-50%)}
.hud .br{position:absolute;right:calc(var(--u)*2.6 + env(safe-area-inset-right));bottom:calc(var(--u)*2.1);text-align:right}
.hud .wn{display:inline-flex;align-items:center;gap:calc(var(--u)*.8);font-size:calc(var(--u)*2.5);line-height:1.1}.hud .wn i{width:calc(var(--u)*1.7);height:calc(var(--u)*1.7);border-radius:calc(var(--u)*.5);transform:rotate(45deg);background:linear-gradient(135deg,#fff7,#fff0 55%),var(--tc);border:calc(var(--u)*.26) solid ${INK};box-shadow:calc(var(--u)*.16) calc(var(--u)*.16) 0 ${INK}}
.hud .am{display:flex;justify-content:flex-end;align-items:baseline;height:calc(var(--u)*9.2);line-height:calc(var(--u)*9.6)}.hud .am b{display:inline-block;font-size:calc(var(--u)*10.4);transform-origin:70% 62%;transition:color .12s}.hud .am span{font-size:calc(var(--u)*3.5);margin-left:calc(var(--u)*.7);color:#f3dfb8}
.hud .am.inf{height:calc(var(--u)*5.6);align-items:center}.hud .am.inf svg{display:block;width:calc(var(--u)*8.6);overflow:visible;filter:drop-shadow(0 calc(var(--u)*.34) 0 ${INK})}.hud .mag[hidden]{display:none!important}.hud .low b{color:${AMBER}}.hud .empty b{color:${RED}}.hud .rel b{color:#d9dbe0}.hud .nomag .am,.hud .nomag .mag{display:none}
.hud .mag{display:flex;justify-content:flex-end;gap:calc(var(--u)*.34);height:calc(var(--u)*2.2);margin-top:calc(var(--u)*.3)}.hud .mag i{width:var(--pw);height:100%;border-radius:calc(var(--pw)*.5) calc(var(--pw)*.5) calc(var(--u)*.3) calc(var(--u)*.3);background:rgba(46,51,61,.62);border:calc(var(--u)*.2) solid ${INK}}.hud .mag i.f{background:linear-gradient(90deg,#fff8,#fff0 45%,#0002),var(--tc)}
.hud .mag.long{height:calc(var(--u)*1.5)}.hud .mag.long>s{position:relative;display:block;width:calc(var(--u)*22);height:100%;overflow:hidden;border-radius:calc(var(--u)*.75);background:rgba(46,51,61,.72);border:calc(var(--u)*.24) solid ${INK}}.hud .mag.long u{position:absolute;inset:0;transform-origin:100% 50%;background:linear-gradient(#fff6 0 30%,#fff0 31%),var(--tc)}
.hud .sw{display:flex;flex-direction:column;align-items:flex-end;gap:calc(var(--u)*.5);margin-bottom:calc(var(--u)*.7);font-size:calc(var(--u)*1.8);opacity:0;transform:translateX(calc(var(--u)*2));transition:opacity .25s,transform .25s}.hud .sw.on{opacity:1;transform:none;transition-duration:.07s}.hud .sw div{display:flex;align-items:center;gap:calc(var(--u)*.7);opacity:.78}
.hud .race{position:absolute;left:50%;top:calc(var(--u)*2.6 + env(safe-area-inset-top));width:calc(var(--u)*60);margin-left:calc(var(--u)*-30);height:calc(var(--u)*4.4)}
.hud .race .tk{position:absolute;left:0;right:0;top:calc(var(--u)*1.25);height:calc(var(--u)*1.9);border-radius:calc(var(--u)*1);background:linear-gradient(#d9c08f,#f2dfb6);border:calc(var(--u)*.28) solid ${INK};box-shadow:0 calc(var(--u)*.4) 0 ${INK},0 calc(var(--u)*.7) calc(var(--u)*1.1) rgba(20,22,30,.3)}
.hud .race .nt{position:absolute;top:calc(var(--u)*1.95);width:calc(var(--u)*.5);height:calc(var(--u)*.5);margin-left:calc(var(--u)*-.25);border-radius:50%;background:#a88a58}
.hud .race .goal{position:absolute;right:calc(var(--u)*-2.4);top:calc(var(--u)*-.2);width:calc(var(--u)*4.8);height:calc(var(--u)*4.8);border-radius:50%;background:radial-gradient(circle at 38% 28%,#ffe0a0,${AMBER} 55%,#e8951a);border:calc(var(--u)*.3) solid ${INK};box-shadow:0 calc(var(--u)*.4) 0 ${INK};color:${INK};font-size:calc(var(--u)*2.5);line-height:calc(var(--u)*4.2);text-align:center}
.hud .tok{position:absolute;left:calc(var(--u)*-1.7);top:calc(var(--u)*.5);width:calc(var(--u)*3.4);height:calc(var(--u)*3.4);transition:transform .45s cubic-bezier(.3,1.5,.5,1)}.hud .tok>div{width:100%;height:100%;border-radius:50%;box-shadow:0 0 0 calc(var(--u)*.24) ${INK},0 calc(var(--u)*.34) 0 calc(var(--u)*.2) ${INK}}
.hud .tok.me{left:calc(var(--u)*-2.5);top:calc(var(--u)*-.35);width:calc(var(--u)*5);height:calc(var(--u)*5)}.hud .tok.me>div{box-shadow:0 0 0 calc(var(--u)*.32) #fffaf0,0 0 0 calc(var(--u)*.6) ${INK},0 calc(var(--u)*.4) 0 calc(var(--u)*.55) ${INK}}.hud .tok.out>div{filter:saturate(.25) brightness(.72)}
.hud .tok .cr{position:absolute;left:50%;top:calc(var(--u)*-1.75);width:calc(var(--u)*2.5);height:calc(var(--u)*2);margin-left:calc(var(--u)*-1.25);display:none}.hud .tok.lead .cr{display:block}.hud .tok .sc{position:absolute;left:50%;top:100%;transform:translateX(-50%);margin-top:calc(var(--u)*.35);font-size:calc(var(--u)*2.5);line-height:1;display:none}.hud .tok.me .sc{display:block}
.hud .kos{position:absolute;left:50%;top:calc(var(--u)*2);transform:translateX(-50%);display:flex;align-items:center;gap:calc(var(--u)*.7);font-size:calc(var(--u)*3.6);line-height:1}.hud .kos em{width:calc(var(--u)*3);height:calc(var(--u)*3);filter:drop-shadow(0 calc(var(--u)*.2) 0 ${INK})}.hud .kos svg{display:block;width:100%;height:100%}
.hud .hint{position:absolute;left:calc(var(--u)*2.4 + env(safe-area-inset-left));top:calc(var(--u)*2.2);display:flex;align-items:center;gap:calc(var(--u)*.9);font-size:calc(var(--u)*1.9);transition:opacity .5s,transform .5s}.hud .hint.off{opacity:0;transform:translateX(calc(var(--u)*-3))}
.hud .xh{position:absolute;left:50%;top:50%;width:calc(var(--u)*40);height:calc(var(--u)*40);margin:calc(var(--u)*-20) 0 0 calc(var(--u)*-20)}
.hud .pr{position:absolute;left:50%;top:63%;display:flex;align-items:center;gap:calc(var(--u)*1);padding:calc(var(--u)*.7) calc(var(--u)*1.6) calc(var(--u)*.7) calc(var(--u)*.9);border-radius:calc(var(--u)*1.8);background:${CREAM};color:${INK};border:calc(var(--u)*.28) solid ${INK};box-shadow:0 calc(var(--u)*.45) 0 ${INK},0 calc(var(--u)*.9) calc(var(--u)*1.4) rgba(20,22,30,.3);font-size:calc(var(--u)*2.1);white-space:nowrap;opacity:0;transform:translateX(-50%) scale(.8);transition:opacity .12s,transform .2s cubic-bezier(.3,1.7,.5,1)}.hud .pr.on{opacity:1;transform:translateX(-50%)}
.hud .pr b{font-weight:600;padding:calc(var(--u)*.2) calc(var(--u)*.8);border-radius:calc(var(--u)*.8);background:var(--tc);color:#fff;text-shadow:0 1px 2px #0007}.hud .pr.wait{padding-left:calc(var(--u)*1.6)}.hud .pr.wait .key{display:none}
.hud .rl{position:absolute;left:50%;top:57%;transform:translateX(-50%);display:flex;align-items:center;gap:calc(var(--u)*.7);font-size:calc(var(--u)*2.1);opacity:0;transition:opacity .1s}.hud .rl.on{opacity:1}
.hud .edge{position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse 76% 78% at 50% 50%,#d92a1c00 62%,#d92a1c80 88%,#b81c12d0 108%)}
.hud .scope{position:absolute;inset:0;opacity:0;visibility:hidden}.hud .scope svg{position:absolute;left:50%;top:50%;width:100vmin;height:100vmin;margin:-50vmin 0 0 -50vmin;overflow:visible}
.hud.scoped .race,.hud.scoped .hint{opacity:.0}
.hud.touch{--tl:calc(3.45*clamp(44px,13.4vmin,66px) + env(safe-area-inset-left))}.hud.touch .bl{left:var(--tl);bottom:calc(var(--u)*1.4)}.hud.touch .bl .cards{position:absolute;left:0;bottom:100%;margin-bottom:calc(var(--u)*.6)}.hud.touch .bl .hp{width:calc(var(--u)*15.5)}.hud.touch .dials{display:none}.hud.touch .bl .badge{width:calc(var(--u)*7);height:calc(var(--u)*7)}
.hud.touch .br{right:auto;left:calc(var(--tl) + var(--u)*26.5);bottom:calc(var(--u)*1.2);text-align:left}.hud.touch .br .am{justify-content:flex-start;height:calc(var(--u)*5);line-height:calc(var(--u)*5)}.hud.touch .br .am b{font-size:calc(var(--u)*5.4)}.hud.touch .br .am span{font-size:calc(var(--u)*2.4)}.hud.touch .mag,.hud.touch .sw,.hud.touch .key{display:none!important}.hud.touch .wn{font-size:calc(var(--u)*1.9)}.hud.touch .hint{display:none}
@media (prefers-reduced-motion:reduce){.hud .tok{transition-duration:.01s}}`;

/* ---------- small helpers ---------- */
const E={},cache=new Map();let root,cx,cvs,ready=0;
const put=(k,v,f)=>{if(cache.get(k)!==v){const o=cache.get(k);cache.set(k,v);f(v,o)}};            // run f only when the value changed
const text=(e,v)=>put(e,v,x=>e.textContent=x),cls=(e,c,on)=>put(e.dataset.k+c,!!on,x=>e.classList.toggle(c,x));
const pop=(e,s=1.25,ms=180,y=0)=>e.animate([{transform:`scale(${s}) translateY(${y}%)`},{transform:'none'}],{duration:ms,easing:'cubic-bezier(.2,1.6,.4,1)'});
const shakeEl=(e,px=5,ms=220)=>e.animate([0,-1,.8,-.5,.25,0].map(k=>({transform:`translateX(${k*px}px)`})),{duration:ms});
const OWN={flame:'<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z" fill="currentColor"/>',ice:'<path d="M12 2v20M3.4 7l17.2 10M20.6 7L3.4 17M9 3.6l3 2.6 3-2.6M9 20.4l3-2.6 3 2.6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',poison:'<path d="M12 2.5c3 4.6 6.4 7.6 6.4 11.8a6.4 6.4 0 0 1-12.8 0C5.600 10 9 7 12 2.500z" fill="currentColor"/>',
 dash:'<path d="M12 4.500L20 12l-8 7.500M4 4.500L12 12l-8 7.500" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',shield:'<path d="M12 2l8.500 3v6.500c0 5-3.500 8.700-8.500 10.500-5-1.800-8.500-5.500-8.500-10.500V5z" fill="currentColor"/>',jump:'<path d="M12 3l8 9h-4.500v8h-7v-8H4z" fill="currentColor" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round"/>',star:'<path d="M12 2.500l2.900 6 6.600.9-4.800 4.600 1.200 6.500L12 17.400l-5.900 3.100 1.200-6.500L2.500 9.400l6.600-.9z" fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-width="1.500"/>',
 skull:'<path d="M12 2.500c5.500 0 9 3.600 9 8.200 0 2.800-1.300 4.600-3 5.800v3.300c0 1-.8 1.700-1.700 1.700H7.700c-1 0-1.700-.7-1.700-1.700v-3.300c-1.700-1.200-3-3-3-5.800 0-4.600 3.500-8.200 9-8.200z" fill="#fffaf0" stroke="#2e333d" stroke-width="2"/><circle cx="8.500" cy="11.500" r="2.400" fill="#2e333d"/><circle cx="15.500" cy="11.500" r="2.400" fill="#2e333d"/>'};
const own=n=>`<svg viewBox="0 0 24 24">${OWN[n]||OWN.star}</svg>`,icon=n=>{if(OWN[n]&&n!=='star')return own(n);try{const s=kit.icon?.(n);if(s)return typeof s==='string'?s:s.outerHTML}catch{}return own(n)};
const key=(act,d)=>{try{return G.input?.prompt?.(act)||d}catch{return d}};
const INF=`<svg viewBox="0 0 60 34"><path d="M30 17C24 8 19 6 15 6a11 11 0 0 0 0 22c4 0 9-2 15-11S41 6 45 6a11 11 0 0 1 0 22c-4 0-9-2-15-11z" fill="none" stroke="${INK}" stroke-width="12"/><path d="M30 17C24 8 19 6 15 6a11 11 0 0 0 0 22c4 0 9-2 15-11S41 6 45 6a11 11 0 0 1 0 22c-4 0-9-2-15-11z" fill="none" stroke="#fffaf0" stroke-width="6.4"/></svg>`;
const crown='<svg viewBox="0 0 25 20"><path d="M2.500 5l5.500 4.500L12.500 2l4.500 7.500L22.500 5l-2 12.500h-16z" fill="#ffc53d" stroke="#2e333d" stroke-width="2.600" stroke-linejoin="round"/></svg>';

/* ---------- build ---------- */
export async function init(r){
 [kit,stats,combat]=await Promise.all([import('./kit.js').catch(()=>({})),import('../game/stats.js').catch(()=>({})),import('../game/combat.js').catch(()=>({}))]);
 const css=t=>{const e=document.createElement('style');e.textContent=t;return e};document.head.append(css(FACECSS));r.insertAdjacentHTML('beforeend',DEFS);   // for face() used by other screens
 root=document.createElement('div');root.className='hud';root.setAttribute('aria-hidden','true');
 const dial=(n,i)=>`<div class="dial" data-e="${n}"><div class="face2"></div><svg class="ring" viewBox="0 0 100 100"><circle class="rb" cx="50" cy="50" r="38"/><circle class="rf" data-e="${n}R" cx="50" cy="50" r="38" pathLength="100" stroke-dasharray="100 200"/></svg><div class="ic">${icon(i)}</div><span class="key" data-e="${n}K"></span></div>`;
 root.innerHTML=`${DEFS}
 <div class="edge" data-e="edge"></div><div class="scope" data-e="scope">${scopeSvg()}</div><canvas class="xh mid" data-e="xh"></canvas>
 <div class="race" data-e="race"><div class="tk"></div><div data-e="notch"></div><div class="goal big" data-e="goal"></div><div data-e="toks"></div></div>
 <div class="kos live" data-e="kos"><em>${own('skull')}</em><b class="big ol" data-e="kosN"></b></div>
 <div class="hint live off" data-e="hint"><span class="key" data-e="hintK"></span><span class="ol">Weapons and cards</span></div>
 <div class="rl mid" data-e="rl"><span class="key" data-e="rlK"></span><span class="ol" data-e="rlT">Reload</span></div>
 <div class="pr" data-e="pr"><span class="key" data-e="prK"></span><span data-e="prT"></span><b data-e="prW"></b></div>
 <div class="bl live" data-e="bl"><div class="cards" data-e="cards"></div><div class="hrow"><div class="badge" data-e="badge"><div data-e="bface"></div></div><div class="hp" data-e="hp"><div class="hpn"><b class="big ol" data-e="hpN"></b><div class="chips"><span class="chip" data-e="cBurn" style="background:#ff7a2b">${own('flame')}</span><span class="chip" data-e="cFrost" style="background:#4db8ec">${own('ice')}</span><span class="chip" data-e="cPoison" style="background:#6cb53c">${own('poison')}</span></div></div><div class="bar"><i><u class="ghost" data-e="ghost"></u><u class="fill" data-e="fill"></u></i></div></div>
 <div class="dials">${dial('dDash','dash')}${dial('dShield','shield')}${dial('dJet','jump')}</div></div></div>
 <div class="br live" data-e="br"><div class="sw" data-e="sw"></div><div class="wn"><i></i><span class="big ol" data-e="wn"></span></div><div class="am" data-e="am"><b class="big ol" data-e="ammo"></b><span class="big ol" data-e="magN"></span></div><div class="mag" data-e="mag"></div></div>`;
 for(const e of root.querySelectorAll('[data-e]')){E[e.dataset.e]=e;e.dataset.k=e.dataset.e}root.dataset.k='root';
 E.dJet.style.setProperty('--dc','#ff8a4a');cvs=E.xh;cx=cvs.getContext('2d');const host=document.createElement('div');host.id='hud';host.style.cssText='position:absolute;inset:0;pointer-events:none';host.attachShadow({mode:'open'}).append(css(CSS),root);r.append(host);listen();   // shadow root: no style can leak in or out
 ready=1}

/* ---------- things that happened ---------- */
const M={hit:0,hs:0,ko:0,block:0,dmg:0,kick:new Spring(420,24),flash:0,arcs:[],mood:0,happy:0,sw:0,hint:0,dry:0,aim:0,aimT:0,red:0,lastYaw:0,sx:new Spring(160,16),sy:new Spring(160,16),lastPitch:0,reload:0};
const reset=()=>{M.arcs.length=0;M.hit=M.hs=M.ko=M.block=M.dmg=M.flash=M.mood=M.happy=0};
function listen(){
 bus.on('shot',e=>{if(e.a!==G.me)return;const k=e.def?.kick||1;M.kick.kick(26*Math.min(k,2.4));if(E.ammo&&!M.shotF){M.shotF=1;pop(E.ammo,1.14+.1*Math.min(k,3),150)}});
 bus.on('hit',e=>{const me=G.me;if(!me)return;
  if(e.a===me&&e.v!==me){M.hit=1;M.dmg=Math.min(80,(M.dmg||0)+(e.dmg||0));if(e.head)M.hs=1}
  if(e.v===me){const d=e.dmg||0;if(d<=0)return;M.flash=Math.min(1,M.flash+.25+d/70);M.mood=.4;if(!M.hurtF){M.hurtF=1;shakeEl(E.bl,3+d*.12);pop(E.hpN,1.2,200)}
   const p=e.a&&e.a!==me?e.a.pos:null;if(p){const w=Math.atan2(me.pos.x-p.x,me.pos.z-p.z);let q=M.arcs.find(q=>q.id===e.a.id);if(!q){if(M.arcs.length>5)M.arcs.shift();M.arcs.push(q={id:e.a.id,n:0,w:0,t:0})}q.w=w;q.t=1;q.n=Math.min(60,q.n+d)}}});
 bus.on('ko',e=>{if(e.a===G.me&&e.v!==G.me){M.ko=1;M.happy=1.3;pop(E.badge,1.16,320);if(E.kosN)pop(E.kosN,1.5,260)}});
 bus.on('block',e=>{if(e.by===G.me&&e.a!==G.me)M.block=1;if(e.a===G.me)pop(E.dShield,1.2,220)});
 bus.on('dry',e=>{if(e.a===G.me){M.dry=1;shakeEl(E.am,6)}});
 bus.on('reloaded',e=>{if(e.a===G.me)pop(E.ammo,1.32,260)});
 bus.on('heal',e=>{if(e.a===G.me&&(e.amount||0)>=5){pop(E.hpN,1.3,260);E.fill.animate([{filter:'brightness(1.7)'},{filter:'none'}],{duration:380})}});
 bus.on('equip',e=>{if(e.a!==G.me)return;pop(E.wn,1.18,220);const s=e.a.slots||[];if(s.length>1){M.sw=1.5;const i=s.indexOf(e.def?.id);if(i>=0)E.sw.innerHTML=[-1,1].map(o=>(i+o+s.length)%s.length).filter((n,j,a)=>a.indexOf(n)===j&&n!==i).map(n=>`<div><span class="ol">${WEAPONS[s[n]]?.name||s[n]}</span>${n<9?`<span class="key">${n+1}</span>`:''}</div>`).join('')}});
 bus.on('spawn',e=>{if(e.a===G.me)reset()});
 bus.on('levelready',()=>{reset();cache.clear();M.hint=G.mode==='practice'?14:0});
 bus.on('lead',e=>{const t=tokens.get(e.a?.id);if(t)pop(t.e.firstChild,1.5,420)})}

/* ---------- per frame ---------- */
export function update(dt){if(!ready)return;const a=G.me,on=!!a&&(G.phase==='play'||G.phase==='countdown')&&!G.paused;cls(root,'on',on);if(!on)return;
 M.shotF=M.hurtF=0;const alive=a.alive;cls(root,'dead',!alive);cls(root,'touch',G.input?.device==='touch');const rounds=G.mode==='rounds';
 put('mode',rounds,v=>{E.race.style.display=v?'':'none';E.kos.style.display=v?'none':''});
 if(rounds)race(a);else text(E.kosN,a.kos||0);
 if(M.hint>0)M.hint-=dt;cls(E.hint,'off',!(M.hint>0&&!rounds));if(M.hint>0)text(E.hintK,key('playground','TAB'));
 health(a,dt);if(alive){ammo(a,dt);dials(a)}cards(a);prompts(a,alive);cross(a,dt,alive)}

function health(a,dt){const max=a.maxHp||100,p=clamp(a.hp/max,0,1),low=clamp((.36-p)/.3,0,1)*(a.alive?1:0);
 put('face',a.char+a.team,()=>E.bface.innerHTML=face(a.char,a.team));text(E.hpN,Math.max(0,Math.ceil(a.hp)));
 put('hp',Math.round(p*400),v=>{const t=`translateX(${(v/4-100).toFixed(2)}%)`;E.fill.style.transform=t;E.ghost.style.transform=t});put('hc',p>.6?'#5cc95a':p>.33?AMBER:RED,c=>E.fill.style.setProperty('--hc',c));
 put('hpw',Math.round(clamp(27*Math.sqrt(max/100),21,38)),w=>E.hp.style.width=G.input?.device==='touch'?'':`calc(var(--u)*${w})`);
 cls(E.bl,'safe',a.protect>0);const s=a.status||{};cls(E.cBurn,'on',s.burn>0);cls(E.cFrost,'on',s.frostT>0);cls(E.cPoison,'on',s.poisonT>0||s.poison>0&&s.poisonT===undefined);cls(E.hp,'crit',p<=.33);
 M.mood=Math.max(0,M.mood-dt);M.happy=Math.max(0,M.happy-dt);cls(E.badge,'mood-hurt',M.mood>0||!a.alive);cls(E.badge,'mood-happy',M.happy>0&&M.mood<=0&&a.alive);
 M.flash=Math.max(0,M.flash-dt*2.6);put('edge',Math.round(100*clamp(M.flash*.42+low*(.62+.16*Math.sin(G.time*(5+low*3))),0,.85)),v=>E.edge.style.opacity=v/100)}

function ammo(a,dt){const w=a.weapon||{},d=w.def;if(!d)return;const tier=TIERS[d.tier]||TIERS[0],melee=d.cls==='melee'||!(d.mag>0),max=Math.max(1,Math.round(a.stats?.mag||d.mag||1)),inf=w.ammo===Infinity||(G.mode==='practice'&&a.isMe),re=w.reload>=0,n=inf?max:clamp(Math.ceil(w.ammo||0),0,999),show=re?Math.max(n,Math.floor(max*clamp(w.reload,0,1))):n;
 put('wn',d.id,()=>{E.wn.textContent=d.name;E.br.style.setProperty('--tc',tier.c)});cls(E.br,'nomag',melee);if(melee)return;
 put('inf',inf,v=>{E.am.classList.toggle('inf',v);E.mag.hidden=v;cache.delete('ammo');if(v)E.ammo.innerHTML=INF});if(!inf)text(E.ammo,show);text(E.magN,inf?'':'/'+max);cls(E.br,'rel',re);cls(E.br,'empty',!inf&&!re&&n===0);cls(E.br,'low',!inf&&!re&&n>0&&n<=Math.max(1,max*.34)&&max>2);
 const pips=max<=20&&max>1;put('magk',max,()=>{E.mag.classList.toggle('long',!pips);E.mag.style.display=max<2?'none':'';E.mag.style.setProperty('--pw',`calc(var(--u)*${max<=8?1.5:max<=13?1.15:.86})`);E.mag.innerHTML=pips?'<i></i>'.repeat(max):'<s><u></u></s>';cache.delete('magf')});
 put('magf',pips?show:Math.round((re?w.reload:n/max)*200),(v,o)=>{if(!pips){E.mag.firstChild.firstChild.style.transform=`scaleX(${v/200})`;return}
  const k=E.mag.children;for(let i=0;i<max;i++)k[i].classList.toggle('f',i>=max-v);if(o!==undefined&&v<o&&k[max-o])k[max-o].animate([{transform:'translateY(-55%) scale(1.25)',background:'#fff'},{transform:'none'}],{duration:190})});
 M.sw=Math.max(0,M.sw-dt);cls(E.sw,'on',M.sw>0)}

function dial(n,ready,frac,active,k,d){const e=E[n];put(n+'f',Math.round(clamp(frac,0,1)*100),v=>E[n+'R'].setAttribute('stroke-dasharray',v+' 200'));cls(e,'wait',!ready&&!active);
 put(n+'r',ready,(v,o)=>{if(v&&o===false)pop(e,1.22,260)});text(E[n+'K'],key(k,d))}
function dials(a){const s=a.stats||{},dc=s.dashCd||3,bc=s.blockCd||4,bt=s.blockTime||1.5,sh=a.shield||{},jet=s.jetpack||0;
 dial('dDash',!(a.dash?.cd>0),1-(a.dash?.cd||0)/dc,a.dash?.t>0,'dash','Q');
 dial('dShield',!sh.on&&!(sh.cd>0),sh.on?clamp(sh.t/(sh.max||bt),0,1):1-(sh.cd||0)/bc,sh.on,'shield','E');put('shc',!!sh.on,v=>E.dShield.style.setProperty('--dc',v?'#4db8ec':AMBER));
 put('jet',jet>0,v=>E.dJet.style.display=v?'':'none');if(jet>0)dial('dJet',a.fuel>.05,a.fuel/jet,false,'jump','SPACE')}

/** Your cards in the order you got them, stacks counted. */
function cards(a){const c=a.cards||[];put('cards',c.length+':'+(c[c.length-1]||'')+a.id,(v,o)=>{const m=new Map();for(const id of c)m.set(id,(m.get(id)||0)+1);const L=[...m],MAX=9,cut=L.length>MAX?L.length-MAX+1:0,V=L.slice(cut);
 E.cards.innerHTML=(cut?`<div class="cd more big">+${cut}</div>`:'')+V.map(([id,n])=>{const d=stats.cardById?.(id)||{},R=stats.RARITY?.[d.rarity],col=typeof R==='number'?hex(R):typeof R==='string'?R:R?.c||R?.color||RAR[d.rarity]||RAR.common;return`<div class="cd" style="--c:${typeof col==='number'?hex(col):col}">${icon(d.icon||'star')}${n>1?`<b class="big">${n}</b>`:''}</div>`}).join('');
 if(o===undefined||c.length<=parseInt(o))return;const last=c[c.length-1],i=V.findIndex(x=>x[0]===last);if(i>=0)pop(E.cards.children[i+(cut?1:0)],1.9,420,-30)})}

function prompts(a,alive){const n=alive?G.near:null,d=n?.def,go=d&&n.ready!==false;cls(E.pr,'on',!!n);if(n){cls(E.pr,'wait',!go);if(go)text(E.prK,key('use','F'));text(E.prT,go?'Take':'Back in '+Math.ceil(n.left||0));put('prw',go?d.id:'',v=>{E.prW.style.display=v?'':'none';if(v){E.prW.textContent=d.name;E.prW.style.setProperty('--tc',TIERS[d.tier]?.c||INK)}})}
 const w=a.weapon||{},empty=alive&&G.mode!=='practice'&&w.def&&w.def.mag>0&&w.reload<0&&w.ammo<=0;cls(E.rl,'on',empty&&!n);if(empty)text(E.rlK,key('reload','R'))}

/* ---------- score race ---------- */
const tokens=new Map(),LEN=50;                                                                    // LEN: track length in u from start to finish
function race(me){const t=Math.max(1,G.match?.target||10),L=G.actors;let sig=t+'|';for(const a of L)sig+=a.id+','+(a.kos||0)+(a.alive?'':'x')+';';
 put('race',sig,()=>{put('goal',t,()=>{E.goal.textContent=t;const s=t>20?5:1;let h='';for(let i=s;i<t;i+=s)h+=`<i class="nt" style="left:calc(var(--u)*${(5+LEN*i/t).toFixed(2)})"></i>`;E.notch.innerHTML=h});
  for(const[id,k]of tokens)if(!L.some(a=>a.id===id)){k.e.remove();tokens.delete(id)}
  const top=Math.max(...L.map(a=>a.kos||0)),lead=G.match?.leader||(top>0?L.find(a=>a.kos===top):null),by={};for(const a of L)(by[a.kos||0]||=[]).push(a);
  for(const s in by){const g=by[s].sort((a,b)=>(b===me)-(a===me)||(b===lead)-(a===lead)||a.id-b.id),step=Math.min(2.4,6/g.length),x=Math.min(5+LEN*s/t,57);
   g.forEach((a,i)=>{let k=tokens.get(a.id);if(!k){const e=document.createElement('div');e.className='tok';e.innerHTML=`<div>${face(a.char,a.team)}</div><span class="cr">${crown}</span><b class="sc big ol"></b>`;E.toks.append(e);tokens.set(a.id,k={e,s:0})}
    const e=k.e,off=i?(i%2?-1:1)*Math.ceil(i/2)*step*(g[0]===me?1.25:1)+(g[0]===me?(i%2?-1.7:1.7):0):0;e.classList.toggle('me',a===me);e.classList.toggle('lead',a===lead&&top>0);e.classList.toggle('out',!a.alive);e.style.zIndex=a===me?20:12-i;e.style.transform=`translateX(calc(var(--u)*${(x+off).toFixed(2)}))`;
    if(a===me)e.lastChild.textContent=a.kos||0;if((a.kos||0)>k.s)pop(e.firstChild,1.45,380,-22);k.s=a.kos||0})}})}

/* ---------- crosshair, hit markers, direction arcs (one small canvas) ---------- */
let W=0,U=10,S=1,sig='';
const line=(w,c,f)=>{cx.lineWidth=w*S;cx.strokeStyle=c;cx.beginPath();f();cx.stroke()},duo=(w,c,f)=>{line(w+.36,DARK,f);line(w,c,f)};     // dark edge first, colour on top
const arc=(r,a,b)=>{cx.moveTo(Math.cos(a)*r*S,Math.sin(a)*r*S);cx.arc(0,0,r*S,a,b)},seg=(x,y,X,Y)=>{cx.moveTo(x*S,y*S);cx.lineTo(X*S,Y*S)};
const dot=(r,c)=>{cx.fillStyle=DARK;cx.beginPath();cx.arc(0,0,(r+.18)*S,0,TAU);cx.fill();cx.fillStyle=c;cx.beginPath();cx.arc(0,0,r*S,0,TAU);cx.fill()};
/** r = real spread radius in u. Each class has its own outline; the gap or ring always shows where shots can land. */
const SHAPES={
 pistol(r,c){duo(.2,c,()=>arc(Math.max(r,1.15),0,TAU));dot(.24,c)},
 smg(r,c){const R=Math.max(r,1.3);duo(.26,c,()=>{for(let i=0;i<4;i++)arc(R,i*TAU/4+.32,(i+1)*TAU/4-.32)});dot(.22,c)},
 rifle(r,c){const R=Math.max(r,.85);duo(.28,c,()=>{seg(-R,0,-R-1.1,0);seg(R,0,R+1.1,0);seg(0,-R,0,-R-1.1);seg(0,R,0,R+1.1)});dot(.2,c)},
 sniper(r,c){const R=Math.max(r,1.6);duo(.2,c,()=>{seg(-R,0,-R-1.9,0);seg(R,0,R+1.9,0);seg(0,R,0,R+1.9)});dot(.22,c)},
 shotgun(r,c){const R=Math.max(r,1.9);duo(.34,c,()=>{arc(R,-.72,.72);arc(R,Math.PI-.72,Math.PI+.72)});dot(.24,c)},
 heavy(r,c){const R=Math.max(r,1.9);duo(.34,c,()=>{for(let i=0;i<3;i++)arc(R,Math.PI/2+i*TAU/3+.34,Math.PI/2+(i+1)*TAU/3-.34);seg(0,R-.3,0,R+1.1)});dot(.26,c)},
 staff(r,c){const R=Math.max(r*1.15,1.5),g=.34;duo(.26,c,()=>{for(const[x,y]of[[1,1],[1,-1],[-1,1],[-1,-1]])seg(x*R*g,y*R*(1-g),x*R*(1-g),y*R*g)});dot(.24,c)},
 melee(r,c){duo(.34,c,()=>arc(1.9,.5,Math.PI-.5));dot(.24,c)},
 thrown(r,c){const R=Math.max(r,1.05);duo(.28,c,()=>{seg(-R,0,-R-.9,0);seg(R,0,R+.9,0);seg(0,R,0,R+1.5)});dot(.22,c)}};
const px=(deg,cam)=>Math.tan(deg*DEG)/Math.tan((cam?.fov||68)*DEG/2)*innerHeight/2/U;             // angle -> u on screen
const spreadDeg=a=>combat.spreadOf?.(a)||(a.weapon.def?.spread??1)*(1+(a.weapon.bloom||0));   // the same number the bullets use
let shown=2;
function cross(a,dt,alive){const w=a.weapon||{},d=w.def,ads=a.ads||0,k=M.kick;k.update(dt);
 M.hit=Math.max(0,M.hit-dt*4.6);M.ko=Math.max(0,M.ko-dt*2.1);M.block=Math.max(0,M.block-dt*4);if(!M.hit){M.dmg=M.hs=0}for(let i=M.arcs.length;i--;){const q=M.arcs[i];if((q.t-=dt/1.25)<=0)M.arcs.splice(i,1)}
 const sc=alive&&d?.cls==='sniper'&&d.zoom<.6?clamp((ads-.55)/.35,0,1):0;scope(a,sc,dt);cls(root,'scoped',sc>.5);
 put('vw',innerWidth*1e5+innerHeight+(devicePixelRatio||1)/10,()=>{U=clamp(Math.min(innerHeight*.01389,innerWidth*.009),7,24);const dpr=Math.min(devicePixelRatio||1,2);W=Math.round(40*U*dpr);S=U*dpr;cvs.width=cvs.height=W;sig=''});
 if(!alive||!d){if(sig!=='off'){sig='off';cx.clearRect(0,0,W,W)}return}
 if((M.aimT-=dt)<=0){M.aimT=.1;M.aim=onEnemy(a)?1:0}
 shown=damp(shown,clamp(px(spreadDeg(a),G.camera),0,11),26,dt);const r=shown+Math.max(0,k.x)*.55,re=w.reload>=0?w.reload:-1,vis=(1-sc)*(re>=0?.55:1);
 const s=[d.cls,r.toFixed(2),ads.toFixed(2),re.toFixed(2),M.aim,vis.toFixed(2),M.hit.toFixed(2),M.ko.toFixed(2),M.block.toFixed(2),M.arcs.length?a.yaw.toFixed(3)+M.arcs.map(q=>q.t.toFixed(2)):''].join();if(s===sig)return;sig=s;
 cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,W,W);cx.translate(W/2,W/2);cx.lineCap='round';const c=M.aim?'#ff7a66':'#fff';
 cx.globalAlpha=vis*(1-ads*.9);if(cx.globalAlpha>.02)(SHAPES[d.cls]||SHAPES.pistol)(r,c);if(ads>.3&&vis>.02){cx.globalAlpha=vis*ads;dot(.2,c)}
 if(re>=0&&sc<.5){cx.globalAlpha=1;line(.7,DARK,()=>arc(2.9,0,TAU));line(.38,AMBER,()=>arc(2.9,-Math.PI/2,-Math.PI/2+TAU*clamp(re,.001,1)))}
 cx.globalAlpha=1;marks();for(const q of M.arcs)hitArc(q,a.yaw)}
/** Hit: four short bars. Headshot: amber, longer, with a crown of dots. Knockout: red bars slam in and a ring bursts out. */
function marks(){const bars=(p,len,w,c,rot=0)=>duo(w,c,()=>{for(let i=0;i<4;i++){const t=Math.PI/4+i*TAU/4+rot,x=Math.cos(t),y=Math.sin(t);seg(x*p,y*p,x*(p+len),y*(p+len))}});
 if(M.ko>0){const t=1-M.ko,e=1-(1-Math.min(1,t*4))**3;cx.globalAlpha=Math.min(1,M.ko*3);bars(3.6-2.3*e,2.5,.62,RED);cx.globalAlpha=Math.max(0,1-t*2.4);line(.5*(1-t)+.1,'#fff',()=>arc(2+5.2*(1-(1-t)**3),0,TAU));for(let i=0;i<4;i++){const q=i*TAU/4,R=3+4.6*(1-(1-t)**3);cx.fillStyle=AMBER;cx.beginPath();cx.arc(Math.cos(q)*R*S,Math.sin(q)*R*S,.42*S*(1-t*.6),0,TAU);cx.fill()}cx.globalAlpha=1}
 else if(M.hit>0){const t=1-M.hit,g=M.dmg/80;cx.globalAlpha=Math.min(1,M.hit*2.2);bars(1.35+.9*Math.max(0,1-t*5)+g*.5,(M.hs?1.7:1.15)+g*.9,M.hs?.46:.36,M.hs?AMBER:'#fff');if(M.hs){cx.fillStyle=AMBER;cx.strokeStyle=DARK;cx.lineWidth=.2*S;for(const x of[-1,0,1]){cx.beginPath();cx.arc(x*1.05*S,(-3.5+Math.abs(x)*.38)*S,.36*S,0,TAU);cx.stroke();cx.fill()}}cx.globalAlpha=1}
 if(M.block>0){cx.globalAlpha=Math.min(1,M.block*2);duo(.5,'#7fd6ff',()=>arc(3+(1-M.block)*.8,-Math.PI/2-.8,-Math.PI/2+.8));cx.globalAlpha=1}}
/** A fat rounded arc on the side the hit came from; it stays put in the world while you turn. */
function hitArc(q,yaw){const m=-Math.PI/2-wrapPi(q.w-yaw),n=q.n/60,h=.17+n*.3,R=12.5+Math.max(0,q.t-.84)*14,w=1+n*.9;cx.globalAlpha=Math.min(1,q.t*2.4);line(w+.5,DARK,()=>arc(R,m-h,m+h));line(w,RED,()=>arc(R,m-h,m+h));line(w*.28,'#ffb3a3',()=>arc(R+w*.2,m-h,m+h));cx.globalAlpha=1}
let vec;
function onEnemy(a){const wd=G.world;if(!wd?.actorRay||!G.camera?.position?.clone)return 0;vec||=[G.camera.position.clone(),G.camera.position.clone()];const[o,v]=vec,c=Math.cos(a.pitch),R=Math.min(a.weapon.def?.range||80,120);o.set(a.pos.x,a.pos.y+a.eye,a.pos.z);v.set(-Math.sin(a.yaw)*c,Math.sin(a.pitch),-Math.cos(a.yaw)*c);
 try{const w=wd.ray(o,v,200);M.range=w?w.dist:0;const h=wd.actorRay(o,v,w?Math.min(R,w.dist):R,a,.05);if(h)M.range=h.dist;return h?1:0}catch{return 0}}

/* ---------- sniper scope ---------- */
function scopeSvg(){let t='';for(let i=1;i<=5;i++){const w=i%5?1:1.8;t+=`<path d="M${-w} ${i*5}H${w}"/>`+(i<5?`<path d="M${i*5} -1V1M${-i*5} -1V1"/>`:'')}
 let n='';for(let i=0;i<48;i++)n+=`<rect x="-.55" y="-51.600" width="1.100" height="2.500" rx=".5" transform="rotate(${i*7.5})"/>`;
 return`<svg viewBox="-50 -50 100 100"><defs><radialGradient id="hsV" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="46"><stop offset=".72" stop-color="#0c0e13" stop-opacity="0"/><stop offset=".93" stop-color="#0c0e13" stop-opacity=".45"/><stop offset="1" stop-color="#0c0e13" stop-opacity=".95"/></radialGradient><linearGradient id="hsB" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#ffe3a1"/><stop offset=".4" stop-color="#c98f35"/><stop offset=".7" stop-color="#7c5420"/><stop offset="1" stop-color="#e0ad55"/></linearGradient><linearGradient id="hsG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
 <g data-e="rim"><path fill-rule="evenodd" fill="#14161c" d="M-400-400H400V400H-400ZM0-44.500A44.500 44.500 0 1 0 0 44.500 44.500 44.500 0 1 0 0-44.500Z"/><circle r="46" fill="url(#hsV)"/><circle r="47.200" fill="none" stroke="#2e333d" stroke-width="5.600"/><circle r="44.600" fill="none" stroke="url(#hsB)" stroke-width="1.300"/><circle r="50.300" fill="none" stroke="#3d434f" stroke-width="3.800"/><g fill="#20242c">${n}</g><path d="M-36-22A42 42 0 0 1-8-41.500L-4-38A38 38 0 0 0-32-20Z" fill="url(#hsG)"/></g>
 <g fill="none" stroke="#14161c" stroke-linecap="round"><path stroke-width="1.700" d="M-43 0H-27M43 0H27M0 43V29"/><path stroke-width=".3" d="M-27 0H-2.400M27 0H2.400M0 29V2.400M0-2.400V-43"/><g stroke-width=".34">${t}</g></g><circle r=".95" fill="#fff" opacity=".85"/><circle r=".62" fill="#ff5a45"/>
 <text data-e="rng" x="8" y="17" fill="#fffaf0" stroke="#14161c" stroke-width=".8" paint-order="stroke" font-family="Lilita One,sans-serif" font-size="3.600"></text></svg>`}
function scope(a,s,dt){const dy=wrapPi(a.yaw-M.lastYaw),dp=a.pitch-M.lastPitch;M.lastYaw=a.yaw;M.lastPitch=a.pitch;put('sc',Math.round(s*50),v=>{E.scope.style.visibility=v?'visible':'hidden';E.scope.style.opacity=v/50;E.scope.style.transform=v<50?`scale(${1.35-.35*v/50})`:'none'});if(!s)return;
 M.sx.kick(clamp(dy,-.2,.2)*260);M.sy.kick(clamp(dp,-.2,.2)*260);const x=clamp(M.sx.update(dt),-6,6),y=clamp(M.sy.update(dt)-Math.max(0,M.kick.x)*1.5,-6,6);put('rim',x.toFixed(2)+' '+y.toFixed(2),v=>E.rim.setAttribute('transform',`translate(${v})`));put('rng',M.range>0?Math.round(M.range)+' m':'',v=>E.rng.textContent=v)}

/* ---------- preview (view.html only) ---------- */
export async function preview(state){const {makeActor}=await import('../game/state.js'),chars=Object.keys(FACES),cols=[0x2f8bff,0xef4b3f,0x35b85a,0xffc12e,0x9a5be0,0xff8a2b,0x20b8b0,0xf26aa8],cam={fov:68};
 const f=(id,o)=>({id,name:id,tier:0,cls:'pistol',mag:12,spread:.6,zoom:1,kick:1,...WEAPONS[id],...o});
 if(state==='faces'){root.style.cssText='opacity:1;visibility:visible;';root.innerHTML=DEFS+['','mood-hurt','mood-happy'].map(m=>`<div class="${m}" style="display:flex;gap:12px;padding:12px">${chars.map((c,i)=>`<div style="width:${innerWidth/8-16}px">${face(c,cols[i])}</div>`).join('')}</div>`).join('');ready=0;return}
 if(state==='cross'){root.style.cssText='opacity:1;visibility:visible;background:linear-gradient(90deg,#eef6fb,#7fb04c 50%,#23262e)';root.innerHTML='';ready=0;S=20;const c=document.createElement('canvas');c.width=innerWidth;c.height=innerHeight;root.append(c);cx=c.getContext('2d');cx.lineCap='round';Object.values(SHAPES).forEach((s,i)=>[1,3].forEach((r,j)=>{for(let q=0;q<1;q++){cx.setTransform(1,0,0,1,(i+.5)*innerWidth/9,(j*.3+.2)*innerHeight);s(r,'#fff')}}));
  [[{hit:.85,dmg:20}],[{hit:.85,hs:1,dmg:60}],[{ko:.93}],[{ko:.7}],[{block:.8}]].forEach(([m],i)=>{Object.assign(M,{hit:0,hs:0,ko:0,block:0,dmg:0},m);cx.setTransform(1,0,0,1,(i+.5)*innerWidth/6,innerHeight*.82);marks()});return}
 G.phase='play';G.mode=state==='practice'?'practice':'rounds';G.camera=cam;G.match={target:10};G.time=1;
 G.actors=chars.map((c,i)=>makeActor({char:c,team:cols[i],alive:i!==4,kos:[6,8,3,3,3,0,1,6][i],isMe:!i}));const me=G.me=G.actors[0];me.stats={dashCd:3,blockCd:4,blockTime:1.5};
 me.cards=['BiggerMag','HollowPoints','HollowPoints','QuickHands','Vampire','Ricochet','Homing'];me.hp=78;me.weapon.def=f('PewPistol');me.weapon.ammo=9;me.shield.cd=1.4;
 if(state==='low'){me.hp=17;me.weapon.ammo=2;me.status.burn=2;me.status.poison=1;me.dash.cd=1.2;me.weapon.def=f('Magnum',{name:'Magnum',tier:2,mag:6});me.kos=0;G.actors.forEach(a=>a.kos=0)}
 if(state==='practice'){me.slots=['PewPistol','BananaBlaster','Minigun'];me.weapon.def=f('Minigun',{name:'Minigun',tier:3,mag:120,cls:'heavy',spread:2.4});me.weapon.ammo=87;me.cards=[];me.stats.jetpack=1;me.fuel=.6;bus.emit('levelready',{});bus.emit('equip',{a:me,def:me.weapon.def})}
 if(state==='scope'){me.weapon.def=f('Longshot',{name:'Longshot',tier:2,cls:'sniper',mag:5,zoom:.3});me.weapon.ammo=4;me.ads=1;M.range=62;me.cards=[]}
 if(state==='reload'){me.weapon.ammo=0;me.weapon.reload=.55}
 if(state==='touch')G.input={device:'touch',prompt:()=>''};
 if(state==='prompt'){me.weapon.ammo=0;G.near={def:f('RayGun',{name:'Ray Gun',tier:4}),ready:true}}
 const hold=()=>{if(state==='hit'){M.hit=.85;M.dmg=40;M.flash=.8;M.mood=1;M.arcs.length=0;M.arcs.push({id:1,w:.9,t:.8,n:20},{id:2,w:-2.2,t:.7,n:55})}update(.016)};
 if(state==='hit')me.hp=52;const loop=()=>{hold();requestAnimationFrame(loop)};loop()}
