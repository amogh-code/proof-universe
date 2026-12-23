// Chapters 1–4: moves, adding, times, patterns.
// name = title, say = one line before, after = one line once it is proved, pic = the picture.
export const start = {
  id: 'start', name: 'First moves', when: 'No maths needed',
  levels: [
    { id: 'keep', name: 'Drag it home', say: 'Solid means you have it. Hollow means you want it.', after: 'That is a proof. A short one, but a real one.',
      pic: { k: 'hand' }, vars: 'P : Prop', given: ['P'], prove: 'P', script: 'use $1' },
    { id: 'step', name: 'One leads to another', say: 'Red leads to blue. Give red to the arrow.', after: 'Every proof ever written is made of steps like this.',
      pic: { k: 'feed' }, vars: 'P Q : Prop', given: ['P', 'P → Q'], prove: 'Q', script: `
        feed $1 to $2
        use $` },
    { id: 'chain', name: 'Dominoes', say: 'To show an arrow, assume its start. Tap the goal to open it.', after: 'Two arrows make a longer arrow.',
      pic: { k: 'chain' }, vars: 'P Q R : Prop', given: ['P → Q', 'Q → R'], prove: 'P → R', script: `
        open
        feed $3 to $1
        feed $ to $2
        use $` },
    { id: 'swap', name: 'Take it apart', say: '∧ means “and”. Tap a fact to open it.', after: 'Two halves in, two halves out.',
      pic: { k: 'halves' }, vars: 'P Q : Prop', given: ['P ∧ Q'], prove: 'Q ∧ P', script: `
        open $1
        open
        use $2
        use $1` },
    { id: 'either', name: 'A fork in the road', say: '∨ means “or”. You don’t know which, so handle both.', after: 'Both roads led to the same place.',
      pic: { k: 'fork' }, vars: 'P Q : Prop', given: ['P ∨ Q'], prove: 'Q ∨ P', script: `
        open $1
        use $1
        use $1` },
  ],
};

export const adding = {
  id: 'adding', name: 'Adding', when: 'Usually met at age 5',
  levels: [
    { id: 'two_two', name: 'Two and two', say: 'n⁺ is the number after n. Two rules are all there is to adding.', after: 'You didn’t remember it. You proved it.',
      pic: { k: 'bars', a: 2, b: 2, fixed: true }, prove: '2 + 2 = 4', tools: ['+_S', '+_0'], script: `
        rw +_S
        rw +_S
        rw +_0` },
    { id: 'zero_add', name: 'Nothing in front', say: 'True for 0. If true for n, true for the next. So: true for all.', after: 'One tap, and infinitely many cases fell over.',
      pic: { k: 'dominoes' }, vars: 'n : Nat', prove: '0 + n = n', tools: ['+_S', '+_0', 'induction'], script: `
        induct n
        rw +_0
        rw +_S
        rw $1` },
    { id: 'succ_add', name: 'One more in front', say: 'Does it matter which pile gets the extra block?', after: 'It doesn’t. Keep this one, you’ll need it next.',
      pic: { k: 'bars', a: 3, b: 4, extra: true }, vars: 'a b : Nat', prove: 'a⁺ + b = (a + b)⁺', tools: ['+_S', '+_0', 'induction'], script: `
        induct b
        rw +_0 at a⁺ + 0
        rw +_0
        rw +_S at a⁺ + b⁺
        rw $1
        rw +_S` },
    { id: 'add_comm', name: 'Turn it around', say: 'Same blocks, seen from the other end.', after: 'You knew this at five. Now you know why.',
      pic: { k: 'bars', a: 3, b: 5, flip: true }, vars: 'a b : Nat', prove: 'a + b = b + a', tools: ['+_S', '+_0', 'zero_add', 'succ_add', 'induction'], script: `
        induct b
        rw +_0
        rw zero_add
        rw +_S
        rw succ_add
        rw $1` },
    { id: 'add_assoc', name: 'Which first?', say: 'Three piles. Push together any two first.', after: 'So brackets don’t matter when you add.',
      pic: { k: 'bars3', a: 2, b: 3, c: 4 }, vars: 'a b c : Nat', prove: '(a + b) + c = a + (b + c)', parens: true, tools: ['+_S', '+_0', 'induction'], script: `
        induct c
        rw +_0
        rw +_0
        rw +_S at a + b + c⁺
        rw $1
        rw +_S at b + c⁺
        rw +_S` },
    { id: 'succ_is_add_one', name: 'Goodbye, little plus', say: 'The number after n is just n + 1.', after: 'From here on we write n + 1.',
      pic: { k: 'line' }, vars: 'n : Nat', prove: 'n⁺ = n + 1', tools: ['+_S', '+_0'], script: `
        rw +_S
        rw +_0` },
    { id: 'add_swap', name: 'Shuffle', say: 'No induction needed. Use what you have proved.', after: 'Any order you like, from now on.',
      pic: { k: 'bars3', a: 2, b: 3, c: 4 }, vars: 'a b c : Nat', prove: '(a + b) + c = (a + c) + b', parens: true, tools: ['add_assoc', 'add_comm'], script: `
        rw add_assoc at a + b + c
        rw add_comm at b + c
        rw <- add_assoc at a + (c + b)` },
    { id: 'add_cancel', name: 'Take the same from both', say: 'Equal piles, equal bits removed.', after: 'This is what “do the same to both sides” rests on.',
      pic: { k: 'scales' }, vars: 'a b c : Nat', prove: 'a + c = b + c → a = b', tools: ['+_S', '+_0', 'succ_inj', 'induction'], script: `
        induct c
        open
        rw +_0 in $1
        rw +_0 in $1
        use $1
        open
        rw +_S in $2
        rw +_S in $2
        feed $2 to succ_inj
        feed $ to $1
        use $` },
    // small print: the same ideas in the form later chapters use
    { id: 'induction_next', aux: true, vars: 'P : Nat → Prop', given: ['P 0', '∀ n : Nat, P n → P (n + 1)'], prove: '∀ n : Nat, P n', script: `
        open
        induct n
        use $1
        rw succ_is_add_one
        use $2` },
    { id: 'next_ne_zero', aux: true, vars: 'n : Nat', prove: 'n + 1 ≠ 0', script: `
        rw <- succ_is_add_one at n + 1
        use succ_ne_zero` },
    { id: 'next_inj', aux: true, vars: 'a b : Nat', prove: 'a + 1 = b + 1 → a = b', script: 'use add_cancel' },
  ],
};

