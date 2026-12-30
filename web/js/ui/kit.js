// The UI kit: every button, row, card frame, icon and the keyboard/gamepad focus system. Looks live in style.css (classes start with sp-).
import {bus,clamp} from '../util.js';
import {G} from '../game/state.js';
/** The player's own size of text (settings.textSize .9 to 1.3): everything made of --t1..--t6 and --h1..--h6 follows. */
export const textSize=v=>document.documentElement.style.setProperty('--text',clamp(+v||+G.settings?.textSize||1,.8,1.4));
bus.on('settings',()=>textSize());bus.on('menu',()=>textSize());
/** h('div.sp-row',{onclick,style:{},data:{x:1},…},...children) builds DOM. Children: nodes, strings, arrays, null. */
export function h(tag,props,...kids){const [t,...cls]=tag.split('.'),e=document.createElement(t||'div');if(cls.length)e.className=cls.join(' ');
 if(props&&(props.nodeType||typeof props!=='object'||Array.isArray(props))){kids.unshift(props);props=null}
 for(const k in props||{}){const v=props[k];if(v==null)continue;if(k==='style'&&typeof v==='object')for(const s in v)s.startsWith('--')?e.style.setProperty(s,v[s]):e.style[s]=v[s];else if(k==='data')Object.assign(e.dataset,v);else if(k==='class')e.className+=' '+v;else if(k==='html')e.innerHTML=v;else if(k.startsWith('on')||k in e)e[k]=v;else e.setAttribute(k,v)}
 const add=c=>{if(c==null||c===false)return;if(Array.isArray(c))c.forEach(add);else e.append(c)};add(kids);return e}
const sfx=(name,o)=>bus.emit('ui',{name,...o});
export const hex=c=>typeof c==='number'?'#'+c.toString(16).padStart(6,'0'):c;

