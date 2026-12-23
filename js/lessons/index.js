import number from './1-number.js';
import balance from './2-balance.js';
import shape from './3-shape.js';
import growth from './4-growth.js';
import change from './5-change.js';
import chance from './6-chance.js';
import space from './7-space.js';
import edge from './8-edge.js';
// A longer read on the same idea, on The Ask (theask.club), where it has one.
const ask = { ten: 'counting-and-cardinality', times: 'arithmetic-operations-as-transformations', pieces: 'fractions-as-numbers-ratios-and-operators', below: 'negative-numbers-as-direction-and-debt', balance: 'equality-as-a-balance-relation', machines: 'functions-as-machines-and-relationships', squares: 'variables-and-unknowns', patterns: 'patterns-sequences-and-rules', angles: 'points-lines-angles-and-planes', area: 'length-area-and-volume', pythagoras: 'the-pythagorean-relationship', circle: 'circles-radius-and-pi', waves: 'sine-cosine-and-tangent-as-geometric-ratios', slope: 'rate-of-change', curves: 'optimization-and-trade-offs', doubling: 'compounding', zoom: 'the-derivative-as-local-sensitivity', fill: 'the-fundamental-link-between-change-and-accumulation', copycat: 'taylor-approximation', flow: 'differential-equations-as-rules-of-evolution', paths: 'probabilistic-thinking', bell: 'the-normal-distribution', evidence: 'bayesian-updating', arrows: 'vectors-as-directed-quantities', grids: 'matrices-as-transformations', symmetry: 'symmetry-and-invariance', bridges: 'invariants-and-conserved-structure', chaos: 'second-order-dynamics', fourth: 'basis-and-dimension', truth: 'paradoxes-as-diagnostic-tools' };
export const chapters = [number, balance, shape, growth, change, chance, space, edge];
export const lessons = chapters.flatMap((c, i) => c.lessons.map(l => ({ ...l, ch: i, chapter: c.name, ask: ask[l.id] })));