export const times = {
  id: 'times', name: 'Times', when: 'Usually met at age 7',
  levels: [
    { id: 'zero_mul', name: 'No rows', say: 'a × b is a rectangle: a tall, b wide.', after: 'A rectangle with no height has nothing in it.',
      pic: { k: 'area', a: 0, b: 5 }, vars: 'n : Nat', prove: '0 × n = 0', tools: ['*_S', '*_0', '+_0', 'induction'], script: `
        induct n
        rw *_0
        rw *_S
        rw $1
        rw +_0` },
    { id: 'succ_mul', name: 'One more row', say: 'Add a row. How many blocks did you add?', after: 'Exactly one row’s worth.',
      pic: { k: 'area', a: 3, b: 5, row: true }, vars: 'a b : Nat', prove: 'a⁺ × b = a × b + b', tools: ['*_S', '*_0', '+_S', '+_0', 'add_swap', 'induction'], script: `
        induct b
        rw *_0
        rw *_0
        rw +_0
        rw *_S
        rw $1
        rw *_S
        rw +_S
        rw +_S
        rw add_swap` },
    { id: 'mul_comm', name: 'Tip it over', say: 'Turn the rectangle on its side.', after: '3 × 7 or 7 × 3: one rectangle, two views.',
      pic: { k: 'area', a: 3, b: 5, turn: true }, vars: 'a b : Nat', prove: 'a × b = b × a', tools: ['*_S', '*_0', 'zero_mul', 'succ_mul', 'induction'], script: `
        induct b
        rw *_0
        rw zero_mul
        rw *_S
        rw succ_mul
        rw $1` },
    { id: 'mul_one', name: 'One column', say: '1 is the number after 0.', after: 'Times one changes nothing.',
      pic: { k: 'area', a: 5, b: 1 }, vars: 'n : Nat', prove: 'n × 1 = n', tools: ['*_S', '*_0', 'zero_add'], script: `
        rw *_S
        rw *_0
        rw zero_add` },
    { id: 'one_mul', aux: true, vars: 'n : Nat', prove: '1 × n = n', script: `
        rw mul_comm
        rw mul_one` },
    { id: 'mul_add', name: 'Cut the rectangle', say: 'One straight cut. Two smaller rectangles.', after: 'All of algebra leans on this cut.',
      pic: { k: 'area', a: 3, b: 4, c: 3, cut: true }, vars: 'a b c : Nat', prove: 'a × (b + c) = a × b + a × c', tools: ['*_S', '*_0', '+_S', '+_0', 'add_assoc', 'induction'], script: `
        induct c
        rw +_0
        rw *_0
        rw +_0
        rw +_S
        rw *_S
        rw $1
        rw *_S
        rw add_assoc` },
    { id: 'add_mul', aux: true, vars: 'a b c : Nat', prove: '(a + b) × c = a × c + b × c', script: `
        rw mul_comm
        rw mul_add
        rw mul_comm at c × a
        rw mul_comm at c × b` },
    { id: 'mul_assoc', name: 'A box of blocks', say: 'Count the box by layers, or by columns.', after: 'Algebra is yours: it uses these rules for you.',
      pic: { k: 'box', a: 2, b: 3, c: 4 }, vars: 'a b c : Nat', prove: '(a × b) × c = a × (b × c)', parens: true, tools: ['*_S', '*_0', 'mul_add', 'induction'], unlocks: 'algebra', script: `
        induct c
        rw *_0
        rw *_0
        rw *_0
        rw *_S
        rw $1
        rw *_S
        rw mul_add` },
    { id: 'square_sum', name: 'The square of a sum', say: 'Four pieces. Can you see them?', after: 'School algebra, straight from a picture.',
      pic: { k: 'square', a: 4, b: 2 }, vars: 'a b : Nat', prove: '(a + b)² = a² + 2 × (a × b) + b²', tools: ['algebra'], algebra: true, script: 'algebra' },
  ],
};

