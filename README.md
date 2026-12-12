# explainers (working name)

Kurzgesagt-inspired interactive explainers for the web. See `BIBLE.md`.

## Run it

```
npm install
npx playwright install chromium   # once, for the screenshot loop and the checks
npm run dev                       # then open the address it prints
```

Keys: **→** or **space** or a click moves on: to the next sentence in a produced shot, and from a shot's end to the next shot (in an animatic shot, the first press finishes the words on screen and the next goes on). **←** goes back. **m** switches between the two caption modes. **↑ ↓ Enter** work a touch moment. **r** replays the shot, **d** shows the script's Screen line and the clock, **Esc** goes to the topic list. Any shot has its own address, for example `#/ai-chip/4.5`.

## Look at it without clicking

```
npm run shots -- ai-chip --sheets        # every shot's last frame, plus each touch moment in use
npm run shots -- ai-chip 4.5 --frames 6  # one shot at six moments
npm run shots -- ai-chip 4.5 --live 6    # the same, played in real time
npm run shots -- ai-chip --mobile        # at phone size
```

Pictures land in `shots/<slug>/` (not committed). Open `shots/<slug>/index.html` to page through them.

## Check it

```
npm run check
```

Type-checks, makes sure no recording or oversized file is tracked by git, compares every word in `topics/*/content.ts` with the approved `03-script.md` (words, labels, quoted on-screen text, source links), proves that the air's out-of-focus orbs only ever fade (`check:air`) and that no sentence is ever on screen while a picture makes its move (`check:beats`, below), and clicks through each topic in a headless browser to prove navigation never sticks. It clicks through three times: normally, with reduced motion switched on, and on a phone-sized portrait screen. The engine's canvas self-test (below) is walked the same way.

```
npm run check:flash                # measures every shot's frames against the flash limit (takes about 8 minutes)
npm run check:flash ai-chip 4.5    # one shot
npm run check:flash -- --reduced   # with reduced motion switched on
npm run check:flash -- --spike     # every shot on the style spike page (add --trace to see what flashes)
```

The flash check photographs each shot 30 times a second and fails if any part of the picture flashes more than three times in a second. Run it after touching anything that blinks, pulses or zooms past bright detail.

```
npm run check:perf                 # plays every shot in full and fails any that cannot hold 60 frames a second (takes about nine minutes)
npm run check:perf -- ai-chip 4.5  # one shot
npm run check:perf -- --seconds 4  # a quick look: the first four seconds of each shot
npm run check:perf -- --throttle 4 # as if the processor were four times slower (for information)
npm run check:perf -- --selftest   # proves the check fails a shot that is too slow
```

The performance check plays each shot the way a viewer gets it, at laptop size, and measures the time between frames and how long each canvas scene took to draw. The budget is in `src/engine/budget.ts` and explained in [`docs/decisions/002-canvas.md`](docs/decisions/002-canvas.md). Run it, and the flash check, before calling a shot done.

Add `?rm=1` to any address to see it the way someone with reduced motion switched on would: each shot becomes a few still pictures, one per sentence, and nothing loops or slides.

To look at a shot as it really plays (not frozen), at any second: `npx tsx scripts/peek.ts '#/ai-chip/4.5' 1 5 9 --reduced` (or `--mobile`).

To look at a shot's motion, frame by frame: `npx tsx scripts/strip.ts ai-chip 1.3 --n 16` makes one sheet of the shot frozen at sixteen moments (`--from 2 --to 4` for a closer look, `--at 5.2` for one full-size frame, `--demo 1` for a touch moment in use, `--mobile`, `--landscape`, `--reduced`).

To watch a run of shots the way a viewer gets them, joins included: `npx tsx scripts/record.ts ai-chip 1.1 1.7 --guess` plays them in real time and writes a recording and a sheet of every join (the frame before each cut and the frames after) to `shots/rec/`. Add `--frames 0.5` to also get the run as contact sheets, a frame every half second, each labelled with its shot, its time and the sentence that was up; add `--captions=old` to record the earlier caption mode. Recordings are not committed.

## Captions: one sentence per beat

