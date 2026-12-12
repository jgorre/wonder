# v1: show the idea, not the world

Stills, then the first motion test, to art direction v1 (`docs/art-direction.md`), with Lumen's 4.5 as the benchmark.

See them live: `npm run dev`, then `http://localhost:5173/#/spike` ("v1 motion" and "v1 stills"; click a picture for full size). Each motion shot also plays alone at `#/v1-motion/2.4` and `#/v1-motion/6.3`. Re-render with `npm run v1:shots -- --export` (stills) and `npm run v1:motion -- --export` (key moments and recordings).

# The first motion test

2.4 and 6.3 as real shots: a hidden topic (`src/spike/v1/motion.ts`) played by the engine's own player, with the words from the approved script, the air drifting at low intensity and a camera that breathes. Each is 11 seconds. Recordings are `motion/2.4.webm` and `motion/6.3.webm` (not committed; the export makes them).

![The tab](motion/tab.jpg)

Checked: both hold 60 fps with no dropped frames (paint 2.3 and 1.6 ms a frame against a budget of 6), pass the flash check in normal and reduced motion (at most 1 and 2 flashes a second in any cell; the limit is 3), and pass the walkthrough in normal, reduced-motion and phone modes. Under reduced motion each shot is two stills, one per sentence.

## Pilot 2.4 ([2.6 s](motion/2.4-2.6s.jpg), [6.3 s](motion/2.4-6.3s.jpg), [7.1 s](motion/2.4-7.1s.jpg), [9.25 s](motion/2.4-9.25s.jpg))

- **Works:** the contrast is felt. One warm light flares at a time, in no order, while the right side is empty; then about 3,100 points catch from the middle in a third of a second and waves roll across them.
- **Works:** the geniuses keep plodding, one at a time, under the blaze, so both halves of the sentence are on screen at once.
- **Doesn't:** the blaze is a blue bar of light more than white-hot points, and the points shimmer slightly as the camera breathes. The army is empty for the first 4.6 seconds, so the frame is lopsided until sentence two.

## Pilot 6.3 ([2.6 s](motion/6.3-2.6s.jpg), [4.2 s](motion/6.3-4.2s.jpg), [6.4 s](motion/6.3-6.4s.jpg), [10.8 s](motion/6.3-10.8s.jpg))

- **Works:** the stacking is the most satisfying motion so far: each floor falls, lands, and lights the gap under it, four towers out of step with each other.
- **Works:** cause and effect read without words: lanes light, particles speed up into the chip, and the core goes from a pilot light to the brightest thing in the frame.
- **Doesn't:** "Three companies…" still has nothing on screen. The falling floors are flat-coloured until they land, and the first sentence wraps as "memory: memory / chips", which the player's balanced wrapping chose and the still did not.

# Round 3: the atmosphere becomes a dial

`src/engine/atmosphere.ts` is now a preset per topic (what the air is made of) and an intensity per shot (how much, 0 to 1, default 0.3). A shot may turn the dial during the shot: 2.4 and 6.3 start low and rise to 0.5 for the blaze and the full core. Stills: [round-3/](round-3/tab.jpg).