// ---------------------------------------------------------------- icons: chunky single-colour glyphs on a 32 grid
const circ=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0z`;
const star=(n,a,b,rot=-90,x=16,y=16)=>{let d='';for(let i=0;i<n*2;i++){const r=i%2?b:a,t=(rot+i*180/n)*Math.PI/180;d+=(i?'L':'M')+(x+r*Math.cos(t)).toFixed(2)+' '+(y+r*Math.sin(t)).toFixed(2)}return d+'z'};
const cog=()=>{let d='';const n=8;for(let i=0;i<n;i++)for(const [o,r] of[[-.27,9.2],[-.17,13],[.17,13],[.27,9.2]]){const t=(i+o)*2*Math.PI/n;d+=(d?'L':'M')+(16+r*Math.sin(t)).toFixed(2)+' '+(16-r*Math.cos(t)).toFixed(2)}return d+'z'+circ(16,16,5.4)};
// name:[colour, ...parts]; 'M…' = filled shape (holes by even-odd), '4|M…' = rounded line of that width
const I={
 ammo:['#ffb52e','M4.5 21V13.5C4.5 9 6.5 6 9.2 3.6 12 6 14 9 14 13.5V21z','M4.5 26h9.5v2.2H4.5z','M18 21V13.5C18 9 20 6 22.8 3.6 25.5 6 27.5 9 27.5 13.5V21z','M18 26h9.5v2.2H18z'],
 star:['#ffb52e',star(5,13.2,6.6)],
 speed:['#58c7ff','M4 9.5l5.2-1.8c1.4 3.4 4.6 3.4 6.2.8l3.4 1.2c1.4 4.6 4.6 6.2 7.6 6.9 2 .5 2.8 2.4 2.6 5.4H4z','4|M4.5 26.8h23'],
 heart:['#f2594b','M16 27.5C8 22 3.6 17.4 3.6 12.2 3.6 8.2 6.4 5.6 9.8 5.6c2.700 0 4.900 1.400 6.200 3.800 1.300-2.400 3.500-3.800 6.200-3.800 3.400 0 6.200 2.600 6.200 6.600 0 5.200-4.400 9.800-12.400 15.300z'],
 jump:['#7bd14e','M16 3.500L26 13.500h-5.500V21h-9v-7.500H6z','4|M6.500 27.500h19'],
 bolt:['#ffd23e','M18.800 3L6.500 18.200h7.300L11.600 29 25.500 13h-7.700z'],
 target:['#f2594b',circ(16,16,12.600)+circ(16,16,8.200),circ(16,16,3.200)],
 shield:['#4d9df0','M16 3.400c3.600 2.800 7.200 3.700 11.200 3.800.500 9.800-3.200 17.200-11.200 21.400C8 24.400 4.300 17 4.800 7.200 8.800 7.100 12.400 6.200 16 3.400zM16.800 9.200v13.400c3.700-2.700 5.600-6.300 5.900-11-2.200-.4-4.100-1.200-5.900-2.400z'],
 bounce:['#ff8a3c',circ(23,9.5,5.6),'3.4|M4 9.5C8.500 11 11 17 12.500 25.500 13.600 21 15 18.500 17 16.800','3.800|M5 28h22'],
 drop:['#58c7ff','M16 3C21 10 25.600 14.400 25.600 19.400a9.600 9.600 0 0 1-19.200 0C6.400 14.400 11 10 16 3zM10 18.500c-.6 4.500 2 7.300 5.800 7.300.6 0 .6-1.600 0-1.800-2.200-.7-3-2.500-3-5.500 0-1.600-2.600-1.600-2.800 0z'],
 boom:['#ff7a2e',star(9,14,8.800,-90)+star(6,5.600,3.400,-60)],
 crown:['#ffb52e','M4.500 11l6.300 4.600L16 6.500l5.200 9.100L27.500 11l-2.400 11H6.900z','4|M8 27.300h16',circ(4.500,8.800,1.600),circ(16,4.600,1.600),circ(27.500,8.800,1.600)],
 skull:['#fff6e6','M16 3.600c7 0 11.800 4.600 11.800 10.800 0 4-1.800 6.600-4.600 8.200v5H8.800v-5C6 21 4.200 18.400 4.200 14.400 4.200 8.200 9 3.600 16 3.600z'+circ(11,15,3.500)+circ(21,15,3.500)+'M16 18.600l-1.900 3.200h3.800zM13.200 25h1.200v3.600h-1.200zM17.600 25h1.200v3.600h-1.200z'],
 dash:['#58c7ff','M14.500 5.500L27.500 16 14.500 26.500v-6.800h-3v-7.400h3z','3.800|M4.500 11.500h2.500M3.500 16h3M4.500 20.500h2.500'],
 knife:['#dfe6ee','M28 4C28.600 12 24 18.400 17.600 22L10 14.400C13.600 8 20 3.400 28 4z','4|M7.600 16.800l7.600 7.600','5.600|M8.400 23.600L4.800 27.200'],
 clock:['#fff1d6',circ(16,16,12.600)+circ(16,16,8.600),'3.200|M16 11.600V16.400l3.200 2.200'],
 play:['#7bd14e','7.400|M11.300 8.300L25 16 11.300 23.700z','M11.300 8.300L25 16 11.300 23.700z'],   // fat and round; its centre of weight, not its box, sits in the middle
 infinity:['#fff1d6','4.800|M16 16c-2.700-3.800-4.900-5.600-7.600-5.600a5.600 5.600 0 0 0 0 11.200c2.700 0 4.900-1.800 7.600-5.600s4.900-5.600 7.600-5.600a5.600 5.600 0 0 1 0 11.200c-2.700 0-4.900-1.800-7.600-5.600z'],
 gear:['#c9d2dc',cog()],
 home:['#ffb52e','M16 3.800L29 15h-3.600v12.500H19v-7.700h-6v7.700H6.600V15H3z'],
 back:['#fff1d6','M14 5L3.500 16 14 27v-6.700h14v-8.600H14z'],
 sound:['#fff1d6','M4 11.800h5.200L16.500 5.500v21L9.200 20.200H4z','3.400|M21 11.500c2.200 2.600 2.200 6.400 0 9M25.200 7.800c4 4.800 4 11.600 0 16.400'],
 mute:['#fff1d6','M4 11.800h5.200L16.500 5.500v21L9.200 20.200H4z','3.600|M21.500 12.500l7 7M28.500 12.500l-7 7'],
 check:['#7bd14e','6|M6 17l7 7L26 9'],close:['#f2594b','6|M8 8l16 16M24 8L8 24'],plus:['#7bd14e','6|M16 6v20M6 16h20'],minus:['#f2594b','6|M6 16h20'],
 left:['#fff1d6','6|M20 6L10 16l10 10'],right:['#fff1d6','6|M12 6l10 10-10 10'],up:['#7bd14e','6|M6 20l10-10 10 10'],down:['#f2594b','6|M6 12l10 10 10-10'],
 lock:['#ffb52e','M6 14h20v14H6zM14.600 18.600v5h2.800v-5z','4|M10.500 13V10a5.500 5.500 0 0 1 11 0v3'],
 pause:['#fff1d6','7|M10.500 7.500v17M21.500 7.500v17'],
 restart:['#7bd14e','4.600|M25.500 16a9.500 9.500 0 1 1-3-6.900','M27.600 4v9.200h-9.200z'],
 gun:['#ffb52e','M3.500 8h25v7H18.500c0 3-1.500 4.500-4.500 4.500l-1.500 7.500H6l2-12H3.500z'],
 dice:['#fff1d6','M5 5h22v22H5z'+circ(11,11,2.400)+circ(21,11,2.400)+circ(16,16,2.400)+circ(11,21,2.400)+circ(21,21,2.400)],
 cards:['#4d9df0','M12.500 4.500h14v19h-14zM19.500 9.500l-3.200 4.500 3.200 4.500 3.200-4.500z','3.400|M7.500 9v18.500H20'],
 map:['#7bd14e','M3.500 7.500l7-3v20l-7 3zM13 4.500l6.500 3v20l-6.500-3zM22 7.500l6.500-3v20l-6.500 3z'],
 bot:['#9fb4c8','M5 10h22v17H5z'+circ(11.500,17.500,2.800)+circ(20.500,17.500,2.800)+'M12 23h8v1.500h-8z','3.400|M16 9V5',circ(16,4,1.600)],
 mouse:['#fff1d6','M16 3.500c5 0 8.500 3.500 8.500 8.500v8c0 5-3.500 8.500-8.500 8.500S7.500 25 7.500 20v-8c0-5 3.500-8.500 8.500-8.500zM14.700 8v6h2.600V8z'],
 pad:['#fff1d6','M9.500 8h13c4 0 6 6 6.500 13 .2 5-4 5.500-6.500 1.500h-13C7 26.500 2.800 26 3 21 3.500 14 5.500 8 9.500 8zM10 11.500v2.300H7.700v2.400H10v2.300h2.400v-2.300h2.300v-2.400h-2.300v-2.300z'+circ(21.500,15,2.200)],
 trophy:['#ffb52e','M8.500 4h15v8c0 5-3 8-7.500 8s-7.500-3-7.500-8z','3.200|M7.500 7H4c0 5 2 7.500 5.500 7.500M24.500 7H28c0 5-2 7.500-5.500 7.500','4|M16 20v4M10.500 27.500h11'],
 music:['#ffb52e',circ(9,24,4),circ(23,21,4),'3.600|M12.400 23V7.500L26.400 5v15'],
 eye:['#fff1d6','M2.500 16C6 9.500 10.500 6.500 16 6.500S26 9.500 29.500 16C26 22.500 21.500 25.500 16 25.500S6 22.500 2.500 16z'+circ(16,16,5.800),circ(16,16,2)],
 flame:['#ff7a2e','M17 3c1 5.500 8.500 8.500 8.500 16.500 0 5.500-4 9.500-9.500 9.500s-9.500-4-9.500-9.500c0-4 2-6.500 4-8.500.5 2 1.300 3 2.700 3.500C13 10 14 6 17 3zM16.500 17c-2.500 2.500-4 4-4 6 0 2 1.500 3.400 3.600 3.400s3.600-1.400 3.600-3.400c0-2-1.400-3.500-3.200-6z'],
 snow:['#a5e3ff','3.400|M16 4v24M5.600 10l20.800 12M26.400 10L5.600 22M12 5.500l4 3.500 4-3.500M12 26.500l4-3.500 4 3.500'],
 magnet:['#f2594b','M4.500 4.500h7.500v12a4 4 0 0 0 8 0v-12h7.500v12a11.500 11.500 0 0 1-23 0zM4.500 9.500v2h7.500v-2zM20 9.500v2h7.500v-2z'],
 grow:['#7bd14e','M18 4h10v10l-3.200-3.200-5 5-3.600-3.600 5-5zM14 28H4V18l3.200 3.200 5-5 3.600 3.600-5 5z'],
 wing:['#fff6e6','M3.500 6.500C9 4 21 4 29 10c-.4 3-2.600 4.700-5.400 5 .3 2.700-1.800 4.600-4.700 4.700-.1 2.700-2.300 4.300-5.200 4.200C7.500 23.500 3 16 3.500 6.500zM9.500 10.500c2 3 5 4.600 8.800 5.200l.4-1.600c-3.300-.6-6-2-7.900-4.500z'],
 ghost:['#fff6e6','M16 3.500c6 0 10 4.200 10 10.500v14l-4-3-3 3-3-3-3 3-3-3-4 3V14c0-6.300 4-10.500 10-10.500z'+circ(12,14,2.400)+circ(20,14,2.400)],
 poison:['#8fce3a','M12 4h8v7c4 1.700 6.500 5 6.500 9 0 5-4 8.500-10.500 8.500S5.500 25 5.500 20c0-4 2.500-7.300 6.500-9z'+circ(12.500,20,2.300)+circ(19,22.500,1.800)+circ(18.500,16.500,1.500)],
};
const alias={health:'heart',settings:'gear',reload:'restart',exit:'home',leave:'home',weapon:'gun',score:'trophy',fire:'flame',frost:'snow',users:'bot',arrow:'right',x:'close',melee:'knife',ice:'snow',freeze:'snow',random:'dice',toxic:'poison'};
/** SVG text of an icon. o: {color:true (its own colour) | '#hex', outline:true (dark edge, for text over the game)}. Unknown names become a star. Size it with font-size: 1.25em square. */
export function iconSVG(name,o={}){const d=I[name]||I[alias[name]]||I.star,col=o.color===true?d[0]:hex(o.color)||'currentColor';
 const part=(s,ex,c)=>{const m=/^([\d.]+)\|(.*)/.exec(s);return m?`<path d="${m[2]}" fill="none" stroke="${c}" stroke-width="${+m[1]+ex}"/>`:`<path d="${s}" fill="${c}" stroke="${c}" stroke-width="${1.6+ex}" fill-rule="${ex?'nonzero':'evenodd'}"/>`};
 const g=(ex,c)=>d.slice(1).map(s=>part(s,ex,c)).join('');
 return`<svg class="sp-ico" viewBox="${o.outline?'-3 -3 38 38':'0 0 32 32'}" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">${o.outline?g(5.6,'var(--ink-deep,#1d2129)'):''}${g(0,col)}</svg>`}
