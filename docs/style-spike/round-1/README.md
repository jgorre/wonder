# Style spike, round one: three directions, the same three shots

> **Superseded.** This is the record of round one. Riso was dropped after it; its code is in git history (commit `859aa1f`). The current comparison, between Lumen and Diorama, is in [`../README.md`](../README.md). The stills and sheets here are from round one and are not regenerated. The recordings mentioned below are no longer in the repository, and the `#/spike` page no longer has a Riso column.

**Purpose.** Pick the visual direction for the whole product by eye. Each direction below renders the same three shots from *The Chip That Thinks*, fully produced and in motion:

| Shot | What it tests | What happens |
| --- | --- | --- |
| **1.3** | Scale | One move from a data center down to a single chip. |
| **4.5** | Spectacle | A tin drop is flattened by a laser, then blasted into plasma. |
| **5.3** | Explanation | Drag to build a chip: deposit, print, etch, clean, repeat. |

All three directions share one beat sheet (`src/spike/shots.ts`): the same timing, the same words, the same on-screen labels. Only the look differs, so the comparison is fair.

## How to look

**Best: run it.** `npm run dev`, then open `http://localhost:5173/#/spike`.

- `1` `2` `3` show one direction full size. `0` or `Esc` goes back to side by side.
- `←` `→` change shot. `space` plays or pauses. `r` restarts.
- In 5.3 you can drag the scrubber yourself.

**Without running anything:**

- Comparison sheets (columns are A, B, C; rows are moments in the shot): [`compare-1.3.jpg`](compare-1.3.jpg), [`compare-4.5.jpg`](compare-4.5.jpg), [`compare-5.3.jpg`](compare-5.3.jpg)
- One still per direction per shot: [`stills/`](stills/)
- Recordings (1280×720, WebM; open in a browser): [`video/`](video/), named `<direction>-<shot>.webm`

![The comparison page](comparison-page.jpg)

---

## A · Lumen

![Lumen, shot 4.5](stills/lumen-4.5.jpg)

**Idea.** The world is dark and everything that matters is a light source. Shape comes from glow, rim light and haze rather than from outlines or flat fills.

- **Palette.** Near-black indigo ground (`#070618` to `#15113A`). Light in cyan `#58E1FF`, violet `#9E7BFF`, rose `#FF4777` and amber `#FFB23E`; warm white for text.
- **Type.** Sora for the words; JetBrains Mono in small spaced capitals for labels.
- **Great at.** Spectacle. The plasma shot is the strongest single moment in the spike, and the glowing chip is the best ending to 1.3. Anything that emits or carries energy (light, heat, signals, electricity) looks right without effort.
- **Risks.**
  - It is the expected look. Dark, glowing, blue and violet is how most technology and AI videos already look, so it is the least our own.
  - Explanation suffers. Unlit things are hard to see, so ordinary objects (a building, a machine, a truck) need a reason to glow or they disappear. The opening building in 1.3 is the weakest frame of the nine for this reason.
  - Words sit on top of the picture, so every shot needs care to keep them readable.
  - Bright flashes on black are the worst case for photosensitive viewers. It passes the flash check, but with the least margin.

## B · Riso

![Riso, shot 4.5](stills/riso-4.5.jpg)

**Idea.** Every frame is a printed page: three spot inks on warm paper, overprinting where they overlap, shaded only with halftone dots. Light is not added, it is left out: the brightest thing on the page is bare paper.

