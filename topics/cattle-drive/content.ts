import type { TopicContent } from '../../src/engine/types';

/**
 * cattle-drive: content. Pure data, mirrored from topics/cattle-drive/03-script.md.
 *
 * Do not edit words here. Change the script first, then mirror it.
 * `npm run check:script cattle-drive` fails if this file and the script disagree.
 */
export const content: TopicContent = {
  slug: 'cattle-drive',
  title: 'The cattle drive',
  question: "By the end, you'll understand how a cattle drive worked.",
  lastChecked: "Last checked: December 2026.",
  chapters: [
    {
      title: "The gap",
      shots: [
        {
          id: "1.1",
          words: "Texas, 1867. A dozen riders are about to walk 3,000 half-wild cattle north. 800 miles. Why would anyone do that?",
          say: "Texas, eighteen sixty-seven. A dozen riders are about to walk three thousand half-wild cattle north. [short pause] Eight hundred miles. [curious] Why would anyone do that?",
          screen: "A wide plain in low golden light. A dense mass of longhorns, horns catching the sun. A few small riders at its edges. Dust hangs in the air.",
        },
        {
          id: "1.2",
          words: "The Civil War has just ended. Texas has millions of cattle. And up north, the cities are hungry for beef.",
          screen: "A simple map. Texas fills with tiny cattle shapes; far to the north, city lights glow.",
        },
        {
          id: "1.3",
          words: "The railroad that could carry cattle to those cities stops hundreds of miles away, in Kansas. One steer is worth only about $2 in Texas. How much do you think one is worth up north?",
          say: "The railroad that could carry cattle to those cities stops hundreds of miles away, in Kansas. One steer is worth only about two dollars in Texas. [curious] How much do you think one is worth up north?",
          screen: "A thin line of track ends in Kansas and runs on east to Chicago. One steer stands in Texas with a small \"$2\" tag.",
        },
        {
          id: "1.4",
          words: "Guess.",
          screen: "A slider from $1 to $100. The viewer drags and locks in. Reveal: **$40 or more.** A marker shows where their guess landed. Moves on by itself after the reveal.",
          touch: { kind: 'guess-reveal', min: 1, max: 100, answer: 40, answerText: '$40 or more' },
        },
        {
          id: "1.5",
          words: "In Chicago, it could sell for $40 or more. Twenty times as much.",
          say: "[short pause] In Chicago, it could sell for forty dollars or more. Twenty times as much.",
          screen: "The $2 tag swells to $40.",
        },
        {
          id: "1.6",
          words: "But first, it has to reach that railroad in Kansas. Getting the herd there, on foot, is the cattle drive.",
          screen: "A dotted path draws itself from Texas to the end of the track. The herd appears at its start.",
        },
        {
          id: "1.7",
          words: "Twelve riders, 3,000 animals, and 800 miles with no fences. What now?",
          say: "Twelve riders, three thousand animals, and eight hundred miles with no fences. [curious] What now?",
          screen: "Rise straight up above the herd until it becomes a shape on the land.",
        },
      ],
    },
    {
      title: "The machine",
      shots: [
        {
          id: "2.1",
          words: "From above, a herd on the move looks like a slow river. It stretches out a mile or more.",
          screen: "Overhead: the herd strung out in a long, loose line, flowing across the plain. A faint scale bar: one mile.",
        },
        {
          id: "2.2",
          words: "The best riders lead at the front: the point riders. Behind them, riders in pairs, one on each side, keep cattle from wandering off. They're the swing and flank riders.",
          screen: "Small glowing riders appear in their places, named as they light: point, swing, flank.",
        },
        {
          id: "2.3",
          words: "At the very back ride the drag riders, pushing the slow and the tired. This is the worst job. They eat everyone's dust, all day long.",
          screen: "The tail of the herd disappears into a dust cloud; two riders inside it.",
        },
        {
          id: "2.4",
          words: "Ahead of it all, the trail boss scouts for water and grass. The cook drives the chuck wagon, a kitchen on wheels. And a wrangler minds the horse herd. Each rider has eight to ten horses, and swaps them through the day.",
          screen: "The boss far ahead on a rise. The wagon rolls ahead to the next camp. The horse herd travels off to one side, out of the dust.",
        },
        {
          id: "2.5",
          words: "And most of these riders are young. Many are still teenagers.",
          screen: "Close on two riders side by side: slight, young, hats too big.",
        },
        {
          id: "2.6",
          words: "Hover over a rider to see their job.",
          screen: "The overhead herd, paused. Each rider can be hovered:",
          touch: { kind: 'hover-inspect', items: [
            { md: "**Point:** leads the herd and sets its direction. The best and most trusted riders.", targets: ["point"] },
            { md: "**Swing and flank:** keep the sides of the herd from spreading or straying.", targets: ["swingflank"] },
            { md: "**Drag:** pushes the stragglers. The worst job: dust all day.", targets: ["drag"] },
            { md: "**Trail boss:** picks the route, the water and the camps. Paid about $100 a month or more.", targets: ["boss"] },
            { md: "**Cook:** three meals a day, first aid, and the wagon. Often the second-best paid.", targets: ["cook"] },
            { md: "**Wrangler:** minds the horse herd. Riders swap horses through the day.", targets: ["wrangler"] },
            { md: "**Pay (coin):** a cowboy earned about $25–40 a month, paid all at once at the end of the drive.", targets: ["pay"] },
            { md: "**Who rode (a group of riders):** most were White. Many were Black, many of them born into slavery; others were Mexican, Mexican American or Native. Historians still argue about how many of each.", targets: ["riders"] },
            { md: "**Where it came from (a coiled rope on the wagon):** many of the skills came from the vaqueros, Mexico's horsemen, who worked cattle long before cowboys did. So did the words: lasso, rodeo, chaps, bronco.", targets: ["rope"] },
          ] },
        },
        {
          id: "2.7",
          words: "A mile of cattle, and only a dozen riders. How can so few control so many?",
          screen: "Pull back: twelve tiny lit riders around a mile of cattle.",
        },
      ],
    },
    {
      title: "The leaders",
      shots: [
        {
          id: "3.1",
          words: "They don't have to control every animal. Cattle are herd animals: they stay together, and they follow. A few animals end up at the front, and the rest follow wherever those leaders go.",
          screen: "The same overhead herd, no riders. A handful of animals at the front light up. They turn; the line behind them turns too.",
        },
        {
          id: "3.2",
          words: "So the riders steer the leaders, hold the edges, and let the herd walk itself.",
          screen: "The riders return. The point riders nudge the lit leaders to one side; the whole mile-long line bends after them, like a river finding a new course.",
        },
        {
          id: "3.3",
          words: "And the herd walks slowly, on purpose: ten to fifteen miles a day, for two or three months, grazing as it goes.",
          screen: "Cattle drift forward, heads down, eating as they walk. Days flicker past over the moving herd.",
        },
        {
          id: "3.4",
          words: "Walked like this, a steer could arrive 80 to 100 pounds heavier than when it left. And the heavier the steer, the more it sells for.",
          say: "Walked like this, a steer could arrive eighty to a hundred pounds heavier than when it left. And the heavier the steer, the more it sells for.",
          screen: "One steer, side view, at the start and at the end of the trail. The second is visibly fuller.",
        },
      ],
    },
    {
      title: "What can go wrong",
      shots: [
        {
          id: "4.1",
          words: "Two or three months is a long time. And a lot can go wrong on a cattle drive. The first danger: rivers.",
          screen: "Clouds gather on the horizon. Ahead, a wide brown river.",
        },
        {
          id: "4.2",
          words: "There are no bridges. When a river runs deep, the herd has to swim it. In spring, the rivers run high and fast. And most cowboys can't swim.",
          screen: "The herd bunches at the bank. Brown water, fast.",
        },
        {
          id: "4.3",
          words: "Riders drive the leaders into the water, and the rest follow. But if the leaders panic midstream, they swim in a circle. Cattle caught in the middle can be pushed under and drown. Riders have to break the circle, in the water.",
          screen: "The leaders swim; the line follows. Then the leaders turn back on themselves and the swimming herd knots into a ring. A rider plunges in and breaks it; the line straightens toward the far bank.",
        },
        {
          id: "4.4",
          words: "Some riders drowned too. Nobody kept count.",
          screen: "The far bank, quiet. One riderless horse climbs out.",
        },
        {
          id: "4.5",
          words: "But the danger every cowboy feared most was the stampede. So at night, riders circle the sleeping herd in shifts, singing softly to keep it calm.",
          screen: "Darkness. The herd lies still. Two riders circle it in opposite directions; a soft, wordless song.",
        },
        {
          id: "4.6",
          words: "One crack of thunder, and 3,000 terrified, half-wild animals explode into a run. In the dark. All at once.",
          say: "One crack of thunder, and three thousand terrified, half-wild animals explode into a run. [short pause] In the dark. All at once.",
          screen: "A lightning flash freezes the herd for an instant. Then everything runs.",
        },
        {
          id: "4.7",
          words: "Once a stampede breaks out, you cannot stop it from behind. So riders gallop up beside the leaders, in the dark, and turn them. If a horse stumbles, its rider can be trampled.",
          screen: "Two riders sprint along the side of the running herd toward its front.",
        },
        {
          id: "4.8",
          words: "The leaders curve, and the herd follows them into a circle. Tighter and tighter, until it spins itself to a stop. This time, the circle saves the herd. Cowboys called it milling.",
          screen: "Overhead, the running line bends after the leaders and winds into a circle. It slows, tightens, and stops. Dust settles. Silence.",
        },
      ],
    },
    {
      title: "The railroad",
      shots: [
        {
          id: "5.1",
          words: "Two or three months after leaving Texas, the herd reaches Abilene, Kansas.",
          screen: "The dotted path completes. The herd crests a rise; below, a small town, pens, and the end of the track.",
        },
        {
          id: "5.2",
          words: "The cattle wait on the grass outside town until a buyer comes. Then they're driven into pens, loaded onto trains, and sent east, many to Chicago.",
          screen: "Cattle file through pens and up a chute into a line of rail cars. The train pulls away east.",
        },
        {
          id: "5.3",
          words: "That $2 steer from Texas? In Chicago, it's worth twenty times as much.",
          say: "That two-dollar steer from Texas? [short pause] In Chicago, it's worth twenty times as much.",
          screen: "The $2 tag from Chapter 1 returns on one steer in a rail car. As the train pulls away east, the tag swells to $40.",
        },
        {
          id: "5.4",
          words: "The riders get all their pay at once, and many spend it in town. Then they head home to Texas.",
          screen: "Riders walk into the lit town. Later, a few ride south at dawn.",
        },
        {
          id: "5.5",
          words: "For about 25 years, millions of cattle walked north this way. Then states banned Texas cattle over a fever spread by ticks, barbed wire fenced the land, and railroads reached deep into Texas. The long trails closed. But for a while, this is how a dozen riders, many still teenagers, walked 3,000 cattle across 800 miles. Steer the leaders. Hold the edges. Let the herd walk.",
          say: "For about twenty-five years, millions of cattle walked north this way. Then states banned Texas cattle over a fever spread by ticks, barbed wire fenced the land, and railroads reached deep into Texas. The long trails closed. But for a while, this is how a dozen riders, many still teenagers, walked three thousand cattle across eight hundred miles. [short pause] Steer the leaders. Hold the edges. Let the herd walk.",
          screen: "The trail lines on the map fade one by one as fences and track spread. Then, one last time, the overhead herd from Chapter 2: the long line moving, the leaders lit. Hold.",
        },
        {
          id: "5.6",
          heading: "Go deeper",
          words: "",
          screen: "",
          sources: [
            "📖 **Book: Andy Adams, *The Log of a Cowboy* (1903)** (https://gutenberg.org/cache/epub/12797/pg12797-images.html). A novel by a former trail hand, based on his own 1882 drive. Free to read. Read it to ride along.",
            "🎬 **Video: 60 Minutes, \"Green River Drift\"** (https://www.cbsnews.com/news/green-river-drift-cattle-drive-60-minutes-2021-10-17/). Wyoming ranchers still walk their herds up to summer grazing in the mountains every year. This is that drive, in about 13 minutes.",
            "📰 **Long read: Handbook of Texas, \"Cattle Trailing\"** (https://www.tshaonline.org/handbook/entries/cattle-trailing). The whole history in one place.",
            "🕳️ **Rabbit hole: USDA, \"Cattle Fever Ticks\"** (https://www.nal.usda.gov/collections/stories/cattle-fever-ticks). The fever ticks that helped close the trails, and the riders who still patrol the Texas border against them.",
          ],
        },
      ],
    },
  ],
};
