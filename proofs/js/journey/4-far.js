// Chapters 10–14: symmetry, slopes, sets, shape, and the edge of what can be proved.
export const symmetry = {
  id: 'symmetry', name: 'Symmetry', when: 'Usually met in the second year of a maths degree',
  levels: [
    { id: 'cancel', name: 'Undo it', say: 'a, b, c are moves of a shape. a⁻¹ undoes a. e does nothing.', after: 'Three small rules, and you can already cancel.',
      pic: { k: 'sym' }, vars: 'a b c : G', given: ['a * b = a * c'], prove: 'b = c', parens: true, tools: ['group_assoc', 'group_id', 'group_inv'], script: `
        rw <- group_id at b
        rw <- group_inv at e with a := a
        rw group_assoc
        rw $1
        rw <- group_assoc
        rw group_inv
        rw group_id` },
    { id: 'right_id', name: 'Do nothing, after', say: 'Doing nothing first is a rule. What about doing nothing after?', after: 'One rule fewer to assume.',
      pic: { k: 'sym' }, vars: 'a : G', prove: 'a * e = a', parens: true, tools: ['cancel', 'group_assoc', 'group_id', 'group_inv'], script: `
        use cancel with a := a⁻¹
        rw <- group_assoc
        rw group_inv
        rw group_inv
        rw group_id` },
    { id: 'right_inv', name: 'Undo works both ways', say: 'Undo, then do. Or do, then undo.', after: 'Both bring you home.',
      pic: { k: 'sym' }, vars: 'a : G', prove: 'a * a⁻¹ = e', parens: true, tools: ['cancel', 'right_id', 'group_assoc', 'group_id', 'group_inv'], script: `
        use cancel with a := a⁻¹
        rw <- group_assoc
        rw group_inv
        rw group_id
        rw right_id` },
    { id: 'inv_inv', name: 'Undo the undo', say: 'What undoes an undo?', after: 'The thing you did.',
      pic: { k: 'sym' }, vars: 'a : G', prove: 'a⁻¹⁻¹ = a', parens: true, tools: ['cancel', 'right_inv', 'group_inv'], script: `
        use cancel with a := a⁻¹
        rw right_inv
        rw group_inv` },
    { id: 'socks_shoes', name: 'Socks and shoes', say: 'Socks on, then shoes. To undo it: shoes off, then socks.', after: 'True of shapes, codes, cubes and particles.',
      pic: { k: 'sym' }, vars: 'a b : G', prove: '(a * b)⁻¹ = b⁻¹ * a⁻¹', parens: true, tools: ['cancel', 'right_inv', 'group_assoc', 'group_id'], script: `
        use cancel with a := a * b
        rw right_inv
        rw group_assoc
        rw <- group_assoc at b * (b⁻¹ * a⁻¹)
        rw right_inv
        rw group_id
        rw right_inv` },
    { id: 'own_undo', aux: true, vars: 'a : G', given: ['∀ x : G, x * x = e'], prove: 'a⁻¹ = a', script: `
        use cancel with a := a
        rw right_inv
        rw $1` },
    { id: 'flips_commute', name: 'If every move undoes itself', say: 'Suppose doing anything twice does nothing.', after: 'Then order never matters. Out of nowhere.',
      pic: { k: 'sym', flips: true }, vars: 'a b : G', given: ['∀ x : G, x * x = e'], prove: 'a * b = b * a', parens: true, boss: true, tools: ['socks_shoes', 'own_undo'], script: `
        rw <- own_undo at a * b
        rw socks_shoes
        rw own_undo at a⁻¹
        rw own_undo at b⁻¹` },
  ],
};

