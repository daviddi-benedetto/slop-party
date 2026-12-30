// Quackers the duck: a thin door to Person with the race duck: the lifeguard of the bathtub, striped shirt, shorts and a whistle. Everything that asks for the character 'Duck' keeps working.
import {door} from './Person.js';import {defaultOf} from './look.js';
const D=door('duck'),own=Object.freeze({...defaultOf('duck'),cheeks:'blush',extra:'whistle'});
export default {...D,build:({team,look}={})=>D.build({team,look:look?.race==='duck'?look:own})};