/** The same as an element. */
export const icon=(name,o)=>{const t=document.createElement('template');t.innerHTML=iconSVG(name,o);return t.content.firstChild};
export const ICONS=Object.keys(I);

// ---------------------------------------------------------------- key caps
const PADC={A:'#5fb548',B:'#e0523f',X:'#3f86d8',Y:'#e8a821'};
/** Key cap. keycap('Esc') or keycap({kb:'Esc',pad:'B'}): shows the one for the device in use. 'mouse' draws a mouse. */
export function keycap(k){const one=(t,c)=>h('kbd.sp-key'+c,{class:PADC[t]&&c.includes('pad')?'sp-key--round':'',style:PADC[t]&&c.includes('pad')?{'--kc':PADC[t]}:{}},t==='mouse'?icon('mouse'):h('span',t));
 if(typeof k==='string')return one(k,'');return h('span.sp-keys',k.kb&&one(k.kb,'.for-kb'),k.pad&&one(k.pad,'.sp-key--pad.for-pad'))}
/** Row of control hints: hints([[{kb:'Enter',pad:'A'},'Select'],[{kb:'Esc',pad:'B'},'Back']]) */
export const hints=list=>h('div.sp-hints',list.map(([k,t])=>h('span.sp-hint',keycap(k),h('span',t))));