- **Palette.** Paper `#F3EBDC`. Blue ink `#2A3EAE`, red ink `#FF5445`, yellow ink `#FFC42E`. Overprints give a dark plum and a hot orange for free. Nothing else.
- **Type.** Fraunces (a soft serif) for the words; Fraunces italic for labels.
- **Great at.** Clarity and identity. Three inks force every frame to decide what matters, the words sit on clean paper under the picture and are always readable, and any frame works as a poster. It looks like nothing else in the genre. Flat shapes are also the quickest of the three to draw in code.
- **Risks.**
  - Three inks is a real limit. A diagram that needs five distinct categories has to use tints and patterns instead of colours.
  - **Fast camera moves do not work, and this is the big one.** Dark ink beside bare paper is the highest contrast there is. When the camera rushes across rows of racks or a circuit board, that contrast strobes, and the flash check fails it badly. The only fix I found is to let the page fade toward an even blue tint while the camera is moving fast and come back as it settles. You can see this in 1.3: the zoom reads as four views with a soft dissolve between them, not as one fall inward. It is the weakest of the three on that shot.
    - In a real Riso production I would not stage scale as a fast zoom at all. I would use slow push-ins, cuts between matched views, or an inset that grows out of the previous picture. Those suit print and avoid the problem. But a continuous "powers of ten" plunge is off the table in this style.
  - Halftone dots can shimmer on small or low-density screens and make video files larger. The dot size would need a rule per screen size.
  - **It is too slow as built.** It paints at 22 to 92 ms a frame, against a budget of about 16 (numbers below). It needs its renderer rewritten before production. I think that is a known, bounded job, but it has not been done.

## C · Diorama

![Diorama, shot 1.3](stills/diorama-1.3.jpg)

**Idea.** Everything is a small soft model on a tabletop, seen from one fixed angle. Matte colours, rounded edges, violet shadows: the feeling of looking into a toy you could pick up.

- **Palette.** Periwinkle backdrop `#5E6CE6` to `#7F7AEA`. Models in cream `#FFF3E2`, coral `#FF8A70`, mint `#74DDBE`, butter `#FFD063`, with indigo `#2D2870` for dark parts and text.
- **Type.** Nunito (rounded) for the words, in a cream caption card; Nunito ExtraBold in pill-shaped tags for labels.
- **Great at.** Objects and how they fit together. The zoom in 1.3 is one continuous model (the building, its racks, one tray, one chip) with nothing swapped on the way down, which is the clearest version of that shot. It is the friendliest of the three and the most inviting to touch.
- **Risks.**
  - Spectacle is soft. The plasma is charming rather than awesome; "hotter than the surface of the Sun" does not land the way it does in A or B.
  - One fixed angle makes everything diagonal. Long processes, side views, graphs and cross-sections (which this topic needs often) fight the format.
  - It is the most work per object: every new thing is a small 3D model with faces, shading and draw order. A 47-shot topic in this style would take the longest to produce.
  - Isometric illustration is common in software marketing. Without real care it can read as generic.

---

## Recommendation: B · Riso

I would build the product in **Riso**.

1. **It is the only one that is clearly ours.** Lumen looks like the genre; Diorama looks like good product illustration. Riso looks like this product and nothing else, and it does so in every frame, including the plain ones.
2. **It serves explanation first.** Most of a topic is explanation, not spectacle. Riso's worst frame is still a clear diagram with readable words beside it. Lumen's worst frame is a dark picture you have to peer into.
3. **It still delivers the big moments.** The plasma in 4.5 and the lit chip at the end of 1.3 both land, by a different route: the page goes pale and the centre is bare paper. That was the open question going in, and I think the answer is yes.
4. **It is the cheapest to draw well.** Flat shapes and three inks mean fewer decisions per shot and fewer ways to get it wrong across 47 shots and future topics.

**The price, stated plainly. Riso carries the two biggest practical risks of the three:**

- **No fast continuous zoom.** It cannot be done safely in this style (see its risks above). Scale would have to be shown with slower moves, cuts and insets. If the long plunge from building to chip is a signature move you want in every topic, do not pick Riso.
- **The renderer needs rewriting.** As built it is too slow to play smoothly. Until that is done and measured, Riso is a look that works in recordings, not yet a product.

I am less sure of this recommendation than I was before running the flash check and the timing. Both problems showed up late and both are specific to Riso. If either is unacceptable, choose Lumen.

**Second choice: A · Lumen.** It is the safe pick: it paints fast, passes every check, and does the big camera moves. It trades distinctiveness for that, and it would need a firm rule for how unlit objects are shown.

