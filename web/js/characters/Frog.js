// Lily the frog: a thin door to Person with the race frog. Without a look of her own she is dressed for rain: puffy jacket in the team colour, yellow wellies, and a water lily beside one eye.
import {door} from './Person.js';import {defaultOf} from './look.js';
const D=door('frog'),LOOK={...defaultOf('frog'),cheeks:'blush',hat:'flower',hatColor:'pink',top:'puffer',bottom:'shorts',bottomColor:'mustard',shoes:'wellies',shoeColor:'mustard'};
export default {...D,build:({team,look}={})=>D.build({team,look:look?.race==='frog'?look:LOOK})};