// ---------------------------------------------------------------- controls. Every focusable thing has data-f and may have el._adjust(-1|1, held)
/** Make any element focusable by mouse, keys and gamepad. o: {click(), adjust(dir), sfx:'click'|'confirm'|'back'|'none'} */
export function focusable(el,o={}){el.dataset.f='';if(el.tabIndex<0||!/^(BUTTON|INPUT|A)$/.test(el.tagName))el.tabIndex=0;if(o.click)el.addEventListener('click',o.click);if(o.adjust)el._adjust=o.adjust;if(o.sfx)el.dataset.sfx=o.sfx;return el}
/** button({label,icon,sub,kind:'cream'|'primary'|'dark'|'danger'|'good'|'ghost',size:'sm'|'md'|'lg',key:{kb,pad},wide,disabled,sfx,onClick}). b.set({label,sub,icon,disabled}) changes it. */
export function button(o){const lab=h('span.sp-btn-label'),cap=h('span.sp-cap'),b=h('button.sp-btn.sp-btn--'+(o.kind||'cream')+'.sp-btn--'+(o.size||'md'),{type:'button'},cap);
 if(o.wide)b.classList.add('sp-wide');if(o.class)b.className+=' '+o.class;if(!o.label)b.classList.add('sp-btn--icon');if(o.title)b.setAttribute('aria-label',o.title);
 b.set=n=>{Object.assign(o,n);lab.replaceChildren(...[o.label&&h('span.sp-btn-text',o.label),o.sub&&h('small',o.sub)].filter(Boolean));cap.replaceChildren(...[o.icon&&icon(o.icon),(o.label||o.sub)&&lab,o.key&&keycap(o.key)].filter(Boolean));b.setAttribute('aria-disabled',!!o.disabled);return b};
 b.set({});return focusable(b,{click:e=>o.onClick?.(e),sfx:o.sfx||(o.kind==='primary'?'confirm':'click')})}
const row=(o,...ctl)=>h('div.sp-row',{class:o.class||'',role:'group'},h('span.sp-row-label',o.icon&&icon(o.icon),h('span',o.label||'',o.sub&&h('small',o.sub))),h('span.sp-row-ctl',ctl));
const norm=a=>a.map(x=>typeof x==='object'?x:{value:x,label:String(x)});
/** ‹ value › row. stepper({label,icon,options:['a',{value,label,color,icon}],value,wrap:true,onChange(v)}). r.value, r.set(v) (silent), r.setOptions(list). */
export function stepper(o){let ops=norm(o.options),i=Math.max(0,ops.findIndex(x=>x.value===o.value));const out=h('span.sp-step-val'),pips=h('span.sp-pips'),L=h('span.sp-step-btn',{onclick:e=>{e.stopPropagation();go(-1)}},icon('left')),R=h('span.sp-step-btn',{onclick:e=>{e.stopPropagation();go(1)}},icon('right'));
 const mid=h('span.sp-step-mid',out,pips),r=row(o,L,mid,R);r.classList.add('sp-stepper');const room=()=>mid.dataset.w=ops.reduce((a,x)=>{const t=(x.icon||x.color!=null?'MM':'')+x.label;return t.length>a.length?t:a},'');const wrap=o.wrap!==false;
 const draw=d=>{const x=ops[i]||{label:'-'};out.replaceChildren(...[x.color!=null&&h('i.sp-dot',{style:{'--c':hex(x.color)}}),x.icon&&icon(x.icon),x.label].filter(Boolean));pips.replaceChildren(...(ops.length>1&&ops.length<=10?ops.map((_,n)=>h('i',{class:n===i?'on':''})):[]));L.classList.toggle('off',!wrap&&i===0);R.classList.toggle('off',!wrap&&i===ops.length-1);r.value=x.value;if(d)replay(out,d>0?'sp-nudge-r':'sp-nudge-l')};
 const go=(d,rep)=>{let n=i+d;n=wrap&&!rep?(n+ops.length)%ops.length:clamp(n,0,ops.length-1);if(n===i){if(!rep)bump(r);return}i=n;draw(d);press(d<0?L:R);sfx('tick');o.onChange?.(ops[i].value,ops[i])};
 r.set=v=>{const n=ops.findIndex(x=>x.value===v);if(n>=0){i=n;draw()}return r};r.setOptions=(l,v)=>{ops=norm(l);i=Math.max(0,ops.findIndex(x=>x.value===(v??r.value)));room();draw();return r};room();draw();return focusable(r,{click:()=>go(1),adjust:go,sfx:'none'})}   // held down it stops at the last value, a new press goes round
