import type { TopicContent } from '../../src/engine/types';

/**
 * volcanoes: content. Pure data, mirrored from topics/volcanoes/03-script.md.
 *
 * Do not edit words here. Change the script first, then mirror it.
 * `npm run check:script volcanoes` fails if this file and the script disagree.
 */
export const content: TopicContent = {
  slug: 'volcanoes',
  title: 'Why volcanoes erupt',
  question: "By the end, you'll understand why volcanoes erupt.",
  lastChecked: "Last checked: December 2026.",
  chapters: [
    {
      title: "The mountain that fell",
      shots: [
        {
          id: "1.1",
          words: "Washington State, 1980. A snowy mountain called St. Helens has been quiet for 123 years. Now, something inside it is moving.",
          say: "Washington State, nineteen eighty. A snowy mountain called Saint Helens has been quiet for a hundred and twenty-three years. [short pause] Now, something inside it is moving.",
          screen: "A snow-covered, near-perfect cone above dark forest in cold early light. Stillness. On the last sentence a thin breath of steam rises from the summit.",
        },
        {
          id: "1.2",
          words: "All spring, the ground shakes, and the mountain's north side swells by about five feet a day. Melted rock, called magma, is pushing up inside.",
          screen: "Closer. The snow trembles; the north (right) side slowly bulges outward. Then the near half of the mountain is cut away: inside, a body of glowing magma has pushed up under the swollen side.",
        },
        {
          id: "1.3",
          words: "On a clear Sunday morning in May, an earthquake shakes the swollen side loose. The mountain's whole north side slides away. It's the largest landslide in recorded history.",
          screen: "The whole mountain again, the swelling in the light. A jolt. The north side breaks away and goes down in huge blocks, one behind another, dust rising off them.",
        },
        {
          id: "1.4",
          words: "Seconds later, the mountain explodes.",
          screen: "Out of the fresh scar, ash bursts sideways and up and rolls over the picture until it is all there is.",
        },
        {
          id: "1.5",
          words: "Look at the order. It didn't blow up and then fall. It fell, and then it blew up. Why would losing a piece make a mountain explode?",
          say: "Look at the order. It didn't blow up and then fall. It fell, [short pause] and then it blew up. [curious] Why would losing a piece make a mountain explode?",
          screen: "The moment run again, quietly, small and clear, as three pictures side by side: the whole mountain; the side gone; the explosion.",
        },
      ],
    },
    {
      title: "Solid rock",
      shots: [
        {
          id: "2.1",
          words: "To find out, follow the magma down to where it came from. You might picture a glowing sea of it. There isn't one.",
          screen: "Down through the cut-open ground under the mountain, layer after layer, into the dark. A red glow swells below, the schoolbook picture; as the camera reaches it, it goes out, and what is there is dark green rock.",
        },
        {
          id: "2.2",
          words: "Below us lie 1,800 miles of rock, and almost all of it is solid. It's so hot that it would start to melt up here. But down there, the squeeze of all the rock above keeps it solid. That squeeze is called pressure.",
          say: "Below us lie eighteen hundred miles of rock, and almost all of it is solid. It's so hot that it would start to melt up here. But down there, the squeeze of all the rock above keeps it solid. That squeeze is called pressure.",
          screen: "Close on deep rock: green crystals, faceted, already locked tight together, faintly lit by their own heat. The weight of the rock above presses down on them, and holds.",
        },
        {
          id: "2.3",
          words: "So how does it ever melt? Under volcanoes like St. Helens, it doesn't get hotter. It gets wet.",
          say: "[curious] So how does it ever melt? Under volcanoes like Saint Helens, it doesn't get hotter. [short pause] It gets wet.",
          screen: "The same crystals. On the last sentence a thin blue thread finds its way in along the seams between them.",
        },
        {
          id: "2.4",
          words: "Off the coast, the sea floor slides down under the land, carrying water locked inside it. Tens of miles down, that water gets out. And just as salt helps ice melt, water helps hot rock melt.",
          screen: "A slice through the coast: sea, shore, mountain. The sea floor slides slowly down under the land, blue light locked in it. Deep down, well inland of the mountain, the blue rises out of it into the green rock above, and there the first drops of orange appear.",
        },
        {
          id: "2.5",
          words: "Melted rock is lighter than the solid rock around it, so it rises. A few miles under the mountain, it collects. But rising isn't exploding. So what throws it out?",
          say: "Melted rock is lighter than the solid rock around it, so it rises. A few miles under the mountain, it collects. But rising isn't exploding. [curious] So what throws it out?",
          screen: "The drops gather, join into threads and climb at a slant, back toward the mountain. Under it they pool among crystals: a glowing slush, not a lake.",
        },
      ],
    },
    {
      title: "The bottle",
      shots: [
        {
          id: "3.1",
          words: "Think of a closed bottle of soda. It's full of gas, but you can't see any. The cap keeps it under pressure, so the gas stays dissolved.",
          screen: "A glass bottle, closed, in the dark, lit from behind. The drink is perfectly clear and still.",
        },
        {
          id: "3.2",
          words: "Take off the cap, and the pressure drops. Out comes the gas, as bubbles.",
          screen: "The cap lifts off. In the same instant bubbles appear everywhere in the drink, race upward, and foam climbs out of the neck.",
        },
        {
          id: "3.3",
          words: "Magma has gas dissolved in it too. The gas is mostly water, the same water that helped melt the rock. Deep down, the pressure keeps it in.",
          screen: "The bottle's shape becomes the pipe under the mountain; the drink becomes magma, clear and glowing and without a bubble.",
        },
        {
          id: "3.4",
          words: "Now lift the magma toward the surface, and watch.",
          screen: "The pipe under the mountain, with the magma near the bottom. The viewer drags it up: nothing, nothing, then pinpricks, then bubbles crowding each other. It stops short of the surface.",
          touch: { kind: 'scrubber' },
        },
        {
          id: "3.5",
          words: "As magma rises, there's less rock above it. The pressure drops, and bubbles of steam form. They make the magma lighter, so it rises faster, and the bubbles grow.",
          screen: "Following one parcel of magma up the pipe. The rock above it thins; pinpoint bubbles appear, swell, and crowd.",
        },
        {
          id: "3.6",
          words: "Now imagine one bucket of gassy magma came up all at once. How many buckets would it fill?",
          say: "Now imagine one bucket of gassy magma came up all at once. [curious] How many buckets would it fill?",
          screen: "One small bucket, brim-full of glowing magma, alone on a wide dark floor.",
        },
        {
          id: "3.7",
          words: "Guess.",
          screen: "A plain slider from 1 to 1,000. The viewer drags and locks in. Reveal: **About 670.** The floor fills with buckets, wave after wave. A marker shows where their guess landed. Moves on by itself after the reveal.",
          touch: { kind: 'guess-reveal', min: 1, max: 1000, answer: 670, answerText: 'About 670.' },
        },
        {
          id: "3.8",
          words: "About 670 buckets. Nearly all of it is steam. That's what throws magma out of a volcano.",
          say: "About six hundred and seventy buckets. Nearly all of it is steam. That's what throws magma out of a volcano.",
          screen: "The field of buckets, steaming, the first one still glowing among them.",
        },
        {
          id: "3.9",
          words: "But Hawaii's magma has gas in it too, and mostly just pours out. So why did St. Helens explode?",
          say: "But Hawaii's magma has gas in it too, and mostly just pours out. [curious] So why did Saint Helens explode?",
          screen: "Dusk: a bright river of lava runs quietly down a low black slope to the sea.",
        },
      ],
    },
    {
      title: "The cap comes off",
      shots: [
        {
          id: "4.1",
          words: "Hawaii's magma is runny. The bubbles slip out, and it flows. At St. Helens it's sticky, with far more gas in it, and the bubbles are stuck.",
          say: "Hawaii's magma is runny. The bubbles slip out, and it flows. At Saint Helens it's sticky, with far more gas in it, and the bubbles are stuck.",
          screen: "Two pools side by side. In the left one a few bubbles rise and burst. In the right one, crowds of them hang where they are.",
        },
        {
          id: "4.2",
          words: "By that May, sticky magma was packed inside the mountain. The mountain itself held it in, like the cap on a bottle. Then the side fell away. The cap came off.",
          say: "By that May, sticky magma was packed inside the mountain. The mountain itself held it in, like the cap on a bottle. Then the side fell away. [short pause] The cap came off.",
          screen: "The cut-open mountain from Chapter 1: the magma under the swollen side, its bubbles held small. Then the side goes, and above the magma there is suddenly nothing.",
        },
        {
          id: "4.3",
          words: "The bubbles swelled so fast that they tore the magma to pieces. That's what volcanic ash is: not smoke, but tiny pieces of rock and glass.",
          screen: "Into the magma: bubbles swell until the walls between them snap. The pieces fly apart and cool from orange to grey: curved splinters of glass.",
        },
        {
          id: "4.4",
          words: "The blast shot out sideways. Then ash rose 15 miles into the sky, and kept coming for nine hours.",
          say: "The blast shot out sideways. Then ash rose fifteen miles into the sky, and kept coming for nine hours.",
          screen: "The broken mountain, from far off, its north side gone. The blast rolls out low across the forest; then the column climbs, and climbs, and spreads. The light behind it goes from morning to late afternoon.",
        },
        {
          id: "4.5",
          words: "57 people died.",
          say: "Fifty-seven people died.",
          screen: "Afterwards. Grey, silent. A forest lying flat, every trunk pointing the same way. A little ash still falling.",
        },
        {
          id: "4.6",
          words: "So why do volcanoes erupt? Melted rock is lighter than solid rock, so it rises. It has gas in it. And as the pressure drops, the gas drives it out.",
          say: "[pause] So why do volcanoes erupt? Melted rock is lighter than solid rock, so it rises. It has gas in it. And as the pressure drops, the gas drives it out.",
          screen: "The whole film in one picture: the slice from the deep green rock to the mountain, a thread of orange rising through it, fizzing near the top, and out.",
        },
        {
          id: "4.7",
          words: "Around twenty volcanoes are probably erupting right now. Nobody can stop them. But most give signs first: the ground shakes and swells, just as it did at St. Helens.",
          say: "Around twenty volcanoes are probably erupting right now. Nobody can stop them. But most give signs first: the ground shakes and swells, just as it did at Saint Helens.",
          screen: "The Earth from space, at night. About twenty small orange lights glow where volcanoes are, most of them around the Pacific.",
        },
        {
          id: "4.8",
          words: "In 1991, scientists saw those signs at Pinatubo, a volcano in the Philippines. More than 60,000 people got out before it blew. Someone has to be watching.",
          say: "In nineteen ninety-one, scientists saw those signs at Pinatubo, a volcano in the Philippines. More than sixty thousand people got out before it blew. [short pause] Someone has to be watching.",
          screen: "One light on the globe brightens. Then a mountain at dusk and, small in front of it, one person beside an instrument, looking up.",
        },
        {
          id: "4.9",
          heading: "Go deeper",
          words: '',
          screen: '',
          sources: [
            "📖 **Book: Steve Olson, *Eruption: The Untold Story of Mount St. Helens* (2016)** (https://wwnorton.com/books/9780393353587). You know why the mountain exploded. This is who was there that morning, and why.",
            "🎬 **Video: USGS, \"Mount St. Helens: May 18, 1980\"** (https://www.youtube.com/watch?v=Ec30uU0G56U). The scientists who were watching the mountain tell the story of that day, in under eight minutes.",
            "📰 **Long read: USGS, \"Eruptions of Mount St. Helens\"** (https://pubs.usgs.gov/gip/msh/). The whole story in one free book, with photographs of the landslide taken seconds apart.",
            "🕳️ **Rabbit hole: Smithsonian, \"Current Eruptions\"** (https://volcano.si.edu/gvp_currenteruptions.cfm). Every eruption that hasn't ended yet, and when each one began. Some have been going for decades.",
          ],
        },
      ],
    },
  ],
};
