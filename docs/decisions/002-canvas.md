# 002: Scenes are painted on canvas

Date: 2026-12-12. Status: accepted. Changes the "SVG as the default surface" part of [001](001-stack.md); everything else in 001 stands.

## Decision

- **Real scenes are painted on a 2D canvas.** A scene registers a *painter*: a function that draws one whole frame from nothing, given the moment.
- **The engine owns the canvas.** It decides when to paint, how many pixels the scene gets, and what happens on a slow machine. The painter only draws.
- **Words, chrome and touch-moment widgets stay HTML**, above the canvas, exactly as before.
- **The SVG layer stays**, above the canvas, for two jobs: the animatic's placeholder drawings (until each is replaced by a real scene), and invisible shapes the viewer can point at.
- **A performance budget is part of the contract**, and a check enforces it.

This is independent of which visual style is chosen. Both remaining styles are canvas painters already.

## Why

The style spike settled it. Everything that makes either style look finished is cheap on canvas and expensive or impossible in SVG:

- **Light.** Glow, haze and additive colour (Lumen, and Diorama's lights-down moments) are one compositing mode on canvas. In SVG they are filters, which are slow and inconsistent between browsers.
- **Many small things.** A Diorama scene is hundreds of shaded faces; the cattle drive is about 500 boxes and their shadows. As SVG elements that is thousands of nodes to animate. As canvas it is 2 to 3 ms of drawing.
- **True cross-fades.** Fading a group of overlapping shapes as one layer is a single draw on canvas.
- **Flat cost.** Canvas cost follows what is drawn this frame, not how many objects exist. That makes a budget possible.

Measured in the spike, at 1600×900: every shot in both styles issues its drawing in under 7 ms, most in under 1 ms.

## What was kept, and how

Decision 001 lists the rules the engine relies on. All of them hold on canvas:

| Rule | On canvas |
| --- | --- |
| **The timeline is seekable.** | Unchanged. Every shot still has one GSAP timeline. A painter either reads the time (`frame.t`) or reads plain values that the timeline tweens. "Shot 4.5 at 9.3 seconds" is still one call. |
| **A shot is rebuilt from nothing.** | A new canvas per mount, released when the shot leaves. No state survives between shots. |
| **A shot depends only on the moment.** | A painter gets a `Frame` and nothing else. Randomness is still seeded per shot. A frozen frame is always the same frame. |
| **The screenshot loop.** | `npm run shots` and `scripts/peek.ts` work unchanged: a seek paints at once, at full resolution, before the photograph. |
| **`npm run check`.** | Unchanged, and now also walks a canvas topic (below) in all three modes. |
| **Words are not part of the scene.** | Unchanged. |
| **Touch moments never block.** | Unchanged. The kit's widgets are HTML and did not need to change. |

### The contract (`src/engine/types.ts`, `src/engine/canvas.ts`)

```ts
ctx.paint(painter, { seconds?, ambient? })   // paint this shot on a canvas
ctx.repaint()                                // something other than time changed

type Painter = (c: CanvasRenderingContext2D, frame: Frame) => void;
interface Frame {
  t: number;         // seconds on the shot's timeline
  duration: number;
  life: number;      // seconds on screen, for motion that outlives the timeline
  k: number;         // backing pixels per stage unit
  scale: number;     // CSS pixels per stage unit (how big the stage is on screen)
  reduced: boolean;  // the viewer asked for reduced motion
}
```

- Painters draw in the same 1600×900 stage coordinates as everything else.
- Two ways to animate, freely mixed: read `frame.t` directly (the spike's painters work this way), or tween plain numbers on the timeline with GSAP's eases and read them.
- `life` is the ambient clock (a shimmer, a drift). It runs on after the timeline ends, is held at 0 under reduced motion, and equals `t` when a shot is frozen, so photographs are repeatable.
- `src/engine/draw.ts` has the style-neutral helpers (easing, colour maths, cached sprites, layers, the nested-zoom camera). They came from the spike. A style's own kit is built on top.

### What the engine does so scenes do not have to

- **Paints only when something moved**: the timeline, the ambient clock, a touch moment, the window size, or a font arriving. A finished shot with no ambient motion costs nothing.
- **Sizes the canvas** to the stage on screen, at up to two device pixels per pixel and at most 2,560 pixels across (1,600 on phones). Painting cost follows pixel count, so this is capped whatever the screen.
- **Protects slow machines.** If a shot's drawing averages over 11 ms, the engine paints it at 75% resolution, then 56%, then 50%. The picture softens instead of stuttering. On the reference laptop this must never happen (see the check).
- **Releases memory** when a shot leaves (phones cap total canvas memory).
- **Describes the picture** to assistive technology: the canvas carries the script's Screen line as its label.

### Pointing at things

A canvas has no parts. A scene that needs them puts invisible SVG shapes (`class="hit"`) above the picture, in the same coordinates, and hands them to the hover kit as before. The scene lights the painted part itself.

## The performance budget

The rule: **every shot holds 60 frames a second on a laptop.** The numbers are in `src/engine/budget.ts`, used by both the engine and the check.

| | Budget |
| --- | --- |
| Frames dropped (later than 25 ms) | at most 1 in 50 per shot |
| A canvas scene's own drawing, 95 frames in 100 | within 6 ms |
| A canvas scene's own drawing, worst frame | within 14 ms |
| The governor (resolution cut) | never acts |

`npm run check:perf` plays every shot of every topic the way a viewer gets it (entered from the shot before, in real time, at 1600×900 with two device pixels per pixel) and fails any shot outside the budget.

- **Two measures, because one is not enough.** Time spent issuing drawing commands does not include the graphics card's work. The self-test's heavy shot issues its drawing in 2 ms, yet drops 12% of its frames when the browser has to draw in software. Only the time between real frames shows that. So the check measures both.
- **It draws with the graphics card**, as a viewer's browser does. A headless browser uses software rendering unless told otherwise; that was measuring the wrong thing.
- **"A laptop" means the machine the check runs on** (today: an Apple M2). `--throttle 4` and `--software` show the room left on a weaker machine. They inform; they do not decide.
- **The check can fail.** `npm run check:perf -- --selftest` slows a shot to 30 ms a frame and confirms the check fails it and the governor steps in.
- It takes about nine minutes for the pilot, so it is not part of `npm run check`. Like the flash check, it must pass before a shot is called done.

## Reduced motion and phones

Both carry over without scenes doing anything:

- **Reduced motion.** The engine already shows each shot as stills, one per sentence, with a soft fade. On canvas a still is one painted frame. The ambient clock stays at 0, so nothing drifts or shimmers. A painter can read `frame.reduced` for anything the engine cannot know about.
- **Phones.** The canvas follows the stage: scaled to the screen in landscape, cropped to the safe area with the words below in portrait. It re-fits and repaints on rotation. Backing size is capped lower. Kit widgets are HTML and already had phone sizes.
  - **Painted labels need care.** The stage shrinks to fit the screen and painted text shrinks with it: a 22-unit label is 5 pixels tall on a phone held upright. `legible(size, frame)` in `draw.ts` returns a size that stays at least 11 CSS pixels on screen. A style's label helper should use it, and labels need room to grow. The animatic's SVG labels have the same problem and no fix; real scenes should not inherit it.

## The self-test topic

`src/engine/selftest/` is a six-shot canvas topic in the animatic's plain look: a painter that reads the clock (4,000 dots), tweened values, ambient motion, a deliberately heavy frame, a scrubber, and hover-to-inspect. It is hidden from the home page and left out of the production build. Open it at `#/engine-selftest` on the dev server.

It exists so that every check (the walkthroughs in all three modes, the screenshot loop, the flash check, the performance check) runs against canvas scenes now, before a real one is drawn.

## What this does not do

- **The 47 animatic shots still draw in SVG.** They are placeholders. Each is replaced by a canvas scene when the real one is drawn in the chosen style; porting placeholders would be wasted work. Both kinds run side by side under the same contract.
- **No style kit is in the engine.** `src/spike/lumen/kit.ts` and `src/spike/diorama/kit.ts` stay in the spike until a style is picked. Then the chosen kit moves next to the engine and the spike can be deleted.
- **No real scenes.** By instruction.

## The home page (the Question Wall)

The bible's home page concept (agreed 2026-12-12) asks three things of scenes: a tile shows a small living scene, many tiles run at once, and a clicked tile grows into the topic's first shot with no cut. Nothing here is built, but the design allows it:

- A painter is independent of size. The same one can paint a 300-pixel tile and a full stage.
- The canvas surface does not depend on the player. A page of tiles can mount one each, and each paints only while it moves.
- "No cut" needs the tile and the first shot to agree on the moment. `frame.life` is that shared clock: the tile runs the first shot's painter at `t = 0` with `life` running, and the player would take over at the same `life`. The player cannot yet be handed a starting `life` or an existing canvas; that is a small change to make when the home page is built.
- It adds a rule for first shots: each needs a calm resting state at `t = 0` that is worth looking at, because that is what the tile shows.
- A wall of live tiles has its own cost. It needs its own line in the budget when it exists.

## Trade-offs

- **Nothing in a canvas can be inspected.** In SVG a critique ("the tag overlaps the mirror") mapped to one element. On canvas it maps to a line of drawing code and the screenshot loop is the only way to see it. The loop was already the rule; now it is the only tool.
- **Text painted on canvas is not real text.** It cannot be selected or read out piece by piece. The words stay HTML for this reason. Labels painted in a scene are covered only by the canvas's overall description. If a label matters to understanding, it should also be in the words.
- **Every frame redraws everything.** There are no retained objects to move. That is what makes cost predictable, and why the budget exists.
- **2D canvas, not WebGL.** 2D is enough for both styles by a wide margin, draws text, and is simple to write and review. A shot that truly needs a shader can still get one: a painter may draw another canvas onto its own.
- **The governor hides problems on slow machines by design.** That is why the check fails any shot that trips it on the reference laptop.

## Considered and not chosen

- **Porting the animatic to canvas now.** No benefit: the drawings are placeholders.
- **PixiJS or another WebGL scene graph.** Fast, but a retained scene graph brings back the bookkeeping that "rebuilt from nothing, pure function of time" avoids, and adds a large dependency.
- **Painting in a worker (OffscreenCanvas).** Would protect the page from a slow painter, but painters could not share code with the page or read fonts simply. The budget makes it unnecessary.
- **Staying on SVG with filters for light.** Not measured. Filters are how SVG does glow, and they are generally slow over a full frame; the spike's painters were written for canvas from the start, so there is no side-by-side number.