/** slider({label,min,max,step,value,format:v=>text,onChange(v)}). r.value, r.set(v) (silent). */
export function slider(o){const {min=0,max=1}=o,st=o.step||(max-min)/20,fmt=o.format||(v=>max<=1&&min>=0?Math.round(v*100)+'%':String(+v.toFixed(2)));const knob=h('i.sp-knob'),track=h('span.sp-track',h('span.sp-groove',h('i.sp-fill')),knob),val=h('span.sp-slide-val');
 const r=row(o,track,val);r.classList.add('sp-slider');let last=0;
 const put=v=>{v=clamp(Math.round((v-min)/st)*st+min,min,max);r.value=+v.toFixed(5);r.style.setProperty('--p',(v-min)/(max-min));val.textContent=fmt(r.value)};
 const user=v=>{const p=r.value;put(v);if(r.value===p)return;const t=performance.now();if(t-last>45){sfx('tick');last=t}o.onChange?.(r.value)};
 const at=e=>{const b=track.getBoundingClientRect(),k=knob.offsetWidth/2;user(min+(max-min)*clamp((e.clientX-b.left-k)/(b.width-2*k),0,1))};
 track.addEventListener('pointerdown',e=>{e.preventDefault();track.setPointerCapture(e.pointerId);r.classList.add('drag');r.focus({preventScroll:true});at(e)});track.addEventListener('pointermove',e=>{if(r.classList.contains('drag'))at(e)});for(const n of['pointerup','pointercancel','lostpointercapture'])track.addEventListener(n,()=>r.classList.remove('drag'));
 let run=0;const adjust=(d,rep)=>{run=rep?run+1:0;const p=r.value;user(p+d*st*(o.big||1)*(run<6?1:run<14?3:6));if(r.value===p&&!rep)bump(r)};            // single presses are exact, a held one gets going: 60 steps in 2.2 s
 r.set=v=>(put(v),r);put(o.value??min);return focusable(r,{adjust,sfx:'none'})}
/** toggle({label,value,onChange(bool)}). r.value, r.set(v) (silent). */
export function toggle(o){const r=row(o,h('span.sp-switch',h('i')));r.classList.add('sp-toggle');r.setAttribute('role','switch');r.set=v=>{r.value=!!v;r.classList.toggle('on',r.value);r.setAttribute('aria-checked',r.value);return r};const flip=(v,rep)=>{if(v===r.value){if(!rep)bump(r);return}r.set(v);sfx('toggle',{on:r.value});o.onChange?.(r.value)};r.set(o.value);return focusable(r,{click:()=>flip(!r.value),adjust:(d,rep)=>flip(d>0,rep),sfx:'none'})}
/** tabs({items:['A',{value,label,icon}],value,onChange(v)}): a row of tabs; Q/E and LB/RB switch while its focus scope is active. */
export function tabs(o){const it=norm(o.items),t=h('div.sp-tabs',{role:'tablist',class:it.length<4?'sp-few':it.length<6?'sp-many':''});const bs=it.map(x=>focusable(h('button.sp-tab',{type:'button',role:'tab'},x.icon&&icon(x.icon),h('span',x.label)),{click:()=>go(x.value),sfx:'none'}));
 const go=(v,quiet)=>{if(v===t.value)return;t.value=v;bs.forEach((b,i)=>{const on=it[i].value===v;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});if(!quiet){sfx('click');o.onChange?.(v)}};
 t._shift=d=>{const i=it.findIndex(x=>x.value===t.value);go(it[(i+d+it.length)%it.length].value);if(t.contains(document.activeElement))bs[it.findIndex(x=>x.value===t.value)].focus()};t.set=v=>(go(v,true),t);
 t.append(h('span.sp-tab-key',keycap({kb:'Q',pad:'LB'})),...bs,h('span.sp-tab-key',keycap({kb:'E',pad:'RB'})));go(o.value??it[0].value,true);return t}
/** Colour picker: swatches({items:[{value,color,label}],value,onChange(v)}) */
export function swatches(o){const w=h('div.sp-swatches',{role:'radiogroup'}),bs=o.items.map(x=>focusable(h('button.sp-swatch',{type:'button','aria-label':x.label||'',style:{'--c':hex(x.color??x.value)}},h('i',icon('check'))),{click:()=>{w.set(x.value);o.onChange?.(x.value,x)}}));w.set=v=>{w.value=v;bs.forEach((b,i)=>b.classList.toggle('on',o.items[i].value===v));return w};w.append(...bs);return w.set(o.value)}
/** panel({title,icon,sub,class,dark:true,screws:true},...children): a moulded tray. p.body is where children live. */
export function panel(o={},...kids){const body=h('div.sp-panel-body',kids),p=h('section.sp-panel'+(o.dark?'.sp-panel--dark':''),{class:(o.class||'')+(o.title?' has-title':'')},o.title&&h('header.sp-plate',o.icon&&icon(o.icon),h('span',o.title)),o.sub&&h('p.sp-sub',o.sub),body);if(o.screws!==false)p.prepend(...[0,1,2,3].map(n=>h('i.sp-screw.s'+n)));p.body=body;return p}
/** Progress bar: b=bar({color}); b.set(0..1) */
export function bar(o={}){const f=h('i'),b=h('div.sp-bar',{style:{'--c':hex(o.color||'#ffb52e')}},f);b.set=v=>{f.style.transform=`scaleX(${clamp(v,0,1)})`;return b};return b.set(o.value||0)}