Produced shots show their words one sentence at a time, always in the same spot ([`src/engine/captions.ts`](src/engine/captions.ts)). The rhythm is read, then watch: a sentence arrives whole, is held for as long as it takes to read (0.6 s plus 0.3 s a word, never under 1.6 s), leaves, and only then does the picture make its move. While a sentence is up, only idle motion runs (the air, the camera's breathing, switches flickering). A shot ends on its last move, with no sentence up, and waits for →.

- → goes to the next sentence: the next one in this shot, or the first of the next shot. ← goes back a shot.
- A chapter's title counts as a sentence: when a chapter opens, the title is up alone and the first sentence waits for it.
- A scene opts in by giving the player its beats: `ctx.beats(list)`, where each beat is when a sentence arrives and when it starts to leave. `beatScript(words)` builds that list and the times of the moves between sentences (`say()`, `move(seconds)`); `topics/ai-chip/scenes/ch1/timing.ts` shows the pattern. A scene that does not call `ctx.beats` (the animatic) keeps the earlier captions.
- The earlier mode, where the words build up into a block while the picture moves, is still there for comparison. Press **M** to switch while watching (the current shot starts again), or add `?captions=old` to the address (`?captions=new` to go back). Each produced shot keeps a timing table for each mode, so the art is the same and only the moments differ.
- `npm run check:beats` proves the rule. It steps through every beats shot a tenth of a second at a time with the film's clock held still, so idle motion cannot change the picture, and fails if the picture changes at all while a sentence is up, or if two sentences are ever up together. `--sheet` writes a timeline of each shot to `shots/beats/`.

## Touch moments

A touch moment is optional and says so: the player shows one calm line under the picture, what to do and how to skip it ("Drag to guess · or press → to skip"; "tap ›" on a touch screen). The kit supplies the first half (`hint` on the handle it returns).

A click on the scene never advances during a touch moment, so a missed drag cannot jump ahead. → and the next button always skip it. A guess is locked in with its button; once it is (`settled()` on the handle), the hint goes and a click on the scene advances again.

## The house style in the engine

Produced shots wear the house style ([`docs/art-direction.md`](docs/art-direction.md)); shots still waiting keep the animatic's plain look. A scene opts in with `ctx.look('house')`.

- `src/engine/house.ts`: the drawing vocabulary (glow, haze, streak, spark, shade, the breathing camera, small-caps tags).
- `src/engine/house.css`: the words, the chrome and the touch-moment kit in the house style. A topic supplies its palette as custom properties (`topics/ai-chip/look.css`) and its canvas colours and air in `look.ts`.
- `frame.film` is a clock that runs on across every change of shot while the film is running, so drifting air, the camera and anything else alive do not jump at a join. `ctx.cut()` joins two shots on a matching picture; without it a shot dissolves in over the last one.
- The air's large out-of-focus orbs come from `farOrbs()` in `src/engine/atmosphere.ts`: each drifts on a fixed path and fades to nothing before it reaches the frame's edge or the part of the picture kept clear, so one can never appear or vanish abruptly. A topic's `airAt` limits how fast the air's light may change while the film runs (`frame.live`), so it cannot jump at a join either. `npm run check:air` follows every orb through half an hour of film to prove it.
- The pilot's dot-matrix world map (`topics/ai-chip/world.ts`) is made by `scripts/world-dots.ts` from Natural Earth's public-domain land outline.

## Canvas scenes

Real scenes are painted on a canvas ([decision 002](docs/decisions/002-canvas.md)). A scene hands the engine a painter, a function that draws one frame from nothing, and the engine does the rest:

```ts
'4.5': ({ paint, tl }) => {
  const s = { glow: 0 };
  tl.to(s, { glow: 1, duration: 2 });          // tween plain numbers on the shot's timeline...
  paint((c, frame) => {                        // ...and draw from them, or from frame.t directly
    c.fillStyle = `rgba(255, 194, 71, ${s.glow})`;
    c.fillRect(0, 0, 1600, 900);
  });
},
```

The animatic's placeholder scenes still draw in SVG; both kinds run side by side. `#/engine-selftest` (dev server only) is a six-shot canvas topic that exercises every engine rule; it is hidden from the home page.

## The style spike

Two visual directions, Lumen and Diorama, each rendering the same shots: three from the pilot and two range tests (a cattle drive at dusk, inside a bank), plus a Diorama variant of the plasma shot with borrowed light. Open `#/spike` to compare them side by side; the write-up and recommendation are in [`docs/style-spike/README.md`](docs/style-spike/README.md). Round one, which included Riso, is in [`docs/style-spike/round-1/`](docs/style-spike/round-1/README.md).

The first tab, "Hero: bank", is the round after that: one frame built to [`docs/art-direction.md`](docs/art-direction.md) in four lighting moods and two lenses, with two caption treatments, beside Lumen's 4.5 as the benchmark. Its ranking and shortfalls are in [`docs/style-spike/hero-bank/README.md`](docs/style-spike/hero-bank/README.md); `npm run hero:shots -- all 6.4` photographs it.

```
npm run spike:shots -- all 4.5 3 9 20   # the same moments in every direction
npm run spike:export -- --stills        # regenerate the stills and sheets in docs/style-spike/
```

## Where things live

- `src/engine/`: shared by all topics (player, navigation, progress, words, touch-moment kit). `canvas.ts` is the surface scenes paint on, `draw.ts` the style-neutral drawing helpers, `budget.ts` the performance budget, `selftest/` the canvas self-test topic.
- `topics/<slug>/`: one topic. The working files (`00` to `03`), `content.ts` (the topic as data) and `scenes/` (one function per shot).
- `src/spike/`: the style spike (not part of any topic; safe to delete once a direction is chosen).
- `docs/decisions/`: why things are the way they are.

Recordings are never committed (`.gitignore`, enforced by `npm run check`). Stills are. To make the spike's recordings locally: `npm run spike:export -- --video`.
