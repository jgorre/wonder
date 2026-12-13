import type { TopicContent } from '../../src/engine/types';

/**
 * ai-chip: content. Pure data, copied from 03-script.md (v1.4, 2026-12-13).
 *
 * Do not edit words here. Change the script first, get it approved, then mirror it.
 * `npm run check:script` fails if this file and the script disagree.
 */
export const content: TopicContent = {
  slug: 'ai-chip',
  title: 'The Chip That Thinks',
  question: "By the end, you'll understand how the chip that powers AI gets made.",
  lastChecked: 'Last checked: December 2026.',
  chapters: [
    {
      title: 'Where does the answer come from?',
      shots: [
        {
          id: '1.1',
          words:
            'You just asked an AI a question. A second later, it answered. But where did the thinking actually happen?',
          say: 'You just asked an AI a question. A second later, it answered. [curious] But where did the thinking actually happen?',
          screen:
            'A single chat bubble on a dark canvas. The question is "Why is the sky blue?" The answer types itself out: "Sunlight contains every color. Air scatters blue light far more than red, so blue reaches your eyes from every direction." Then the whole bubble shrinks to a glowing dot.',
          quotes: {
            question: 'Why is the sky blue?',
            answer:
              'Sunlight contains every color. Air scatters blue light far more than red, so blue reaches your eyes from every direction.',
          },
        },
        {
          id: '1.2',
          words: 'Not in your phone. Your question flew to a data center: a building full of machines, somewhere far away.',
          screen: 'The dot streaks across a stylized globe and lands at a vast, low building. Lights inside.',
        },
        {
          id: '1.3',
          words:
            'Inside: row after row of servers, computers built for exactly this. In each one, a few special chips do the actual work.',
          screen: 'Continuous zoom: building → aisle → rack → a server board → one chip package, lit from within.',
        },
        {
          id: '1.4',
          words:
            'This is one of the newest AI chips. You could hold it in one hand. Inside it are billions of tiny switches called transistors, flicking on and off. How many transistors do you think there are on a single chip?',
          say: 'This is one of the newest AI chips. You could hold it in one hand. Inside it are billions of tiny switches called transistors, flicking on and off. [curious] How many transistors do you think there are on a single chip?',
          screen: 'The package rotates slowly. Its surface starts to shimmer, hinting at structure.',
        },
        {
          id: '1.5',
          words: 'Guess.',
          screen:
            'A logarithmic slider from one thousand to one trillion. The viewer drags and commits. Then the reveal: **336,000,000,000.** A line marks where their guess landed.',
          touch: {
            kind: 'guess-reveal',
            min: 1e3,
            max: 1e12,
            answer: 336e9,
            answerText: '336,000,000,000.',
          },
        },
        {
          id: '1.6',
          words:
            "336 billion. That's about forty switches for every person on Earth, on one chip. And one rack of these servers holds over 200 trillion.",
          say: "[short pause] Three hundred and thirty-six billion. That's about forty switches for every person on Earth, on one chip. And one rack of these servers holds over two hundred trillion.",
          screen: 'The number counts up. Tiny dots pour out of the chip and fill a world map, densely.',
        },
        {
          id: '1.7',
          words:
            "Nobody builds something like this alone. Making it takes many companies, and a handful of them do something almost no one else on Earth can. Let's follow one chip from idea to answer.",
          say: "Nobody builds something like this alone. Making it takes many companies, and a handful of them do something almost no one else on Earth can. Let's follow one chip [short pause] from idea — to answer.",
          screen:
            'The chip splits into a faint chain of five glowing stations. They become the chapter markers for the rest of the journey.',
        },
      ],
    },
    {
      title: 'The blueprint',
      shots: [
        {
          id: '2.1',
          words: 'Why does AI need a special chip at all? Because of the kind of work it does.',
          screen: 'A wall of numbers fills the canvas.',
        },
        {
          id: '2.2',
          words:
            'An AI model is mostly one simple operation, repeated an absurd number of times: multiply two numbers, add up the results. Over and over and over.',
          screen:
            'Pairs of numbers light up, multiply, and feed into running sums. Faster, then far too fast to follow.',
        },
        {
          id: '2.3',
          words:
            "The trick is that within each step, most of these calculations don't depend on each other. Huge batches of them can happen at the same time.",
          screen: 'The calculations, which were lighting up one by one, suddenly all fire at once.',
        },
        {
          id: '2.4',
          words:
            'A regular processor, called a CPU, is like a few dozen geniuses: brilliant, but few. An AI chip, usually a GPU, is like an army of thousands of simple clerks, all working at once.',
          screen:
            'Split screen. Left: a few dozen large, detailed figures working through a stack of paper. Right: a grid of thousands of tiny identical figures. The right side clears its stack in a blink.',
        },
        {
          id: '2.5',
          words:
            'Someone has to design that army: billions of switches, arranged into a plan so detailed it would take a lifetime to look at.',
          screen: 'Zoom into a chip blueprint. Layer after layer of fine geometry, still going deeper.',
        },
        {
          id: '2.6',
          words:
            "Here's the surprise. The company most famous for designing these chips doesn't own a single chip factory.",
          label:
            'This is what NVIDIA does: designs the chip, then hands the blueprint to someone else to build.',
          screen: "A designer's desk with the blueprint. No smoke, no machines. The blueprint rolls up.",
        },
        {
          id: '2.7',
          words: 'A blueprint is just information. To become real, it has to be printed onto something.',
          screen: 'The rolled blueprint flies off-screen toward the next station.',
        },
      ],
    },
    {
      title: 'The ingredients',
      shots: [
        {
          id: '3.1',
          words: "So what is a chip actually made of? It starts with something you've walked on: sand.",
          screen: 'A handful of sand. Grains drift apart, one glinting brighter than the rest.',
        },
        {
          id: '3.2',
          words:
            'Sand is rich in silicon. It gets purified to as much as 99.999999999%, by the industry\'s own measure: about one unwanted atom for every hundred billion.',
          say: "Sand is rich in silicon. It gets purified to as much as ninety-nine point nine nine nine nine nine nine nine nine nine percent, eleven nines in a row by the industry's own measure: about one unwanted atom for every hundred billion.",
          screen:
            'The digits of the percentage tick up one nine at a time, each nine slower and heavier than the last.',
        },
        {
          id: '3.3',
          words:
            'That silicon is grown into a single perfect crystal and sliced into thin, mirror-smooth discs called wafers. These wafers are the canvas.',
          screen:
            'A gleaming crystal cylinder forms, slices fall away as discs, one disc flips to face us like a mirror.',
        },
        {
          id: '3.4',
          words:
            "But silicon isn't alone. A modern chip mixes more than 25 different elements. Hover to see what some of them do.",
          screen: 'A periodic table, mostly dim. Lit cells the viewer can hover:',
          touch: {
            kind: 'hover-inspect',
            items: [
              { md: '**Silicon:** the canvas, and the switches themselves.', targets: ['Si'] },
              { md: '**Copper:** the wires. One chip can hold close to 100 km of them.', targets: ['Cu'] },
              {
                md: '**Cobalt and tantalum:** ultra-thin liners that stop the copper from wandering.',
                targets: ['Co', 'Ta'],
              },
              {
                md: '**Hafnium:** helps the tiniest switches work. Also used to control nuclear reactors.',
                targets: ['Hf'],
              },
              { md: '**Gold:** a thin plating on some of the contacts.', targets: ['Au'] },
              { md: '**Tin:** remember this one.', targets: ['Sn'] },
            ],
          },
        },
      ],
    },
    {
      title: 'The machine',
      shots: [
        {
          id: '4.1',
          words:
            'Now the blueprint has to be printed onto the silicon. And the details are so small that light itself becomes the problem.',
          screen: 'The disc from 3.3 slides under a beam of light. The blueprint hovers above it.',
        },
        {
          id: '4.2',
          words:
            "Printing a chip works like a projector in reverse: light carries the pattern, and the optics shrink it onto a light-sensitive coating on the wafer. The shorter the light's waves, the finer the details you can print.",
          screen: "A wave carries the pattern and shrinks it, about four times smaller, onto the wafer's coating.",
        },
        {
          id: '4.3',
          words: 'Drag to shrink the light.',
          screen:
            'A slider controls wavelength. As it moves from visible blue (436 nm) down through the ultraviolet to 13.5 nm, the wave tightens, the light shifts from blue to invisible, and the printed pattern on the disc goes from blurry blobs to crisp, dense lines. At 13.5 nm, the slider locks and the label reads: **Extreme ultraviolet.**',
          touch: { kind: 'bespoke', name: 'Shrink the light' },
        },
        {
          id: '4.4',
          words:
            "Extreme ultraviolet light doesn't occur naturally on Earth. So the machine has to make it. Here's how.",
          screen: 'Darkness, held for a beat (about 1.5 seconds, never longer). A thin stream appears.',
        },
        {
          id: '4.5',
          words:
            'Tiny drops of molten tin fly through a chamber at 250 km/h. A laser flattens each one into a pancake. A second, stronger blast vaporizes it into a plasma hotter than the surface of the Sun. That flash is the light.',
          say: 'Tiny drops of molten tin fly through a chamber at two hundred and fifty kilometres per hour. A laser flattens each one into a pancake. A second, stronger blast vaporizes it into a plasma hotter than the surface of the Sun. That flash is the light.',
          screen: 'Slow motion: droplet, flatten, flash. Then speed it up.',
        },
        {
          id: '4.6',
          words: 'It does this 50,000 times every second.',
          screen: 'The flashes blur into a single steady glow.',
        },
        {
          id: '4.7',
          words:
            "There's a catch. This light is swallowed by almost everything, even air, even glass. So the light travels through a vacuum, and instead of lenses, it bounces off mirrors.",
          screen: 'The beam travels through a dark chamber, bouncing between curved mirrors.',
        },
        {
          id: '4.8',
          words:
            'The most precise mirrors in the world. If one were blown up to the size of Germany, its biggest bump would be a tenth of a millimetre high. Aimed at the Moon, it could hit a ping-pong ball.',
          screen:
            'A mirror grows until it covers a map of Germany. A tiny marker shows the tallest bump. Cut to a beam leaving Earth and finding a ball on the Moon.',
        },
        {
          id: '4.9',
          words:
            'All of this sits inside a machine the size of a bus, with about 100,000 parts. It took 17 years and $9 billion to develop. Shipping one took four jumbo jets.',
          screen: 'Pull out to reveal the whole machine, then it folds into crates that load into four aircraft.',
        },
        {
          id: '4.10',
          words:
            'And even this machine is a team effort: German optics, a German laser, all brought together by one Dutch company, still the only one in the world that sells this kind.',
          label:
            'This is what ASML does: builds machines that print chips, and is the only maker of the extreme ultraviolet kind, with optics from ZEISS and lasers from TRUMPF.',
          screen: 'The machine separates into three glowing parts that click back together.',
        },
        {
          id: '4.11',
          words:
            "Their newest machine weighs about 150 tonnes and costs around $380 million. And here's the thing: they sell it.",
          screen: 'A price tag swings onto the machine. A "SOLD" stamp lands.',
        },
      ],
    },
    {
      title: 'The factory',
      shots: [
        {
          id: '5.1',
          words: 'So can anyone who buys one of these machines make AI chips? No.',
          screen: 'A pile of money buys the machine. It sits alone in an empty hall. Nothing happens.',
        },
        {
          id: '5.2',
          words:
            "The printing machine is like the world's most advanced printing press. But a press doesn't make the book. A chip is built up layer by layer, and printing is just one step in each layer. Only the finest layers even need the extreme ultraviolet machine.",
          screen:
            'A cross-section of a chip, like a city seen from the side: switches at the bottom, wires stacked above.',
        },
        {
          id: '5.3',
          words: 'Drag to build a chip.',
          screen:
            "A scrubber builds the cross-section. Each pass runs the same loop, named as it happens: **deposit** a thin film → **print** the pattern → **etch** away what's not needed → **clean** → **check** → repeat. Dozens of layers rise. A week counter runs from 1 to 16 (three to four months). The full loop is shown step by step for the first layer only; after that the layers grow continuously, which also keeps flashing safe.",
          touch: { kind: 'scrubber' },
        },
        {
          id: '5.4',
          words:
            'Deposit, print, etch, clean, check, repeat. Hundreds of steps over three to four months, and every one must be nearly perfect, because a single speck of dust can ruin a chip.',
          screen: 'A dust particle drifts onto the wafer. Under it, a cluster of chips turns red.',
        },
        {
          id: '5.5',
          words:
            'So chips are made in the cleanest rooms on Earth. City air holds tens of millions of dust specks in every cubic metre. The strictest cleanroom standard allows almost none of that size, and at most ten that are far tinier.',
          screen:
            'Two cubes of air side by side. Left: a dense swarm. Right: almost empty, a few dots blinking.',
        },
        {
          id: '5.6',
          words:
            "Here's how we know the machine isn't enough. A few years ago, a rival with the same machines raced ahead and reached the newest generation of chips first.",
          screen: "Two factories side by side. The rival's factory lights up first; a flag goes up.",
        },
        {
          id: '5.7',
          words:
            'But making a chip and making it work are different things. Reports said that at times only one in five of its newest chips on a wafer, or fewer, came out working. Insiders call this the yield. Customers kept choosing the other company.',
          screen:
            "Two wafers. The rival's is mostly red with a few green chips. The other is mostly green.",
        },
        {
          id: '5.8',
          words:
            "The secret isn't the machine. It's decades of know-how in getting hundreds of steps right, again and again, at enormous scale.",
          label:
            "This is what TSMC does: manufactures chips for others, and today makes nearly all of the most advanced AI chips.",
          screen:
            'The leading factory glows. Nearly every advanced AI chip lights up as flowing out of it.',
        },
      ],
    },
    {
      title: 'Not just one chip',
      shots: [
        {
          id: '6.1',
          words: 'The wafer is cut into separate chips. Insiders call each one a die, and our AI chip is two dies joined as one. Now it needs a partner.',
          screen: 'The wafer is diced. One chip lifts out.',
        },
        {
          id: '6.2',
          words:
            "Remember the army of clerks? They're useless if they sit around waiting for paperwork. An AI chip needs a flood of data, fast.",
          screen: 'The clerk army from 2.4, now idle, tapping their fingers. A trickle of paper arrives.',
        },
        {
          id: '6.3',
          words:
            'So the chip is placed right next to towers of memory: memory chips stacked on top of each other, like floors of a building. Three companies make nearly all of this kind of memory.',
          screen:
            'Memory towers rise beside the chip, floor by floor. Data pours into the clerks, who spring into action.',
        },
        {
          id: '6.4',
          words:
            'Chip and memory sit side by side on a thin slice of silicon packed with wires. This step is called packaging. During the AI boom, packaging, not the chip itself, was the hardest part to keep up with.',
          screen:
            'The assembly locks onto a thin silicon plate and then a sturdier base. A queue of unpackaged chips waits off to the side.',
        },
        {
          id: '6.5',
          words: 'Now zoom back out.',
          screen:
            'The reverse of 1.3, driven by the viewer: package → server board → rack → building → globe. At the end, the chat answer from 1.1 types itself out again.',
          touch: { kind: 'zoom' },
        },
      ],
    },
    {
      title: 'The turn',
      shots: [
        {
          id: '7.1',
          words:
            'A blueprint for an army of switches. Sand, purified beyond belief. Light from exploding tin. Hundreds of near-perfect steps. Towers of memory.',
          screen:
            'The chain of five stations from 1.7 lights up one by one, each showing its key image.',
        },
        {
          id: '7.2',
          words: 'All of that, so you could ask a question and get an answer in a second.',
          screen: 'The chain collapses back into the glowing chat bubble.',
        },
        {
          id: '7.3',
          words:
            'No single company, and no single country, can make this chip alone. That makes it a miracle of cooperation, and also why the world argues so much about who controls each step.',
          screen: 'The five stations spread across the globe, connected by threads of light.',
        },
        {
          id: '7.4',
          words:
            "And it's not finished. Printing ever-smaller details keeps getting harder. Chips use enormous amounts of power. The next breakthroughs haven't been invented yet. Someone will invent them. Maybe someone who just learned how this works.",
          screen: 'The chain extends into a sixth station that is just an outline, blinking.',
        },
        {
          id: '7.5',
          words: '',
          heading: 'Go deeper',
          screen: 'The ending card: curated sources and the last-checked date.',
          sources: [
            '📖 **Book: *Chip War* by Chris Miller** (https://www.simonandschuster.com/books/9781982172008). The story of how chips became the world\'s most important technology, and the people and countries who fought over them. Read it for the drama this topic left out.',
            '🎬 **Video: Branch Education, "How are Microchips Made?"** (https://www.youtube.com/watch?v=dX9CGRZwD-w). A beautifully animated half-hour tour through a chip factory, step by step. Watch it to see the layers in real detail.',
            '📰 **Long read: MIT Technology Review, "Inside the machine that saved Moore\'s Law"** (https://www.technologyreview.com/2021/10/27/1037118/moores-law-computer-chips/). A visit to the light machine and the 17-year bet behind it. Read it for the people who refused to give up.',
            '🕳️ **Rabbit hole: ASML\'s "How microchips are made"** (https://www.asml.com/technology/all-about-microchips/how-microchips-are-made). The machine-maker\'s own explainers. Start here if you want every step in the maker\'s own words.',
          ],
        },
      ],
    },
  ],
};
