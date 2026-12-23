// build.js — plays every written solution through the engine and collects the theorems.
import { foundations } from './library.js';
import { chapters } from './journey/index.js';
import { start, runScript } from './script.js';

export function build({ onLevel, stopAt } = {}) {
  const lib = foundations();
  for (const ch of chapters) for (const lv of ch.levels) {
    if (lv.id === stopAt) return lib;
    let pos = start(lib, lv);
    pos = runScript(pos, lv.script);
    if (!pos.done) throw Object.assign(new Error('unfinished'), { pos, lv });
    const out = lib.add({ kind: 'theorem', name: lv.id, prop: pos.prop, proof: pos.proof });
    onLevel?.(lv, pos, out, ch);
  }
  return lib;
}
