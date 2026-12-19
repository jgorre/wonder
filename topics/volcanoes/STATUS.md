# Status: volcanoes

**Restarted 2026-12-19** on main, from the question, by Claude (chat). The solo experiment (branch `volcanoes`) is parked and not used, except its research (02-research.md) and its fact-check (checks/fact-check-experiment.md).

| Step | State |
|---|---|
| 0 Question | written (00-question.md); 🚦 Jordan |
| 1 Research | carried over from the experiment, fact-checked 2026-12-18 |
| 1b Spine | written (01-spine.md); 🚦 Jordan |
| 2 Script | draft 1 (03-script.md), about 640 words; five new numbers to verify (listed at the top of the script) |
| 3 Checks | not run (none asked for). The script's five new numbers are still to verify (listed at the top of the script) |
| 4 Storyboard animatic | skipped by Jordan's decision: art and Kokoro voice in one go |
| 6 Production | **done 2026-12-19, by Fable: all four chapters, art and Kokoro scratch voice.** Plays at `#/volcanoes/1.1`, and from its card on the homepage (see "The card"). 🚦 Jordan to watch |

## Jordan's decisions, 2026-12-19

- No storyboard animatic and no story gate before production. No concept phase.
- The look is decided:
  - strictly the house style: symbols on a dark canvas, light carries the meaning, flat, graphic and glowing; no realistic 3D, no textured terrain, no realistic smoke
  - palette: deep night blue for the world, warm orange-gold light for heat and magma. Light means heat: the hotter something is, the more it glows
  - follow each shot's Screen line; they are written in this style
- Production starts from the house kit (docs/house-kit.md) and a blank skeleton; nothing from the branch `volcanoes` or the earlier experiment was opened.

## Production, 2026-12-19

- **Film:** 27 shots and the ending card, from 03-script.md as written. About 6 min 10 s of picture (chapters: 1:10, 1:24, 1:34, 2:01), plus the viewer's own time at the two touch moments. Narration is 71 Kokoro clips (`am_michael`, 3 min 46 s of speech), made by `npm run voice`.
- **House kit:** used throughout: the stage and its air, the shot planner and `houseShot`, the light (glow, haze, streak, bead, spark, the line of light), the type and labels, the motion helpers, letting go of the shot before. The two touch moments are the engine kit's: the scrubber (3.4) and guess-then-reveal with a plain linear slider (3.7).
- **Invented for this topic** (topics/volcanoes/scenes): the mountain and its sliding side, the blast, the Earth's inside (melt, rising blobs, the water drop, the sinking sea floor), the bottle that turns into a magma chamber, the buckets, the ash (the burst and the column), the night globe.
- **Outside the topic's folder, two small engine changes:** `src/voice.ts` lists volcanoes' four chapters as narrated; `src/engine/util.ts` no longer ends a sentence at "St." (so "St. Helens" stays in one sentence; other topics' sentences are unchanged).
- **Flashing:** 1.4, 4.3 and 4.4 each brighten once, slowly (under a second up, seconds down), over a small part of the frame. Nothing flickers. Checked on motion strips, not with a meter.
- **Checks:** typecheck after every chapter; every shot looked at as stills (and the moving ones as motion strips); each chapter opened and played in the browser once. No check suites were run, by instruction.
- **On-screen facts** the narration does not say: checks/onscreen-facts.md. The one to look at is 4.7: the twenty lights are illustrative places, not today's eruptions.

## The card, 2026-12-19

- **On the wall:** "Why do volcanoes erupt?" hangs in the third place (right column, under the chip), as `topics/volcanoes/tile.ts`. The cattle drive is still the featured card.
- **Its scene is shot 1.1 itself**, at the moment the mountain is all there, on the film's clock. So the click is one continuous move into 1.1, like the cattle drive's, and the film leaves out its drawing-in from the dark when entered that way.
- **Asleep:** the night drifts and a faint ring runs out along the ground. **Under the pointer:** the rings come up to the film's strength, the mountain trembles, and a warm light rises inside it. That warm light is the card's own addition (1.1 has none: the film keeps the magma for 1.2). It fades as the card grows, so the film still opens on a cold, quiet mountain. 🚦 Jordan to judge.
- **Colours:** the card is the film's night blue; "erupt?" and the light inside are the film's heat (gold). The cattle drive beside it is also warm, but the two cards do not read alike.
- **Hooks in the film:** two constants in `scenes/ch1/shots.ts` (`AIR11`, `HERE11`), so the card and 1.1 are one picture. Nothing else in the film changed.
- **Checked:** the wall loads; the card opens the film and returns by Esc and by the browser's back. No check suites were run, by instruction.

## Not drawn exactly as written

The words are unchanged. These pictures differ from their Screen lines:

- 2.1: the liquid layer is orange-gold, not red (the palette's heat is orange-gold; deep red is only where it cools).
- 2.3: the shot opens on 2.2's column fading; the drop is alone in the dark from about a second in.
- 3.1: the drink in the bottle is a dim amber, not lit: it only glows once it has become magma (3.3), because light means heat.
- 3.3: the cap goes back on before the bottle's outline turns into the chamber.
- 3.8: the first bucket is warm and the other 669 are in cold light (steam), so the picture is not one colour.
- 4.1: the pools carry two small tags, "Hawaii" and "St. Helens", which the Screen line does not ask for.
- 4.2: a small bottle and cap stand beside the mountain for "like the cap on a bottle"; the Screen line has only the mountain.
- 4.4: the mountain is "far away" but the column is not to scale with it. "Nine hours" is said, not shown.
- 4.6: "the cap coming off" is the mountain's side sliding away and the blast, not a bottle's cap.
- 4.7: a globe shows one side, so about a dozen of the twenty lights are in view at any moment. Rings and a slight swelling of the lights were added for "they shake, and they swell".
- 4.8: small lights leave along the ground for "more than 60,000 people got out", and the mountain keeps one warm light at its heart; the Screen line has only the outline and the watcher.

## Still open

- The voice is Kokoro, for drafts only; some names may be mispronounced.
