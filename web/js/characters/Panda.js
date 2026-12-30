// Bao the panda: a thin door to Person with the race panda. Without a look of his own he wears a fat puffer jacket in the team colour, a scarf and black trousers, with pink cheeks and a tuft that never lies flat.
import {door} from './Person.js';import {defaultOf} from './look.js';
const D=door('panda'),LOOK={...defaultOf('panda'),eyeColor:'brown',cheeks:'blush',hair:'tuft',top:'puffer',bottom:'joggers',bottomColor:'charcoal',extra:'scarf'};
export default {...D,build:({team,look}={})=>D.build({team,look:look?.race==='panda'?look:LOOK})};
