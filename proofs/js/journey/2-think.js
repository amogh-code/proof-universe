// Chapters 5–8: true and false, everyone and someone, even and odd, bigger and smaller.
export const truth = {
  id: 'truth', name: 'True and false', when: 'Usually met in the first year of a maths degree',
  levels: [
    { id: 'contrapositive', name: 'Backwards', say: '¬ means “not”. If P always brings Q, then no Q means no P.', after: 'No smoke, no fire.',
      pic: { k: 'lamps', f: '(P → Q) → (¬Q → ¬P)' }, vars: 'P Q : Prop', given: ['P → Q'], prove: '¬Q → ¬P', script: `
        open
        open
        feed $3 to $1
        feed $ to $2` },
    { id: 'not_not', name: 'Not not', say: 'Suppose the opposite. Then crash it into what you know.', after: 'Two “not”s undo each other. In this direction.',
      pic: { k: 'lamps', f: '¬¬P' }, vars: 'P : Prop', given: ['P'], prove: '¬¬P', script: `
        open
        feed $1 to $2` },
    { id: 'neither', name: 'Neither, nor', say: '↔ means both directions. Each one is its own small proof.', after: '“Not (tea or coffee)” is “no tea and no coffee”.',
      pic: { k: 'lamps', f: '¬(P ∨ Q) ↔ ¬P ∧ ¬Q' }, vars: 'P Q : Prop', prove: '¬(P ∨ Q) ↔ ¬P ∧ ¬Q', script: `
        open
        open
        open
        use $1
        open L
        use $2
        open
        use $1
        open R
        use $2
        open
        open $1
        open $3
        feed $ to $1
        feed $ to $2` },
    { id: 'irrefutable', name: 'You can’t deny it', say: 'A small trap. Go round it once, then look again.', after: 'You used the same fact twice. That was the trick.',
      pic: { k: 'lamps', f: 'P ∨ ¬P' }, vars: 'P : Prop', prove: '¬¬(P ∨ ¬P)', boss: true, script: `
        open
        use $1
        open R
        open
        use $1
        open L
        use $2` },
    { id: 'double_neg', name: 'Suppose not', say: 'New power: assume the opposite and look for a crash.', after: 'Proof by contradiction. Euclid’s favourite.',
      pic: { k: 'lamps', f: '¬¬P → P' }, vars: 'P : Prop', given: ['¬¬P'], prove: 'P', tools: ['contra'], unlocks: 'contra', script: `
        contra
        feed $2 to $1` },
    { id: 'one_implies', name: 'A strange one', say: 'Take any two statements at all. One leads to the other.', after: 'True, and still odd.',
      pic: { k: 'lamps', f: '(P → Q) ∨ (Q → P)' }, vars: 'P Q : Prop', prove: '(P → Q) ∨ (Q → P)', tools: ['split', 'contra'], script: `
        split P
        open R
        open
        use $1
        open L
        open
        feed $2 to $1` },
    { id: 'liar', name: 'The liar', say: '“This sentence is false.” Is it?', after: 'It can’t be anything. Keep this one close: it comes back, and back.',
      pic: { k: 'liar' }, vars: 'P : Prop', prove: '¬(P ↔ ¬P)', boss: true, script: `
        open
        open $1
        claim ¬P
        open
        feed $3 to $1
        feed $3 to $2
        feed $ to $3` },
    { id: 'not_both', name: 'Not both', say: 'If they aren’t both true, at least one is false.', after: 'De Morgan’s law, complete.',
      pic: { k: 'lamps', f: '¬(P ∧ Q) → ¬P ∨ ¬Q' }, vars: 'P Q : Prop', given: ['¬(P ∧ Q)'], prove: '¬P ∨ ¬Q', tools: ['split', 'contra'], script: `
        split P
        open R
        open
        use $1
        open
        use $2
        use $3
        open L
        use $2` },
  ],
};

