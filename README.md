# explainers (working name)

Kurzgesagt-inspired interactive explainers for the web. See `BIBLE.md`.

## Run it

```
npm install
npx playwright install chromium   # once, for the screenshot loop and the checks
npm run dev                       # then open the address it prints
```

Keys: **→** or **space** or a click moves on (the first press finishes the words on screen, the next goes to the next shot). **←** goes back. **↑ ↓ Enter** work a touch moment. **r** replays the shot, **d** shows the script's Screen line and the clock, **Esc** goes to the topic list. Any shot has its own address, for example `#/ai-chip/4.5`.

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

Type-checks, compares every word in `topics/*/content.ts` with the approved `03-script.md` (words, labels, quoted on-screen text, source links), and clicks through each topic in a headless browser to prove navigation never sticks. It clicks through three times: normally, with reduced motion switched on, and on a phone-sized portrait screen.

```
npm run check:flash                # measures every shot's frames against the flash limit (takes about 8 minutes)
npm run check:flash ai-chip 4.5    # one shot
npm run check:flash -- --reduced   # with reduced motion switched on
npm run check:flash -- --spike     # every shot on the style spike page (add --trace to see what flashes)
```

The flash check photographs each shot 30 times a second and fails if any part of the picture flashes more than three times in a second. Run it after touching anything that blinks, pulses or zooms past bright detail.

Add `?rm=1` to any address to see it the way someone with reduced motion switched on would: each shot becomes a few still pictures, one per sentence, and nothing loops or slides.

To look at a shot as it really plays (not frozen), at any second: `npx tsx scripts/peek.ts '#/ai-chip/4.5' 1 5 9 --reduced` (or `--mobile`).

## The style spike

Two visual directions, Lumen and Diorama, each rendering the same shots: three from the pilot and two range tests (a cattle drive at dusk, inside a bank), plus a Diorama variant of the plasma shot with borrowed light. Open `#/spike` to compare them side by side; the write-up and recommendation are in [`docs/style-spike/README.md`](docs/style-spike/README.md). Round one, which included Riso, is in [`docs/style-spike/round-1/`](docs/style-spike/round-1/README.md).

```
npm run spike:shots -- all 4.5 3 9 20   # the same moments in every direction
npm run spike:export -- --stills        # regenerate the stills and sheets in docs/style-spike/
```

## Where things live

- `src/engine/`: shared by all topics (player, navigation, progress, words, touch-moment kit).
- `topics/<slug>/`: one topic. The working files (`00` to `03`), `content.ts` (the topic as data) and `scenes/` (one function per shot).
- `src/spike/`: the style spike (not part of any topic; safe to delete once a direction is chosen).
- `docs/decisions/`: why things are the way they are.
