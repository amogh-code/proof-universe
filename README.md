# Proof universe

Maths you do with your hands, from counting to the edge of what anyone knows. **[Open it](https://amogh-code.github.io/proof-universe/)**

![Pull the corner](shots/start.png)

40 short lessons, 169 steps. You move something first. The picture acts out your answer. Then one line gives it a name. No sign-up, marks, timers or streaks.

Behind them is [the proof table](https://amogh-code.github.io/proof-universe/proofs/): 91 puzzles, up to Gödel, where you build real proofs and two separate checkers read every move.

Built by Amogh Sai Krishnan. [All my cool projects](https://amogh-code.github.io/)

## Where things are

| File | Job |
| --- | --- |
| `js/lessons/` | The lessons, eight chapters. `kit.js` has shared pieces such as tiles, arrows and number lines. |
| `js/stage.js` | The picture: springs, things you can hold, graphs. The shorter side is always 100 units, so one lesson fits every screen. |
| `js/player.js` | One lesson, one step at a time: answers, sliders, number pad, Show me. |
| `js/home.js`, `js/emblems.js` | The start page, the line through all lessons, and their small pictures. |
| `sw.js` | Keeps the lessons for when there is no internet. |
| `proofs/` | The proof table, with its own code and tests. `proofs/js/kernel.js` is the checker. |

No framework, no build, no server.

## Add a lesson

A step is a sentence, one line for afterwards, and a function that draws and says when it is done:

```js
{ say: 'Pull the corner until there are 12 tiles.', after: 'Rows of tiles. That is all “times” ever means.', play(s) {
  // draw with s.rect, s.disc, s.line, s.text; s.hold({...}) can be dragged; s.pick([...]) asks
  // s.done() finishes the step; s.solve = () => ... is what Show me and the tests use
} }
```

## Run and test

```
python3 -m http.server 8123
node tests/play.mjs 8123 1440 860    # finishes every step with a real pointer (needs Playwright)
node tests/play.mjs 8123 360 620     # the same on a small phone
node proofs/tests/sound.mjs          # tries to cheat both proof checkers
node proofs/tests/hints.mjs          # Hint can finish every puzzle
node proofs/tests/taps.mjs           # finishes every puzzle by tapping
node proofs/tests/drag.mjs           # dragging, the demo, shared links
node proofs/tests/lean.mjs           # writes ProofUniverse.lean for Lean 4
```

## Honest limits

- The three hours is an estimate. Nobody has been timed yet.
- The lessons show why the big ideas are true. Being quick at them still takes practice.
- The proof checkers are small and tested, but have not been formally verified themselves. In the proof table, slopes use tiny steps with d × d = 0, and for Gödel and the halting problem some background facts are assumed and shown.

Fonts: KaTeX (MIT) and Atkinson Hyperlegible Next (OFL).
