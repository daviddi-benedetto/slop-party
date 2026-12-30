// The mark of Slop Party: the slime with the party hat, drawn three times, because a small picture needs fewer and thicker things, not the same things smaller.
// MARK_SVG (from 40 px, also the favicon), MARK_M (about 28 to 39 px), MARK_S (up to 27 px, drawn on a grid of 16 pixels). mark({w}) picks the right one. Same colours as the logo.
const K='#16224a',G='#7edb4b',D='#46ab38',C='#ff5a52',W='#fff3dc',A='#ffc93f',svg=(n,b)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}">${b}</svg>`;
const eye=(x,y,r,s,p,dx,dy)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#fffaf0" stroke="${K}" stroke-width="${s}"/><circle cx="${x+dx}" cy="${y+dy}" r="${p}" fill="${K}"/><circle cx="${+(x+dx+p*.36).toFixed(2)}" cy="${+(y+dy-p*.4).toFixed(2)}" r="${+(p*.34).toFixed(2)}" fill="#fff"/>`;
export const MARK_SVG=svg(64,`<path d="M33 17C48 17 57 28 57.5 42C57.7 48 62 50 62 55C62 61 55 62 51.5 59C49 63 42 63.2 39 59.5C36 63 29.5 63.2 26.5 59.5C23.5 63 17 63 14 59C10 62 2 61 2 55C2 50 6.3 48 6.5 42C7 28 18 17 33 17Z" fill="${G}" stroke="${K}" stroke-width="3.4" stroke-linejoin="round"/>
<path d="M55.7 43C56 49 60.3 51 60.3 55C60.3 59.6 54.6 60 51.2 56.6C48 61.4 42.4 61.2 39 57C36 61.3 29.8 61.3 26.5 57C23.5 61.2 17.5 61 14.2 56.5C10 60.2 3.7 59.4 3.7 55C3.7 53.6 4.2 52.6 5 51.6C9 56 14 53 17 52.4C24 57 40 57 47 51C52 51.5 55 48 55.7 43Z" fill="${D}"/>
<path d="M38.5 20.2C41.8 20.5 44.6 21.5 47 23" fill="none" stroke="#dcffa6" stroke-width="2" stroke-linecap="round"/>
<path d="M22.5 48.5Q34 51.5 45 47.5Q43 57.8 33.5 57.6Q24.5 57 22.5 48.5Z" fill="${K}"/><path d="M28.4 55Q33.5 50.8 39.5 54.7Q36.5 57.6 33.5 57.5Q30.6 57.2 28.4 55Z" fill="${C}"/><path d="M27.2 49.4L32.2 49.9L31.9 53Q29.5 54 27.5 52.8Z" fill="${W}"/>
${eye(22.5,36.6,9.4,2.8,4.9,1.5,.9)}${eye(42,35.4,11.2,2.8,5.8,1.4,.9)}
<path d="M10 25L17 5.5L34 17.5Q23.5 27 10 25Z" fill="${C}" stroke="${K}" stroke-width="3.2" stroke-linejoin="round"/><path d="M15.3 11.5L23.3 10.7L27.6 13.7L13.5 16.8ZM12.3 20.2L31.2 16.2L32.3 17.5Q25 22.5 11.5 23Z" fill="${W}"/><circle cx="16.8" cy="5.4" r="4.3" fill="${A}" stroke="${K}" stroke-width="2.1"/>`);
export const MARK_M=svg(32,`<path d="M16.5 9C24 9 28.5 14 28.8 21C28.9 24 31 25 31 27.6C31 30.6 27.6 31 25.7 29.5C24.3 31.3 20.9 31.3 19.4 29.6C17.9 31.3 14.5 31.3 13 29.6C11.5 31.2 8.3 31.2 6.8 29.5C4.7 31 1 30.6 1 27.6C1 25 3.1 24 3.2 21C3.5 14 9 9 16.5 9Z" fill="${G}" stroke="#1d5a33" stroke-width="1.7" stroke-linejoin="round"/>
<path d="M11.5 24.8Q16.5 26.3 22 24.4Q20.8 29 16.6 28.9Q12.5 28.6 11.5 24.8Z" fill="${K}"/><path d="M14 25.3L16.7 25.5L16.5 27.3L14.2 27.1Z" fill="${W}"/>
${eye(10.8,18.2,5,1.5,2.6,.7,.4)}${eye(21,17.5,5.9,1.5,3.1,.6,.4)}
<path d="M4.6 12.9L8.2 2.4L17 8.9Q11.6 13.9 4.6 12.9Z" fill="${C}" stroke="${K}" stroke-width="1.5" stroke-linejoin="round"/><path d="M6.7 8L12.2 6.2L14.6 8L5.9 10.6Z" fill="${W}"/><circle cx="8.2" cy="2.8" r="2.1" fill="${A}" stroke="${K}" stroke-width=".9"/>`);
export const MARK_S=svg(16,`<path d="M8.2 4.9C12.2 4.9 14.5 7.6 14.6 11C14.7 12.6 15.6 13 15.6 14.2C15.6 15.7 14 15.8 13 15.1C12 15.9 10.5 15.9 9.7 15.2C8.7 15.9 7.2 15.9 6.3 15.2C5.3 15.9 3.9 15.9 3 15.1C2 15.8 .4 15.7 .4 14.2C.4 13 1.3 12.6 1.4 11C1.5 7.6 4.2 4.9 8.2 4.9Z" fill="${G}" stroke="#2b8038" stroke-width=".8"/>
<circle cx="5.3" cy="9.7" r="2.9" fill="${K}"/><circle cx="10.9" cy="9.4" r="3.4" fill="${K}"/><circle cx="5.3" cy="9.7" r="2.35" fill="#fff"/><circle cx="10.9" cy="9.4" r="2.85" fill="#fff"/><circle cx="5.8" cy="10" r="1.25" fill="${K}"/><circle cx="11.3" cy="9.8" r="1.5" fill="${K}"/>
<path d="M2.3 6.7L4.3 .5L9.2 4.7Q6.2 7.2 2.3 6.7Z" fill="${C}"/><path d="M3.3 3.7L6 2.1L7.5 3.4L2.7 5.5Z" fill="${W}"/>`);
/** The slime as an element, w pixels wide. mark({w:28}) */
export function mark({w=64,title='Slop Party'}={}){const e=document.createElement('span');e.className='sp-mark';e.setAttribute('role','img');e.setAttribute('aria-label',title);e.style.cssText=`display:inline-block;width:${w}px;height:${w}px;line-height:0;flex:none`;e.innerHTML=w<28?MARK_S:w<40?MARK_M:MARK_SVG;return e}
/** The same as a link for <link rel="icon">: MARK_URL */
export const MARK_URL='data:image/svg+xml,'+encodeURIComponent(MARK_SVG);

