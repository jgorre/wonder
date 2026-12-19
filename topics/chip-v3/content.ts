import type { TopicContent } from '../../src/engine/types';

/**
 * chip-v3: content. Pure data, mirrored from topics/chip/03-script-v3.md (scripts/lib/script-md.ts
 * maps this topic to that file).
 *
 * Do not edit words here. Change the script first, then mirror it.
 * `npm run check:script chip-v3` fails if this file and the script disagree.
 */
export const content: TopicContent = {
  slug: 'chip-v3',
  title: 'The chip that powers AI (v3)',
  question: "By the end, you'll understand how the chip that powers AI gets made.",
  lastChecked: "Last checked: December 2026.",
  chapters: [
    {
      title: "Where does the answer come from?",
      shots: [
        {
          id: "1.1",
          words: "You just asked an AI a question. A second later, it answered. But where did the thinking actually happen?",
          say: "You just asked an AI a question. A second later, it answered. [curious] But where did the thinking actually happen?",
          screen: "A single chat bubble on a dark canvas. The question is \"Why is the sky blue?\" The answer types itself out: \"Sunlight contains every colour. Air scatters blue light far more than red, so blue reaches your eyes from every direction.\" Then the whole bubble shrinks to a glowing dot.",
          quotes: {
            question: "Why is the sky blue?",
            answer: "Sunlight contains every colour. Air scatters blue light far more than red, so blue reaches your eyes from every direction.",
          },
        },
        {
          id: "1.2",
          words: "It didn't happen on your phone. Your question flew to a data centre: a building full of computers.",
          screen: "The dot streaks across a stylised globe and lands at a vast, low building. Lights inside.",
        },
        {
          id: "1.3",
          words: "Inside are rows and rows of servers: powerful computers, stacked in tall racks. Your answer was worked out by AI chips inside them. It usually takes several of these chips, working together, just to answer one question.",
          screen: "Continuous zoom: building → aisle → rack → server board → one chip package, lit from within.",
        },
        {
          id: "1.4",
          words: "This is one of the newest AI chips. You could hold it in one hand. Inside it are billions of tiny switches called transistors, flicking on and off. How many do you think there are on a single chip?",
          say: "This is one of the newest AI chips. You could hold it in one hand. Inside it are billions of tiny switches called transistors, flicking on and off. [curious] How many do you think there are on a single chip?",
          screen: "The package rotates slowly. Its surface starts to shimmer, hinting at structure.",
        },
        {
          id: "1.5",
          words: "Guess.",
          screen: "A plain linear slider from 1 billion to 750 billion. The viewer drags and locks in. Reveal: **336,000,000,000.** A line marks where their guess landed. Moves on by itself after the reveal.",
          touch: { kind: 'guess-reveal', min: 1e9, max: 750e9, answer: 336e9, answerText: '336,000,000,000' },
        },
        {
          id: "1.6",
          words: "336 billion. That's about forty transistors for every person on Earth, on one chip. And one rack of these servers holds over 200 trillion.",
          say: "[short pause] Three hundred and thirty-six billion. That's about forty transistors for every person on Earth, on one chip. And one rack of these servers holds over two hundred trillion.",
          screen: "The number counts up. Tiny dots pour out of the chip and fill a world map, densely.",
        },
        {
          id: "1.7",
          words: "No single company can make a chip like this all by itself. Every step is done by a different company that specialises in that one thing. And some steps are so hard that only one company in the world has ever managed to pull them off. So let's go through the process of making an AI chip, one step at a time.",
          say: "No single company can make a chip like this all by itself. Every step is done by a different company that specialises in that one thing. And some steps are so hard that only one company in the world has ever managed to pull them off. So let's go through the process of making an AI chip, one step at a time.",
          screen: "The chip splits into a faint chain of five glowing stations: design, sand, light, layers, memory. They become the chapter markers.",
        },
      ],
    },
    {
      title: "The idea",
      shots: [
        {
          id: "2.1",
          words: "Before a chip gets made, someone has to design it. How the chip gets designed depends on the kind of work the chip will do.",
          screen: "The first station glows. A blank sheet of blueprint paper unrolls.",
        },
        {
          id: "2.2",
          words: "To an AI, your question is a list of numbers. To come up with each word of its answer, it multiplies those numbers by billions of others and adds up the results.",
          screen: "The question \"Why is the sky blue?\" dissolves into a column of numbers. Pairs light up, multiply, and feed into running sums. A word of the answer pops out.",
        },
        {
          id: "2.3",
          words: "None of it is hard. There's just an absurd amount of it. And most of these calculations don't depend on each other, so huge batches can be calculated at the same time.",
          screen: "The calculations, lighting up one by one, suddenly all fire at once.",
        },
        {
          id: "2.4",
          words: "A regular processor is like a few dozen geniuses: they can solve hard problems, but one step at a time. An AI chip is like an army of thousands of simple clerks. Each one can only do simple multiplication and addition, but they all work at the same time.",
          screen: "Split screen. Left: a few dozen large figures working through a stack of paper. Right: a grid of thousands of tiny identical figures. The right side clears its stack in a blink.",
        },
        {
          id: "2.5",
          words: "Each clerk is made of transistors. Wired in the right pattern, transistors can add, and if you can add, you can multiply: exactly the maths your question turned into. Designing the chip means deciding where every one of those transistors goes, and how they're wired together. The result is a blueprint.",
          screen: "One clerk dissolves into a small cluster of switches adding two numbers. Pull back: the clusters tile into a vast, fine pattern on the blueprint sheet.",
        },
        {
          id: "2.6",
          words: "NVIDIA is the best-known designer of AI chips. But what can be confusing about the chip industry is that designers like NVIDIA don't make the chips themselves; they only design them. NVIDIA hands its blueprints to another company, TSMC, which builds the chips.",
          say: "Nvidia is the best-known designer of AI chips. But what can be confusing about the chip industry is that designers like Nvidia don't make the chips themselves; they only design them. Nvidia hands its blueprints to another company, T S M C, which builds the chips.",
          label: "This is what NVIDIA does: designs the chip, then hands the blueprint to TSMC to build.",
          screen: "A designer's desk with the blueprint. No smoke, no machines. The blueprint rolls up and is handed across to a distant factory.",
        },
        {
          id: "2.7",
          words: "A blueprint is only a drawing, though. So what does TSMC actually build a chip out of?",
          say: "A blueprint is only a drawing, though. [curious] So what does T S M C actually build a chip out of?",
          screen: "The rolled blueprint flies toward the second station.",
        },
      ],
    },
    {
      title: "The ingredients",
      shots: [
        {
          id: "3.1",
          words: "Out of something you've walked on: sand.",
          screen: "A handful of sand. Grains drift apart, one glinting brighter than the rest.",
        },
        {
          id: "3.2",
          words: "Sand is rich in silicon. It gets purified to as much as 99.999999999%: about one unwanted atom for every hundred billion. Even a few stray atoms change how silicon carries electricity.",
          say: "Sand is rich in silicon. It gets purified to as much as ninety-nine point nine nine nine nine nine nine nine nine nine percent: [short pause] about one unwanted atom for every hundred billion. Even a few stray atoms change how silicon carries electricity.",
          screen: "The digits of the percentage tick up one nine at a time, each nine slower and heavier than the last.",
        },
        {
          id: "3.3",
          words: "But silicon isn't alone. A modern chip mixes more than 25 different elements. Hover to see what some of them do.",
          say: "But silicon isn't alone. A modern chip mixes more than twenty-five different elements. Hover to see what some of them do.",
          screen: "A periodic table, mostly dim. Lit cells the viewer can hover:",
          touch: {
            kind: 'hover-inspect',
            items: [
              { md: "**Silicon:** the base, and the transistors themselves.", targets: ["Si"] },
              { md: "**Copper:** the wires. In an area the size of a fingernail, about a hundred kilometres of them.", targets: ["Cu"] },
              { md: "**Cobalt and tantalum:** ultra-thin liners that stop the copper from wandering.", targets: ["Co","Ta"] },
              { md: "**Hafnium:** helps the tiniest transistors work. Also used to control nuclear reactors.", targets: ["Hf"] },
              { md: "**Gold:** a thin plating on some of the contacts.", targets: ["Au"] },
              { md: "**Tin:** remember this one.", targets: ["Sn"] },
            ],
          },
        },
        {
          id: "3.4",
          words: "The silicon is grown into a single perfect crystal and sliced into thin, mirror-smooth discs called wafers. Many chips are built right into the surface of each wafer.",
          screen: "A gleaming crystal cylinder forms, slices fall away as discs, one disc flips to face us like a mirror.",
        },
        {
          id: "3.5",
          words: "Now TSMC has NVIDIA's chip blueprint, and it has all the materials it needs. But the blueprint calls for billions of transistors, each so small that about 1,700 of them would fit side by side across a single human hair. How do you build something that small?",
          say: "Now T S M C has Nvidia's chip blueprint, and it has all the materials it needs. But the blueprint calls for billions of transistors, each so small that about seventeen hundred of them would fit side by side across a single human hair. [short pause] How do you build something that small?",
          screen: "One hair's width drawn as a wide glowing bar. A row of fine ticks, one per switch, fills it from edge to edge.",
        },
      ],
    },
    {
      title: "The machine",
      shots: [
        {
          id: "4.1",
          words: "You can't build something that small by hand. You print its pattern, with light. A chip is built in layers, and each layer's blueprint becomes a mask: a master plate holding its pattern.",
          screen: "The blueprint from Chapter 2 separates into thin glowing sheets, stacked like pages. One sheet lifts out and hardens into a gleaming plate.",
        },
        {
          id: "4.2",
          words: "The wafer gets a coating that reacts to light, like camera film. Light hits the mask, picks up its pattern, and is shrunk down onto that coating. Where the light lands, the coating changes, and a rinse washes it off, leaving a stencil of the pattern behind.",
          screen: "The wafer from Chapter 3 gets a faint coating. A beam strikes the plate, carries its pattern down, narrowing as it goes, and lands on the coating. The lit parts change colour; a rinse sweeps them away; the pattern stands in the coating.",
        },
        {
          id: "4.3",
          words: "But the smaller the details, the shorter the light's waves need to be. Long waves blur them, like drawing a fine line with a fat brush.",
          screen: "A wide, lazy wave tries to print the pattern: the lines come out as soft blobs.",
        },
        {
          id: "4.4",
          words: "Drag to shrink the light.",
          screen: "As the pilot: a slider moves the light from visible blue (436 nm) down through the ultraviolet to 13.5 nm. The wave tightens, the colour fades to invisible, and the printed lines go from blobs to crisp, dense lines. At 13.5 nm the slider locks. Label: **Extreme ultraviolet.**",
          touch: { kind: 'bespoke', name: 'Shrink the light' },
        },
        {
          id: "4.5",
          words: "For the smallest details of all, the finest light we have is extreme ultraviolet. In nature, it never reaches the ground. So a machine has to make it. Here's how.",
          say: "For the smallest details of all, the finest light we have is [short pause] extreme ultraviolet. In nature, it never reaches the ground. So a machine has to make it. Here's how.",
          screen: "Darkness, held for a beat (about 1.5 seconds, never longer). A thin stream appears.",
        },
        {
          id: "4.6",
          words: "Tiny drops of molten tin fly through a chamber at 250 km/h. A laser flattens each one into a pancake. A second, stronger blast vaporises it into a plasma hotter than the surface of the Sun. That flash is the extreme ultraviolet light we need.",
          say: "Tiny drops of molten tin fly through a chamber at two hundred and fifty kilometres per hour. A laser flattens each one into a pancake. A second, stronger blast vaporises it into a plasma hotter than the surface of the Sun. That flash is the extreme ultraviolet light we need.",
          screen: "Slow motion: droplet, flatten, flash. Then speed it up.",
        },
        {
          id: "4.7",
          words: "This happens 50,000 times every second.",
          say: "This happens fifty thousand times every second.",
          screen: "The flashes blur into a single steady glow.",
        },
        {
          id: "4.8",
          words: "Air and glass would swallow this light. So it travels through a vacuum, bouncing from mirror to mirror, off the mask, and down onto the wafer.",
          screen: "The glow leaves the chamber and zigzags through darkness between curved mirrors, strikes the plate from 4.1, zigzags down through more mirrors, and lands on the coated wafer, drawing the pattern.",
        },
        {
          id: "4.9",
          words: "These are the most precise mirrors in the world. Make one as big as Germany, and its biggest bump would be a tenth of a millimetre high.",
          screen: "One mirror grows until it covers a map of Germany. A tiny marker shows the tallest bump.",
        },
        {
          id: "4.10",
          words: "All of this sits inside a machine the size of a bus, with about 100,000 parts. It took 17 years and $9 billion to develop. Shipping one takes several jumbo jets.",
          say: "All of this sits inside a machine the size of a bus, with about a hundred thousand parts. It took seventeen years and nine billion dollars to develop. Shipping one takes several jumbo jets.",
          screen: "Pull out to reveal the whole machine. It folds into crates that load into a line of aircraft.",
        },
        {
          id: "4.11",
          words: "Only one company in the world builds it: ASML, in the Netherlands. Its mirrors come from ZEISS and its lasers from TRUMPF, both in Germany.",
          say: "Only one company in the world builds it: A S M L, in the Netherlands. Its mirrors come from Zeiss and its lasers from Trumpf, both in Germany.",
          label: "This is what ASML does: builds the machines that print chips, and is the only maker of the extreme ultraviolet kind.",
          screen: "The machine separates into three glowing parts that click back together.",
        },
        {
          id: "4.12",
          words: "Each one costs hundreds of millions of dollars. So if you had the money, could you buy one and start making chips?",
          say: "Each one costs hundreds of millions of dollars. [curious] So if you had the money, could you buy one and start making chips?",
          screen: "A price tag swings onto the machine. A pile of money slides toward it.",
        },
      ],
    },
    {
      title: "The factory",
      shots: [
        {
          id: "5.1",
          words: "No. That machine does one thing: it draws the pattern. Everything else happens in other machines.",
          say: "No. [short pause] That machine does one thing: it draws the pattern. Everything else happens in other machines.",
          screen: "The machine stands alone in an empty hall. Nothing happens. Then, one by one, other machines fade in around it, forming a ring.",
        },
        {
          id: "5.2",
          words: "Here's one layer. One machine lays down a thin film. The light machine draws the pattern on it. Another carves away whatever the pattern leaves uncovered. Then the wafer is cleaned and checked.",
          screen: "A single wafer travels around the ring. Each station lights and is named as the wafer arrives: **deposit → print → etch → clean → check.**",
        },
        {
          id: "5.3",
          words: "That's one layer. A chip needs dozens: the switches at the bottom, then wires stacked above them, carved as grooves and filled with copper. Only the finest layers need the extreme ultraviolet machine. Higher up, longer waves are good enough.",
          screen: "A cross-section of a chip, seen from the side like a city: switches at street level, wires stacked above. A few of the bottom layers glow violet; all the rest, plain blue.",
        },
        {
          id: "5.4",
          words: "Drag to build a chip.",
          screen: "As the pilot: the scrubber builds the cross-section, the loop shown step by step for the first layer only, then layers growing continuously. A week counter runs from 1 to about 13.",
          touch: { kind: 'scrubber' },
        },
        {
          id: "5.5",
          words: "Hundreds of steps, over about three months. And every one must be nearly perfect, because one speck of dust in the wrong place can break a wire and ruin a chip.",
          screen: "A dust particle drifts onto the wafer. Under it, one chip turns red.",
        },
        {
          id: "5.6",
          words: "So chips are made in the cleanest rooms on Earth. City air holds tens of millions of dust specks in every cubic metre. Here, there are almost none.",
          screen: "Two cubes of air side by side. Left: a dense swarm. Right: almost empty, a few dots blinking.",
        },
        {
          id: "5.7",
          words: "Samsung owns the same machines as TSMC, and a few years ago even reached the newest generation of chips first.",
          say: "Samsung owns the same machines as T S M C, and a few years ago even reached the newest generation of chips first.",
          screen: "Two factories side by side, labelled Samsung and TSMC. Samsung's lights up first; a flag goes up.",
        },
        {
          id: "5.8",
          words: "But reports said that at times, one in five or fewer of its newest chips worked. Customers kept choosing TSMC.",
          say: "But reports said that at times, one in five or fewer of its newest chips worked. Customers kept choosing T S M C.",
          screen: "Two wafers. Samsung's is mostly red with a few green chips. TSMC's is mostly green. No numbers on screen.",
        },
        {
          id: "5.9",
          words: "The secret isn't the machine. It's decades of know-how in getting hundreds of steps right, at enormous scale.",
          label: "This is what TSMC does: manufactures chips for others, and today makes nearly all of the most advanced AI chips.",
          screen: "The TSMC factory glows. Nearly every advanced AI chip lights up as flowing out of it.",
        },
        {
          id: "5.10",
          words: "Three months later, the wafer is finished, full of chips. But one chip on its own still can't answer your question.",
          screen: "A finished wafer gleams, a grid of chips. One chip glows, then dims, waiting.",
        },
      ],
    },
    {
      title: "Not just one chip",
      shots: [
        {
          id: "6.1",
          words: "Remember the army of clerks? They're useless if they sit around waiting for paperwork. An AI chip needs a flood of data, fast.",
          screen: "The wafer is diced; one chip lifts out. It becomes the clerk army from 2.4, now idle, tapping their fingers. A trickle of paper arrives.",
        },
        {
          id: "6.2",
          words: "So the chip is placed right next to towers of memory: memory chips stacked on top of each other, like floors of a building.",
          screen: "Memory towers rise beside the chip, floor by floor. Data pours into the clerks, who spring into action.",
        },
        {
          id: "6.3",
          words: "Chip and memory sit side by side on a thin base packed with tiny wires. This step is called packaging. In 2023, when the world couldn't get enough AI chips, TSMC's chairman said the shortage wasn't really the chips. It was packaging them.",
          say: "Chip and memory sit side by side on a thin base packed with tiny wires. This step is called packaging. In twenty twenty-three, when the world couldn't get enough AI chips, T S M C's chairman said the shortage wasn't really the chips. [short pause] It was packaging them.",
          screen: "The assembly locks onto a thin wiring layer, then a sturdier base. A long queue of unpackaged chips waits off to the side.",
        },
        {
          id: "6.4",
          words: "Now zoom back out.",
          screen: "The reverse of 1.3, driven by the viewer: package → server board → rack → building → globe. At the end, the chat answer from 1.1 types itself out again.",
          touch: { kind: 'zoom' },
        },
      ],
    },
    {
      title: "The turn",
      shots: [
        {
          id: "7.1",
          words: "A blueprint for an army of switches. Sand, purified beyond belief. Light from exploding tin. Dozens of near-perfect layers. Towers of memory.",
          screen: "The chain of five stations from 1.7 lights up one by one, each showing its key image.",
        },
        {
          id: "7.2",
          words: "All of that, so you could ask a question and get an answer in a second.",
          screen: "The chain collapses back into the glowing chat bubble.",
        },
        {
          id: "7.3",
          words: "No single company, and no single country, can make this chip alone. That makes it a miracle of cooperation. It's also why the world argues over who controls each step.",
          screen: "The five stations spread across the globe, connected by threads of light.",
        },
        {
          id: "7.4",
          words: "And it's not finished. Printing ever-smaller details keeps getting harder. Chips use enormous amounts of power. The next breakthroughs haven't been invented yet. Someone will invent them. Maybe someone who just learned how this works.",
          say: "And it's not finished. Printing ever-smaller details keeps getting harder. Chips use enormous amounts of power. The next breakthroughs haven't been invented yet. Someone will invent them. [short pause] Maybe someone who just learned how this works.",
          screen: "The chain extends into a sixth station that is just an outline, blinking.",
        },
        {
          id: "7.5",
          words: '',
          heading: "Go deeper",
          screen: 'The ending card: curated sources and the last-checked date.',
          sources: [
            "📖 **Book: *Chip War* by Chris Miller** (https://www.simonandschuster.com/books/9781982172008). The story of how chips became the world's most important technology, and the people and countries who fought over them. Read it for the drama this topic left out.",
            "🎬 **Video: Branch Education, \"How are Microchips Made?\"** (https://www.youtube.com/watch?v=dX9CGRZwD-w). A beautifully animated half-hour tour through a chip factory, step by step. Watch it to see the layers in real detail.",
            "📰 **Long read: MIT Technology Review, \"Inside the machine that saved Moore's Law\"** (https://www.technologyreview.com/2021/10/27/1037118/moores-law-computer-chips/). A visit to the light machine and the 17-year bet behind it. Read it for the people who refused to give up.",
            "🕳️ **Rabbit hole: ASML's \"How microchips are made\"** (https://www.asml.com/technology/all-about-microchips/how-microchips-are-made). The machine-maker's own explainers. Start here if you want every step in the maker's own words.",
          ],
        },
      ],
    },
  ],
};
