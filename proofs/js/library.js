// library.js — the starting point: the words we use and everything we take for granted.
//
// AXIOMS lists every single thing that is assumed rather than proved.
import { Theory, Prop, Nat, Fn, TV, Base, aeq } from './kernel.js';
import { parse, parseType } from './syntax.js';

const G = Base('G'), R = Base('R'), U = TV('U');
const N2 = Fn(Nat, Fn(Nat, Nat)), G2 = Fn(G, Fn(G, G)), R2 = Fn(R, Fn(R, R));

export class Library {
  constructor() {
    this.theory = new Theory();
    this.entries = [];             // a plain record of everything added, for the second checker
  }
  add(e) {
    const t = this.theory;
    let out;
    if (e.kind === 'symbol') t.symbol(e.name, e.ty);
    else if (e.kind === 'define') t.define(e.name, e.body);
    else if (e.kind === 'recurse') t.recurse(e.name, e.k, e.start, e.step);
    else if (e.kind === 'axiom') t.axiom(e.name, e.prop);
    else if (e.kind === 'theorem') out = t.theorem(e.name, e.prop, e.proof);
    this.entries.push(e);
    return out;
  }
  parse(text, vars = {}, expect = Prop) { return parse(text, { theory: this.theory, vars, expect }); }
  symbol(name, ty) { this.add({ kind: 'symbol', name, ty }); }
  define(name, text) { this.add({ kind: 'define', name, body: this.parse(text, {}, null) }); }
  recurse(name, k, start, step) { this.add({ kind: 'recurse', name, k, start: this.parse(start, {}, null), step: this.parse(step, {}, null) }); }
  axiom(name, text) { this.add({ kind: 'axiom', name, prop: this.parse(text) }); }
}

export function foundations() {
  const lib = new Library();

  // ── counting numbers ──
  lib.symbol('0', Nat);
  lib.symbol('S', Fn(Nat, Nat));
  lib.recurse('+', 1, 'λ a : Nat, a', 'λ a n r : Nat, r⁺');
  lib.recurse('*', 1, 'λ a : Nat, 0', 'λ a n r : Nat, r + a');
  lib.recurse('^', 1, 'λ a : Nat, 1', 'λ a n r : Nat, r * a');
  lib.recurse('!', 0, '1', 'λ n r : Nat, (n + 1) * r');
  lib.recurse('tri', 0, '0', 'λ n r : Nat, r + (n + 1)');
  lib.recurse('odds', 0, '0', 'λ n r : Nat, r + (2 * n + 1)');
  lib.recurse('pows', 0, '0', 'λ n r : Nat, r + 2 ^ n');
  lib.recurse('cubes', 0, '0', 'λ n r : Nat, r + (n + 1) ^ 3');
  lib.axiom('succ_ne_zero', '∀ n : Nat, n⁺ ≠ 0');
  lib.axiom('succ_inj', '∀ m n : Nat, m⁺ = n⁺ → m = n');
  lib.axiom('induction', '∀ P : Nat → Prop, P 0 → (∀ n : Nat, P n → P (n⁺)) → ∀ n : Nat, P n');
  lib.define('≤', 'λ a b : Nat, ∃ k : Nat, b = a + k');
  lib.define('<', 'λ a b : Nat, ∃ k : Nat, b = a + (k + 1)');
  lib.define('∣', 'λ a b : Nat, ∃ k : Nat, b = a * k');
  lib.define('even', 'λ n : Nat, ∃ k : Nat, n = 2 * k');
  lib.define('odd', 'λ n : Nat, ∃ k : Nat, n = 2 * k + 1');
  lib.define('prime', 'λ p : Nat, p ≠ 1 ∧ ∀ d : Nat, d ∣ p → d = 1 ∨ d = p');

  // ── logic ──
  lib.axiom('either_or', '∀ P : Prop, P ∨ ¬P');
  lib.axiom('same_statement', '∀ P Q : Prop, (P ↔ Q) → P = Q');
  lib.axiom('same_function', '∀ f g : U → V, (∀ x : U, f x = g x) → f = g');

  // ── sets: a set of U's is the same thing as a property of U's ──
  lib.define('∈', 'λ x : U, λ A : U → Prop, A x');
  lib.define('⊆', 'λ A B : U → Prop, ∀ x : U, x ∈ A → x ∈ B');
  lib.define('∪', 'λ A B : U → Prop, λ x : U, x ∈ A ∨ x ∈ B');
  lib.define('∩', 'λ A B : U → Prop, λ x : U, x ∈ A ∧ x ∈ B');
  lib.define('ᶜ', 'λ A : U → Prop, λ x : U, ¬(x ∈ A)');
  lib.define('∅', 'λ x : U, ⊥');
  lib.define('univ', 'λ x : U, ⊤');
  // ── functions ──
  lib.define('∘', 'λ g : V → W, λ f : U → V, λ x : U, g (f x)');
  lib.define('oneToOne', 'λ f : U → V, ∀ x y : U, f x = f y → x = y');
  lib.define('onto', 'λ f : U → V, ∀ y : V, ∃ x : U, f x = y');
  lib.define('pre', 'λ f : U → V, λ B : V → Prop, λ x : U, f x ∈ B');

  // ── symmetry: anything that can be done, combined and undone ──
  lib.symbol('*ᴳ', G2);
  lib.symbol('e', G);
  lib.symbol('inv', Fn(G, G));
  lib.axiom('group_assoc', '∀ a b c : G, (a * b) * c = a * (b * c)');
  lib.axiom('group_id', '∀ a : G, e * a = a');
  lib.axiom('group_inv', '∀ a : G, a⁻¹ * a = e');

  // ── any system of numbers in which + and × behave ──
  lib.symbol('+ᴿ', R2);
  lib.symbol('*ᴿ', R2);
  lib.symbol('0ᴿ', R);
  lib.symbol('1ᴿ', R);
  lib.recurse('^ᴿ', 1, 'λ x : R, 1ᴿ', 'λ x : R, λ n : Nat, λ r : R, r * x');
  lib.recurse('count', 0, '0ᴿ', 'λ n : Nat, λ r : R, r + 1ᴿ');
  lib.axiom('ring_add_comm', '∀ a b : R, a + b = b + a');
  lib.axiom('ring_add_assoc', '∀ a b c : R, (a + b) + c = a + (b + c)');
  lib.axiom('ring_add_zero', '∀ a : R, a + 0ᴿ = a');
  lib.axiom('ring_mul_comm', '∀ a b : R, a * b = b * a');
  lib.axiom('ring_mul_assoc', '∀ a b c : R, (a * b) * c = a * (b * c)');
  lib.axiom('ring_mul_one', '∀ a : R, a * 1ᴿ = a');
  lib.axiom('ring_mul_zero', '∀ a : R, a * 0ᴿ = 0ᴿ');
  lib.axiom('ring_mul_add', '∀ a b c : R, a * (b + c) = a * b + a * c');
  lib.define('slope', 'λ f : R → R, λ x m : R, ∀ d : R, d * d = 0ᴿ → f (x + d) = f x + m * d');

  // ── nearness without distance ──
  lib.define('continuous', 'λ T : (U → Prop) → Prop, λ S : (V → Prop) → Prop, λ f : U → V, ∀ B : V → Prop, S B → T (pre f B)');
  lib.define('connected', 'λ T : (U → Prop) → Prop, ∀ A : U → Prop, T A → T (Aᶜ) → A = ∅ ∨ A = univ');
  return lib;
}

export { parseType, aeq, U };
