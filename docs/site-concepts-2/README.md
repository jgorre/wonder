# Concepts, round two: the Question Wall

Second concept round for the iWonder homepage, 2026-12-17, inside the refined rules (BIBLE.md, "The homepage"): separate cards with air between them, the question on the card, each card a living scene, one featured card. Nothing is built: these are stills. The three directions differ in the background, the card, and how the question sits on it.

| | Only cattle-drive | All six | Hover | Half way into shot 1.1 |
|---|---|---|---|---|
| **1. Clear water** | ![](clear-water/1-one.jpg) | ![](clear-water/2-six.jpg) | ![](clear-water/3-hover.jpg) | ![](clear-water/4-expand.jpg) |
| **2. Paper ground** | ![](paper-ground/1-one.jpg) | ![](paper-ground/2-six.jpg) | ![](paper-ground/3-hover.jpg) | ![](paper-ground/4-expand.jpg) |
| **3. The long exposure** (my pick) | ![](long-exposure/1-one.jpg) | ![](long-exposure/2-six.jpg) | ![](long-exposure/3-hover.jpg) | ![](long-exposure/4-expand.jpg) |

## 1. Clear water

**The background** is the floor of a deep, sunlit pool, pale in one corner and dark blue in the other. The net of light on it is calculated, not drawn: millions of rays pass through a moving surface, bend, and land where they land. On the site it would drift slowly. **The card** is a wide slab of glass hanging in the water. The sun shines through it, so each scene throws its own colours on the floor beside it. **The type** is the house serif, upright, in warm white, at the top left in the scene's sky. The glass is toned darker there, like a photographer's graduated filter, so the words stay readable whatever moves behind them. **Hover:** the slab rises towards you, its scene wakes (here the beam burns and throws sparks), and its light on the floor spreads and brightens. **The expand:** the slab comes up out of the water until its edge passes the edges of the screen; the others sink, blur and turn blue; the question fades off the sky. **Weakness:** the liveliest background of the three. It competes with the cards, and the blue "sky" card gets a little lost in it.

## 2. Paper ground

**The background** is a landscape of cut paper, sheet under sheet, from warm white down to deep-sea blue, like the depths on an old map. The cards shape it: every topic stands on its own high ground and the paper falls away between them, so a new topic changes the land. **The card** is a paper theatre: a box in the topic's own colour, with the living scene at the back and paper hills in front. **The type** is the house serif, heavier, in dark ink, printed on the nearest sheet. Nothing ever moves behind it, so this is the most readable of the three at any size. **Hover:** the box lifts, its sheets spread apart, the front one drops a little to show more, and the scene wakes (here the windpump spins, the sun comes up and birds rise). **The expand:** the near sheets slide down and take the question with them, the frame passes the edges of the screen, and the light goes down on the rest. **Weakness:** the furthest from the films, which are light on a dark canvas, so the expand has to cross from one world to another. With six cards, less of the land shows and the wall is the busiest.

## 3. The long exposure

**The background** is the night sky turning, as a camera left open all night sees it. The shutter opens when you arrive: the stars start as points and draw their arcs for as long as you stay, so nobody sees quite the same wall twice. Everything turns round one point, the centre of the newest question's card. **The card** is an arch, edged with one fine line of light and a fainter echo of it, the same curve the stars are drawing. **The type** is the house serif in italic, centred, like a thought. It stands on the scene's own dark ground, where the film's words will also be, so it needs very little help to stay readable. **Hover:** the arch grows slightly, its line brightens, its colour spills into the night, and the scene wakes (here the vault opens and the gold pours out). **The expand:** the arch opens out into a screen. The picture inside moves to exactly where shot 1.1 has it and there was always more of it at the sides, so the herd widens as you go in; the stars stream outward and the other cards go down into the dark. **Weakness:** a night sky is a familiar picture of wonder; the turning, and the pole on the newest card, are what make it ours. Arches are narrow, so every scene needs its subject near the middle.

## My pick: the long exposure

- **It is calm and deep at once.** The movement is very slow and all of it goes one way, round the card you should look at first. That makes the newest topic an event without a label saying "new".
- **It works with one topic and with six.** With only cattle-drive, which is how we would launch, the whole sky turns round it.
- **It belongs to the films.** It is light on a dark canvas, and the question stands where the narrator's words will be, so the click stays in one world.
- **It should be the simplest to build:** thin arcs round one point, with no simulated water and no land to recalculate.

**If you want to mix:** the paper ground's printed question is the strongest answer to "legible at any size". If italic on the dark ground feels too quiet on the small arches, use its heavier upright cut there.

## Notes

- Stills are 1600×900 at two pixels a unit, made with `npx tsx docs/site-concepts-2/render.ts [direction] [still]` from each direction's `still.ts`.
- The cattle-drive scene is shot 1.1's own painter, two seconds in. The other five scenes are placeholders, not proposals for those topics, and nothing in them is a checked fact.
- Each hover still shows a different card, to show three scenes awake.
- Motion is described, not built, and speed has not been measured: six live scenes at once over a moving background is the first thing to prove for whichever direction is picked. With the system's reduced-motion setting on, the background would stand still.
