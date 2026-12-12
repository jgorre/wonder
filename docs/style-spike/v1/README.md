# v1 stills: show the idea, not the world

Three still frames to art direction v1 (`docs/art-direction.md`), with Lumen's 4.5 as the benchmark. No motion in this round.

See them live: `npm run dev`, then `http://localhost:5173/#/spike` (the "v1 stills" tab; click a picture for full size). Re-render round 2 with `npm run v1:shots -- --export`.

![The tab](round-2/tab.png)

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