// ---------------------------------------------------------------- cards
export const RARITY_UI={common:{name:'Common',color:'#3fa766',dark:'#22653d'},rare:{name:'Rare',color:'#3b85de',dark:'#1f4f8f'},epic:{name:'Epic',color:'#8a51cf',dark:'#532b85'}};
export const TIER_UI=[{name:'Basic',color:'#a9b0b8',dark:'#666e78'},{name:'Rare',color:'#3b85de',dark:'#1f4f8f'},{name:'Epic',color:'#8a51cf',dark:'#532b85'},{name:'Ultimate',color:'#f39a1f',dark:'#a35c08'},{name:'Magical',color:'#e2478f',dark:'#8f2057'}];
/** A physical card. cardFrame({name,desc,rarity | tier:0..4,art:canvas|img|url,icon,count,key,mini}). Its size follows font-size (15em wide, 21em tall; mini 9 x 10.6em). Not focusable by itself: wrap with focusable(card,{click}). card.art is the picture box, card.setArt(x). */
export function cardFrame(o){const q=o.tier!=null?TIER_UI[o.tier]:RARITY_UI[o.rarity]||RARITY_UI.common,n=o.tier!=null?o.tier+1:{common:1,rare:2,epic:3}[o.rarity]||1;const art=h('div.sp-card-art');
 const c=h('div.sp-card',{class:(o.mini?'sp-card--mini ':'')+(n>=3?'sp-card--foil':''),style:{'--rc':q.color,'--rd':q.dark}},h('div.sp-card-in',art,h('div.sp-card-name',{class:o.name?.length>13?'long':''},h('span',o.name||'')),!o.mini&&h('div.sp-card-desc',o.desc||''),!o.mini&&h('div.sp-card-foot',h('span.sp-gems',Array.from({length:n},()=>h('i'))),h('span',q.name))),h('i.sp-card-shine'),o.count>1&&h('b.sp-card-count','x'+o.count),o.key&&h('span.sp-card-key',keycap(o.key)));
 c.art=art;c.setArt=a=>{art.replaceChildren(typeof a==='string'?h('img',{src:a,alt:'',draggable:false}):a||icon(o.icon||'star',{color:'#fff1d6'}));return c};return c.setArt(o.art)}

// ---------------------------------------------------------------- motion
/** Restart a CSS animation class. */
export function replay(el,cls){el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);return el}
/** Nothing further that way: a small shake and a soft tap, so no press is ever met with silence. */
export const bump=el=>{replay(el,'sp-no');sfx('hover')};
const press=el=>{el.classList.add('is-press');setTimeout(()=>el.classList.remove('is-press'),110)};
/** Show with a springy entrance / hide with a quick exit. Give containers class sp-stagger to deal their children in one by one. hide() resolves when gone. */
export function show(el){el._gone=0;el.hidden=false;el.classList.remove('sp-out');replay(el,'sp-in');return el}
export function hide(el){if(el.hidden)return Promise.resolve();const n=el._gone=(el._gone||0)+1;el.classList.remove('sp-in');el.classList.add('sp-out');return new Promise(r=>setTimeout(()=>{if(el._gone===n){el.hidden=true;el.classList.remove('sp-out')}r()},170))}
let tray;
/** toast('Saved') or toast({text,sub,icon,color,time}) : a small plate that drops in at the top. */
export function toast(o){if(typeof o==='string')o={text:o};const root=document.getElementById('ui')||document.body;if(!tray?.isConnected)root.append(tray=h('div.sp-toasts'));const t=h('div.sp-toast',{style:{'--c':hex(o.color||'#ffb52e')}},o.icon&&h('span.sp-toast-ico',icon(o.icon)),h('span',h('b',o.text),o.sub&&h('small',o.sub)));tray.append(t);while(tray.children.length>3)tray.firstChild.remove();setTimeout(()=>{t.classList.add('sp-out');setTimeout(()=>t.remove(),200)},(o.time||2.4)*1000);return t}

// ---------------------------------------------------------------- focus: arrows / WASD / stick move, Enter / Space / A select, Esc / B back, Q E / LB RB tabs
const S=[];let dev='kb',ready=0;const root=document.documentElement;root.dataset.device='kb';root.dataset.nav='mouse';
/** 'kb' or 'pad': what the player touched last (key caps follow it). */
export const device=()=>dev;
export function setDevice(d,nav){if(d&&d!==dev){dev=d;root.dataset.device=d;bus.emit('device',{device:d})}if(nav)root.dataset.nav=nav}
const seen=e=>e.isConnected&&e.getClientRects().length>0;
const top=()=>{for(let i=S.length-1;i>=0;i--)if(seen(S[i].el))return S[i];return null};
/** Does this scope have the controls, with nothing opened over it? Reads no layout, so it may run every frame. */
export const onTop=s=>!!s&&S[S.length-1]===s;
const items=s=>[...s.el.querySelectorAll('[data-f]')].filter(e=>seen(e)&&e.getAttribute('aria-disabled')!=='true'&&!e.closest('[inert]'));
const cur=s=>{const a=document.activeElement;return a?.dataset?.f!==undefined&&s.el.contains(a)&&seen(a)?a:null};
/** focusScope(el,{back(),first:element,tabs:tabsEl,key(e)->true if handled,only:()=>seat}) puts keys and gamepad in charge of el until s.release(). Scopes stack; hidden ones are skipped.
 *  only: keys and clicks that carry another person's seat (e.seat, from input.js and cursor.js) are refused; an element with el._seat belongs to that person alone. */