<path d="M8 53C-.5 55-1.5 44.5 5 42.5" fill="none" stroke="#2e333d" stroke-width="7" stroke-linecap="round"/><path d="M8 53C-.5 55-1.5 44.5 5 42.5" fill="none" stroke="#ff9c88" stroke-width="3.4" stroke-linecap="round"/>
<circle cx="37" cy="22.5" r="7.5" fill="#c23f30" stroke="#2e333d" stroke-width="3.6"/>
<path d="M47.5 48C46.5 56 38 60.2 26 60.2C12 60.2 3.8 54 3.8 43.5C3.8 31 13.5 23.5 25.5 23.5C36 23.5 41 34 47.5 40C50.5 43 50.5 46.5 47.5 48Z" fill="#ef5b4c" stroke="#2e333d" stroke-width="3.6" stroke-linejoin="round"/>
<path d="M45.9 49C43.5 55.6 36.5 58.4 26 58.4C13.5 58.4 5.7 53.3 5.6 44.5C13 55 33 55 45.9 49Z" fill="#c23f30"/><path d="M8 40.5C8.5 37.3 9.7 34.8 11.5 32.8" fill="none" stroke="#ffb3a2" stroke-width="2.8" stroke-linecap="round"/>
<circle cx="20" cy="20.5" r="11.5" fill="#ef5b4c" stroke="#2e333d" stroke-width="3.6"/><circle cx="20.4" cy="21" r="6.2" fill="#ffc9b4"/>
<ellipse cx="35.3" cy="38" rx="3.7" ry="4.4" fill="#2e333d"/><circle cx="36.5" cy="36.2" r="1.45" fill="#fff"/><circle cx="49" cy="43" r="4.4" fill="#ffc9b4" stroke="#2e333d" stroke-width="2.8"/>
<circle cx="19.5" cy="45" r="8.4" fill="#ffb52e" stroke="#2e333d" stroke-width="3"/><path d="M14 47.4A5.8 5.8 0 0 0 25 47.4" fill="none" stroke="#c27a0e" stroke-width="2.4"/><circle cx="19.5" cy="44.6" r="3.2" fill="#2e333d"/>
<path d="M48.5 32Q51.7 33 53 36.2M50.5 23.5Q57.7 26 60 33.5M52.5 14.8Q64 18.5 67 30.5" fill="none" stroke="#2e333d" stroke-width="7.0" stroke-linecap="round"/><path d="M48.5 32Q51.7 33 53 36.2M50.5 23.5Q57.7 26 60 33.5M52.5 14.8Q64 18.5 67 30.5" fill="none" stroke="#ffb52e" stroke-width="3.4" stroke-linecap="round"/>`;
<path d="M47.5 48C46.5 56 38 60.2 26 60.2C12 60.2 3.8 54 3.8 43.5C3.8 31 13.5 23.5 25.5 23.5C36 23.5 41 34 47.5 40C50.5 43 50.5 46.5 47.5 48Z" fill="#ef5b4c" stroke="#2e333d" stroke-width="4.8" stroke-linejoin="round"/><circle cx="20" cy="20.5" r="12" fill="#ef5b4c" stroke="#2e333d" stroke-width="4.8"/><circle cx="20" cy="21" r="5.6" fill="#ffc9b4"/><circle cx="36" cy="40" r="4.7" fill="#2e333d"/><circle cx="18.5" cy="46" r="7.6" fill="#ffb52e"/><circle cx="18.5" cy="46" r="2.8" fill="#2e333d"/>
<path d="M49 29.5Q54.5 31 56 36.5M51 17.5Q64 20.5 67 33.5" fill="none" stroke="#2e333d" stroke-width="9.8" stroke-linecap="round"/><path d="M49 29.5Q54.5 31 56 36.5M51 17.5Q64 20.5 67 33.5" fill="none" stroke="#ffb52e" stroke-width="5.4" stroke-linecap="round"/>`;
/** The mouse as SVG text, w = about how big it will be shown (picks the drawing). */
/** The badge: the mouse on a piece of sky, for a favicon or an app icon. */
