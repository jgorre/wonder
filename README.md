# explainers (working name)

Kurzgesagt-inspired interactive explainers for the web. See `BIBLE.md`.

## Run it

```
npm install
npx playwright install chromium   # once, for the screenshot loop and the checks
npm run dev                       # then open the address it prints
```

The address opens the homepage, the Question Wall (`src/home`): click a card and it grows into its film, with sound. A topic brings its card in `topics/<slug>/tile.ts` and is hung by its slug in `src/home/cards.ts`; places no topic has taken yet hang as quiet empty cards. Topics without a card (`ai-chip`) are reached by their address, for example `#/ai-chip`.

A narrated topic opened by its address starts on a start screen: **Start** (with sound) or **Read instead** (no sound).

Keys: **→** or **space** or a click moves on: while a shot is still playing, the first press finishes it (and stops the narrator) and the next goes to the next shot. **←** goes back. **S** turns the sound on or off, **C** hides or shows the words while they are narrated (they start shown). **↑ ↓ Enter** work a touch moment. **r** replays the shot, **d** shows the script's Screen line and the clock, **Esc** goes back to the homepage, and so does **→** once the last shot has finished. Any shot has its own address, for example `#/ai-chip/4.5`.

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
npm run check        # fast: run when asked (there are no commit hooks)
npm run check:full   # slow (about an hour: beats, plus every narrated shot of both topics played in real time): run at milestones
```

`npm run check` type-checks, makes sure no recording or oversized file is tracked by git, compares every word in `topics/*/content.ts` with the approved `03-script.md` (words, spoken forms, labels, quoted on-screen text, source links), checks the narrator's files against the script (`check:voice`), and proves that the air's out-of-focus orbs only ever fade (`check:air`).

`npm run check:full` does all of that, proves that in beats no sentence is on screen while a picture makes its move (`check:beats`, about 3 minutes), plays every narrated topic in a headless browser and checks the voice and the "your turn" cue in use (`check:narration`, below), and clicks through each topic to prove navigation never sticks: three times, normally, with reduced motion switched on, and on a phone-sized portrait screen. The engine's canvas self-test (below) is walked the same way. Run it at milestones only: before a chapter or story gate, before shipping, or when asked.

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

To watch a run of shots the way a viewer gets them, joins included: `npx tsx scripts/record.ts ai-chip 1.1 1.7 --guess` plays them in real time and writes a recording and a sheet of every join (the frame before each cut and the frames after) to `shots/rec/`. Add `--frames 0.5` to also get the run as contact sheets, a frame every half second, each labelled with its shot, its time and the sentence that was up. Add `--voice` to record it as it plays with the narrator: the recording has the narrated pacing but no sound (a browser's screen recording is silent), and the frame labels say which sentence was being spoken. To hear it, open the site and press Start. Recordings are not committed.

## Narration

A narrated shot plays its original timeline, and the narrator says each sentence at the moment its caption used to appear ([decision 003](docs/decisions/003-narration.md)). The pilot (`ai-chip`) is narrated throughout (Chapter 1 by a manual take, the rest by Kokoro); `chip`, the real first topic, is narrated by Kokoro throughout, as every draft is (flow step 4).

- **The voice is made here, not in the browser**: `npm run voice` cuts the manual takes (or runs the open Kokoro model) on this machine and writes one small MP3 per sentence to `topics/<slug>/voice/`, with a `manifest.json` of what each says and how long it lasts. It only remakes what has changed. The files are committed.
- **Three narrators, one switch**: `SOURCE` in [`src/voice.ts`](src/voice.ts) is `'manual'` (what is committed now), `'kokoro'` (local, free, the fallback) or `'elevenlabs'`. **Manual takes** are whole chapters recorded by hand on the ElevenLabs website and listed in `MANUAL` (Chapter 1: Danny, `eleven_v4`); `npm run voice` cuts each into one clip a sentence at the sentence boundaries, with local Whisper word timings refined by the measured pauses, and checks every clip with two recognisers ([`scripts/voice-take.ts`](scripts/voice-take.ts)). The takes are WAVs too large for git: they live in `topics/<slug>/voice/manual/` on the machine that made them, and are only needed to cut again. A chapter with no take is narrated by Kokoro. `'elevenlabs'` is the API (the voice "Danny" on `eleven_v3`; it needs a paid plan for library voices and `ELEVENLABS_API_KEY` in `.env`, which git ignores, and it spends credits). Through the API a chapter is recorded as one continuous take and cut into sentences by its character timings; unchanged sentences are never sent again; the character count is printed first, and `npm run voice -- --dry` prints it and sends nothing. A `Say:` line may carry audio tags such as `[curious]`: ElevenLabs gets them, Kokoro does not, and captions always show the Words.
- **The narrator is one line**: `VOICE` in [`src/voice.ts`](src/voice.ts) (also the pace, and which chapters are narrated). Change it, run `npm run voice`. `#/voices` plays the same four sentences in six candidate voices (`npm run voice -- --samples` makes those).
- **What is said** is each sentence of the shot's Words, exactly. Where that reads badly aloud, the script gives the shot a `Say:` line under its `Words:` line: the same sentences, written as they are said ("three hundred and thirty-six billion"). The meaning must not change; `check:script` insists on the same number of sentences.
- **Pacing.** If the narrator is still on a sentence when the next one is due, the shot's timeline waits at that mark and the picture keeps breathing; it goes on a breath after they finish. The narrator is never cut off by the film and never talks over the next sentence. Once the narrator has finished and the picture has stopped moving (`settle`: the end of the scene's own tweens), the shot is done: the rest of its timeline, the reading time a viewer without sound would need, is not played out to a still picture. The shot then waits for →, and only then does **Continue** light. A scene timed to its clips (as `topics/chip/parts.ts` does with `pace()`) never needs to wait at all.
- **The words** show while they are narrated, in the same caption style, each sentence arriving as it is spoken; **C** hides them and shows them again. **S** turns the sound off, which is exactly the captioned film (turning it back on in mid-shot starts the shot again, since the narrator cannot join in mid-sentence). → in mid-shot finishes the shot, stops the narrator and shows the shot's words, so nothing is lost by skipping. The same two switches are in the bar at the bottom, for phones.
- **The start screen** is there because a browser will not play sound until the viewer has clicked. `?sound=off` in the address answers it in advance with "Read instead" (the scripts here play with the sound off unless told otherwise).
- `npm run voice -- --listen` has a speech recogniser write down what each new clip says and compares it with the words: the nearest thing to hearing them that a script can do. `npm run check:voice` checks the files against the script without playing anything; `npm run check:narration` plays the chapter in a browser and checks that every sentence is spoken on its cue, whole, and never over another.

## Whose turn it is

The forward button says whether the film is playing or waiting. While a shot plays (or the narrator is still speaking) it is dimmed. The moment the shot is waiting for the viewer it lights, breathes slowly, and says **Continue**. A touch moment that has not been used yet shows the plain button (its hint line says what to do and how to skip); once the moment has played out (`ready()` on its handle: the answer has arrived, the build is complete) it lights the same way. The player works this out once a frame and writes it on itself as `data-turn` (`playing`, `open`, `ready`, and `over` at the end of a topic that has a card on the homepage, where the way out comes up instead); the stylesheets do the rest. `check:narration` fails if "Continue" ever shows while a shot is playing, or does not show while one is waiting.

## Topics

Each topic is a folder under `topics/` with an `index.ts` that exports `topic` (picked up automatically): its working files from the flow, `content.ts` (the script's words, mirrored, and checked by `check:script`), a scene per shot, and its voice.

- `ai-chip`: the private pilot. Chapter 1 is the gold standard (tag `gold-standard-ch1`); left as it is.
- `chip`: the real first topic, at flow step 4: the narrated animatic, `#/chip/1.1`. Every shot has a placeholder scene (rough labelled shapes, timed to the narrator's clips by `pace()` in `topics/chip/parts.ts`), Kokoro narrates every sentence, and the touch moments are 1.4 (guess), 3.2 (zoom: the narrator walks the scale, the viewer can take it over) and 4.1 (scrubber, the same way).
- **Interludes.** A script may put a short chapter between two others (`## Interlude: The surface`, scene ids `I.1`, `I.2`). It is a chapter with `interlude: true` in `content.ts`: its own marker in the progress bar, called "Interlude", and the chapters after it keep their numbers.
- **Labels in the picture.** In the chip script a `Label:` line is short text drawn in the picture ("RUBIN · NVIDIA"), not a line under the words: such a topic sets `labels: 'picture'`, and its scenes draw the label's parts (the only names and numbers they put on screen).
- **The ending card** is the engine's. Its sources may be written `<emoji> **Title** (https://link). Why.` (the pilot) or `Kind: Title. Why. https://link` (chip's `## Go deeper` section); a narrated card keeps its words beneath it.

## Captions

The words appear as in the first production version: the caption grows sentence by sentence while the picture moves, each sentence at a cue the scene sets (`ctx.cue`). A caption too long for the room above the controls (or above a touch moment's hint) is set a size smaller in the plain look.

One sentence per beat ([`src/engine/captions.ts`](src/engine/captions.ts)) was tried and did not test well: it roughly doubles a chapter's length. It is still in the code, without a voice, so the two can be compared: add `?captions=new` to the address. Each Chapter 1 shot keeps a timing table for each mode (`topics/ai-chip/scenes/ch1/timing.ts`), so the art is the same and only the moments differ. `npm run check:beats` still proves its rule (no sentence on screen while the picture moves).

## Touch moments

A touch moment is optional and says so: the player shows one calm line under the picture, what to do and how to skip it ("Drag to guess · or press → to skip"; "tap ›" on a touch screen). The kit supplies the first half (`hint` on the handle it returns).

A click on the scene never advances during a touch moment, so a missed drag cannot jump ahead. → and the next button always skip it. A guess is locked in with its button; once it is (`settled()` on the handle), the hint goes and a click on the scene advances again. Locking in is the viewer's last press on that shot: the answer is revealed, stays a moment beside the guess, and the film moves on to the next shot by itself (`advance` on the handle; **Continue** never lights in between).

## Tools for produced shots

The engine has shared tools for produced shots. They are not a look to copy: each topic's look comes from its concept phase, true to "What every film should feel like" in [`BIBLE.md`](BIBLE.md). A produced scene turns on the produced captions and controls with `ctx.look('house')` (the name is from the pilot); shots still waiting keep the animatic's plain look.

- `src/engine/house.ts`: the drawing vocabulary (glow, haze, streak, spark, shade, the breathing camera, small-caps tags).
- `src/engine/house.css`: the words, the chrome and the touch-moment kit, as produced shots show them. A topic supplies its palette as custom properties (`topics/ai-chip/look.css`) and its canvas colours and air in `look.ts`.
- `frame.film` is a clock that runs on across every change of shot while the film is running, so drifting air, the camera and anything else alive do not jump at a join. `ctx.cut()` joins two shots on a matching picture; without it a shot dissolves in over the last one.
- A finished shot breathes by itself while it waits for the viewer (`IDLE` in `src/engine/player.ts`). A shot whose picture already lives on (a herd that walks on, a waiting loop of its own) calls `ctx.ownLoop()` and is left alone.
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
