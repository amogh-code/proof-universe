// Chapter 9: prime numbers, up to Euclid’s proof that they never run out.
export const primes = {
  id: 'primes', name: 'Primes', when: 'Usually met at university. First proved 300 BC',
  levels: [
    { id: 'add_cancel_left', aux: true, vars: 'a b c : Nat', prove: 'a + b = a + c → b = c', plusOne: true, script: `
        rw add_comm at a + b
        rw add_comm at a + c
        use add_cancel` },
    { id: 'divides_self', name: 'One neat row', say: 'd ∣ n: n blocks fill a rectangle d wide.', after: 'Every number divides itself.',
      pic: { k: 'rect', n: 6, d: 6 }, vars: 'n : Nat', prove: 'n ∣ n', plusOne: true, algebra: true, tools: ['mul_one', 'algebra'], script: `
        take 1
        rw mul_one` },
    { id: 'divides_sum', name: 'Stack them', say: 'Two rectangles of the same width.', after: 'Stack them, and it is still a rectangle.',
      pic: { k: 'rect2', d: 4, a: 2, b: 3 }, vars: 'd a b : Nat', given: ['d ∣ a', 'd ∣ b'], prove: 'd ∣ a + b', plusOne: true, algebra: true, tools: ['mul_add', 'algebra'], script: `
        open $1
        open $2
        take k + k₁
        rw $1
        rw $2
        rw mul_add` },
    { id: 'divides_trans', name: 'Rectangles in rectangles', say: 'a fits into b. b fits into c.', after: 'So a fits into c.',
      pic: { k: 'rect2', d: 2, a: 3, b: 3 }, vars: 'a b c : Nat', given: ['a ∣ b', 'b ∣ c'], prove: 'a ∣ c', plusOne: true, algebra: true, tools: ['mul_assoc', 'algebra'], script: `
        open $1
        open $2
        take k × k₁
        rw $2
        rw $1
        rw mul_assoc` },
    { id: 'divides_small', name: 'It has to fit', say: 'A divisor is never bigger than the number.', after: 'So the search for divisors ends.',
      pic: { k: 'rect', n: 12, d: 4 }, vars: 'd n : Nat', given: ['d ∣ n', 'n ≠ 0'], prove: 'd ≤ n', plusOne: true, algebra: true, tools: ['zero_or_next', '*_0', 'algebra'], script: `
        open $1
        special zero_or_next with k
        open $
        rw $3 in $1
        rw *_0 in $
        feed $ to $2
        open $
        take d × m
        rw $1
        rw $3
        algebra` },
    { id: 'smaller', aux: true, vars: 'a b : Nat', prove: 'a ≤ b → a ≠ b → a < b', plusOne: true, script: `
        open
        open
        open $1
        special zero_or_next with k
        open $
        rw $3 in $1
        rw +_0 in $
        open $
        feed $ to $2
        open $
        take m
        rw $1
        rw $3` },
    { id: 'one_ne_zero', aux: true, prove: '1 ≠ 0', script: 'use succ_ne_zero' },
    { id: 'next_is_one', aux: true, vars: 'a : Nat', prove: 'a + 1 = 1 → a = 0', script: `
        rw <- succ_is_add_one at a + 1
        use succ_inj` },
    { id: 'product_one', aux: true, vars: 'a b : Nat', prove: 'a × b = 1 → a = 1', plusOne: true, algebra: true, script: `
        open
        special zero_or_next with a
        open $
        rw $ in $1
        rw zero_mul in $
        open $
        feed $ to one_ne_zero
        open $
        rw $ in $1
        rework (m + 1) × b as m × b + b in $
        special zero_or_next with b
        open $
        rw $ in $1
        rw +_0 in $
        rw *_0 in $
        open $
        feed $ to one_ne_zero
        open $
        rw $ in $1
        rework m × (m₁ + 1) + (m₁ + 1) as m₁ × (m + 1) + m + 1 in $
        feed $ to next_is_one
        feed $ to sum_zero
        rw $2
        rw $5
        rw zero_add` },
    { id: 'factorial_next', aux: true, vars: 'n : Nat', prove: '(n + 1)! = (n + 1) × n!', script: `
        rw <- succ_is_add_one at n + 1 #1
        rw !_S` },
    { id: 'divides_factorial', name: 'Everything up to n', say: 'n! = 1 × 2 × … × n. Multiply them all.', after: 'n! is divisible by every number up to n.',
      pic: { k: 'factorial', n: 5 }, vars: 'd n : Nat', prove: 'd ≠ 0 → d ≤ n → d ∣ n!', plusOne: true, algebra: true, boss: true, tools: ['induction_next', 'zero_or_next', 'next_inj', 'factorial_next', 'divides_trans', 'sum_zero', 'mul_comm', 'algebra'], script: `
        induct n
        open
        open
        open $2
        open $
        rw add_comm in $
        feed $ to sum_zero
        feed $ to $1
        open
        open
        rw factorial_next
        feed $2 to $1
        open $3
        special zero_or_next with k
        open $
        rw $ in $3
        rw +_0 in $
        rw $
        take n!
        open $
        rw $ in $3
        rw <- add_assoc in $
        feed $ to next_inj
        use divides_trans with b := n!
        use $1
        take m
        use $
        take n + 1
        rw mul_comm` },
    { id: 'factorial_ne_zero', aux: true, vars: 'n : Nat', prove: 'n! ≠ 0', plusOne: true, script: `
        induct n
        rw !_0
        use one_ne_zero
        open
        rw factorial_next in $
        feed $ to product_zero
        open $
        feed $ to next_ne_zero
        feed $ to $1` },
    { id: 'prime_ne_zero', aux: true, vars: 'p : Nat', prove: 'prime p → p ≠ 0', script: `
        open
        open
        rw $2 in $1
        open $1
        special $ with 2
        claim 2 ∣ 0
        take 0
        rw *_0
        feed $ to $4
        open $
        feed $ to succ_inj
        feed $ to one_ne_zero
        feed $ to succ_ne_zero` },
    { id: 'neighbours', name: 'Neighbours', say: 'n and n + 1. What can divide both?', after: 'Only 1. Neighbours share nothing.',
      pic: { k: 'neighbours', n: 12 }, vars: 'd n : Nat', given: ['d ∣ n', 'd ∣ n + 1'], prove: 'd = 1', plusOne: true, algebra: true, tools: ['compare', 'mul_add', 'add_cancel_left', 'add_self_zero', 'product_one', 'next_ne_zero', 'algebra'], script: `
        open $1
        open $2
        rw $1 in $2
        special compare with k
        special $ with k₁
        open $
        open $
        rw $ in $2
        rw mul_add in $
        feed $ to add_cancel_left
        open $
        feed $ to product_one
        use $
        open $
        rw $ in $2
        rework d × (k₁ + (k₂ + 1)) + 1 as d × k₁ + (d × k₂ + d + 1) in $
        feed $ to add_self_zero
        feed $ to next_ne_zero` },
    { id: 'crack', name: 'Find the crack', say: 'If a number isn’t prime, it splits.', after: 'A crack you can point to.',
      pic: { k: 'rect', n: 12, d: 4 }, vars: 'n : Nat', given: ['n ≠ 1', '¬prime n'], prove: '∃ d : Nat, d ∣ n ∧ (d ≠ 1 ∧ d ≠ n)', tools: ['contra'], script: `
        contra
        use $2
        open
        open
        use $1
        open
        open
        contra
        use $3
        take d
        open
        use $4
        open
        open
        use $5
        open L
        use $
        open
        use $5
        open R
        use $` },
    { id: 'prime_factor', name: 'Always a prime inside', say: 'Keep splitting. The pieces shrink, so it must stop. At a prime.', after: 'Primes are the atoms of numbers.',
      pic: { k: 'tree', n: 60 }, vars: 'n : Nat', prove: 'n ≠ 0 → n ≠ 1 → ∃ p : Nat, prime p ∧ p ∣ n', plusOne: true, boss: true, tools: ['strong_induction', 'crack', 'smaller', 'divides_small', 'divides_self', 'divides_trans', 'zero_mul'], script: `
        strong n
        open
        open
        split prime n
        take n
        open
        use $4
        use divides_self
        feed $4 to crack
        open $
        open $
        open $
        claim d < n
        use smaller
        use divides_small
        feed $ to $1
        claim d ≠ 0
        open
        rw $ in $5
        open $
        rw zero_mul in $
        feed $ to $2
        feed $ to $9
        open $
        open $
        take p
        open
        use $9
        use divides_trans with b := d` },
    { id: 'no_largest_prime', name: 'Primes never end', say: 'Pick any n. Look inside n! + 1.', after: 'Euclid, 2,300 years ago. You, today.',
      pic: { k: 'euclid', n: 5 }, vars: 'n : Nat', prove: '∃ p : Nat, prime p ∧ n < p', plusOne: true, boss: true, tools: ['prime_factor', 'divides_factorial', 'neighbours', 'compare', 'next_ne_zero', 'next_is_one', 'factorial_ne_zero', 'prime_ne_zero'], script: `
        special prime_factor with n! + 1
        open $
        use next_ne_zero
        open $
        open
        feed $ to next_is_one
        feed $ to factorial_ne_zero
        open $
        open $
        take p
        open
        use $1
        special compare with p
        special $ with n
        open $
        claim p ∣ n!
        use divides_factorial
        use prime_ne_zero
        feed $ to neighbours
        open $1
        feed $7 to $1
        use $` },
  ],
};