export const slopes = {
  id: 'slopes', name: 'Slopes', when: 'Usually met at age 17. It’s called calculus',
  levels: [
    { id: 'ring_zero_add', aux: true, vars: 'a : R', prove: '0ᴿ + a = a', script: `
        rw ring_add_comm
        rw ring_add_zero` },
    { id: 'ring_one_mul', aux: true, vars: 'a : R', prove: '1ᴿ * a = a', script: `
        rw ring_mul_comm
        rw ring_mul_one` },
    { id: 'ring_zero_mul', aux: true, vars: 'a : R', prove: '0ᴿ * a = 0ᴿ', script: `
        rw ring_mul_comm
        rw ring_mul_zero` },
    { id: 'ring_add_mul', aux: true, vars: 'a b c : R', prove: '(a + b) * c = a * c + b * c', script: `
        rw ring_mul_comm
        rw ring_mul_add
        rw ring_mul_comm at c * a
        rw ring_mul_comm at c * b` },
    { id: 'slope_flat', name: 'Flat', say: 'Take a step d so tiny that d × d is 0. How much does the curve rise?', after: 'No rise at all: slope 0.',
      pic: { k: 'slope', f: 'flat' }, vars: 'c x : R', prove: 'slope (λ x : R, c) x 0ᴿ', algebra: true, tools: ['algebra'], script: `
        open
        open
        open
        algebra` },
    { id: 'slope_line', name: 'One up, one along', say: 'The simplest climb.', after: 'Slope 1, everywhere.',
      pic: { k: 'slope', f: 'line' }, vars: 'x : R', prove: 'slope (λ x : R, x) x 1ᴿ', algebra: true, tools: ['algebra'], script: `
        open
        open
        open
        algebra` },
    { id: 'slope_square', name: 'The parabola', say: 'Grow a square by a sliver. Two strips, and a corner too small to see.', after: 'The slope of x² is 2x. That’s calculus.',
      pic: { k: 'grow' }, vars: 'x : R', prove: 'slope (λ x : R, x * x) x (x + x)', algebra: true, tools: ['algebra'], script: `
        open
        open
        open
        rework (x + d) * (x + d) as x * x + (x + x) * d + d * d
        rw $1
        algebra` },
    { id: 'slope_sum', name: 'Two curves, stacked', say: 'Add two curves. What happens to their slopes?', after: 'They add too.',
      pic: { k: 'slope', f: 'sum' }, vars: 'f g : R → R; x m n : R', given: ['slope f x m', 'slope g x n'], prove: 'slope (λ x : R, f x + g x) x (m + n)', algebra: true, tools: ['algebra'], script: `
        open
        open
        open
        open $1
        open $2
        feed $3 to $1
        feed $3 to $2
        rw $1
        rw $2
        algebra` },
    { id: 'slope_product', name: 'A growing rectangle', say: 'Both sides grow by a sliver. Two strips. Ignore the corner.', after: 'Leibniz got this wrong at first. You didn’t.',
      pic: { k: 'grow', two: true }, vars: 'f g : R → R; x m n : R', given: ['slope f x m', 'slope g x n'], prove: 'slope (λ x : R, f x * g x) x (m * g x + f x * n)', algebra: true, boss: true, tools: ['algebra'], script: `
        open
        open
        open
        open $1
        open $2
        feed $3 to $1
        feed $3 to $2
        rw $1
        rw $2
        rework (f x + m * d) * (g x + n * d) as f x * g x + (m * g x + f x * n) * d + m * n * (d * d)
        rw $3
        algebra` },
    { id: 'slope_chain', name: 'Gears', say: 'One curve feeds another. A step d becomes a step n × d.', after: 'The chain rule. It is how neural networks learn.',
      pic: { k: 'gears' }, vars: 'f g : R → R; x m n : R', given: ['slope f (g x) m', 'slope g x n'], prove: 'slope (λ x : R, f (g x)) x (m * n)', algebra: true, boss: true, tools: ['algebra'], script: `
        open
        open
        open
        open $1
        open $2
        feed $3 to $2
        rw $2
        claim n * d * (n * d) = 0ᴿ
        rework n * d * (n * d) as n * n * (d * d)
        rw $3
        algebra
        feed $ to $1
        rw $1
        algebra` },
    { id: 'power_zero', aux: true, vars: 'x : R', prove: 'x ^ 0 = 1ᴿ', script: 'rw ^ᴿ_0' },
    { id: 'power_next', aux: true, vars: 'x : R; n : Nat', prove: 'x ^ (n + 1) = x ^ n * x', script: `
        rw <- succ_is_add_one at n + 1
        rw ^ᴿ_S` },
    { id: 'count_next', aux: true, vars: 'n : Nat', prove: 'count (n + 1) = count n + 1ᴿ', script: `
        rw <- succ_is_add_one at n + 1
        rw count_S` },
    { id: 'slope_power', name: 'Every power at once', say: 'x, x², x³, x⁴ … Find all their slopes in one go.', after: 'The power rule, for every power there is.',
      pic: { k: 'slope', f: 'powers' }, vars: 'x : R; n : Nat', prove: 'slope (λ x : R, x ^ (n + 1)) x (count (n + 1) * x ^ n)', plusOne: true, algebra: true, boss: true, tools: ['induction_next', 'power_next', 'count_next', 'slope_product', 'slope_line', 'algebra'], script: `
        induct n
        open
        open
        open
        algebra
        open
        open
        open
        open $1
        feed $2 to $1
        rw power_next at (x + d) ^ (n + 1 + 1)
        rw $1
        rework (x ^ (n + 1) + count (n + 1) * x ^ n * d) * (x + d) as x ^ (n + 1 + 1) + count (n + 1 + 1) * x ^ (n + 1) * d + count (n + 1) * x ^ n * (d * d)
        rw $2
        algebra` },
  ],
};

