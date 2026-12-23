import { build } from '../js/build.js';
import { chapters } from '../js/journey/index.js';
import { road,nextMove } from '../js/hints.js';
import { counterexample } from '../js/model.js';
import { start } from '../js/script.js';
import { play } from '../js/engine.js';
let t=Date.now(); const lib=build(); console.log('build',Date.now()-t,'ms'); let n=0,vis=0;
for(const c of chapters)for(const lv of c.levels){ if(!lv.aux)vis++; const r=road(lib,lv); let pos=start(lib,lv),k=0; while(!pos.done&&k++<80){ for(const g of pos.goals){const cx=counterexample(g); if(cx) console.log('FALSE ALARM',lv.id,JSON.stringify(cx));} const m=nextMove(r,pos); if(!m){console.log('lost',lv.id,k);break;} pos=play(pos,m);} if(pos.done)n++; else console.log('no',lv.id);}
console.log(n,'levels solved by hints; visible',vis, Date.now()-t);