- **Chip preset:** bokeh, faint orbit rings, and flare logic (orbs are lit by the shot's light and brighter near it; small ghosts sit on the line from the light through the centre). No warm orbs.
- **Bank preset:** no orbs, no rings. A lamplight pool from above, ruled ledger lines that show only where the light falls, and nine slow gold motes that exist only while a shot says money is on screen.
- **2.4 ([round-3/pilot-2.4.png](round-3/pilot-2.4.png)):** 22 warm lights in a loose constellation, each with its own small flare; the army is distinct points on a lattice with one wave crossing it.
- **Bank ([round-3/bank.png](round-3/bank.png)):** "a new loan" and "a new deposit" are back, and the frame sits in the bank preset. The ledger lines are very faint at low intensity: easy to miss at tab size.

# Round 2: air

Every frame now sits in one shared atmosphere layer, `src/engine/atmosphere.ts`: haze, guide rings, bokeh at two depths, dust, bloom and grain. A topic hands it a palette, a shot says where its light is. The tab shows each frame's round 1 and round 2 side by side under the benchmark.

## Pilot 2.4 ([round-2/pilot-2.4.png](round-2/pilot-2.4.png))

- **Improved:** no people. Seven warm lights, each with its own flare, against about 3,500 faint cool points whose light runs together in the middle.
- **Improved:** the two halves now differ in kind (few and brilliant, many and faint), not only in count, and the warm/cool split does the labelling.
- **Falls short:** seven lights stand for "a few dozen" in the words. The army's glow is soft where it should blaze, and still wants motion.

## Pilot 6.3 ([round-2/pilot-6.3.png](round-2/pilot-6.3.png))

- **Improved:** the towers are slimmer, stand on plinths, differ in height (8 to 13 floors) and have a few floors burning brighter, with violet light in every gap.
- **Improved:** the chip's core is now clearly the hottest thing: the towers were dimmed so it wins, and its flare and bloom carry into the air.
- **Falls short:** the towers' shadow sides are nearly flat, the guide rings on the ground are almost too faint to see, and "Three companies…" still has nothing on screen.

## Bank ([round-2/bank.png](round-2/bank.png))

- **Improved:** four blocks, not eight, and two labels, not four ("a new loan" and "a new deposit" are gone). It reads as two things glowing, not a table.
- **Improved:** the 10,000 radiates: a warm fall-off, one long flare through both blocks, rings leaving. Gold stays gold (the fall-off is orange, so it no longer goes olive on the green).
- **Falls short:** it is a glow, not yet a flash: calmer than "money from nothing" deserves. The old slabs are still plain rounded rectangles, and without the two dropped labels the frame no longer says which side is the loan.

## The atmosphere layer

- **Works:** the three frames now share one air, and the bank and chip palettes each tint it their own way. Paint cost is about 4 ms a frame at tab size, bloom included.
- **Falls short of 4.5:** the benchmark's bokeh and rings are lit by one burst and feel caused by it; ours are placed, then lit. The warm accent orbs go muddy on dark blue.
- **Untested:** drift. The layer takes a time and moves the orbs and dust, but this round is stills only.

# Round 1

## 1. Pilot 2.4, straight-on ([pilot-2.4.png](pilot-2.4.png))

- **Works:** the comparison reads in a second: two dozen dim figures against 2,480 lit points, and the right side is plainly the bright, alive one.
- **Works:** the figures are lit only by the army's glow, a little more the nearer they stand, so one light ties both halves together.
- **Doesn't:** it is the flattest of the three. A dotted rectangle is tidy, not awe; it needs motion (all the points firing at once) to reach 4.5, and "geniuses" are only people-shapes, with nothing that says brilliant.

## 2. Pilot 6.3, diorama angle ([pilot-6.3.png](pilot-6.3.png))

- **Works:** the closest to the bar. Chip, four towers, data, plate: nothing else, the chip is the brightest thing, and the floors of the towers read at once because the light sits between them.
- **Works:** the plate fades out with no edge of a world, and the angle earns its place: where things sit is the lesson.
- **Doesn't:** the frozen particles read as dots with tails, not as flow, until they move. The second sentence ("Three companies…") has nothing on screen, so the frame only shows half its words.

## 3. Bank, straight-on ([bank.png](bank.png))

- **Works:** the clearest idea-per-pixel: two columns, one gold 10,000 on each, a line of light joining them. The gold on dark green is the strongest palette contrast of the three.
- **Works:** the type carries it: the number in the block, small labels, the caption. It would survive as a slide with no explanation.
- **Doesn't:** it leans on labels more than light ("a new loan", "a new deposit" are not in the placeholder words, though both are in the fact sheet). The older blocks are unlabelled boxes, and the glow above the gold goes slightly olive where it mixes with the green.

## Across all three

- Caption A (serif on a scrim) holds up on every palette; lines break at sentence ends.
- None of them matches 4.5 as a still: 4.5 has one burst of light with real depth around it; these are cleaner but calmer. 6.3 is nearest, 2.4 furthest.
