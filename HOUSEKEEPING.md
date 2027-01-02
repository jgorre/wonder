# Housekeeping

Things we set aside that still need addressing. When Jordan says "housekeeping", we start from this list. Anything set aside during work gets added here; anything done gets removed.

Last updated: 2027-01-02.

## Chip (topics/chip, film in topics/chip-v3)
- Script review of Chapters 4–7 with Jordan. Notes so far in topics/chip/STATUS.md: make clear why the mirrors are needed; maybe cut the "mirror as big as Germany".
- Jordan to watch the waiting loops: 6.4 and 7.2 (a haze painted over the chat), 4.10 (crates appearing above the planes), 1.6 (the busiest loop).
- Bug: in 5.2 the middle layer starts already carved on the first pass. One-line fix.
- The 4.7 → 4.8 cut (from the new star into the old, smaller plasma).
- Fact-check the new claims from the Chapters 1–2 review (listed in topics/chip/STATUS.md).
- npm run check fails: chip-v3 shot 1.7 has a Say line identical to its Words (drop the Say line).

## Cattle drive (topics/cattle-drive)
- Release check: npm run check:full and npm run check:flash, then Jordan's Safari playthrough.
- 4.7 → 4.8: wait more than about 7 s on 4.7 and the mill has stopped; 4.8 opens with it running again.
- 5.3: the riders ride out of the picture about a minute after the arrow; after that only the windmill turns.

## Bank (topics/bank)
- 1.5: the guess's wall of standing cash could be brighter (Jordan, 2026-12-25).
- The storyboard's parts (topics/bank/parts.ts) and the storyboard's two rules at the top of topics/bank/look.css are used only by Chapter 4's storyboard: remove them once it is produced and approved.
- 4.6: re-check the 3 trillion and 19 trillion figures (Federal Reserve) before release.
- Record Lauren for Chapter 4 and again for 5.1 and 6.3 (Kokoro for now; `scratch` in src/voice.ts).

## Site and engine
- Frame rate felt off at points in the bank film's Chapter 1 (Jordan, 2026-12-25). A cause was found the same day: the engine's bloom (atmosphere.ts) running on two pictures at once, while one shot dissolves into the next, dropped every other frame for about a quarter of a second at each shot change. The Chapter 1 produced on 2026-12-25 works around it in topics/bank/light.ts (a lighter bloom that comes up just after the dissolve) and passes `npm run check:perf -- bank 1.x` on every shot with no dropped frames (1.9 to 3.6 ms a frame against the 6 ms budget). Still to do: Jordan's own watch for smoothness on his machine.
- Move that fix into the engine: other films that use the atmosphere's bloom probably drop frames at shot changes too (not measured).
- Phones: arriving straight at a shot shows the chapter card over the "Turn your phone sideways" hint (seen at #/bank/1.5 on a portrait phone).
- Go deeper: the format and the bar are decided (BIBLE, "The ending and Go deeper"; process/brief-go-deeper.md), and the bank film has its page (topics/bank/scenes/deeper.ts, words in go-deeper-page.md). Still open: the other topics' sources are the old lists and need the five rungs; the bank page is the bank's own, so what of it moves into the engine for every topic is undecided; the Citéco game on the bank page hasn't been played through.
- Homepage: the cattle drive card's herd walks too fast on hover.
- Homepage: the phone layout (upright phones) was never designed.

## Parked by choice (not housekeeping until Jordan unparks them)
Sound, the ElevenLabs licence, hosting and deployment, performance on slow machines, the volcano topic.
