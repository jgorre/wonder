# Hero frame: inside a bank

One frame, built to [art direction v0](../../art-direction.md), which replaced both spike styles. The benchmark is Lumen's 4.5 tin plasma, and it plays first on the tab.

![Every variant beside the benchmark](all-variants.jpg)

**Short answer.** Golden hour and night hold up next to the benchmark. Blue hour holds up in motion more than as a still. Soft day does not get there. None of them would honestly pass beside a Kurzgesagt frame yet: the light and atmosphere are close, the drawing of the objects is not.

## How to look

- `npm run dev`, then open `#/spike`. "Hero: bank" is the first tab. Click a picture, or press 1 to 9, for full size; 0 or Esc comes back.
- `npm run hero:shots -- all 6.4` photographs every variant; `npm run hero:shots -- --export` regenerates this folder.
- Each variant is a ten-second loop. The `moments-*.jpg` sheets show 1.2 s, 4 s and 9.4 s of each.

| | |
|---|---|
| ![](golden.jpg) Diorama, golden hour | ![](night.jpg) Diorama, night |
| ![](dusk.jpg) Diorama, blue hour | ![](day.jpg) Diorama, soft day |
| ![](street-dusk.jpg) Cinematic, blue hour | ![](street-night.jpg) Cinematic, night |
| ![](caption-a.jpg) Caption A | ![](caption-b.jpg) Caption B |

## What was built

The four moods are one model under four lights, not four colourings. Each mood sets the sun's direction and colour, the sky and bounce light, how long and how soft the shadows are, which lamps are on, what the windows show, the haze, the bloom and the grade. The shadows are projected along the sun, so they move when the sun does: the golden-hour window patches on the floor and the shafts above them come from the same window openings.

- **Light.** One key light per mood, sky and bounce fill, cast shadows from walls, furniture, people, trees and buildings, contact shadows under feet, and warm local light from fourteen interior lamps.
- **Glow.** Lit windows, lamp globes, desk lamps, street lamps, the tram, coins and the vault's gold, with bloom on what is nearly white.
- **A world.** The bank stands on a street corner with a park, neighbours, a tram, a van, cars and passers-by, all fading into the mood's haze.
- **Miniature.** Tilt-shift focus on the room, soft above and below it.
- **Camera.** A slow push with a slight drift; it never rests.
- **Material.** Stone, wood, marble, brass, steel, copper and glass each take the light differently, and grain runs over everything.
- **People.** About thirty simple figures that walk, queue, turn their heads and carry things.
- **Motion.** A guard carries a case from the van to the door, a clerk wheels gold to the vault, coins cross the counters, the tram passes. Nothing depicts lending.

The cinematic lens is the same model, lights, people and moods seen level from the far pavement, with the bank whole instead of cut open, plus a sky. Depth of field there is by layer.

## Ranking of the moods

1. **Golden hour.** The best frame. The light does the storytelling: shafts through the tall windows, window shapes on the floor, long shadows across the street, warm light against cool shade. It is the only mood where the picture would still read with the colour taken out.
2. **Night.** The most striking, and the closest in kind to the benchmark, which is also light in darkness. The lantern idea reads at once. It is warmer and more uniform inside than I would like, and the street outside loses most of its detail.
3. **Blue hour.** The prettiest palette and the best ten seconds, because the lamps come on one by one. As a single still it sits between the other two without the structure of golden hour or the drama of night.
4. **Soft day.** Does not meet the bar. It is clean and readable, with real shadows, but it looks like good stock isometric illustration. With nothing glowing, the frame has no anchor, and the light is too even to carry it.

For the cinematic lens I chose blue hour and night. Blue hour is the better of the two and probably the best single cinematic frame here. Golden hour and day also render in this lens (the code takes any mood) but were weaker: at golden hour the sun is behind the bank, so the front is in shade.

## Captions

- **A, type on a soft scrim (recommended).** Newsreader on the frame's own shadow colour, deepened into a long gradient with no edge, under a small spaced kicker in Instrument Sans. It is legible on every mood, costs only the bottom of the frame, and is drawn under the grain so it sits in the picture.
- **B, type set in the haze.** A bank of the scene's own air gathers in the out-of-focus corner and the type is ranged left in it, dark ink on a light sky, pale on a dark one. It looks more like part of the scene, but it needs a quiet corner to exist, and here it washes out the top-left windows, which are among the best things in the frame.

The words are placeholders that only describe the picture. The bank topic has no approved script, so nothing on screen makes a claim.

## What still falls short

- **The drawing.** Trees are stacks of flat discs, vehicles are boxes, and people are capsules. At diorama size the people pass; in the cinematic lens they are small silhouettes with little gesture. This is now the largest gap to the reference, larger than anything in the lighting.
- **Soft day.** See above. I would not ship it as it is.
- **Night interior.** Still a little hot and yellow near the counter; the marble pattern survives but only just.
- **Depth of field.** Two blur bands from a pyramid of halved images. The far corners are slightly blocky, and the cinematic lens's near layer is soft in a low-resolution way.
- **Cinematic lens.** The camera is orthographic, so there is no perspective and distant things climb the frame instead of shrinking. The trees behind the bank look larger than they are. The near pavement is empty.
- **Shadows.** One softness per mood; they do not sharpen where they touch. Furniture does not shadow the walls.
- **Reduced motion.** Not handled: the camera keeps breathing.
- **Cost of making it.** About 3,900 lines for one frame. Roughly 1,500 of those (camera, shading, post, props, moods) carry over to any other diorama; the bank itself was built by hand.

## Checks

- **Frame rate.** 60 frames a second for every variant in Chromium with the GPU on (Apple M2), at 1600×900 and a device pixel ratio of 1, worst frame 19 to 23 ms. Not measured at a pixel ratio of 2.
- **Without a GPU** (the headless capture browser) one frame takes roughly 70 to 100 ms. That is why captures are slow; it is not what a viewer sees.
- **Flashing.** `npm run check:flash -- --spike hero:<variant>` passes for all eight, against a limit of three flashes a second in any cell: at most one for the diorama moods and caption B, two for the cinematic lens, none for caption A.
- **Fonts.** Newsreader and Instrument Sans, both under the SIL Open Font License 1.1, from Fontsource.

## What I would try next

1. **Redraw the objects, keep the light.** A small library of better silhouettes for trees, vehicles and figures would move every mood up at once.
2. **Make golden hour the house light for dioramas,** night for the moments that should awe, and blue hour where lights coming on is the point.
3. **Give day one more attempt or drop it.** The attempt would be hard morning sun with large, saturated patches and deep coloured shade, so that sunlight itself becomes the glowing thing.
4. **A perspective camera for the cinematic lens,** so the street recedes and a drifting camera gives parallax.
5. **Move the finish to one WebGL pass** (focus, bloom, grade, grain) if the 2× measurement turns out to need it.
6. **Try caption A on a pilot scene** with script text.
