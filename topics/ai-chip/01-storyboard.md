# Step 1: Rough storyboard (ai-chip)

Status: v4, revised after research (see 02-research.md). Changes from v3 are marked [research].

## Ch 1: Where does the answer come from?
You ask an AI something. Where is it actually thinking? Zoom in: data center, rack, board, one chip, the tiny switches inside it.
- Touch: guess how many switches are on the chip, then reveal.

## Ch 2: The blueprint
Why AI needs a special kind of chip: millions of simple calculations at once (one genius vs. an army of clerks). Someone designs that army, and the designer owns no factory. Label: NVIDIA.

## Ch 3: The ingredients (side note, short)
What is a chip physically made of? Just the raw ingredients, no logistics: ordinary sand purified into near-perfect silicon, sliced into a disc (the canvas), plus a handful of other ingredients (metals, gases, chemicals). [research] More than 25 elements in total; the silicon is 9–11 "nines" pure; copper wiring (roughly 100 km of it in one chip) wrapped in thin protective liners; hafnium in the transistors. Plant tin here: it shows up again in Ch 4.
- Possible visual: a "recipe card" you can hover over.

## Ch 4: The machine
The blueprint is printed onto the silicon with light, at sizes far below the wavelength of visible light. Think of it as the world's most advanced printing press. Almost nobody can build one. Label: ASML. Likely the showpiece.
- Possible bespoke: shrink the light, shrink the features.
- [research] The light: tin droplets vaporized by a laser into plasma hotter than the Sun, 50,000 times a second. Air and glass swallow this light, so it all happens in a vacuum with mirrors. The mirrors: scaled to the size of Germany, the biggest bump would be 0.1 mm.
- [research] The machine is itself a coalition: optics from ZEISS, laser from TRUMPF, ASML integrates. Optional beat; it seeds the closing idea that nobody does this alone.
- Ends on: "...and they sell it."

## Ch 5: The factory
"So anyone with enough money can buy one and make AI chips? No." The press alone doesn't make the book. Printing is one step, repeated many times, inside hundreds of steps that build the chip layer by layer, in rooms cleaner than an operating theatre. Making that work at scale with few defects is the craft and the real moat. Label: TSMC.
- [research] The proof: Samsung got the machines and reached 3nm first, yet struggled to make working chips and kept losing ground. Being first with the machine did not win; the craft did.
- [research] Cleanroom: the strictest rooms allow about 10 tiny particles per cubic metre; city air has tens of millions.
- Touch: build up the layers (the loop: deposit, print, etch, clean, repeat).

## Ch 6: Not just one chip
[research] Bigger than expected. Thousands of simple workers are useless if they wait for data, so the chip is glued right next to towers of stacked memory (only three companies make it) on a silicon bridge. During the AI boom the bottleneck was not making chips but this packaging step. Then onto a board, into a server. The zoom from Ch 1 runs in reverse and the circle closes.

## Ch 7: The turn
Recap of the chain, highlighting the steps almost no one can do. Geopolitics: one line at most. What's still unsolved, where you might fit in. Curated sources.

## Open questions for research
- Numbers: transistor counts, feature sizes, number of wafer steps, cost of a fab and of the light machine.
- Ingredients: what actually goes into a chip besides silicon; how pure the silicon is.
- The light machine: how it really works, why no one else has built one.
- Why the factory is so hard to copy: know-how, yield, scale?
- Design: why AI chips are different (parallelism); role of design software.
- Packaging and memory: how big a part of the story is it now?
- One surprising fact per chapter.