export const infinity = {
  id: 'infinity', name: 'Sets and infinity', when: 'Usually met in the second year of a maths degree',
  levels: [
    { id: 'same_members', aux: true, vars: 'A B : U → Prop', given: ['∀ x : U, x ∈ A ↔ x ∈ B'], prove: 'A = B', script: `
        use same_function
        open
        use same_statement
        special $1 with x
        use $` },
    { id: 'union_swap', name: 'Pour together', say: 'A ∪ B: everything in A or in B.', after: 'Same circle, same circle.',
      pic: { k: 'venn', l: 'A ∪ B', r: 'B ∪ A' }, vars: 'A B : U → Prop', prove: 'A ∪ B = B ∪ A', script: `
        open
        open
        open
        open $1
        use $1
        use $1
        open $1
        use $1
        use $1` },
    { id: 'outside_both', name: 'Outside', say: 'Aᶜ: everything not in A.', after: 'You met this before, with tea and coffee.',
      pic: { k: 'venn', l: '(A ∪ B)ᶜ', r: 'Aᶜ ∩ Bᶜ' }, vars: 'A B : U → Prop', prove: '(A ∪ B)ᶜ = Aᶜ ∩ Bᶜ', tools: ['neither'], script: `
        open
        open
        open
        open
        open
        open
        use $1
        use $2
        open
        open
        use $1
        use $2
        open $1
        open
        open
        open $3
        feed $3 to $1
        feed $3 to $2` },
    { id: 'share_out', name: 'Share it out', say: 'A ∩ B: only what is in both.', after: 'Just like times over plus.',
      pic: { k: 'venn3', l: 'A ∩ (B ∪ C)', r: '(A ∩ B) ∪ (A ∩ C)' }, vars: 'A B C : U → Prop', prove: 'A ∩ (B ∪ C) = (A ∩ B) ∪ (A ∩ C)', script: `
        open
        open
        open
        open $1
        open $2
        open L
        open
        use $1
        use $2
        open R
        open
        use $1
        use $2
        open $1
        open $1
        open
        use $1
        use $2
        open $1
        open
        use $1
        use $2` },
    { id: 'outside_in', name: 'Inside out', say: 'A ⊆ B: A sits inside B. Now look at the outsides.', after: 'The outside of the big one sits inside the outside of the small one.',
      pic: { k: 'nest' }, vars: 'A B : U → Prop', given: ['A ⊆ B'], prove: 'Bᶜ ⊆ Aᶜ', script: `
        open
        open
        open
        open
        open
        feed $3 to $1
        open $2
        use $` },
    { id: 'one_to_one_chain', name: 'No two alike', say: 'One-to-one: different things never land on the same spot.', after: 'Two careful steps make one careful step.',
      pic: { k: 'arrows', one: true }, vars: 'g : V → W; f : U → V', given: ['oneToOne g', 'oneToOne f'], prove: 'oneToOne (g ∘ f)', script: `
        open
        open
        open
        open
        feed $3 to $1
        feed $ to $2
        use $` },
    { id: 'onto_chain', name: 'Nothing missed', say: 'Onto: every spot gets hit.', after: 'Work backwards, one step at a time.',
      pic: { k: 'arrows' }, vars: 'g : V → W; f : U → V', given: ['onto g', 'onto f'], prove: 'onto (g ∘ f)', script: `
        open
        open
        open $1
        special $1 with y
        open $
        open $2
        special $2 with x
        open $
        take x₁
        rw $
        rw $3` },
    { id: 'no_not_fixed', aux: true, vars: 'P : Prop', prove: 'P ≠ (¬P)', script: `
        open
        claim P ↔ ¬P
        rw <- $1 at ¬P
        feed $ to liar` },
    { id: 'cantor', name: 'Bigger than infinity', say: 'Give each thing a set of things. However you do it, some set is left out.', after: 'So there is no biggest infinity.',
      pic: { k: 'diagonal' }, vars: 'f : U → U → Prop', prove: '¬onto f', boss: true, tools: ['no_not_fixed'], script: `
        open
        open $1
        special $1 with λ x : U, ¬f x x
        open $
        special $ with x
        feed $ to no_not_fixed` },
  ],
};

