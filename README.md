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

Type-checks, compares every word in `topics/*/content.ts` with the approved `03-script.md` (words, labels, quoted on-screen text, source links), and clicks through each topic in a headless browser to prove navigation never sticks.

```
npm run check:flash                # measures every shot's frames against the flash limit (takes about 8 minutes)
npm run check:flash ai-chip 4.5    # one shot
```

The flash check photographs each shot 30 times a second and fails if any part of the picture flashes more than three times in a second. Run it after touching anything that blinks, pulses or zooms past bright detail.

Add `?rm=1` to any address to see it the way someone with reduced motion switched on would.

## Where things live

- `src/engine/`: shared by all topics (player, navigation, progress, words, touch-moment kit).
- `topics/<slug>/`: one topic. The working files (`00` to `03`), `content.ts` (the topic as data) and `scenes/` (one function per shot).
- `docs/decisions/`: why things are the way they are.
