import type { TopicContent } from '../../src/engine/types';

/**
 * chip: content. Pure data, mirrored from 03-script.md (draft 3, 2026-12-13).
 *
 * Do not edit words here. Change the script first, get it approved, then mirror it.
 * `npm run check:script` fails if this file and the script disagree.
 *
 * Labels are on-screen text in the picture ("RUBIN · NVIDIA"): each shot's scene draws them.
 */
export const content: TopicContent = {
  slug: 'chip',
  title: 'The chip that powers AI',
  question: "By the end, you'll understand how the chip that powers AI gets made.",
  // (the last-checked date is the ending card's label, as the script writes it)
  lastChecked: '',
  labels: 'picture',
  chapters: [
    {
      title: "Where does the thinking happen?",
      shots: [
        {
          id: "1.1",
          words: "You just asked an AI a question. A second later, it answered. But where did the thinking actually happen?",
          say: "You just asked an AI a question. A second later, it answered. [curious] But where did the thinking actually happen?",
          screen: "A single chat bubble on the dark canvas asks \"Why is the sky blue?\" An answer types itself out beneath it. Then both shrink into one glowing dot.",
          quotes: { question: 'Why is the sky blue?' },
        },
        {
          id: "1.2",
          words: "Not in your phone. Your question travelled to a data centre: a building full of computers, maybe in another country, maybe just down the road. Inside, the real work is done by chips like this one. It's called Rubin, and it's small enough to fit in your palm. It was designed by NVIDIA, the company whose chips run most of the world's AI.",
          say: "Not in your phone. Your question travelled to a data centre: a building full of computers, maybe in another country, maybe just down the road. Inside, the real work is done by chips like this one. It's called Rubin, and it's small enough to fit in your palm. It was designed by Nvidia, the company whose chips run most of the world's AI.",
          label: "RUBIN · NVIDIA",
          screen: "The dot flies along a faint arc and lands on one low building silhouette. One continuous zoom: building, a row of machines, a single square chip, lit from within.",
        },
        {
          id: "1.3",
          words: "So what's inside it? Switches. Tiny switches called transistors, each one either on or off, and the wires that connect them. That's all a chip is. How many switches do you think there are on this one chip?",
          say: "So what's inside it? [short pause] Switches. Tiny switches called transistors, each one either on or off, and the wires that connect them. That's all a chip is. [curious] How many switches do you think there are on this one chip?",
          screen: "The chip's surface resolves into a shimmer of tiny points flicking on and off.",
        },
        {
          id: "1.4",
          words: "Take a guess.",
          label: "ONE THOUSAND · ONE MILLION · ONE BILLION · ONE TRILLION",
          screen: "A logarithmic slider under the chip, from one thousand to one trillion. The viewer drags and locks in. The guess stays marked on the line.",
          touch: { kind: 'guess-reveal', min: 1e3, max: 1e12, answer: 336e9, answerText: '336,000,000,000' },
        },
        {
          id: "1.5",
          words: "336 billion. That's about forty switches for every person alive, on a single chip.",
          say: "[short pause] Three hundred and thirty-six billion. That's about forty switches for every person alive, on a single chip.",
          label: "336,000,000,000",
          screen: "The number counts up to its full length. Dots pour out of the chip and fill a dot-map of the world, densely.",
        },
        {
          id: "1.6",
          words: "How can something palm-sized hold so many? Each switch is almost unimaginably small. Take a single human hair. About 1,700 of these switches would fit side by side across its width. Two of them would fit across one coronavirus.",
          say: "How can something palm-sized hold so many? Each switch is almost unimaginably small. Take a single human hair. About seventeen hundred of these switches would fit side by side across its width. Two of them would fit across one coronavirus.",
          label: "ONE HAIR · 1,700 SWITCHES",
          screen: "One hair's width drawn as a wide glowing bar. A row of fine ticks, one per switch, fills it from edge to edge. Then a small sphere appears, with two ticks spanning it.",
        },
        {
          id: "1.7",
          words: "336 billion switches, each one smaller than a virus, and every one has to sit in exactly the right place. It sounds almost impossible, and for the hardest steps, only a handful of companies in the world know how. So how on Earth is a chip like this made?",
          say: "Three hundred and thirty-six billion switches, each one smaller than a virus, and every one has to sit in exactly the right place. It sounds almost impossible, and for the hardest steps, only a handful of companies in the world know how. [curious] So how on Earth is a chip like this made?",
          screen: "The chip alone on the dark canvas, glowing, slowly turning. Nothing else.",
        },
      ],
    },
    {
      title: "Printed with light",
      shots: [
        {
          id: "2.1",
          words: "It's printed. With light. Think of a stencil: shine a lamp through a cut-out shape, and the shape lands on the wall. A chip is printed the same way. Light carrying a pattern lands on a light-sensitive coating. Wherever it lands, the coating changes, so that part can be washed away later. In one go, the whole pattern is there, whether it holds ten details or ten billion.",
          say: "It's printed. [short pause] With light. Think of a stencil: shine a lamp through a cut-out shape, and the shape lands on the wall. A chip is printed the same way. Light carrying a pattern lands on a light-sensitive coating. Wherever it lands, the coating changes, so that part can be washed away later. In one go, the whole pattern is there, whether it holds ten details or ten billion.",
          label: "PATTERN · LIGHT · SURFACE",
          screen: "The printing setup, three parts in a column: a pattern, a beam, a surface. The light comes on and the whole pattern appears on the surface at the same instant.",
        },
        {
          id: "2.2",
          words: "But a pattern of what? A drawing: a plan of where every single switch goes, and every wire between them. So before anything can be printed, someone has to decide what 336 billion switches should do.",
          say: "But a pattern of what? A drawing: a plan of where every single switch goes, and every wire between them. So before anything can be printed, someone has to decide what three hundred and thirty-six billion switches should do.",
          screen: "The printed pattern lifts off the surface and becomes a fine glowing line drawing.",
        },
        {
          id: "2.3",
          words: "On means one, off means zero, and switches arranged the right way can do arithmetic. And an AI's answer is a mountain of small calculations: huge tables of numbers, multiplied and added, all at the same time. So the drawing groups the switches into workers. An ordinary computer's main chip has a dozen or two powerful ones. An AI chip has thousands of simple ones, all working at once.",
          label: "AN ORDINARY CHIP · AN AI CHIP",
          screen: "Two circles side by side. Left: a few bright stars, lighting one after another. Right: a dense field of small dots, firing together in waves.",
        },
        {
          id: "2.4",
          words: "Who draws all this? NVIDIA. So NVIDIA makes the chip, then? No. NVIDIA doesn't own a single chip factory. What it makes is the drawing. The printing is done by another company, called TSMC, which makes chips that other companies design.",
          say: "Who draws all this? Nvidia. So Nvidia makes the chip, then? [short pause] No. Nvidia doesn't own a single chip factory. What it makes is the drawing. The printing is done by another company, called T S M C, which makes chips that other companies design.",
          label: "NVIDIA · TSMC",
          screen: "The line drawing with NVIDIA's name beneath it. It slides across a dark gap to an empty factory outline labelled TSMC.",
        },
        {
          id: "2.5",
          words: "The drawing is a computer file. To print it, the file is turned into masks: plates that carry the pattern, at least one for each layer of the chip. Two things are still missing: a surface and a light. So what do you print a chip onto?",
          label: "MASKS",
          screen: "The drawing hardens into a short stack of flat plates. One plate moves into the pattern slot of the printing setup from 2.1; the light slot and the surface slot are empty outlines, softly pulsing.",
        },
      ],
    },
    {
      title: "The surface",
      interlude: true,
      shots: [
        {
          id: "I.1",
          words: "You print it onto a wafer: a thin disc of silicon. Silicon comes from sand. It's purified, grown into one large crystal, then sliced into discs and polished. One wafer has room for dozens of copies of the pattern, side by side. How perfect must it be?",
          label: "WAFER",
          screen: "Grains of sand glow and merge into a tall cylinder. One thin slice comes off it and tilts flat, showing a faint grid of identical squares. It drops into the surface slot.",
        },
        {
          id: "I.2",
          words: "Almost unbelievably perfect. Each switch is a tiny channel in this silicon, with a gate that decides whether electricity can flow. And just one stray atom among a hundred million is enough to change how silicon behaves. Ordinary industrial silicon is about 98 percent pure, which sounds clean. For chips, it's purified until only about one atom in a billion is the wrong kind. Picture everyone on Earth, with fewer than ten people out of place.",
          say: "Almost unbelievably perfect. Each switch is a tiny channel in this silicon, with a gate that decides whether electricity can flow. And just one stray atom among a hundred million is enough to change how silicon behaves. Ordinary industrial silicon is about ninety-eight percent pure, which sounds clean. [short pause] For chips, it's purified until only about one atom in a billion is the wrong kind. [short pause] Picture everyone on Earth, with fewer than ten people out of place.",
          label: "98% · 99.9999999%",
          screen: "A field of dots where two in every hundred are the wrong colour. The field deepens and widens enormously until a single wrong dot is left, far off.",
        },
      ],
    },
    {
      title: "The light",
      shots: [
        {
          id: "3.1",
          words: "Now the light. Why not use ordinary light? Light travels as a wave, and the distance from one ripple to the next, its wavelength, is its size. And light is like a brush: the thicker it is, the harder it is to draw fine details. Early chip-printing machines used blue light, with waves about nine times wider than the room one switch takes up. Far too blunt.",
          label: "WAVELENGTH",
          screen: "The printing setup with only the light slot empty. A blue wave rolls in; the gap between two ripples is marked. Then the hair bar and its ticks from 1.6 return, and one blue ripple covers nine ticks at once.",
        },
        {
          id: "3.2",
          words: "So we need a different light, with shorter waves. Light is measured in nanometres: billionths of a metre. Each switch has about 48 nanometres of room. Blue light is 436 nanometres. Ultraviolet light, invisible to our eyes, gets down to 193. That can just reach these details, but only with tricks, like printing a layer several times over. Then there is a light at just 13.5. It's called extreme ultraviolet, or EUV. At last, a brush finer than the details it has to draw.",
          say: "So we need a different light, with shorter waves. Light is measured in nanometres: billionths of a metre. Each switch has about forty-eight nanometres of room. [short pause] Blue light is four hundred and thirty-six nanometres. Ultraviolet light, invisible to our eyes, gets down to one hundred and ninety-three. That can just reach these details, but only with tricks, like printing a layer several times over. [short pause] Then there is a light at just thirteen and a half. It's called extreme ultraviolet, or E U V. At last, a brush finer than the details it has to draw.",
          label: "436 nm · 193 nm · 13.5 nm · ROOM PER SWITCH 48 nm · DRAG",
          screen: "A scale the viewer can drag through three kinds of light. A marker shows the room one switch has. At each stop the ripples get tighter, until at the last stop they are narrower than the marker.",
          touch: { kind: 'zoom' },
        },
        {
          id: "3.3",
          words: "But where do you get light like that? You have to make it. Tiny drops of molten tin fly through a chamber at 250 kilometres an hour. A laser pulse hits each drop and flattens it. A second, stronger pulse turns it into plasma: a gas so hot it glows, many times hotter than the surface of the Sun. Each tiny explosion gives off a flash of EUV light. And this happens fifty thousand times every second.",
          say: "But where do you get light like that? You have to make it. Tiny drops of molten tin fly through a chamber at two hundred and fifty kilometres an hour. A laser pulse hits each drop and flattens it. A second, stronger pulse turns it into plasma: a gas so hot it glows, many times hotter than the surface of the Sun. Each tiny explosion gives off a flash of E U V light. [short pause] And this happens fifty thousand times every second.",
          screen: "The benchmark frame. A few tin spheres cross the dark from left to right. One flattens, then bursts into a single brilliant point of light. Flash rate kept gentle and below flash thresholds.",
        },
        {
          id: "3.4",
          words: "But there's a catch. Almost everything swallows this light. Glass swallows it, so lenses are useless. Even air swallows it. So the light is steered with mirrors instead, and its whole path is kept in a vacuum: a space with no air at all.",
          screen: "The beam enters a glass lens and dies inside it. Then the same beam in an empty chamber, bouncing cleanly off a curved mirror.",
        },
        {
          id: "3.5",
          words: "And not just any mirrors. These are made by a company called ZEISS, and they are astonishingly smooth. Imagine one of them scaled up to the size of Germany. Its tallest bump would be about a tenth of a millimetre high.",
          say: "And not just any mirrors. These are made by a company called Zeiss, and they are astonishingly smooth. Imagine one of them scaled up to the size of Germany. [short pause] Its tallest bump would be about a tenth of a millimetre high.",
          label: "0.1 mm",
          screen: "The mirror's edge, a single curved line, stretches wide and becomes the outline of Germany. One barely visible bump on it is marked.",
        },
        {
          id: "3.6",
          words: "Now put the print together. The tin flashes, again and again. Mirrors gather that light and send it to the mask. This light can't shine through anything, so here the mask is no stencil: it's a mirror, with the pattern written on it. More mirrors shrink the pattern to a quarter of its size, and it lands on the coated wafer. One copy is printed, the wafer steps sideways, and then the next.",
          say: "Now put the print together. The tin flashes, again and again. Mirrors gather that light and send it to the mask. This light can't shine through anything, so here the mask is no stencil: [short pause] it's a mirror, with the pattern written on it. More mirrors shrink the pattern to a quarter of its size, and it lands on the coated wafer. One copy is printed, the wafer steps sideways, and then the next.",
          screen: "One continuous beam path: tin flashes, mirror, mask (the light bounces off it), mirrors, wafer. Each part glows as the light reaches it. A small square lights on the wafer, the wafer shifts, the next square lights. The last empty slot of the printing setup is filled.",
        },
        {
          id: "3.7",
          words: "Only one company on Earth sells a machine like this: ASML. Its mirrors come from ZEISS. The machine is the size of a small bus, and it has been called the most complex machine in the world. Any factory that wants this light has to buy this one machine. So once a copy is printed, is the chip done?",
          say: "Only one company on Earth sells a machine like this: A S M L. Its mirrors come from Zeiss. The machine is the size of a small bus, and it has been called the most complex machine in the world. Any factory that wants this light has to buy this one machine. [curious] So once a copy is printed, is the chip done?",
          label: "ASML",
          screen: "One long machine outline alone on the canvas, with a set of mirrors glowing inside it. Thin lines run from it to a few small factory outlines.",
        },
      ],
    },
    {
      title: "The factory",
      shots: [
        {
          id: "4.1",
          words: "Not even close. All the light did was mark a coating. Making that mark real takes a loop. A very thin film of material is laid over the wafer, the light-sensitive coating goes on top, and the pattern is printed. The marked coating washes away, leaving the film bare in places. The bare film is carved away: that's called etching. Clean, measure, and one layer is done.",
          label: "FILM · PRINT · ETCH · DRAG TO STEP THROUGH",
          screen: "A side-on slice of the wafer that the viewer can scrub through: a film appears, a coating covers it, the pattern lands, parts of the coating vanish, the bare film is carved away, and one small ridge of structure remains.",
          touch: { kind: 'scrubber' },
        },
        {
          id: "4.2",
          words: "Is one layer a chip? No. The loop runs again, and again, each time with its own mask, until dozens of layers are stacked up. The first layers turn the silicon itself into switches. The layers above them are wires: grooves carved into a film, filled with copper, and polished flat. In an area the size of a fingernail, there's about a hundred kilometres of wire.",
          screen: "The slice grows upward, layer by layer, into a glowing stack: very fine structures at the bottom, in the silicon; above them, grooves that fill with copper and are levelled flat before the next layer.",
        },
        {
          id: "4.3",
          words: "Does every layer need the tin light? No. Only the finest ones, near the bottom. Higher up, the wires get wider, so an older, blunter brush is good enough: the ultraviolet light at 193 nanometres. A chip factory, called a fab, takes each wafer through hundreds of steps. A flash of tin light lasts an instant. The whole journey takes three months or more.",
          say: "Does every layer need the tin light? No. Only the finest ones, near the bottom. Higher up, the wires get wider, so an older, blunter brush is good enough: the ultraviolet light at one hundred and ninety-three nanometres. A chip factory, called a fab, takes each wafer through hundreds of steps. A flash of tin light lasts an instant. [short pause] The whole journey takes three months or more.",
          label: "THREE MONTHS OR MORE",
          screen: "One wafer travels a long looping line of small stations. The EUV station lights up only a few times along the way.",
        },
        {
          id: "4.4",
          words: "What can go wrong? Dust. A single speck in the wrong place can break a wire, and ruin that copy. So chips are made in cleanrooms. A cubic metre of city air holds about 35 million specks of dust big enough to count. In the cleanest cleanrooms, there are effectively none that size.",
          say: "What can go wrong? Dust. A single speck in the wrong place can break a wire, and ruin that copy. So chips are made in cleanrooms. A cubic metre of city air holds about thirty-five million specks of dust big enough to count. In the cleanest cleanrooms, there are effectively none that size.",
          label: "CITY AIR · CLEANROOM",
          screen: "Two cubes of air side by side. One swarms with drifting dots. The other is almost perfectly empty.",
        },
        {
          id: "4.5",
          words: "Even then, not every copy works. When the layers are finished, every copy is tested, and the wafer is cut apart. Each copy is now called a die, as in one of a pair of dice. Some dies work, and some don't. The share that works is called the yield. Now, every fab buys the same EUV machine from ASML. So does every fab get the same yield?",
          say: "Even then, not every copy works. When the layers are finished, every copy is tested, and the wafer is cut apart. Each copy is now called a die, [short pause] as in one of a pair of dice. Some dies work, and some don't. The share that works is called the yield. Now, every fab buys the same E U V machine from A S M L. [curious] So does every fab get the same yield?",
          label: "DIE · YIELD",
          screen: "A wafer of small squares. Some squares light up, some stay dark; then the wafer separates along its grid. A single percentage sits beneath, with no number filled in.",
        },
        {
          id: "4.6",
          words: "No. In 2022, Samsung, which also makes chips for other companies, started on the newest generation, months ahead of TSMC. It had the same machines. But according to reports, at times only 10 to 20 percent of its dies worked.",
          say: "No. In twenty twenty-two, Samsung, which also makes chips for other companies, started on the newest generation, months ahead of T S M C. It had the same machines. [short pause] But according to reports, at times only ten to twenty percent of its dies worked.",
          label: "SAMSUNG · 2022 · 10–20%",
          screen: "A wafer labelled Samsung. Only one or two squares in every ten light up.",
        },
        {
          id: "4.7",
          words: "And TSMC? Early reports put its yield far higher. Part of that was Samsung's riskier design: a new, harder kind of switch. But the machines alone didn't decide it. What TSMC had couldn't be bought: knowing how to get hundreds of steps right, together. Today it makes nearly all of the chips that do the thinking in AI data centres. So is a finished die the chip from the data centre?",
          say: "And T S M C? Early reports put its yield far higher. Part of that was Samsung's riskier design: a new, harder kind of switch. But the machines alone didn't decide it. What T S M C had couldn't be bought: knowing how to get hundreds of steps right, together. Today it makes nearly all of the chips that do the thinking in AI data centres. [curious] So is a finished die the chip from the data centre?",
          label: "TSMC",
          screen: "A second wafer appears beside Samsung's, labelled TSMC, visibly fuller, with no count and no percentage. Then one good die lifts off it, glowing.",
        },
      ],
    },
    {
      title: "Not just one chip",
      shots: [
        {
          id: "5.1",
          words: "Not yet. A die is only as big as the machine can print, so Rubin uses two. Together they are its processor: the part that does the maths. Remember the thousands of simple workers, all working at once? They all need their numbers at once. If the numbers arrive slowly, the workers just sit and wait.",
          screen: "Two dies settle side by side. Inside them, the dense field of dots from 2.3, now mostly dark, fed by one thin trickle of light. Only a few dots near the trickle are firing.",
        },
        {
          id: "5.2",
          words: "So how do you feed them fast enough? You put memory, the chips that hold the numbers, right next to the processor. And you stack it: memory chips piled twelve high, like the floors of a building, joined to the processor by thousands of tiny wires at once. Nearly all memory of this kind comes from just three companies: SK hynix, Samsung and Micron.",
          say: "So how do you feed them fast enough? You put memory, the chips that hold the numbers, right next to the processor. And you stack it: memory chips piled twelve high, like the floors of a building, joined to the processor by thousands of tiny wires at once. Nearly all memory of this kind comes from just three companies: S K high-nix, Samsung and Micron.",
          label: "12 HIGH · SK HYNIX · SAMSUNG · MICRON",
          screen: "Thin slabs stack up into towers beside the two dies. Many fine streams of light run from the towers into the processor at once, and the whole field of dots wakes up. The three names appear under the towers.",
        },
        {
          id: "5.3",
          words: "Towers and processor are mounted side by side on one shared base, which carries the connections between them. This step is called packaging. It has nothing to do with boxes: it means joining the pieces into one working chip. Now pull back. This is the chip from the beginning. It was never just one thing: it's a team. The 336 billion switches we counted are on the two processor dies. After all that, packaging sounds like the easy part.",
          say: "Towers and processor are mounted side by side on one shared base, which carries the connections between them. This step is called packaging. It has nothing to do with boxes: it means joining the pieces into one working chip. [short pause] Now pull back. This is the chip from the beginning. It was never just one thing: it's a team. The three hundred and thirty-six billion switches we counted are on the two processor dies. After all that, packaging sounds like the easy part.",
          label: "PACKAGING",
          screen: "The camera tilts from straight-on to the diorama angle: two dies in the middle, the memory towers around them, light running through the base beneath. It pulls back until the whole thing is the palm-sized chip from 1.2.",
        },
        {
          id: "5.4",
          words: "It wasn't. In 2023, people couldn't get AI chips fast enough. TSMC's chairman explained why: the shortage wasn't in making the dies. It was in packaging them. Demand for this special kind of packaging had tripled in a single year, and about a fifth of what customers needed couldn't be done. Once packaged, the chips travel on to data centres, where your question is waiting.",
          say: "It wasn't. In twenty twenty-three, people couldn't get AI chips fast enough. T S M C's chairman explained why: the shortage wasn't in making the dies. [short pause] It was in packaging them. Demand for this special kind of packaging had tripled in a single year, and about a fifth of what customers needed couldn't be done. Once packaged, the chips travel on to data centres, where your question is waiting.",
          label: "2023",
          screen: "A wide stream of dies arrives at one narrow gate and queues. Beyond the gate, finished chips, each with its towers, move on toward the building silhouette from 1.2.",
        },
      ],
    },
    {
      title: "Back to your question",
      shots: [
        {
          id: "6.1",
          words: "So ask it again. A drawing from NVIDIA. Silicon with one wrong atom in a billion. Light from exploding tin, in a machine only one company sells. Months of layers at TSMC, which makes nearly all of these chips. And towers of memory from just three companies. No company on Earth can do all of it alone.",
          say: "So ask it again. A drawing from Nvidia. Silicon with one wrong atom in a billion. Light from exploding tin, in a machine only one company sells. Months of layers at T S M C, which makes nearly all of these chips. And towers of memory from just three companies. [short pause] No company on Earth can do all of it alone.",
          label: "THE DRAWING · THE SURFACE · THE LIGHT 1 · THE FACTORY · THE MEMORY 3",
          screen: "The chat bubble from 1.1 returns. Beneath it, five stations light up in order as the glowing dot passes through them; a small count appears under the light and under the memory.",
        },
        {
          id: "6.2",
          words: "And it doesn't stand still. NVIDIA's chip from 2022 had 80 billion switches. Its 2024 chip, made from two dies instead of one, had 208 billion. Rubin, in 2026, has 336 billion. Can this keep going?",
          say: "And it doesn't stand still. Nvidia's chip from twenty twenty-two had eighty billion switches. [short pause] Its twenty twenty-four chip, made from two dies instead of one, had two hundred and eight billion. [short pause] Rubin, in twenty twenty-six, has three hundred and thirty-six billion. [curious] Can this keep going?",
          label: "2022 · 80 BILLION · 2024 · 208 BILLION · 2026 · 336 BILLION",
          screen: "Three bars rise in turn, each with its year. The last one keeps growing slowly toward the top of the frame.",
        },
        {
          id: "6.3",
          words: "Nobody knows. Switches are now so small that they leak electricity even when they're off, so engineers are reinventing their shape. Problems like this will be solved by people: people who polish mirrors, who tune drops of tin, who hunt for the one step that's ruining dies, who draw the next design. One of them could be you.",
          say: "Nobody knows. Switches are now so small that they leak electricity even when they're off, so engineers are reinventing their shape. Problems like this will be solved by people: people who polish mirrors, who tune drops of tin, who hunt for the one step that's ruining dies, who draw the next design. [short pause] One of them could be you.",
          screen: "The chain of five stations. One more station appears at the end of the line: empty, softly lit, waiting.",
        },
        {
          id: "6.4",
          words: "If you want to go deeper, here are four good places to start.",
          label: "LAST CHECKED 2026-12-13",
          screen: "Four quiet cards on the dark canvas, one per source, with the topic's last-checked date beneath them.",
          heading: "Go deeper",
          sources: [
            "Book: *Chip War* by Chris Miller (2022). A readable history of how the whole industry came to be, and why it matters to countries. https://en.wikipedia.org/wiki/Chip_War",
            "Video: Branch Education, \"How are Microchips Made?\" About thirty minutes inside a fab, animated step by step. https://youtu.be/dX9CGRZwD-w",
            "Long read: MIT Technology Review, \"Inside the machine that saved Moore's Law\" (2021). The story of how ASML's tin-light machine was made to work. https://www.technologyreview.com/2021/10/27/1037118/moores-law-computer-chips/",
            "Rabbit hole: ASML, \"How microchips are made\". The makers of the machine explain the main steps in their own words. https://www.asml.com/technology/all-about-microchips/how-microchips-are-made",
          ],
        },
      ],
    },
  ],
};