**What I would carry over whichever is chosen:** Diorama's zoom (one continuous model, nothing swapped) is the right way to stage scale shots, and the idea can be kept in a flat style. Lumen's sense of energy is worth studying for how Riso animates light.

This is a judgement by eye and it is yours to make. The honest case against Riso is the zoom, then the three-ink limit; if you expect topics with dense, many-category diagrams, weigh that too.

---

## Things that apply to all three

- **Everything is drawn in code.** No images, no video, no external assets. Fonts are open source (SIL Open Font License) and bundled through `@fontsource`.
- **Canvas, not SVG.** The spike paints on a 2D canvas, because glow, halftone plates and hundreds of small shaded boxes are all much cheaper there. The animatic uses SVG (see `docs/decisions/001-stack.md`, which said to revisit after this spike). Choosing any of these directions means real scenes would be painted on canvas, with words and controls staying in HTML as they are now. The engine's rules do not change: every frame is a pure function of time.
- **Flash safety.** All nine shots pass the measured flash check (`npm run check:flash -- --spike`), which fails anything that flashes more than three times a second over a meaningful area.
  - The check found real problems during the spike, all fixed:
    - **5.3, all three directions.** The layer loop ran so fast after the first storeys that its steps strobed. Now every step is shown for the first two storeys only; after that the wiring simply grows and "repeat" carries the meaning. That change applies to the real shot too, in any style.
    - **1.3, Riso.** The zoom strobed while rushing past racks and across the board (see Riso's risks).
    - **1.3, Diorama.** Dark gaps between pale racks and server panels strobed during the zoom. Racks now stand shoulder to shoulder with pale fronts and thin grooves. It looks softer and arguably better.
  - The general lesson for any style: a fast zoom across repeating high-contrast detail is a flashing risk, and the animatic's own 1.3 needed the same care. Every moving shot must go through the check.
  - To pass, some detail was toned down: Diorama's servers, fans and memory are paler than in my first version, and Riso fades during camera moves. The stills in this folder show the passing versions.
  - One gap: the check plays the shot at its own pace. A person dragging the 5.3 scrubber very fast is not covered. The real shot should limit how fast the picture can follow the finger.
- **On-screen text.** Words come from the approved script. Labels are `tin drop`, `laser`, `second, stronger blast`, `plasma`, the five loop words, and `three to four months` (all from the script). The **week counter** in 5.3 (counts up to 16) is derived from "three to four months" and is not literally in the script; it needs your sign-off or should be removed.
- **Paint cost** per frame at 1600×900, measured on this laptop. The budget at 60 frames a second is about 16 ms.

| Paint cost, ms per frame (typical / worst) | 1.3 | 4.5 | 5.3 |
| --- | --- | --- | --- |
| A · Lumen | 1.6 / 6.4 | 0.2 / 0.6 | 0.2 / 1.5 |
| B · Riso | 60.0 / 92.1 | 31.5 / 39.5 | 21.9 / 28.9 |
| C · Diorama | 0.4 / 0.7 | 0.1 / 0.3 | 0.4 / 0.9 |

These are the time spent issuing drawing commands, not the full cost of a frame, so treat A and C as "cheap" rather than as exact figures. **Riso is far over budget as built**: 22 to 92 ms a frame means roughly 10 to 45 frames a second, not 60. The recordings are made frame by frame, so they look smooth regardless; the live page is where you will see it. The cause is how the spike prints: every shape is drawn six times (cleared, then inked, on each of three plates). I believe the fix is to draw each shape once and do the halftone and overprint in a single shader pass, which would make the cost small and flat. That is a renderer rewrite and it is not proven.

## Files

- `src/spike/shots.ts`: the shared beat sheet (timing, words, labels, the build model).
- `src/spike/lumen/`, `src/spike/riso/`, `src/spike/diorama/`: one folder per direction, with a `kit.ts` (the style's drawing vocabulary) and one painter per shot.
- `src/spike/index.ts`, `spike.css`: the comparison page.
- `npm run spike:shots -- <direction|all> <shot> [seconds...]`: freeze frames for the screenshot loop.
- `npm run spike:export`: regenerate everything in this folder.
