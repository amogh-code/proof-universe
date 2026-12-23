# Proof universe

From 2 + 2 = 4 to Gödel, one move at a time. **[Play it](https://amogh-code.github.io/proof-universe/)**

![The map of every theorem](card.png)

91 puzzles, each a real theorem with a moving picture. Drag what you know onto what you want. A proof checker reads every move, so the only way to finish is with a true proof.

Built by Amogh Sai Krishnan. [All my cool projects](https://amogh-code.github.io/)

## How it works

| File | Job |
| --- | --- |
| `js/kernel.js` | The checker. 24 rules of logic, about 360 lines. The only code that has to be trusted. |
| `js/recheck.js` | A second checker, written another way. It reads every proof again when the page opens. |
| `js/library.js` | Everything taken for granted: the axioms and definitions. |
| `js/engine.js` | The moves. Each one fills a gap in a proof tree; the checker then reads the whole tree. |
| `js/algebra.js` | Multiplies out both sides and hands back every step as a proof. |
| `js/model.js` | Looks for a small case where your facts are true and the goal is false, so it can tell you when there is no way through. |
| `js/lean.js` | Writes proofs out for [Lean 4](https://lean-lang.org/). |
| `js/journey/` | The puzzles, with a solution for each. |
| `js/ui/` | Pictures, map and table. |

No framework, no build, no server, no AI.

## Run and test

```
python3 -m http.server 8123
node tests/sound.mjs     # tries to cheat both checkers, including 4,000 tampered proofs
node tests/hints.mjs     # Hint can finish every level
node tests/taps.mjs      # finishes every level in a real browser by tapping (needs Playwright)
node tests/drag.mjs      # dragging, the demo, shared links
node tests/lean.mjs      # writes ProofUniverse.lean
lean ProofUniverse.lean  # Lean 4.33 accepts all 124 theorems in about a minute
```

## Honest limits

- The checkers are small and tested, but have not been formally verified themselves.
- Slopes use tiny steps with d × d = 0, not the usual definition with limits.
- For Gödel and the halting problem, the background (arithmetic can talk about itself, programs can run programs) is assumed, and shown as facts on the table.
- Nobody has yet been timed on the whole journey.

Fonts: KaTeX (MIT) and Atkinson Hyperlegible Next (OFL).
