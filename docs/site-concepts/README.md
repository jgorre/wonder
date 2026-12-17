# Concepts: the Question Wall

Concept phase for the iWonder homepage, 2026-12-17. Three different answers to one question: **what is a window?** An opening in a wall, a slit onto a shared horizon, or the words themselves. All three keep the agreed concept (BIBLE.md, "The homepage"). Nothing is built: these are stills. Jordan picks or mixes.

| | One topic | Six topics | Half way into shot 1.1 |
|---|---|---|---|
| **1. The daylight wall** | ![](daylight-wall/1-one.jpg) | ![](daylight-wall/2-six.jpg) | ![](daylight-wall/3-expand.jpg) |
| **2. One horizon** | ![](one-horizon/1-one.jpg) | ![](one-horizon/2-six.jpg) | ![](one-horizon/3-expand.jpg) |
| **3. Lit words** | ![](lit-words/1-one.jpg) | ![](lit-words/2-six.jpg) | ![](lit-words/3-expand.jpg) |

## 1. The daylight wall

**A real wall, in morning light, with windows cut through it.** Every film we make is dark, so the wall is the opposite: pale plaster, a hand's breadth thick, with a lit world behind each opening. **Type:** the house serif (Newsreader, in its fine display cut) in dark ink, lettered straight onto the plaster the way a museum letters its walls. **First second:** an empty sunlit wall and the name; then the windows open one by one, each throwing its colour onto the sides of its own cut, and each question inks in under its window. **Hover:** you lean towards that window. The whole wall shifts a few pixels in true perspective, so you see round the edge of the opening, and the scene goes from a slow loop to fully alive. **Expand:** you walk through. The camera moves up to the window, the sides of the cut pass the edges of the screen, the daylight goes down behind you, and the picture arrives at exactly the size of shot 1.1. **With one tile** it is a single picture window with its question beneath: calm, a little like a gallery with one painting. **With many** it is a hang: windows of different shapes, and the wall simply carries on downwards. It asks nothing of a topic, since any first shot fits any window. Its weakness is that it is the most familiar idea of the three: pictures with captions, done very well.

## 2. One horizon

**The wall is one panorama, and every topic is a slit onto its own film at full size, all standing on the same horizon.** The line runs unbroken from a vault floor to a hilltop to a runway to Texas. **Type:** the same serif in warm white, set in the dark ground below the horizon, which is where the film's own words will appear. **First second:** black; a hairline of light draws itself across the screen; then the slits open along it one after another, each world waking as it opens, and the questions come up beneath. **Hover:** that slit eases a little wider, so you see more of its world, its neighbours step back in brightness, and the scene comes fully alive. **Expand:** the slit slides open. The picture inside never scales and never moves, because it already *is* shot 1.1 at its real size and place; the other worlds slide off either side, the question fades, and the narrator starts. **With one tile** it is one tall opening in the dark with the horizon running on through the wall from it, which quietly says there is more to come. **With many,** about seven slits fit a laptop; after that the wall runs on sideways along its horizon, with the arrow keys moving along it and the newest topic widest and in view first. Its weakness: the questions on the narrow slits are the smallest type of the three, and every topic's first shot has to stand on the shared horizon.

## 3. Lit words

**There are no boxes at all: the question is the window.** Its letters are cut out of the dark, and what shows through them is the sky of that topic's scene. They stand on the scene's horizon, and the scene goes about its life at their feet: the herd walks past under "cattle 800 miles?", and the sun is burning behind "miles". **Type:** the same serif, heavy and very large, because here the type has to hold a picture. **First second:** dark; the ground of the newest topic appears with the herd already walking; then its sky comes up behind the letters, as at dawn, and the other questions light one by one. **Hover:** the dark round the letters thins and you glimpse the whole scene. **Expand:** the dark lifts. The scene grows to the shot's size while the sky comes up between the letters, until the question has dissolved into the sky it was made of. **With one tile** it is the most striking of the nine stills, and nothing moves in the expand except the light. **With many** it is the least calm: six questions in six colours all speak at once, and at small sizes the letters hold a colour, not a picture, so an object has to stand beside each one. Every tile needs composing by hand, and long questions and dark skies are hard (in these stills the dark skies are already given extra light so the words can be read).

## Which one

**One horizon.**

- **The click is the magic moment, and here it is exact.** The other two have to carry a picture from one size to another. This one only opens. What you were looking at on the wall is the film.
- **Its windows are the most alive.** Each shows its world at full size, so a wheel turns and a herd walks at the scale they were made for.
- **It has an idea of its own that grows with the library.** Every new topic extends one world, and the wall gets better with each one. Lit words gets busier, and the daylight wall gets longer.

**What it costs.** Every topic's first shot must put a ground line at the same height (in shot 1.1 it is at y = 530 of 900 as the film opens, drifting to about 523 as the camera leans in). cattle-drive already does. The chip pilot's opening (a chat bubble on a plain dark canvas) does not, so the chip topic's first shot would need a ground line, or a tile scene that settles into it. For topics not yet produced it is one added line in the concept phase.

**If you want to mix:** lit words is the stronger picture while there is only one topic. Its lettering could be the featured question's treatment on the One horizon wall, for the newest topic only.

## Notes

- Stills are 1600×900 at two pixels a unit. Made with `npx tsx docs/site-concepts/render.ts [direction] [still]`, from each direction's `still.ts`. The scenes are in `kit/scenes.ts`.
- The cattle-drive tile is not a redrawing: it is shot 1.1's own painter, two seconds in, once the film has come up from the dark. In the real expand the shot would be entered past that opening fade.
- The other five scenes are placeholders. They are not proposals for those topics' looks, and nothing in them is a checked fact.
- The note at the bottom ("Free. No ads. No accounts. Made to make you curious.") is draft wording.
- Only stills were made. Hover, the first second and the expand are described, not built, and running several live scenes at once has not been measured. That is the first thing to prove for whichever direction is picked.
