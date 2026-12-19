import type { TopicContent } from '../../src/engine/types';

/**
 * volcanoes: content. Pure data, mirrored from topics/volcanoes/03-script.md.
 *
 * Do not edit words here. Change the script first, then mirror it.
 * `npm run check:script volcanoes` fails if this file and the script disagree.
 */
export const content: TopicContent = {
  slug: 'volcanoes',
  title: 'Why do volcanoes erupt?',
  question: "By the end, you'll understand what melts rock that is normally solid, why it rises, and what throws it out of the ground.",
  lastChecked: "Last checked: December 2026.",
  // (a shot's label is short text in the picture, drawn by its scene)
  labels: 'picture',
  chapters: [
    {
      title: "The mountain that fell",
      shots: [
        {
          id: "1.1",
          words: "Washington State, 1980. A snowy mountain called St. Helens has been quiet for 123 years. Then, in March, it starts to shake.",
          say: "Washington State, nineteen eighty. A snowy mountain called St. Helens has been quiet for a hundred and twenty-three years. [short pause] Then, in March, it starts to shake.",
          label: "MOUNT ST. HELENS · 1980",
          screen: "One clean mountain silhouette against a deep night-blue sky, a cap of snow catching faint light. A slow tremor ring pulses out beneath it.",
        },
        {
          id: "1.2",
          words: "All spring, its north side swells, as if something is pushing it from inside. Some days it grows by about a metre and a half. Something is pushing: melted rock, called magma.",
          say: "All spring, its north side swells, as if something is pushing it from inside. Some days it grows by about a metre and a half. [short pause] Something is pushing: melted rock, called magma.",
          screen: "The north flank bulges outward, slowly. A faint warm glow rises inside the mountain's outline, pressing against the bulge.",
        },
        {
          id: "1.3",
          words: "On a Sunday morning in May, an earthquake shakes the swollen side loose. The whole north side of the mountain slides away. It's the largest landslide in recorded history.",
          screen: "One shudder. The bulging flank breaks free as a single shape and slides away down the slope, slow and enormous.",
        },
        {
          id: "1.4",
          words: "Seconds later, the mountain explodes.",
          screen: "The glow inside bursts out sideways through the gap: a wide fan of light and dark ash. Kept below flash thresholds.",
        },
        {
          id: "1.5",
          words: "Notice the order. First the mountain fell, and then it blew up. Why would losing one side make a mountain explode?",
          say: "Notice the order. First the mountain fell, [short pause] and then it blew up. [curious] Why would losing one side make a mountain explode?",
          screen: "The two moments replay small and side by side, numbered 1 and 2: the slide, then the blast.",
        },
      ],
    },
    {
      title: "Solid rock",
      shots: [
        {
          id: "2.1",
          words: "To find out, we have to follow the magma down. You might picture a glowing ocean of lava under our feet. There isn't one.",
          screen: "The camera sinks below the mountain. For a moment a red liquid layer appears, then cools and hardens into rock.",
        },
        {
          id: "2.2",
          words: "Below us lie nearly 3,000 kilometres of rock, and almost all of it is solid. Down there, it's so hot that up here it would start to melt. But the weight of all the rock above squeezes it so hard that it stays solid. That squeeze is called pressure.",
          say: "Below us lie nearly three thousand kilometres of rock, and almost all of it is solid. Down there, it's so hot that up here it would start to melt. But the weight of all the rock above squeezes it so hard that it stays solid. [short pause] That squeeze is called pressure.",
          label: "PRESSURE",
          screen: "A tall column of rock, dim and solid. Bands of weight press down from above; the rock glows hot but holds its shape.",
        },
        {
          id: "2.3",
          words: "So how does it ever melt? Under volcanoes like St. Helens, the rock doesn't get hotter. It gets wet.",
          screen: "One drop of water, lit blue, hangs in the dark.",
        },
        {
          id: "2.4",
          words: "Off the coast, the sea floor slowly slides down under the land, carrying water locked inside it. Deep down, that water seeps out into the hot rock. And just as salt helps ice melt, water helps rock melt.",
          screen: "A simple cross-section: the sea floor as one dark band sliding down under the land. Blue points travel inside it, then drift up into the rock above, where small warm patches appear.",
        },
        {
          id: "2.5",
          words: "Melted rock is lighter than the solid rock around it, so it rises, like a drop of oil in water. A few kilometres under the mountain, it gathers. But rising isn't exploding. So what throws it out?",
          say: "Melted rock is lighter than the solid rock around it, so it rises, like a drop of oil in water. A few kilometres under the mountain, it gathers. But rising isn't exploding. [curious] So what throws it out?",
          screen: "The warm patches join and rise as glowing blobs, then pool into one chamber of light under the mountain's outline.",
        },
      ],
    },
    {
      title: "The bottle",
      shots: [
        {
          id: "3.1",
          words: "Think of a closed bottle of fizzy drink. It's full of gas, but you can't see any. The cap keeps it under pressure, so the gas stays dissolved.",
          screen: "A single glass bottle in soft light, still and clear, its cap catching a highlight.",
        },
        {
          id: "3.2",
          words: "Open it, and the pressure drops. Out comes the gas, as bubbles.",
          screen: "The cap lifts. Bubbles stream up through the drink.",
        },
        {
          id: "3.3",
          words: "Magma has gas dissolved in it too, mostly water: the same water that helped melt the rock. Deep down, the pressure keeps it in.",
          screen: "The bottle's outline turns into the magma chamber: the same glowing drink, still and clear, deep under the mountain.",
        },
        {
          id: "3.4",
          words: "Now bring the magma up yourself, and watch.",
          label: "DRAG TO RISE",
          screen: "The viewer drags the magma upward through the rock. As it rises, bubbles appear and grow. It stops short of the surface.",
          touch: { kind: 'scrubber' },
        },
        {
          id: "3.5",
          words: "As magma rises, there's less rock pressing down on it. Bubbles appear. They make the magma lighter, so it rises faster, and the faster it rises, the faster they grow.",
          screen: "A slow loop: the magma climbs, bubbles swell, the climb quickens.",
        },
        {
          id: "3.6",
          words: "How much gas is in there? Imagine one bucket of this magma, brought all the way up at once. How many buckets would it fill?",
          screen: "One bucket, glowing, alone on the dark canvas.",
        },
        {
          id: "3.7",
          words: "Guess.",
          label: "1 · 1,000",
          screen: "A plain linear slider of buckets, from 1 to 1,000. The viewer drags and locks in.",
          touch: { kind: 'guess-reveal', min: 1, max: 1000, answer: 670, answerText: '≈ 670' },
        },
        {
          id: "3.8",
          words: "About 670 buckets, almost all of it steam. That's what throws magma out of a volcano.",
          say: "About six hundred and seventy buckets, [short pause] almost all of it steam. That's what throws magma out of a volcano.",
          label: "≈ 670",
          screen: "Buckets fill outward from the first, row by row, until 670 stand in a wide field of soft light.",
        },
        {
          id: "3.9",
          words: "But Hawaii's magma has gas in it too, and it mostly just pours out. So why did St. Helens explode?",
          say: "But Hawaii's magma has gas in it too, and it mostly just pours out. [curious] So why did St. Helens explode?",
          label: "HAWAII",
          screen: "A low, wide mountain silhouette with a calm river of light running down its side.",
        },
      ],
    },
    {
      title: "The cap comes off",
      shots: [
        {
          id: "4.1",
          words: "It's about how thick the magma is. Hawaii's is runny, so the bubbles slip out, and it flows. St. Helens' magma was thick and sticky, with far more gas, and the bubbles were trapped.",
          say: "It's about how thick the magma is. Hawaii's is runny, so the bubbles slip out, and it flows. St. Helens' magma was thick and sticky, with far more gas, [short pause] and the bubbles were trapped.",
          screen: "Two pools side by side. Left: bubbles rise and pop freely. Right: bubbles crowd, swell and can't get out.",
        },
        {
          id: "4.2",
          words: "By May, that sticky magma was packed inside the mountain. The only thing holding it in was the mountain itself, like the cap on a bottle. Then the side slid away. The cap came off.",
          say: "By May, that sticky magma was packed inside the mountain. The only thing holding it in was the mountain itself, like the cap on a bottle. Then the side slid away. [short pause] The cap came off.",
          screen: "The mountain in cross-section, the glowing magma packed inside its bulge. The flank slides away, as in 1.3, and the magma is suddenly open to the air.",
        },
        {
          id: "4.3",
          words: "The bubbles swelled so fast that they tore the magma apart. That's what volcanic ash is: not smoke, but tiny shards of rock and glass.",
          screen: "Close in: one bubble-filled patch of magma bursts into countless fine, sharp fragments.",
        },
        {
          id: "4.4",
          words: "The blast tore out sideways. Then ash rose 24 kilometres into the sky, and kept coming for nine hours.",
          say: "The blast tore out sideways. Then ash rose twenty-four kilometres into the sky, and kept coming for nine hours.",
          label: "24 km",
          screen: "Far away now: the broken mountain, a sideways fan, then a tall column climbing far above it into the dark.",
        },
        {
          id: "4.5",
          words: "57 people died.",
          say: "Fifty-seven people died.",
          screen: "Stillness. The flattened forest as a field of fallen lines, lit faintly. No number on screen.",
        },
        {
          id: "4.6",
          words: "So, why do volcanoes erupt? Melted rock is lighter than solid rock, so it rises. It carries gas. And when the pressure lets go, the gas drives it out.",
          screen: "The whole journey in one slow line of light: wet rock melting, rising, bubbles forming, the cap coming off.",
        },
        {
          id: "4.7",
          words: "About twenty volcanoes are probably erupting somewhere on Earth right now. Nobody can stop them. But most give signs first: they shake, and they swell, just as St. Helens did.",
          screen: "The night-side Earth, turning slowly, with about twenty small warm lights on it.",
        },
        {
          id: "4.8",
          words: "In 1991, scientists read those signs at Pinatubo, in the Philippines. More than 60,000 people got out before it erupted. Someone has to be watching.",
          say: "In nineteen ninety-one, scientists read those signs at Pinatubo, in the Philippines. More than sixty thousand people got out before it erupted. [short pause] Someone has to be watching.",
          label: "PINATUBO · 1991",
          screen: "One of the lights grows into a quiet mountain outline. A single small lit point waits at its foot, watching.",
        },
        {
          id: "4.9",
          words: '',
          heading: "Go deeper",
          screen: 'The ending card: curated sources and the last-checked date.',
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
