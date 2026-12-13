# Spine: chip (revision 3, approved with one fix)

The question: By the end, you'll understand how the chip that powers AI gets made.

The arc in three sentences: You asked an AI a question, and the thinking happened in a palm-sized chip holding 336 billion switches, each smaller than a virus, so making one sounds close to impossible. It is done by printing with light, and printing needs a drawing (NVIDIA), a near-perfect surface (silicon), a light fine enough to draw with (ASML's tin-plasma machine) and a place that can repeat the print for months without a mistake (TSMC), before the result is joined to towers of memory. The ending returns to the viewer's question: one casual answer rests on a chain only a handful of companies can perform, its hardest problems are still open, and the jobs that solve them are ones the viewer has just watched.

Vocabulary (one word per thing, defined once): transistor = switch (1.3); mask (2.5); wafer (I.1); fab = chip factory (4.3); die = one printed copy cut from the wafer (4.5); yield (4.5); packaging (5.4). "The chip" = the finished thing in the data centre.

## Chapter 1: Where does the thinking happen?
Job: by the end of this chapter, the viewer can explain: an AI's answer is worked out by hundreds of billions of microscopic on/off switches on one chip in a data centre, and why making such a thing sounds almost impossible.
Awe moment: the guess, then 336 billion, about forty for every person alive. Earned by the hook (their own question went there) and by committing to a guess first.
Scenes:
- 1.1 Your question
  Arrives with: nothing yet.
  Learns: asking an AI and getting an answer in a second hides a mystery: where did the thinking physically happen?
  Leaves with: where?
  Picture: a chat bubble types its answer, then shrinks to a glowing dot.
- 1.2 Not in your phone
  Arrives with: where did it happen?
  Learns: in a data centre, a building full of computers (maybe abroad, maybe near you), on a palm-sized chip: Rubin, by NVIDIA, the company whose chips run most of the world's AI.
  Leaves with: what is inside that chip?
  Picture: the dot lands on a building; one zoom: building, row, one glowing chip.
- 1.3 Switches
  Arrives with: what is inside?
  Learns: tiny switches called transistors, each on or off, and the wires between them. Nothing else.
  Leaves with: how many? (the viewer is asked)
  Picture: the chip's surface resolves into points flicking on and off.
- 1.4 The guess (touch moment)
  Arrives with: how many?
  Learns: nothing yet; they commit to a number.
  Leaves with: was I close?
  Picture: a log slider, one thousand to one trillion.
- 1.5 336 billion
  Arrives with: was I close?
  Learns: 336 billion: about forty for every person alive.
  Leaves with: how can something palm-sized hold that many?
  Picture: the number counts up; dots pour out and fill a dot-map of the world.
- 1.6 How small
  Arrives with: how can it hold that many?
  Learns: because each switch is almost unimaginably small: about 1,700 fit side by side across one human hair; two fit across a single virus.
  Leaves with: how could anyone make things that small, that many?
  Picture: a hair's width as a bar; a row of 1,700 ticks fills it.
- 1.7 Almost impossible
  Arrives with: how could anyone make this?
  Learns: it is incredibly hard: 336 billion switches, each smaller than a virus, every one in exactly the right place, on something palm-sized. Only a handful of companies on Earth can do their part of it. We are going to see how.
  Leaves with: so how on Earth is one made?
  Picture: the chip alone on the dark canvas, glowing, slowly turning.
Hand-off to the next chapter: the chapter ends on "so how on Earth is one made?" Chapter 2's first scene begins the answer: it is printed, with light.

## Chapter 2: Printed with light
Job: by the end of this chapter, the viewer can explain: a chip is printed with light from a drawing, and the company that draws it doesn't print it.
Awe moment: NVIDIA, the name on most of the world's AI chips, owns no chip factory. Earned by 1.2 (why NVIDIA matters) and by 2.4 asking the viewer's assumption out loud before overturning it.
Scenes:
- 2.1 The trick
  Arrives with: how on Earth is one made?
  Learns: it is printed, with light. Light carrying a pattern lands on a light-sensitive coating and marks the whole pattern in one flash, however many details it holds.
  Leaves with: a pattern of what?
  Picture: the printing setup: pattern, beam, surface. The pattern appears below all at once.
- 2.2 The drawing
  Arrives with: what is the pattern?
  Learns: a drawing of where every switch and wire goes. Someone must first decide what 336 billion switches should do.
  Leaves with: what does the drawing actually draw?
  Picture: the pattern lifts off and becomes a glowing line drawing.
- 2.3 What the drawing draws
  Arrives with: what does it draw?
  Learns: switches grouped into thousands of simple workers. On is 1, off is 0; switches in the right pattern can add and multiply (how is a topic of its own). An AI answer is a mountain of small sums that don't wait for each other, so thousands of simple workers beat a dozen brilliant ones.
  Leaves with: who draws this?
  Picture: two circles: a few bright stars; a dense field of dots firing in waves.
- 2.4 Who draws, who prints
  Arrives with: who draws it?
  Learns: NVIDIA. So NVIDIA makes it? No: NVIDIA owns no chip factory. Its product is the drawing. The printing is done by TSMC, a company that makes chips others have designed.
  Leaves with: how does a drawing reach a factory, and what does TSMC need to print it?
  Picture: the drawing crosses a gap from NVIDIA to an empty outline labelled TSMC.
- 2.5 Masks
  Arrives with: how does a drawing become usable?
  Learns: it is made into masks: physical plates carrying the pattern. The pattern slot is filled. Printing still needs a surface and a light.
  Leaves with: what do you print a chip onto?
  Picture: the drawing hardens into a plate; the 2.1 setup returns with two empty slots glowing.
Hand-off to the next chapter: the 2.1 picture returns with one slot filled and two empty. The interlude fills the surface; Chapter 3 the light.

## Interlude: The surface
Job: by the end of this interlude, the viewer can explain: chips are printed on discs of silicon, made from sand and purified until about one atom in a billion is wrong.
Awe moment (small): 98% pure sounds clean; chips need 99.9999999%. Earned by first showing that one stray atom in 100 million already matters.
Scenes:
- I.1 The disc
  Arrives with: what do you print on?
  Learns: a wafer: a thin disc of silicon, the stuff of sand. It is purified, grown into one large crystal, sliced and polished. One wafer holds a few dozen copies of the chip.
  Leaves with: how perfect does it have to be?
  Picture: sand grains glow into a cylinder; one slice tilts flat, a faint grid of squares on it.
- I.2 How clean is clean
  Arrives with: how perfect?
  Learns: switches work by controlling how silicon conducts, and one stray atom in 100 million already changes that. Industrial silicon is about 98% pure; chip silicon has about one wrong atom in a billion, like fewer than ten people among everyone on Earth.
  Leaves with: surface ready. And the light?
  Picture: dots with 2 in 100 the wrong colour; the field deepens until one wrong dot remains.
Hand-off to the next chapter: the printing picture returns with only the light missing. The viewer expects "just shine a light"; 3.1 shows why that fails.

## Chapter 3: The light
Job: by the end of this chapter, the viewer can explain: details this small need light far finer than any we can see; it is made by blasting drops of tin, travels only in a vacuum off near-perfect mirrors, and one company on Earth makes the machine.
Awe moment: the tin: molten drops at 250 km/h, each hit twice by a laser into plasma many times hotter than the Sun's surface, 50,000 times a second. Earned because the viewer has felt the need (1.6, 3.1) and is asking where such light could come from.
Scenes:
- 3.1 Too blunt
  Arrives with: why not just shine a light?
  Learns: light has a size, its wavelength, and like a brush it cannot draw finer than itself. Blue light, used by the first chip printers, is about nine times wider than the details from 1.6.
  Leaves with: how fine can light get?
  Picture: a fat brush stroke smothering a hair-thin line.
- 3.2 The finer brush (touch moment)
  Arrives with: how fine can light get?
  Learns: from blue at 436 nanometres, past invisible ultraviolet at 193, to 13.5: extreme ultraviolet, EUV, finer than the details it must draw.
  Leaves with: where do you get light like that?
  Picture: the viewer drags a scale; the brush narrows 436, 193, 13.5 and its line sharpens.
- 3.3 Tin
  Arrives with: where do you get it?
  Learns: you make it. Molten tin droplets fly at 250 km/h; one laser pulse flattens each, a second turns it into plasma many times hotter than the Sun's surface. Each burst flashes EUV, 50,000 times a second.
  Leaves with: now aim it at the mask?
  Picture: the benchmark frame: droplets in the dark, one burst of light.
- 3.4 The catch
  Arrives with: now aim it?
  Learns: this light is swallowed by almost everything, air and glass included. So no lenses, only mirrors, and the whole path in a vacuum.
  Leaves with: what mirror can steer it?
  Picture: the beam dies inside a lens; in an empty chamber it bounces off a mirror.
- 3.5 The smoothest mirrors
  Arrives with: what mirror?
  Learns: mirrors from ZEISS so smooth that, scaled up to the size of Germany, the tallest bump would be a tenth of a millimetre.
  Leaves with: how do tin, mirrors and mask make the print?
  Picture: a mirror's edge stretches into Germany's outline; one tiny bump marked.
- 3.6 The print, for real
  Arrives with: how do the parts make the print?
  Learns: the 2.1 picture with real parts: tin flash, mirrors, the mask (itself a mirror carrying the pattern), mirrors that shrink the pattern to a quarter size, the coated wafer. One copy, step, the next.
  Leaves with: who can make a machine like this?
  Picture: one beam path, each part glowing as light reaches it; the last slot fills.
- 3.7 Only one
  Arrives with: who can make it?
  Learns: one company: ASML, with TRUMPF's laser and ZEISS's mirrors inside. It is the size of a bus and has been called the most complex machine in the world. Every top chip factory buys the same machine.
  Leaves with: the flash takes an instant. So is the chip done?
  Picture: one machine outline; lines run from it to a few factory outlines.
Hand-off to the next chapter: 3.7 ends on "a flash, so is it done?" 4.1 opens with the answer: no, the flash only marked a coating.

## Chapter 4: The factory
Job: by the end of this chapter, the viewer can explain: one print is one step among hundreds; a chip is dozens of layers made over months in almost dust-free rooms; and getting most copies to work is a craft the machine alone doesn't give you.
Awe moment: Samsung got there first with the same machines, and most of its chips didn't work. Earned by 3.7 (same machine for everyone), 4.5 (yield) and the question asked fresh at the end of 4.5.
Scenes:
- 4.1 What the flash left (touch moment)
  Arrives with: is the chip done after the flash?
  Learns: no. Light only marked a coating. A loop makes it real: lay down a thin film, coat it, print, wash away the marked coating, etch (carve the film wherever it is now uncovered), clean, measure. One loop, one layer.
  Leaves with: is one layer a chip?
  Picture: a side-on slice the viewer scrubs: film, pattern, carve, one ridge remains.
- 4.2 Layer on layer
  Arrives with: is one layer a chip?
  Learns: no: dozens of layers, each with its own mask. Switches at the bottom, then layers of copper wire connecting them, over 100 km of it, using more than 25 elements, not just silicon.
  Leaves with: does every layer need the tin light?
  Picture: the slice grows upward into a stack; fine lines below, wider ones above.
- 4.3 The long road
  Arrives with: does every layer need it?
  Learns: only the finest, at the bottom. Higher up the wires are wider, so an older, blunter brush (193) is enough. The EUV machine is one station among hundreds of steps in the fab, the chip factory. The instant flash sits inside a journey of about three months.
  Leaves with: hundreds of steps on things this small: what goes wrong?
  Picture: a wafer on a long looping line of stations; the EUV station lights a few times.
- 4.4 Dust
  Arrives with: what goes wrong?
  Learns: one speck in the wrong place can break a wire and ruin a copy; a dust grain dwarfs the switches. So the air is cleaned: city air holds about 35 million countable specks per cubic metre; the cleanest cleanrooms, effectively none that size.
  Leaves with: even then, does every copy work?
  Picture: two cubes of air: one swarming, one almost empty.
- 4.5 Yield
  Arrives with: does every copy work?
  Learns: no. The wafer is cut into its copies, each called a die, and tested. The share that works is the yield.
  Leaves with: everyone buys the same machines. So is everyone's yield the same?
  Picture: a wafer of squares; some light, some stay dark; one percentage.
- 4.6 First is not best
  Arrives with: do the same machines give the same result?
  Learns: no. In 2022 Samsung began making the newest generation of chips months before TSMC, yet its yield was reported at 10 to 20 percent. The machine alone is not enough.
  Leaves with: so who gets it right?
  Picture: a Samsung wafer; one or two squares in ten light up.
- 4.7 The craft
  Arrives with: who gets it right?
  Learns: TSMC makes essentially all the processors in AI data centres, and about three quarters of all chips made to order (74% in late 2026; Samsung 5.4%). Its skill is getting hundreds of steps right together; that comes in no crate.
  Leaves with: here are finished dies; Rubin uses two. Is that the chip from the data centre?
  Picture: two good dies lift off the wafer, glowing.
Hand-off to the next chapter: 4.7 ends holding two finished dies and asking if this is the Chapter 1 chip. It isn't: alone, its workers would sit idle. 5.1 shows why.

## Chapter 5: Not just one chip
Job: by the end of this chapter, the viewer can explain: the processor is useless if its workers wait for numbers, so it is joined to towers of stacked memory, and that joining became the narrowest point in the chain.
Awe moment: the shortage was not the chips but the "easy" last step. Earned by 5.4 letting packaging look modest after tin plasma and months in the fab.
Scenes:
- 5.1 Hungry workers
  Arrives with: are the dies the finished chip?
  Learns: not yet. They are the processor: the thousands of workers from 2.3, shown again. They work at once, so they need numbers at once; fed slowly, they wait.
  Leaves with: how do you feed them fast enough?
  Picture: the field of dots, mostly dark, fed by one thin trickle.
- 5.2 Towers of memory
  Arrives with: how do you feed them?
  Learns: put memory right beside them: memory chips stacked twelve high, like floors of a building.
  Leaves with: who makes these?
  Picture: slabs stack into towers; data streams in and the dots wake.
- 5.3 Three companies
  Arrives with: who makes them?
  Learns: nearly all of this memory comes from three companies: SK hynix, Samsung and Micron.
  Leaves with: how are towers and processor joined?
  Picture: the towers, tagged with three names.
- 5.4 The bridge
  Arrives with: how are they joined?
  Learns: side by side on one slab of silicon that carries their connections. The joining is called packaging; TSMC does it. Pull back: this is the chip from Chapter 1, really a team. The 336 billion switches are on the two processor dies, the memory beside them.
  Leaves with: after all that came before, surely this is the easy part?
  Picture: the camera tilts to the diorama: dies in the middle, towers around, light in the base.
- 5.5 The narrowest point
  Arrives with: is it the easy part?
  Learns: in 2023 TSMC's chairman said the shortage was not AI chips but packaging them: demand had tripled in a year and TSMC could meet about four fifths of it.
  Leaves with: so everything is in place. What happens when I ask again?
  Picture: a wide stream of dies queues at a narrow gate; beyond it, the building from 1.2.
Hand-off to the next chapter: 5.5 ends with finished chips passing the gate toward the building from 1.2, and the viewer's question waiting. Chapter 6 lets it travel there again.

## Chapter 6: Back to your question
Job: by the end of this chapter, the viewer can explain: the whole chain in one breath, how few companies can do each link, and what is still unsolved.
Awe moment: one ordinary question, and behind it a chain with counts of one, one and three. Earned by the whole topic: every station is now understood.
Scenes:
- 6.1 Ask again
  Arrives with: what happens when I ask again?
  Learns: the 1.1 question, now with everything behind it: NVIDIA's drawing; silicon with one wrong atom in a billion; tin light from the one company that can make it; months at TSMC, which makes nearly all of them; memory from three. Nobody can do it alone.
  Leaves with: is this the end of the road?
  Picture: the chat bubble; five stations light as the dot passes, counts beneath: 1, 1, 3.
- 6.2 It doesn't stop
  Arrives with: is this where it stops?
  Learns: 80 billion switches in 2022, 208 billion in 2024, 336 billion in 2026. The next printing machine costs about 400 million dollars.
  Leaves with: can it keep going?
  Picture: three dated bars rising; the last still growing.
- 6.3 Unsolved, and yours
  Arrives with: can it keep going?
  Learns: nobody knows how much smaller switches can get; already they leak when off, so their shape is being reinvented. And by 2030, data centres may use as much electricity as Japan. The people who will solve this polish mirrors, tune tin, hunt for the step that is losing chips, draw the next design; the industry is already short of them.
  Leaves with: where can I learn more?
  Picture: the chain of stations, plus one more at the end: empty, softly lit.
- 6.4 Go deeper
  Arrives with: where next?
  Learns: four sources, a line each: Chip War (book), Branch Education's "How are Microchips Made?" (video), MIT Technology Review's "Inside the machine that saved Moore's Law" (long read), ASML's "How microchips are made" (rabbit hole). Last-checked date shown.
  Leaves with: (the end)
  Picture: four quiet cards.
Hand-off to the next chapter: none; the topic ends on the viewer.

## Touch moments
1. 1.4 guess-then-reveal (log slider): committing to a guess makes 336 billion land.
2. 3.2 zoom: dragging 436, 193, 13.5 turns wavelength into a size you can feel.
3. 4.1 scrubber: dragging one loop shows a print is not a layer and a layer is not a chip.
All three repeat their content in the words. The hover moment is cut.

## Research gaps
None block a scene now. Still to verify before the script:
- 4.3: "about three months" rests on a 2017 estimate (02b item 8).
- 4.6: Samsung's 10 to 20 percent has one weak source; TSMC's yield is never shown.
- 4.4: "one speck can ruin a copy" is supported only in general terms; keep "in the wrong place".
- 3.3: plasma temperature sources disagree, so no number is used.
- I.1: Rubin's die size is unpublished; "a few dozen per wafer" is our arithmetic.
- 1.2: "runs most of the world's AI" leans on a market-share estimate.
- 6.4: the Branch Education video link needs one human click to confirm.

## Self-check
- No through-line: one device (printing needs pattern, surface, light, place) fills a slot per chapter; every hand-off is a question answered in the next first scene.
- Solutions before needs: smallness is felt in 1.6 and 1.7 before light (3.1), purity (I.2) and dust (4.4) lean on it; EUV, the vacuum, yield and memory each follow their need.
- Unexplained jumps: drawing to masks (2.5); the mask at work (3.6); layers made on screen (4.1, 4.2); why older light still works (4.3); the chip resolved as a team (5.4).
- Clever lines that mean nothing: no narration; the two comparisons (brush, workers) are literal, and the closing rests on two named problems and jobs seen on screen.
- Callbacks to dropped questions: no scene answers a question older than one scene; 5.1 re-shows the workers instead of assuming them.
- Hiding names: NVIDIA, Rubin, TSMC, ZEISS, TRUMPF, ASML, Samsung, SK hynix and Micron are named where they act.
- Phrases that age or offend: years on every dated fact (2022, 2023, 2024, 2026, 2030); no "AI boom", no "far away", no "newest" without a date.
- A chapter without a point: every chapter has a one-sentence Job the viewer can say back.

## Editor's notes: where I disagreed
- Finding 4 (partly): I kept "over 100 km of wire" in 4.2; it is the one number that gives the wiring layers meaning, and hafnium and the other 4.3 stats are gone.
- Finding 11 (partly): TRUMPF stays, named once in 3.7, because "one machine, three makers inside" is what makes ASML's position hard to copy.
- Scene count: 37, not 36; merging 5.2 and 5.3 would put the towers and their three makers in one frame.