export const people = {
  id: 'people', name: 'Everyone, someone', when: 'Usually met in the first year of a maths degree',
  levels: [
    { id: 'socrates', name: 'Socrates', say: '∀ means “every”. H: is human. M: is mortal.', after: 'The oldest argument in the book, 2,300 years old.',
      pic: { k: 'crowd', of: 'HM' }, vars: 'H M : U → Prop; s : U', given: ['∀ x : U, H x → M x', 'H s'], prove: 'M s', script: `
        feed $2 to $1
        use $` },
    { id: 'someone', name: 'Here is one', say: '∃ means “there is”. To prove it, show one.', after: 'One example is a whole proof.',
      pic: { k: 'crowd', of: 'H' }, vars: 'H : U → Prop; a : U', given: ['H a'], prove: '∃ x : U, H x', script: 'use $1' },
    { id: 'loved', name: 'Loved by all', say: 'Someone is loved by everyone. So everyone loves someone.', after: 'The other way round is false. Try it in the picture.',
      pic: { k: 'love' }, vars: 'L : U → U → Prop', given: ['∃ y : U, ∀ x : U, L x y'], prove: '∀ x : U, ∃ y : U, L x y', script: `
        open $1
        open
        take y
        use $1` },
    { id: 'nobody', name: 'Nobody', say: '“There is no one who…” and “everyone doesn’t…”', after: 'Two ways to say an empty room.',
      pic: { k: 'crowd', of: 'H' }, vars: 'H : U → Prop', prove: '¬(∃ x : U, H x) ↔ ∀ x : U, ¬H x', script: `
        open
        open
        open
        use $1
        use $2
        open
        open $2
        feed $2 to $1` },
    { id: 'barber', name: 'The barber', say: 'He shaves exactly those who don’t shave themselves. Who shaves him?', after: 'He can’t exist. It’s the liar again, with a razor.',
      pic: { k: 'barber' }, vars: 'S : U → U → Prop', prove: '¬∃ b : U, ∀ x : U, S b x ↔ ¬S x x', tools: ['liar'], script: `
        open
        open $1
        special $1 with b
        feed $ to liar` },
    { id: 'not_all', name: 'Not all', say: 'If not everyone is, someone isn’t. Suppose not…', after: 'You found someone without ever meeting them.',
      pic: { k: 'crowd', of: 'H' }, vars: 'H : U → Prop', given: ['¬∀ x : U, H x'], prove: '∃ x : U, ¬H x', tools: ['contra'], script: `
        contra
        use $1
        open
        contra
        use $2
        use $3` },
    { id: 'drinker', name: 'The drinker', say: 'In any pub there is someone such that, if they drink, everyone does.', after: 'It sounds like magic. It is only logic.',
      pic: { k: 'crowd', of: 'D' }, vars: 'D : U → Prop; a : U', prove: '∃ x : U, D x → ∀ y : U, D y', boss: true, tools: ['split', 'contra', 'not_all'], script: `
        split ∀ y : U, D y
        take a
        open
        use $1
        feed $1 to not_all
        open $
        take x
        open
        feed $3 to $2` },
  ],
};

export const parity = {
  id: 'parity', name: 'Even and odd', when: 'Usually met at age 6, proved at 18',
  levels: [
    { id: 'zero_or_next', aux: true, vars: 'n : Nat', prove: 'n = 0 ∨ ∃ m : Nat, n = m + 1', plusOne: true, script: `
        induct n
        open L
        open R
        take n` },
    { id: 'even_even', name: 'Pairs and pairs', say: 'Even: it splits into two equal rows.', after: 'Join the rows, and they are still two equal rows.',
      pic: { k: 'pairs', a: 6, b: 4 }, vars: 'a b : Nat', given: ['even a', 'even b'], prove: 'even (a + b)', plusOne: true, algebra: true, tools: ['algebra', 'mul_add'], script: `
        open $1
        open $2
        take k + k₁
        rw $1
        rw $2
        algebra` },
    { id: 'odd_odd', name: 'Two odd ones out', say: 'Each has one left over.', after: 'The two leftovers find each other.',
      pic: { k: 'pairs', a: 5, b: 3 }, vars: 'a b : Nat', given: ['odd a', 'odd b'], prove: 'even (a + b)', plusOne: true, algebra: true, tools: ['algebra', 'mul_add'], script: `
        open $1
        open $2
        take k + k₁ + 1
        rw $1
        rw $2
        algebra` },
    { id: 'even_or_odd', name: 'No third kind', say: 'Add one, and even turns to odd. Odd turns to even.', after: 'Every number, all the way up.',
      pic: { k: 'pairs', a: 7 }, vars: 'n : Nat', prove: 'even n ∨ odd n', plusOne: true, algebra: true, tools: ['induction_next', 'algebra'], script: `
        induct n
        open L
        take 0
        algebra
        open $1
        open R
        open $1
        take k
        rw $1
        open L
        open $1
        take k + 1
        rw $1
        algebra` },
    { id: 'even_not_odd', name: 'Never both', say: 'Step down by one, again and again. Where does it end?', after: 'At zero, which isn’t odd.',
      pic: { k: 'pairs', a: 8 }, vars: 'n : Nat', prove: 'even n → ¬odd n', boss: true, plusOne: true, algebra: true, tools: ['induction_next', 'zero_or_next', 'next_inj', 'next_ne_zero', 'algebra'], script: `
        induct n
        open
        open
        open $2
        open $2
        feed $2 to next_ne_zero
        open
        open
        open $3
        feed $3 to next_inj
        claim even n
        take k
        use $
        feed $ to $1
        open $2
        special zero_or_next with k₁
        open $
        rw $ in $2
        rework 2 × 0 as 0 in $
        feed $ to next_ne_zero
        open $
        rw $ in $2
        rework 2 × (m + 1) as 2 × m + 1 + 1 in $
        feed $ to next_inj
        use $1
        take m
        use $` },
    { id: 'odd_times_odd', name: 'Odd times odd', say: 'An odd rectangle. One corner is left over.', after: 'Odd again.',
      pic: { k: 'oddarea', a: 5, b: 3 }, vars: 'a b : Nat', given: ['odd a', 'odd b'], prove: 'odd (a × b)', plusOne: true, algebra: true, tools: ['algebra'], script: `
        open $1
        open $2
        take 2 × (k × k₁) + k + k₁
        rw $1
        rw $2
        algebra` },
    { id: 'even_root', name: 'Even squares', say: 'If n × n is even, what must n be?', after: 'Keep it safe. It cracks √2.',
      pic: { k: 'oddarea', a: 4, b: 4 }, vars: 'n : Nat', given: ['even (n × n)'], prove: 'even n', plusOne: true, algebra: true, tools: ['even_or_odd', 'odd_times_odd', 'even_not_odd'], script: `
        special even_or_odd with n
        open $
        use $
        feed $1 to even_not_odd
        open $
        use odd_times_odd` },
  ],
};

