# 001: Stack

Date: 2026-12-12. Status: accepted. One part has changed since: after the style spike, real scenes are painted on canvas, not SVG. See [002](002-canvas.md). The animatic's placeholder scenes still use SVG as described here.

## Decision

- **Vite + TypeScript**, strict. A static site with no backend; `npm run build` produces a folder of files.
- **GSAP** for animation. Every shot is one GSAP timeline.
- **SVG** as the default surface for a scene, on a fixed 1600×900 stage that scales to fit the window. An HTML layer sits over the SVG in the same coordinates for the touch-moment kit and for text-heavy cards.
- **No UI framework.** The engine is a few hundred lines of plain TypeScript.
- **Playwright** for the screenshot loop and the headless walkthrough.

## Why

**The timeline has to be seekable.** The bible's rule is "render, look, critique, fix". That only works if any shot can be opened alone and frozen at any moment for a photo. GSAP timelines can be paused, sought to a time and played from there, so "shot 4.5 at 9.3 seconds" is one function call. CSS animations and the Web Animations API can do parts of this, but sequencing dozens of steps with them means hand-keeping a table of delays. Going back a shot, replaying a shot and "skip to the end of this shot" all fall out of the same property.

**SVG is the easiest thing to look at and fix.** Shapes are elements with coordinates, so a screenshot critique ("the tag overlaps the mirror") maps straight onto one line of code. It stays sharp at any window size and text in it is real text. Canvas or WebGL would draw more things faster, but nothing in a scene would be inspectable or hoverable without extra work. Nothing stops a later shot from using a canvas inside the same stage if it needs thousands of moving things; the scene contract only hands over a container.

**No framework because the app has almost no interface state.** There is one screen, one shot at a time, and a progress bar. A framework's job is keeping a changing interface in step with changing data; here the timeline does that job. Adding one would mean two systems arguing over the same elements.

**TypeScript earns its place through the content types.** A topic's words, chapters and touch moments are typed data, so a missing field or a misspelt touch-moment kind fails before anything renders.

## How the pieces fit

- `src/engine/`: shared by every topic. Player, navigation, keyboard, progress and chapter markers, the words, the sources card, and `kit/` (guess-then-reveal, hover-to-inspect, scrubber, zoom, plus the slider they are built on).
- `topics/<slug>/content.ts`: the topic as data. Chapters, shots, exact words, company labels, touch-moment settings, sources. No code.
- `topics/<slug>/scenes/`: one function per shot that draws on the stage and adds to the shot's timeline. `moments/` holds bespoke touch moments that belong to this topic only.
- `scripts/`: `capture.ts` (screenshot loop), `walkthrough.ts` (headless click-through), `check-script.ts` (fails if `content.ts` and `03-script.md` differ by a character).

Rules the engine relies on:

1. **A shot is rebuilt from nothing every time it is shown**, and what it looks like depends only on the time. Randomness is seeded per shot. That is what makes any shot photographable alone and makes "back" trivial.
2. **Shots join by matching pictures**, not by sharing objects: one shot ends on a frame, the next starts on the same frame and cuts.
3. **The words are not part of the scene.** The engine shows them, sentence by sentence, from `content.ts`. A scene can only choose when each sentence appears.
4. **Touch moments never block.** Next always works, whatever state a moment is in. Left/right navigate; up/down and Enter work the moment.

## Trade-offs

- **GSAP's licence.** It is free to use, including commercially, under GSAP's own "standard no-charge" licence, but it is not an open-source licence. If that ever matters, the swap is contained: scenes use a small part of the API, and the seekable-timeline idea is what must survive.
- **SVG has a ceiling.** A few thousand animated elements is comfortable; tens of thousands is not. The style spike should test its heaviest idea early.
- **No hot-reload-preserving state.** A code change reloads the page, which reopens the same shot from the address bar. Good enough.
- **Scenes are code, so they are only as tidy as their author.** The shared `svg.ts` helpers and the per-topic `parts.ts` keep repeated drawings in one place, but there is no scene editor and none is planned.

## Considered and not chosen

- **Motion Canvas / Remotion**: built for rendering video. Interactivity and "one shot at a time, wait for the viewer" would fight them.
- **Rive / Lottie**: animation made in a design tool, not in code, which breaks the bible's "all visuals are made in code".
- **PixiJS or raw canvas as the default**: faster, but harder to inspect, hover and critique. Available per shot if a shot needs it.
- **React or Svelte**: no interface state to manage; see above.
- **CSS animations only**: no reliable seeking across a long sequence.