export const shape = {
  id: 'shape', name: 'Rubber geometry', when: 'Usually met in the third year of a maths degree',
  levels: [
    { id: 'continuous_chain', name: 'Stretch, then stretch', say: 'Continuous: no tearing. Pull a patch back, and it is still a patch.', after: 'Two stretches make one stretch.',
      pic: { k: 'blob' }, vars: 'T : (U → Prop) → Prop; S : (V → Prop) → Prop; X : (W → Prop) → Prop; f : U → V; g : V → W', given: ['continuous T S f', 'continuous S X g'], prove: 'continuous T X (g ∘ f)', script: `
        open
        open
        open
        feed $3 to $2
        feed $ to $1
        use $` },
    { id: 'pull_outside', name: 'Pull back the outside', say: 'The outside of a patch, pulled back.', after: 'Outside goes to outside.',
      pic: { k: 'blob' }, vars: 'f : U → V; B : V → Prop', prove: 'pre f (Bᶜ) = (pre f B)ᶜ', script: `
        open
        open
        open
        use $
        use $` },
    { id: 'nothing_hides', name: 'Nothing hides', say: 'f hits every spot. Two patches pull back to the same place.', after: 'Then they were the same patch.',
      pic: { k: 'arrows' }, vars: 'f : U → V; A B : V → Prop', given: ['onto f', 'pre f A = pre f B'], prove: 'A = B', script: `
        open
        open
        open $1
        special $1 with x
        open $
        rw <- $
        claim x₁ ∈ pre f A ↔ x₁ ∈ pre f B
        rw $2
        use $` },
    { id: 'one_piece', name: 'Still in one piece', say: 'Take something in one piece. Stretch it, don’t tear it.', after: 'Still one piece. This is why a thermometer can’t skip a temperature.',
      pic: { k: 'blob', piece: true }, vars: 'T : (U → Prop) → Prop; S : (V → Prop) → Prop; f : U → V', given: ['continuous T S f', 'onto f', 'connected T'], prove: 'connected S', boss: true, tools: ['pull_outside', 'nothing_hides'], script: `
        open
        open
        open
        open
        feed $4 to $1
        feed $5 to $1
        rw pull_outside in $
        feed $6 to $3
        open $
        open L
        use nothing_hides
        use $
        open R
        use nothing_hides
        use $` },
  ],
};

export const edge = {
  id: 'edge', name: 'The edge', when: 'Usually met in a master’s degree',
  levels: [
    { id: 'fixed_point', name: 'The mirror trick', say: 'If a table lists every possible row, then every way of changing things leaves something unchanged.', after: 'Lawvere, 1969. The next four are all this one idea.',
      pic: { k: 'diagonal' }, vars: 'g : U → U → V; t : V → V', given: ['onto g'], prove: '∃ v : V, t v = v', script: `
        open $1
        special $1 with λ u : U, t (g u u)
        open $
        special $ with x
        take g x x
        use $` },
    { id: 'cantor_again', name: 'Cantor, in one line', say: '“Not” changes everything it touches. So…', after: 'The whole of Cantor, from one idea.',
      pic: { k: 'diagonal' }, vars: 'f : U → U → Prop', prove: '¬onto f', tools: ['fixed_point', 'no_not_fixed'], script: `
        open
        special fixed_point with f
        special $ with λ P : Prop, ¬P
        feed $1 to $
        open $
        open $
        feed $ to no_not_fixed` },
    { id: 'halting', name: 'The bug no one can catch', say: 'A checker that always knows if a program stops. Feed it a program that does the opposite.', after: 'Turing, 1936. Before there were computers.',
      pic: { k: 'program' }, vars: 'stops : U → U → Prop; canCheck : (U → Prop) → Prop', given: ['∀ D : U → Prop, canCheck D → ∃ q : U, ∀ x : U, stops q x ↔ ¬D x'], prove: '¬canCheck (λ x : U, stops x x)', tools: ['liar'], script: `
        open
        feed $2 to $1
        open $
        special $ with q
        feed $ to liar` },
    { id: 'tarski', name: 'Truth can’t name itself', say: '“This sentence is not true.”', after: 'No language can define its own truth.',
      pic: { k: 'mirror' }, vars: 'fill : U → U → U; true : U → Prop', prove: '¬∃ q : U, ∀ x : U, true (fill q x) ↔ ¬true (fill x x)', tools: ['liar'], script: `
        open
        open $1
        special $1 with q
        feed $ to liar` },
    { id: 'godel', name: 'True, but not provable', say: '“This sentence can’t be proved.”', after: 'Gödel, 1931. You are standing at the edge.',
      pic: { k: 'mirror' }, vars: 'fill : U → U → U; true : U → Prop; provable : U → Prop', given: ['∀ s : U, provable s → true s', '∃ q : U, ∀ x : U, true (fill q x) ↔ ¬provable (fill x x)'], prove: '∃ s : U, true s ∧ ¬provable s', boss: true, tools: ['split'], script: `
        open $2
        special $2 with q
        open $
        take fill q q
        split provable (fill q q)
        feed $ to $1
        feed $ to $3
        feed $5 to $4
        open
        use $4
        use $5` },
  ],
};
