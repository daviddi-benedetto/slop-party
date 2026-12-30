// Clover the bunny: a thin door to Person with the race bunny: overalls, big front teeth, rosy cheeks and a flower by the ear. Everything that asks for the character 'Bunny' keeps working.
import {door} from './Person.js';import {defaultOf} from './look.js';
const D=door('bunny'),own=Object.freeze({...defaultOf('bunny'),cheeks:'blush',hat:'flower',hatColor:'mustard'});
export default {...D,build:({team,look}={})=>D.build({team,look:look?.race==='bunny'?look:own})};