export function focusScope(el,o={}){boot();textSize();const s={el,...o,release(){const i=S.indexOf(s);if(i>=0)S.splice(i,1);if(el.contains(document.activeElement))document.activeElement.blur();const t=top();if(t?.last&&seen(t.last))t.last.focus({preventScroll:true})},focus(e){(e||s.last||o.first||items(s)[0])?.focus({preventScroll:true})}};
 const t=top();if(t)t.last=cur(t)||t.last;S.push(s);s.focus(o.first);return s}
let stepT=0;
function move(s,dx,dy,rep){const a=cur(s),L=items(s);if(!L.length)return;if(!a){s.focus();return}
 if(dx&&a._adjust){a._adjust(dx,rep);return}
 const A=a.getBoundingClientRect(),ax=A.left+A.width/2,ay=A.top+A.height/2;let best=null,bs=1e9,far=null,fs=-1e9;
 for(const e of L){if(e===a)continue;const B=e.getBoundingClientRect(),x=B.left+B.width/2-ax,y=B.top+B.height/2-ay;const along=dx?x*dx:y*dy;const gap=dx?Math.max(0,Math.max(A.top,B.top)-Math.min(A.bottom,B.bottom)):Math.max(0,Math.max(A.left,B.left)-Math.min(A.right,B.right)),off=Math.abs(dx?y:x);
  const edge=dx?(dx>0?B.left-A.right:A.left-B.right):(dy>0?B.top-A.bottom:A.top-B.bottom);
  if(along>2&&edge>-Math.min(dx?A.width:A.height,dx?B.width:B.height)*.5){if(dx&&gap>0&&gap>B.height)continue;const v=Math.max(0,edge)+gap*3+off*.3;if(v<bs){bs=v;best=e}}
  else if(along<-2&&gap===0){const v=-along-off*.3;if(v>fs){fs=v;far=e}}}
 let n=best||(rep?null:far);if(!n){if(!rep)bump(a);return}                                                              // held down it rests on the last one, a new press goes round
 if(dy&&n?.classList.contains('sp-tab')&&!n.classList.contains('on'))n=n.parentNode.querySelector('.on[data-f]')||n;if(n){n.focus({preventScroll:true});const t=performance.now();n.scrollIntoView({block:'nearest',inline:'nearest',behavior:t-stepT<260?'instant':'smooth'});stepT=t}}   // a held stick must not outrun a gliding list
const act=s=>{const a=cur(s);if(!a){s.focus();return}press(a);a.click()};
const goBack=s=>{if(s.back){sfx('back');s.back()}};
const tab=(s,d)=>{const t=s.tabs||s.el.querySelector('.sp-tabs');if(t&&seen(t)){t._shift(d);return true}};
const DIR={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
const stranger=(s,e,f)=>{const own=f?._seat||s?.only?.();return!!(e.seat&&own&&e.seat!==own)};
function onKey(e){const s=top();if(!s||e.ctrlKey||e.metaKey||e.altKey)return;if(stranger(s,e)){e.preventDefault();e.stopPropagation();return}if(/^(INPUT|TEXTAREA)$/.test(e.target.tagName)&&e.code!=='Escape')return;setDevice(e.isTrusted?'kb':'pad');
 const eat=()=>{e.preventDefault();e.stopPropagation()};if(s.key?.(e)){eat();return}
 const d=DIR[e.code];if(d){eat();root.dataset.nav='keys';move(s,...d,e.repeat);return}
 if(e.code==='Enter'||e.code==='NumpadEnter'||e.code==='Space'){eat();root.dataset.nav='keys';if(!e.repeat)act(s)}
 else if(e.code==='Escape'){eat();if(!e.repeat)goBack(s)}
 else if(e.code==='KeyQ'||e.code==='KeyE'){if(!e.repeat&&tab(s,e.code==='KeyQ'?-1:1))eat()}
 else if(e.code==='Tab'){eat();root.dataset.nav='keys';const L=items(s),i=L.indexOf(cur(s));L[(i+(e.shiftKey?-1:1)+L.length)%L.length]?.focus()}}
// The gamepad arrives here as ordinary key presses: js/input.js turns stick, d-pad, A, B, LB, RB into arrows, Enter, Escape, Q, E while a menu is open (made-up events have isTrusted=false, that is how we know to show pad buttons)
function boot(){if(ready)return;ready=1;addEventListener('keydown',onKey,true);addEventListener('keyup',e=>{if(top()&&e.code==='Space'&&!/^(INPUT|TEXTAREA)$/.test(e.target.tagName))e.preventDefault()},true);
 addEventListener('pointermove',e=>{if(e.seat)setDevice('pad');else if(e.movementX||e.movementY)setDevice('kb','mouse')},true);
 addEventListener('pointerdown',e=>{if(e.seat)setDevice('pad');else setDevice('kb','mouse')},true)}   // e.seat: the ring of a gamepad (cursor.js), not a mouse
// hover and click sounds for everything focusable; disabled things shake their head
let hot=null;
addEventListener('pointerover',e=>{const f=e.target.closest?.('[data-f]');if(f===hot)return;hot=f;if(!f||e.pointerType==='touch'||f.getAttribute('aria-disabled')==='true')return;sfx('hover');if(!/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName))f.focus({preventScroll:true})});
addEventListener('click',e=>{const f=e.target.closest?.('[data-f]');if(!f)return;const s=top();if(f.getAttribute('aria-disabled')==='true'||s?.el.contains(f)&&stranger(s,e,f)){e.stopPropagation();e.preventDefault();replay(f,'sp-no');sfx('error');return}const n=f.dataset.sfx||'click';if(n!=='none')sfx(n)},true);
addEventListener('focusin',e=>{const s=top();if(!s||!s.el.contains(e.target))return;if(e.target.dataset?.f!==undefined){if(s.last&&s.last!==e.target&&root.dataset.nav==='keys')sfx('hover');s.last=e.target}});

