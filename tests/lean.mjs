import { build } from '../js/build.js';
import { leanFile } from '../js/lean.js';
import { writeFileSync } from 'fs';
const lib = build(); const r = leanFile(lib.entries, process.argv[2] ? { only: process.argv[2] } : {});
writeFileSync('ProofUniverse.lean', r.text + (process.argv[2] ? '' : lib.entries.filter(e=>e.kind==='theorem').map(e=>`#print axioms ProofUniverse.${e.name}`).join('\n')));
console.log(r.count, (r.text.length/1024).toFixed(0)+' KB');
