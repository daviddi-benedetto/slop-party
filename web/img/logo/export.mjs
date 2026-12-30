// Writes the ready-to-paste files from js/ui/logo.js: node img/logo/export.mjs ; then python3 -I img/logo/raster.py img/logo/logo.svg img/logo/logo-1200.png 1200
import fs from'fs';import{LOGO_SVG,LOGO_CSS,LOGO_HTML,mono}from'../../js/ui/logo.js';
const w=(f,s)=>{fs.writeFileSync(new URL(f,import.meta.url),s);console.log(f,s.length)};
w('logo.svg',LOGO_SVG);w('logo-white.svg',mono('#ffffff'));w('boot.html',`<style id="sl-css">${LOGO_CSS}</style>\n${LOGO_HTML}\n`);