export const patterns = {
  id: 'patterns', name: 'Patterns', when: 'Usually met at age 16',
  levels: [
    { id: 'tri_next', aux: true, vars: 'n : Nat', prove: 'tri (n + 1) = tri n + (n + 1)', script: `
        rw <- succ_is_add_one at n + 1
        rw tri_S` },
    { id: 'odds_next', aux: true, vars: 'n : Nat', prove: 'odds (n + 1) = odds n + (2 × n + 1)', script: `
        rw <- succ_is_add_one at n + 1
        rw odds_S` },
    { id: 'pows_next', aux: true, vars: 'n : Nat', prove: 'pows (n + 1) = pows n + 2 ^ n', script: `
        rw <- succ_is_add_one at n + 1
        rw pows_S` },
    { id: 'cubes_next', aux: true, vars: 'n : Nat', prove: 'cubes (n + 1) = cubes n + (n + 1) ^ 3', script: `
        rw <- succ_is_add_one at n + 1
        rw cubes_S` },
    { id: 'staircase', name: 'Two staircases', say: 'Two of them fit together. Into what?', after: 'Gauss did this at school. So did you, just now.',
      pic: { k: 'stairs', n: 5 }, vars: 'n : Nat', prove: '2 × tri n = n × (n + 1)', plusOne: true, algebra: true, tools: ['tri_next', 'tri_0', 'mul_add', 'induction_next', 'algebra'], script: `
        induct n
        rw tri_0
        algebra
        rw tri_next
        rw mul_add
        rw $1
        algebra` },
    { id: 'odd_squares', name: 'Corners', say: 'Wrap an odd number of blocks around a square.', after: 'The odd numbers build the squares. Every one.',
      pic: { k: 'corners', n: 5 }, vars: 'n : Nat', prove: 'odds n = n²', plusOne: true, algebra: true, tools: ['odds_next', 'odds_0', 'induction_next', 'algebra'], script: `
        induct n
        rw odds_0
        algebra
        rw odds_next
        rw $1
        algebra` },
    { id: 'doubling', name: 'Doubling', say: 'Add up all the doublings. One short of the next.', after: 'Why a chessboard of rice bankrupts a king.',
      pic: { k: 'doubling', n: 5 }, vars: 'n : Nat', prove: 'pows n + 1 = 2 ^ n', plusOne: true, algebra: true, tools: ['pows_next', 'pows_0', 'add_swap', 'induction_next', 'algebra'], script: `
        induct n
        rw pows_0
        algebra
        rw pows_next
        rw add_swap
        rw $1
        algebra` },
    { id: 'cubes_square', name: 'Cubes make a square', say: 'Add the first cubes. You always land on a perfect square.', after: 'Nicomachus noticed. You proved it.',
      pic: { k: 'cubes', n: 4 }, vars: 'n : Nat', prove: 'cubes n = (tri n)²', boss: true, plusOne: true, algebra: true, tools: ['cubes_next', 'cubes_0', 'tri_next', 'tri_0', 'staircase', 'induction_next', 'algebra'], script: `
        induct n
        rw cubes_0
        rw tri_0
        algebra
        rw cubes_next
        rw tri_next
        rw $1
        rework (n + 1) ^ 3 as (n + 1) × (n × (n + 1)) + (n + 1)²
        rw <- staircase at n × (n + 1)
        algebra` },
  ],
};