export const order = {
  id: 'order', name: 'Bigger, smaller', when: 'Usually met at age 5, proved at 18',
  levels: [
    { id: 'sum_zero', aux: true, vars: 'a b : Nat', prove: 'a + b = 0 → b = 0', plusOne: true, script: `
        open
        special zero_or_next with b
        open $
        use $
        open $
        rw $ in $1
        rw <- add_assoc in $
        feed $ to next_ne_zero` },
    { id: 'add_self_zero', aux: true, vars: 'a b : Nat', prove: 'a + b = a → b = 0', plusOne: true, script: `
        open
        use add_cancel with c := a
        rw add_comm at b + a
        rw zero_add
        use $1` },
    { id: 'le_trans', name: 'Taller and taller', say: 'a ≤ b: start at a, walk some more, reach b.', after: 'Two walks make one longer walk.',
      pic: { k: 'walk' }, vars: 'a b c : Nat', given: ['a ≤ b', 'b ≤ c'], prove: 'a ≤ c', plusOne: true, algebra: true, tools: ['algebra', 'add_assoc'], script: `
        open $1
        open $2
        take k + k₁
        rw $2
        rw $1
        rw add_assoc` },
    { id: 'compare', name: 'Any two numbers', say: 'Line them up. One of these must happen.', after: 'No two numbers can dodge each other.',
      pic: { k: 'race' }, vars: 'a b : Nat', prove: 'a ≤ b ∨ b < a', plusOne: true, algebra: true, boss: true, tools: ['induction_next', 'zero_or_next', 'algebra'], script: `
        induct b
        special zero_or_next with a
        open $
        open L
        take 0
        rw $1
        algebra
        open $
        open R
        take m
        rw $1
        algebra
        open $1
        open L
        open $1
        take k + 1
        rw $1
        algebra
        open $1
        special zero_or_next with k
        open $
        open L
        take 0
        rw $1
        rw $2
        algebra
        open $
        open R
        take m
        rw $1
        rw $2
        algebra` },
    { id: 'not_below_self', name: 'Not smaller than itself', say: 'a < b: at least one step from a to b.', after: 'You can’t walk forward and arrive where you began.',
      pic: { k: 'walk' }, vars: 'n : Nat', prove: '¬(n < n)', plusOne: true, tools: ['add_self_zero', 'next_ne_zero'], script: `
        open
        open $1
        open $1
        feed $1 to add_self_zero
        feed $ to next_ne_zero` },
    { id: 'below_next', aux: true, vars: 'm n : Nat', prove: 'm < n + 1 → m < n ∨ m = n', plusOne: true, script: `
        open
        open $1
        rw <- add_assoc in $1
        feed $1 to next_inj
        special zero_or_next with k
        open $
        open R
        rw $2
        rw $3
        rw +_0
        open $
        open L
        take m₁
        rw $2
        rw $3` },
    { id: 'not_below_zero', aux: true, vars: 'n : Nat', prove: '¬(n < 0)', plusOne: true, script: `
        open
        open $1
        open $1
        rw <- add_assoc in $1
        feed $ to next_ne_zero` },
    { id: 'strong_induction', name: 'Stronger dominoes', say: 'To knock down n, you may lean on everything before it.', after: 'A new power, earned from the old one.',
      pic: { k: 'dominoes', strong: true }, vars: 'P : Nat → Prop', given: ['∀ n : Nat, (∀ m : Nat, m < n → P m) → P n'], prove: '∀ n : Nat, P n', boss: true, plusOne: true, algebra: true, unlocks: 'strong', tools: ['induction_next', 'below_next', 'not_below_zero', 'algebra'], script: `
        claim ∀ k : Nat, ∀ m : Nat, m < k → P m
        open
        induct k
        open
        open
        feed $ to not_below_zero
        open
        open
        feed $ to below_next
        open $
        use $2
        rw $
        use $1
        open
        use $2 with k := n + 1
        take 0
        algebra` },
    { id: 'double_cancel', aux: true, vars: 'a b : Nat', prove: '2 × a = 2 × b → a = b', plusOne: true, algebra: true, script: `
        open
        special compare with a
        special $ with b
        open $
        open $
        rw $ in $1
        rework 2 × (a + k) as 2 × a + 2 × k in $
        open $
        feed $ to add_self_zero
        rework 2 × k as k + k in $
        feed $ to sum_zero
        rw $3
        rw $
        rw +_0
        open $
        rw $ in $1
        rework 2 × (b + (k + 1)) as 2 × b + (2 × k + 1 + 1) in $
        feed $ to add_self_zero
        feed $ to next_ne_zero` },
    { id: 'product_zero', name: 'Nothing from something', say: 'An empty rectangle has an empty side.', after: 'This is how you solve equations by factoring.',
      pic: { k: 'area', a: 0, b: 4 }, vars: 'a b : Nat', given: ['a × b = 0'], prove: 'a = 0 ∨ b = 0', plusOne: true, algebra: true, tools: ['zero_or_next', 'sum_zero', 'algebra'], script: `
        special zero_or_next with b
        open $
        use $
        open $
        rw $ in $1
        rework a × (m + 1) as a × m + a in $
        feed $ to sum_zero
        use $` },
    { id: 'root_step', name: 'Shrink the square', say: 'Suppose a square is exactly double another. Then there is a smaller pair.', after: 'Smaller, and smaller, and…',
      pic: { k: 'root2' }, vars: 'm n : Nat', given: ['m × m = 2 × (n × n)'], prove: '∃ j : Nat, n × n = 2 × (j × j)', plusOne: true, algebra: true, tools: ['even_root', 'double_cancel', 'algebra'], script: `
        claim even (m × m)
        take n × n
        use $1
        feed $2 to even_root
        open $
        rw $ in $1
        rework 2 × k × (2 × k) as 2 × (2 × (k × k)) in $
        feed $ to double_cancel
        take k
        rw $` },
    { id: 'root_smaller', name: 'It really is smaller', say: 'The new pair is smaller, unless there was nothing there.', after: 'Whole numbers can’t shrink forever.',
      pic: { k: 'root2' }, vars: 'n j : Nat', given: ['n × n = 2 × (j × j)'], prove: 'n = 0 ∨ j < n', plusOne: true, algebra: true, tools: ['compare', 'add_self_zero', 'sum_zero', 'product_zero', 'algebra'], script: `
        special compare with n
        special $ with j
        open $
        open L
        open $
        rw $ in $1
        rework 2 × ((n + k) × (n + k)) as n × n + (4 × (n × k) + 2 × (k × k) + n × n) in $
        open $
        feed $ to add_self_zero
        feed $ to sum_zero
        feed $ to product_zero
        open $
        use $
        use $
        use $` },
    { id: 'root_two', name: 'The secret of √2', say: 'No whole square is exactly double another.', after: 'So √2 is no fraction. The Greeks kept it quiet.',
      pic: { k: 'root2' }, vars: 'n : Nat', prove: '∀ m : Nat, m × m = 2 × (n × n) → n = 0', boss: true, plusOne: true, algebra: true, tools: ['strong_induction', 'root_step', 'root_smaller', 'product_zero', 'algebra'], script: `
        strong n
        open
        open
        feed $2 to root_step
        open $
        claim n = 0 ∨ j < n
        use root_smaller
        open $
        use $
        feed $ to $1
        feed $3 to $
        rw $ in $3
        rework 2 × (0 × 0) as 0 in $
        feed $ to product_zero
        open $
        use $
        use $` },
  ],
};