/** Gallery for view.html?kind=ui&file=kit&state=controls|cards|icons */
export function preview(state){const R=document.getElementById('ui');
 if(state==='icons'){R.append(h('div.sp-screen',{style:{display:'grid',placeContent:'center'}},panel({title:'Icons',icon:'star'},h('div',{style:{display:'grid',gridTemplateColumns:'repeat(12,4.4rem)',gap:'.7rem .4rem',textAlign:'center',fontSize:'.8rem'}},ICONS.map(n=>h('div',h('div',{style:{fontSize:'2.1rem',lineHeight:1}},icon(n)),n)))),h('div',{style:{display:'flex',flexWrap:'wrap',gap:'.3rem',fontSize:'2rem',width:'60rem'}},ICONS.map(n=>icon(n,{color:true,outline:true})))));return}
 if(state==='cards'){R.append(h('div.sp-screen.sp-stagger',{style:{display:'flex',gap:'1.6rem',alignItems:'center',justifyContent:'center',flexWrap:'wrap'}},[{name:'Bigger mag',desc:'Twice the bullets, one reload.',rarity:'common',icon:'ammo',key:{kb:'1',pad:'A'}},{name:'Frost rounds',desc:'Every hit slows them down.',rarity:'rare',icon:'snow',key:{kb:'2'}},{name:'Chain lightning',desc:'Hits jump to two more toys nearby.',rarity:'epic',icon:'bolt',count:2,key:{kb:'3'}}].map(c=>focusable(cardFrame(c))),h('div',{style:{display:'grid',gridTemplateColumns:'repeat(3,auto)',gap:'1rem',fontSize:'.8rem'}},[0,1,2,3,4].map(t=>focusable(cardFrame({name:['Pew Pistol','Mortar','Vortex','Ray Gun','Star Staff'][t],tier:t,icon:'gun',mini:true}))))));focusScope(R);return}
 const p=panel({title:'Settings',icon:'gear'},tabs({items:[{value:'a',label:'Game',icon:'pad'},{value:'b',label:'Video',icon:'eye'},{value:'c',label:'Sound',icon:'sound'}]}),stepper({label:'Map',icon:'map',options:['Castle','Neon Yard','Frost Line']}),stepper({label:'Team',icon:'crown',options:[{value:1,label:'Red',color:0xef4b3f}]}),slider({label:'Field of view',icon:'eye',min:70,max:120,step:1,value:100}),slider({label:'Music',icon:'music',value:.6}),toggle({label:'Toggle sprint',icon:'speed',value:true}),toggle({label:'Invert look',value:false}));p.style.width='36rem';
 const col=h('div',{style:{display:'flex',flexDirection:'column',gap:'1rem',width:'26rem'}},button({label:'Play',icon:'play',kind:'primary',size:'lg',wide:true,sub:'Rounds on Castle'}),button({label:'Settings',icon:'gear',wide:true,key:{kb:'Tab',pad:'Y'}}),h('div',{style:{display:'flex',gap:'.8rem'}},button({label:'Leave',kind:'danger',icon:'home'}),button({label:'Ready',kind:'good',icon:'check'}),button({icon:'close',kind:'dark'})),h('div',{style:{display:'flex',gap:'.8rem'}},button({label:'Small',size:'sm'}),button({label:'Dark',size:'sm',kind:'dark'}),button({label:'Off',size:'sm',disabled:true}),button({label:'Ghost',size:'sm',kind:'ghost'})),swatches({items:[0xef4b3f,0x2f8bff,0x3fb950,0xffb52e,0x9b5de5,0xff7ab6].map(c=>({value:c,color:c})),value:0x2f8bff}),bar({value:.6}),h('div.sp-outline.sp-num',{style:{fontSize:'3.6rem'}},'24 / 30'),h('div.sp-title',{style:{fontSize:'2.6rem'}},'Match point'));
 R.append(h('div.sp-screen.sp-dim',{style:{display:'flex',gap:'3rem',alignItems:'center',justifyContent:'center'}},p,col),h('div',{style:{position:'absolute',left:'2rem',bottom:'1.2rem'}},hints([[{kb:'Enter',pad:'A'},'Select'],[{kb:'Esc',pad:'B'},'Back'],['mouse','Look']])));toast({text:'Saved',sub:'Sound is at 60%',icon:'check',time:60});show(p);const s=focusScope(R,{first:p.querySelector('.sp-stepper')});if(state==='pad')setDevice('pad');if(state)root.dataset.nav='keys';s.focus()}
