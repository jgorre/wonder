# Concepts: cattle-drive

Concept phase of production (process/README.md, "Animatics and production are kept apart"), 2026-12-15. Three different ideas for how this topic looks and moves, two stills each: the hero frame (1.1) and the overhead herd on the move that Chapters 2 to 4 keep returning to. Nothing is built as a shot yet. Jordan picks or mixes; only then is Chapter 1 built.

Each overhead still shows the central picture (3.2): the leaders lit at the front, point riders at the corners, swing and flank riders holding the edges, the rest of the herd following the bend.

| | 1.1, the hero frame | The overhead herd |
|---|---|---|
| **1. Long shadows** | ![](long-shadows/1.1-hero.png) | ![](long-shadows/overhead-herd.png) |
| **2. Rim light** | ![](rim-light/1.1-hero.png) | ![](rim-light/overhead-herd.png) |
| **3. The living map** | ![](living-map/1.1-hero.png) | ![](living-map/overhead-herd.png) |

## 1. Long shadows

**The low sun does the drawing.** Side-on, the herd is silhouettes in lit dust against one enormous sun, horns catching the light. From straight above, each animal is a small sunlit hide and a long plum shadow, and the shadow is its whole side view: the horns, the legs, the hat on a rider. So the one view that normally hides what an animal is (a back, seen from above) shows it twice. The land is grass in raking light that falls to the house's dark at the edges of the frame; the leaders and the riders are the things the light picks out. **Motion:** a slow, heavy four-beat walk, every animal on its own phase, and you can see it from above because the legs walk in the shadows; heads nod, tails switch, the line bends as each animal eases onto the curve the leaders drew. Riders' horses step out on smooth arcs with their long shadows swinging round as they turn. Everything is posed from a stride phase by code, never from drawn frames. **The shot it makes unforgettable:** 4.6. The night herd is almost nothing, then one lightning flash throws three thousand hard shadows across the ground at once, and they run. (Also 1.7: as the camera rises, the silhouettes lie down and become the shadows, in one move.)

## 2. Rim light

**The pilot's language, kept pure: a dark canvas, and nothing exists but what the light touches.** Side-on, the herd is a darker dark crowned with hundreds of gold horn arcs and the thin lit lines of backs, with the sun a single star on the horizon. From above it is a river of embers: a lit flank and a bright pair of horns per animal, the leaders burning gold, the riders as the pilot's white stars. It is the closest of the three to ai-chip Chapter 1 and the cheapest to paint. **Motion:** light moves, more than bodies do. The horn arcs rock with each step, the rim lines slide along the backs, a turn travels down the line as a ripple of glints, and the riders' stars glide on eased curves. It will sit at 60 fps easily. Its weakness is the motion bar itself: from above there are no legs to see, so the gait can only be implied. **The shot it makes unforgettable:** 4.5. The sleeping herd as a field of dim embers, and two stars circling it slowly in opposite directions; then 4.6, when every ember flares at once.

## 3. The living map

**The whole film is one sheet: a surveyor's map of 1867 in pale ink on the dark canvas, and the herd is the only thing on it that is alive.** Contours, a creek, grass signs and the land's own name are engraved on the ground; the cattle are flat cut-outs in every longhorn colour, standing up on the sheet when the camera is low and lying on it when the camera is overhead. Riders are ringed marks with their names on hairlines (point, swing, flank), so lettering and line do the explaining. The camera never cuts: it tilts and glides over the one sheet from Texas to Kansas. **Motion:** the camera is the star, in long eased tilts and zooms, steady at 60 fps because ink lines are cheap to project. The cut-outs walk with the same stride-phase gait (side-on when the sheet is tilted; a swing of the barrel, head and tail from above), the dotted trail draws itself ahead of the leaders and the beaten trail grows behind them. **The shot it makes unforgettable:** 5.4. The trails fade from the sheet one by one as fences and track spread across it, and then the camera drops back to the herd, still walking.

## Which one

**Long shadows.** It is the only one where the overhead herd is unmistakably cattle at a glance, and the only one where a real gait is visible from above, which is where this film spends three chapters. It also gives the topic its own look while keeping the house's rule that light carries meaning. The other two are worth borrowing from: the living map's lettering and hairline labels for the map shots (1.2 to 1.6, 5.4) and the hover (2.5), and rim light's darkness for the night (4.5 to 4.8).

## Notes

- Made with `scripts/draw.ts` from `<concept>/still.ts` (exports `hero` and `herd`); the shared anatomy is `kit.ts` (`sheet` draws the model sheet). The header of each still.ts has the command that re-renders it.
- The captions are painted to match the house style (serif on a scrim, script words only); they are not the player's.
- All three overheads stand the same herd on the same line (about 130 animals at this height), so they can be compared like for like.
- Only stills were made. No motion has been built or captured. One timing, taken in the capture browser: painting the moving parts of the long-shadows overhead as plain vectors (130 hides and their shadows) took about 10 ms a frame, against the engine's budget of 6. Production will have to cache poses or draw fewer paths, and prove 60 fps by capturing frames, before Chapter 1 is called done.
