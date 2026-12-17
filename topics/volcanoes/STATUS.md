# Status: volcanoes

**Experiment (started 2026-12-17):** one topic from question to finished film, by Claude Code alone, with Kokoro as the voice. Branch `volcanoes`, never merged to main by Claude. The storyboard animatic (step 4) is skipped on purpose.

## The gates: what I would have asked Jordan, and what I decided

### Gate 0: the question
**I would have asked:** "Why do volcanoes erupt?" could be answered three ways: as plate tectonics (where volcanoes are), as a tour of kinds of volcano, or as one mechanism (what pushes the magma out). Which is the film? And does it open on a real event or on something in the viewer's own life, as soul.md prefers?
**I decided:** one mechanism, with one idea at its centre: pressure, and what happens when it lets go. Plates appear only where the story needs them. The film opens on a real day (Mount St. Helens, 1980), as the cattle drive opens on Texas, 1867; the viewer's own world comes in through the soda bottle, which is the central picture.

### Gate 1: the spine
**I would have asked:** is the spine right, and may Chapter 2 leave out the other way rock melts (hot rock rising, as under Hawaii)? It is true and well sourced, but it is a seventh idea in a 130-word chapter, and "the pressure drops, so it melts" sounds almost the same as Chapter 3's "the pressure drops, so it fizzes".
**I decided:** leave it out, and say "under volcanoes like St. Helens" so the film never claims that water melts the rock under all of them. The fresh story editor found one break (the film asked "why now?" and answered "how"), eight weaknesses and three points of polish; I took all twelve. The biggest: the ash moved to after the landslide, so the slide is what sets it off, and the bottle is now opened on screen in Chapter 3, so that "the cap came off" in Chapter 4 has something to call back to.

### Gate 2: the script (and the story gate, with no animatic)
**I would have asked:** two things. First, the cold reader's biggest snag: St. Helens gave signs all spring, and 57 people still died; should the film say why? Second, the film now tells one volcano's story and lets it stand for all of them; is that honest enough?
**I decided:** no to the first. It is the human story of that day, which the question put out of scope, and it can't be said fairly in a clause; I took out the "But" that made the last line sound like a reproach. On the second, the expert's fixes do the work: "under volcanoes like St. Helens", "with far more gas in it", and "as the pressure drops" in the final answer, which is the general rule, where my draft had St. Helens' own uncapping. Five checks, about 35 findings: 28 applied, the rest declined because they asked for more explanation (checks/script-decisions.md). The film is 609 words.
**What I could not do alone:** watch an animatic cold. The story gate is a first watch by someone who did not write it, and I can't be that person. The cold reader is the nearest thing.

### Gate 3: the look
**I would have asked:** which of the three (concepts/README.md)?
**I decided:** "Cold mountain, hot rock". The film turns on a mountain falling down, and only this look has a mountain that can; and it gives light one meaning, heat. Woodblock was the best still and I would have liked Jordan's eye on that choice most of all.

## Production

Made chapter by chapter from a blank skeleton, in the chosen look, with the screenshot loop (render, look, critique, fix) on every shot. Each chapter was then played through once in the real player with the narration on, and committed.

| Chapter | Shots | Plays in | What is in it |
|---|---|---|---|
| 1. The mountain that fell | 1.1–1.5 | 48 s | The mountain (a shaded 3D still), the bulge, the slide in blocks, the ash, the replay in three pictures |
| 2. Solid rock | 2.1–2.5 | 58 s | Down through the ground, the green crystals, the word "pressure", the sinking sea floor and its water, the melt rising |
| 3. The bottle | 3.1–3.9 | 66 s | The bottle, the cap, the pipe; a scrubber that lifts the magma (3.4); the bucket guess (3.7), 670 buckets, Hawaii |
| 4. The cap comes off | 4.1–4.9 | 84 s | The two pools, the cut mountain, the glass splinters, the column from far off, the flat forest, the recap, the Earth at night, the watcher, Go deeper |

**Length:** about 4 minutes 12 seconds if the viewer presses on as soon as each arrow appears (212 seconds of that is narration), plus however long they take over the two touch moments and Go deeper.

**Touch moments (both from the engine kit):** the scrubber in 3.4 and the guess-and-reveal in 3.7. Both can be skipped with the arrow.

**Voice:** Kokoro (`am_michael`) for all 72 sentences. The arrow follows the engine's rule (half a second after the last word).

**Decisions made in production that Jordan would normally have seen:**
- *The globe's lights (4.7) are twenty real volcanoes*, each one with an eruption going on in 2025–26 on the Smithsonian's list, rather than twenty dots placed to look right. The list is in `checks/onscreen-facts.md`. It will date: the film says "probably erupting right now", and the picture is of the kind of night it is, not a live map.
- *The watcher's mountain (4.8) is a made-up mountain*, not a likeness of Pinatubo, because I had no way to draw Pinatubo's 1991 outline truly. The label "Pinatubo" is on the globe, where the place is certain, and not on the mountain.
- *The column in 4.4 is shorter than it truly was* against the mountain (about 7 to 1; the truth is nearer 15 to 1). At the true scale the mountain is a few pixels high and the shot stops being about a mountain. Nothing on screen gives a number.
- *The far view in 4.4 is from the north-east*, so the scar faces us. The blast goes to our right (north) and the ash drifts a little to our left (the wind blew east-north-east), which I changed after writing the on-screen facts down and seeing that my first version had the wind blowing the wrong way.
- *57 people died (4.5) is shown over the flattened forest, with no figures, no names and no number on screen.* The sentence carries it.

**Changes outside `topics/volcanoes/`:**
- `src/engine/util.ts`: `splitSentences` no longer splits after "St." (one lookbehind; other topics' text splits as before).
- `src/voice.ts`: `volcanoes: [1, 2, 3, 4]` added to `NARRATED`, so the film is narrated.

**Not done, on purpose:** the storyboard animatic (skipped by the brief), the check suites, and any performance report.

## Final fact-check (2026-12-18)

A fresh agent checked every spoken sentence and every row of `checks/onscreen-facts.md` against sources it opened itself (`checks/final-fact-check.md`). The narration stands as written. Three findings:

- **Wrong, fixed:** one of the twenty lights was Ebeko, whose eruption ended on 31 December 2024. Swapped for Sabancaya (Peru), which is on all six of the Smithsonian lists the checker read.
- **Misleading, fixed (facts sheet only):** I had written that the watcher's instrument was used on a tripod at Pinatubo. At Pinatubo it was flown. The picture is of a made-up mountain and names no instrument, so it stands; the note is corrected.
- **Could not be verified, for Jordan:** the live Smithsonian "Current Eruptions" link in Go deeper refused automated requests on the day (HTTP 403). Its archived copy of 16 December 2026 is right. Open it once in a browser before the film goes anywhere.

The checker also marked what it did not open (it did not watch the video or read the book, and a few picture details rest on USGS descriptions rather than a page that uses the same words). Those are listed at the end of its report.
