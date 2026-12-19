# The house kit

What already works on screen, lifted into blocks a new topic starts from. Nothing here is new: every block was taken from a shot that exists and plays in one of three sources, and each entry names it.

- **Pilot**: Chapter 1 of `topics/ai-chip` (tag `gold-standard-ch1`), the visual reference.
- **Chip film**: the produced film, `topics/chip-v3`.
- **Wall**: the homepage, `src/home`.

The cattle drive is not a source.

**Where it lives:** `src/engine/house-kit/`, one import (from a topic's scene: `'../../../src/engine/house-kit'`).
**See it move:** `npm run dev`, then open `http://localhost:5173/#/kit`. Press **P** to change palette.
**Stills:** `docs/house-kit/` (remake them with `npm run kit:shots`).

![The demo page](house-kit/page.jpg)

## How to use it

Every block is a plain function that paints on the stage (1600 × 900, the picture kept above y = 640) and takes the topic's **palette** as its second argument. A topic changes colour by handing in a different palette. It does not change the shapes, the light or the motion: that is the house style.

```ts
import { CHIP_PALETTE as P, stageFor, spark, CX, CY } from '../../../src/engine/house-kit';

const stage = stageFor(P);                       // once per film
const paint: Painter = (c, f) => stage(c, f, { glow: 0.6 }, () => spark(c, P, CX, CY));
```

Rules of use:

- Start from a block where one fits. Invent only what the topic's own signature shots need (BIBLE.md, Production rules).
- A topic draws its own symbols (its building, its machine, its animal). The kit gives the parts and the moves, not the subjects.
- Blocks are pure functions of time. Give them a moment (`f.t`, or a 0..1 progress from `seg`) and they draw that moment, so any frame can be frozen and photographed.
- Existing topics have not been rewired to use the kit, and need not be.

## The palette

`Palette` (`palette.ts`) is twelve colours and an air preset: `bg0`, `bg1` (the dark), `body`, `mid`, `hi` (solid things), `line` (structure), `halo` (the coloured light), `second` (a second light), `pale` (the body of the light), `hot` (its white heart), `ink`, `dim` (words), and `air` (an `AirPreset` from `src/engine/atmosphere.ts`).

`CHIP_PALETTE` is the pilot's, value for value (`topics/ai-chip/look.ts`). It is the only palette that has been on screen in the sources. The demo page has a second, warm one that exists only to show the blocks taking a palette; it lives in the demo, is nobody's approved look, and a topic should not copy it. `bg0`, `dim` and `second` are read by no block: they are there for the topic's own drawing.

| Chip | Warm (demo only) |
| --- | --- |
| ![](house-kit/pour.png) | ![](house-kit/pour-warm.png) |
| ![](house-kit/lead.png) | ![](house-kit/lead-warm.png) |

## The blocks

### 1. The stage: air, light and the breathing camera
`stageFor(palette, setup?)` → `stage(c, f, { intensity, glow, rings?, bloom? }, draw)`; `LOW`, `CX`, `CY`

![](house-kit/stage.png)

- **Source:** pilot 1.1 to 1.7, every shot (`look.ts`: `chapterAir`, `airAt`; each scene's `scene()` wrapper); chip film `scenes/kit.ts`, `stage`.
- **What it is:** the atmosphere preset behind and over the subject (base, light, orbs, dust, vignette, bloom, grain), the slow breathing camera, and one dial. The air drifts on the film's clock, so a cut never moves an orb, and the dial only ever moves slowly towards what a shot asks for.
- **Use it:** for every shot. Make one stage per film. Keep `intensity` at `LOW` and raise it only for a spectacle; `glow` is how brightly the subject lights the air.
- `stage(c, f, { intensity: LOW, glow: 0.8 }, () => subject())`

### 2. The light the eye follows
`spark`, `bead`, `comet` (and the engine's `glow`, `haze`, `shade`, `streak`, re-exported)

![](house-kit/spark.png)

- **Source:** pilot 1.1 (the spark), 1.2 (its tail in flight, `s12.ts`), 1.7 (the lights that drop to the chapter markers); chip film 2.2 (the product beads, `ch2/s22.ts`).
- **What it is:** `spark` is the one light a film follows: a white heart, a pale body, a coloured skirt and a thin flare. `bead` is its small cousin for many lights at once. `comet` is the spark's tail along a path.
- **Use it:** when a single point should hold the viewer's eye and carry it from one place to the next. One spark per film; beads for the many.
- `comet(c, P, path, u); spark(c, P, ...path(u));`

### 3. Arrivals
`ripple`, `landing`, `flash`

![](house-kit/arrivals.png)

- **Source:** pilot 1.1 (one ring leaves the spark as it is born, `s11.ts`), 1.2 (the ripple along the glass as it lands; the flash as it goes into the building, `s12.ts`), 1.5 (the answer).
- **What it is:** three ways a light marks a moment. Each is played once, takes a 0..1 progress, and is gone at 1. `flash` stays well under the flash thresholds: one soft bloom, never repeated.
- **Use it:** `ripple` when something appears in open air, `landing` when it meets a surface, `flash` when it goes into something. Never as decoration, and never on a loop.
- `ripple(c, P, x, y, seg(t, at, at + 1.35, ease.out))`

### 4. Lead the eye
`outward`, `crest`, `letGoOfOthers` (and `pulse`, `during`); `slab`, `lamp`

![](house-kit/lead.png)

- **Source:** pilot 1.2 (the building wakes from where the light went in, outwards; a brighter crest passes as it does, `s12.ts`), 1.3 (every slit but one goes dim before the camera moves, `s13.ts`), 1.7 (the stations open from the middle); wall (cards come up in turn, `src/home/wall.ts`). `slab` and `lamp`: chip film chapter 4's machine parts (`ch4/machine.ts`, `block`) and the pilot's building and its slits (`scenes/ch1/symbols.ts`).
- **What it is:** timing curves for many things that act in turn. `outward(t, from, d)` is how far a thing at distance `d` has woken; `crest` is the wave passing it; `letGoOfOthers` dims everything but the subject, farthest first. `slab` is a solid thing (dark body, lit top edge, hairline rim) and `lamp` a light inside one.
- **Use it:** whenever more than one thing lights, opens or arrives. Start from where the eye already is. Before any camera move, let the light point at where the camera is going.
- `lamp(c, P, x, y, w, h, outward(t, from, d) * letGoOfOthers(t, later, near))`

### 5. A line of light
`lightLine(c, P, points, u, a?, 'hair' | 'beam')`

![](house-kit/line.png)

- **Source:** pilot 1.2 (the phone's outline, drawn in one stroke, `s12.ts`); chip film 7.3 (threads, `ch7/`), 4.8 (the beam through the machine, three passes of stroke, `ch4/s48.ts`).
- **What it is:** a path drawn up to progress `u` as light: `'hair'` is a hairline with a soft glow, `'beam'` is a wide soft pass, a pale pass and a hot core. It returns the head of the line, so a light can ride it.
- **Use it:** `'hair'` to draw an outline or a connection as the narrator names it; `'beam'` when light itself is the subject and travels.
- `lightLine(c, P, points, seg(t, a, b, ease.io))`

### 6. Camera: the lean, and the zoom through scale
`lean`, `portal`, `zoomLegs`, `zoomThrough`, `throughLight`

![](house-kit/zoom.png)

- **Source:** pilot 1.3 (one continuous zoom from the building to a rack to a chip, each picture handing over to the one inside it, `s13.ts`), 1.4 (the camera leans in by a fifth, `s14.ts`); chip film 6.4 (the same zoom, driven by the hand, `ch6/s62.ts`). Built on the engine's `zoomCamera`.
- **What it is:** `lean` is a slow push about a point. `zoomThrough` takes a list of pictures and the portals between them, and draws the one or two on screen at zoom `z`, cross-fading as one fills the frame. `zoomLegs` turns time into `z`: legs that touch keep their speed through the join; a gap is a rest. `throughLight` is the brief haze as the camera passes into something.
- **Use it:** `lean` to give a still subject weight (1 to 1.2, eased, over seconds). `zoomThrough` when the story changes scale and the viewer must not lose their place. Dim the others first (block 4), then move.
- `zoomThrough(c, [portal(at, to, times)], zoomLegs(t, [[2.4, 5.8]]), [far, near])`

### 7. Particles: a field that flickers, a flow that pours
`lattice`, `twinkle`; `pourOf`, `pour`

![](house-kit/field.png)
![](house-kit/pour.png)

- **Source:** pilot 1.4 to 1.6 (the chip's switches, flicking each on its own beat with slow waves of work across them, `symbols.ts`, `switches`); pilot 1.6 (the switches pour out across the world and blaze, `s16.ts`, `world`); chip film 3.1 (sand poured into a heap is the same move).
- **What it is:** `twinkle` is a square field of points, drawn about (0, 0), brought in from the middle outwards. `pour` sends particles from one place to resting places you give it, each on its own shallow arc, soft in flight and lit on landing; `blaze` lights them all and `drain` takes them away. Both batch their drawing by brightness, so thousands cost a handful of fills.
- **Use it:** `twinkle` for "a great many, all at work". `pour` for "this many, going there", where the targets are the topic's own shape (a map, a heap, a herd's ground).
- `pour(c, P, pourOf(targets, seed, order), { t, film: f.film, window: [3.1, 6.9], from: [x, y], size })`

### 8. Numbers
`bigNumber`, `counted`, `figures`; `follow`, `followed`

![](house-kit/number.png)

- **Source:** pilot 1.6 (the count to 336 billion and its halo, `s16.ts` and the engine's `.house-number`); chip film 2.2 and 4.4 (readouts in figures that hold still, `scenes/kit.ts`, `figures`); chip film 4.4, 5.4 and 6.4 (the picture gliding after the hand).
- **What it is:** `bigNumber` is the one big figure of a shot: serif, white, on a halo, dim while it runs and lit when it lands; its digits sit in fixed cells so nothing jitters. `counted(value, u)` is the pilot's count curve: it races through the small magnitudes and slows into the last. `figures` is a small readout with steady digits. `follow` makes a picture glide after a value that jumps (a touch moment's handle).
- **Use it:** `bigNumber` once, for the number the shot is about. `figures` for any value that changes while it is read. A number on screen must be in the approved script.
- `bigNumber(c, P, counted(n, ease.quadOut(seg(t, a, b))), n, CX, 300, 96, shown, landed)`

### 9. Labels and type
`serif`, `named`, `tag`, `hairline`, `stroke`, `size`; `SERIF`, `SANS`

![](house-kit/type.png)

- **Source:** pilot 1.7 (the stations' names); chip film 4.11 (a name and what it is, `ch4/`), 5.3 (labels on a hairline bracket, `ch5/s53.ts`), `scenes/kit.ts` (`serif`, `hairline`, `stroke`, `size`); the engine's `tag`.
- **What it is:** two voices. Newsreader (`serif`) for words and names in the picture; Instrument Sans small capitals (`tag`) for labels. `named` is a name with what it is beneath. `size(f, px, min)` keeps type readable on a small screen, where it grows relative to the picture: leave it room.
- **Use it:** sparingly. A label names what the narrator has just named. Words on screen come from the approved script.
- `named(c, P, f, 'ASML', 'the Netherlands', x, y, a)`

### 10. From shot to shot
`planner`, `houseShot`, `letGo`

![](house-kit/shots.png)

- **Source:** chip film `scenes/kit.ts` (`plan`, `shot`), used by every produced shot of chapters 2 to 7; pilot 1.2 to 1.5 (cuts on one unbroken air) and 1.7 (opens on 1.6's last picture and lets it go, `s17.ts`); chip film 2.1 and 3.1 (the same hand-over).
- **What it is:** `planner(content, manifest)` gives a topic its shot clock from the narrator's clips, so words and picture keep time. `houseShot(plan, paint, { cut })` is a produced shot. Two hand-overs sit beside the engine's soft cross-fade: a **cut on shared air** (`cut: true`; the stage does not move), and **let go** (`letGo`: the new shot opens on the old one's last picture and fades it while its own subject arrives).
- **Use it:** cut where the next shot opens on the same picture or the same air. Let go where the subject changes. Keep the engine's cross-fade for the rest.
- `houseShot(plan('2.1'), paint, { cut: true })`

### 11. Asleep and awake, out of the dark
`springTo`, `asleep`, `intoDark`

![](house-kit/awake.png)

- **Source:** wall, every card (`src/home/wall.ts`: the spring that wakes a card under the pointer, and the dark face its scene comes up out of); what a scene does with it: the chip's card (`topics/chip-v3/tile.ts`); chip film 6.4 (pictures sinking into the dark above the slider).
- **What it is:** `springTo` is a critically damped dial between asleep and awake: it leaves slowly, arrives slowly and can turn round half way. `intoDark` lays the canvas's own dark over a picture along a line, so the picture has no edge.
- **Use it:** for a topic's card on the wall, and anywhere a living picture must rest until it is wanted.
- `const v = springTo(spring, over ? 1 : 0, dt)`

## Left out, on purpose

- **The wall's light and plaster** (the WebGL pass in `src/home/light.ts`) and its question type: one use each, and they belong to the wall.
- **A film growing out of its card:** already shared, in `src/home/tile.ts` (`grown`, `aloft`, `LAND`). A topic's card uses that directly.
- **Subjects:** the building, the rack, the chip, the machine, the map. Each topic draws its own from `slab`, `lamp` and its own code.
- **The touch moments** (slider, drag, tap): a separate kit already, in `src/engine/kit/`.
- **The bank and cattle airs** (`AIR.bank`, `AIR.cattle`): they exist in the engine, but only the chip's air has been on screen in the sources. The demo's warm palette borrows the bank air to prove the palette argument, nothing more.

## Where the kit is not the source, line for line

- The palette-driven colours of `slab`, `lamp`, `twinkle` and `pour` are mixes of the palette's colours that land on the pilot's hand-picked values to within a shade under `CHIP_PALETTE`. They are not the identical hex codes.
- `bigNumber` paints on the canvas what the pilot sets as page text over a painted halo. Its digits sit in fixed cells, filling from the right; the pilot's centred text does the same job with tabular figures.
- `zoomLegs` is one of the pilot's two zoom timings: the one whose legs keep their speed where they touch.
- `flash`, `ripple` and `landing` keep the pilot's sizes as defaults; a topic may pass its own reach.
