// The modes you can pick in the menu. A mode with a `file` runs its own rules: match.js seats the people, then hands over to that module
// (export start(o,ctx), step(dt), ko(e), clear(), and optionally over(), table()).
export const MODES=[
 {id:'practice',name:'Playground',icon:'target',line:'Every weapon, every card. Nobody gets hurt.',target:[0,5,10,15,20,30,50],targetDefault:0,bots:[0,7],botsDefault:5},
 {id:'rounds',name:'Rounds',icon:'crown',line:'Get knocked out, pick a card, come back worse.',target:[0,5,10,15,20,30,50],targetDefault:10,bots:[1,7],botsDefault:5},
 {id:'zombies',name:'Zombies',icon:'skull',line:'They keep coming. Hold out together.',target:null,targetDefault:0,bots:[0,3],botsDefault:0,file:'./zombies/index.js'}];
export const modeOf=id=>MODES.find(m=>m.id===id)||MODES[1];
/** The words for a kills-to-win number: 0 is endless. */
export const targetWord=n=>n>0?String(n):'∞';
