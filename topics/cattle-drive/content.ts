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
          words: "Texas, 1867. A dozen riders, many of them teenagers, are about to walk 3,000 half-wild cattle north. 800 miles. Why would anyone do that?",
          say: "Texas, eighteen sixty-seven. A dozen riders, many of them teenagers, are about to walk three thousand half-wild cattle north. [short pause] Eight hundred miles. [curious] Why would anyone do that?",
          screen: "A wide plain in low golden light. A dense mass of longhorns, horns catching the sun. A few small riders at its edges. Dust hangs in the air.",
        },
        {
          id: "1.2",
          words: "The Civil War has just ended. Texas has millions of cattle, and almost no money. Up north, the cities are hungry for beef.",
          screen: "A simple map. Texas fills with tiny cattle shapes; far to the north, city lights glow.",
        },
        {
          id: "1.3",
          words: "The railroad that could carry cattle to those cities stops hundreds of miles away, in Kansas. Here's the question. One steer, a beef animal, is worth about $2 in Texas. What's it worth up north?",
          say: "The railroad that could carry cattle to those cities stops hundreds of miles away, in Kansas. Here's the question. One steer, a beef animal, is worth about two dollars in Texas. [curious] What's it worth up north?",
          screen: "A thin line of track ends in Kansas. One steer stands in Texas with a small \"$2\" tag.",
        },
        {
          id: "1.4",
          words: "Guess.",
          screen: "A slider from $1 to $100. The viewer drags and locks in. Reveal: **$40 or more.** A marker shows where their guess landed. Moves on by itself after the reveal.",
          touch: { kind: 'guess-reveal', min: 1, max: 100, answer: 40, answerText: '$40 or more' },
        },
        {
          id: "1.5",
          words: "$40 or more. Twenty times the price, if you can get them there. And walking them is the cheapest way.",
          say: "[short pause] Forty dollars or more. Twenty times the price, if you can get them there. And walking them is the cheapest way.",
          screen: "The $2 tag swells to $40. A dotted path draws itself from Texas to the end of the track.",
        },
        {
          id: "1.6",
          words: "Twelve riders, 3,000 animals, and no fences for 800 miles. Where does each rider even go?",
          say: "Twelve riders, three thousand animals, and no fences for eight hundred miles. [curious] Where does each rider even go?",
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
          words: "At the very back ride the drag riders, pushing the slow and the tired. They eat everyone's dust, all day long.",
          screen: "The tail of the herd disappears into a dust cloud; two riders inside it.",
        },
        {
          id: "2.4",
          words: "Ahead of it all, the trail boss scouts for water and grass. The cook drives the chuck wagon, a kitchen on wheels. And a wrangler minds the horse herd: eight to ten for every rider, so each can switch to a fresh horse during the day.",
          screen: "The boss far ahead on a rise. The wagon rolls beside the herd. A second, smaller herd of horses follows.",
        },
        {
          id: "2.5",
          words: "Hover over a rider to see their job.",
          screen: "The overhead herd, paused. Each rider can be hovered:",
          touch: { kind: 'hover-inspect', items: [
            { md: "**Point:** leads the herd and sets its direction. The best and most trusted riders.", targets: ['point'] },
            { md: "**Swing and flank:** keep the sides of the herd from spreading or straying.", targets: ['swingflank'] },
            { md: "**Drag:** pushes the stragglers. The worst job: dust all day.", targets: ['drag'] },
            { md: "**Trail boss:** picks the route, the water and the camps. Paid about $100 a month or more.", targets: ['boss'] },
            { md: "**Cook:** three meals a day, first aid, and the wagon. Often the second-best paid.", targets: ['cook'] },
            { md: "**Wrangler:** minds the horse herd. Riders swap horses through the day.", targets: ['wrangler'] },
            { md: "**Cowboy pay:** about $25–40 a month.", targets: ['pay'] },
          ] },
        },
        {
          id: "2.6",
          words: "But twelve riders cannot herd 3,000 animals one by one. So what actually moves the herd?",
          say: "But twelve riders cannot herd three thousand animals one by one. [curious] So what actually moves the herd?",
          screen: "Pull back: twelve tiny lit riders around a mile of cattle. One rider chases a single stray; two more slip out behind him.",
        },
      ],
    },
    {
      title: "The leaders",
      shots: [
        {
          id: "3.1",
          words: "The cattle do. Early on, the herd sorts itself out. A few animals push to the front and take the lead. The rest find their places in line behind them.",
          screen: "The same overhead herd. A handful of animals at the front light up. Behind them, the line settles into order.",
        },
        {
          id: "3.2",
          words: "So the riders don't drive every animal. They steer the leaders, hold the edges, and let the herd walk itself. One famous lead steer, Old Blue, was said to be worth a dozen extra cowboys.",
          screen: "The point riders nudge the lit leaders to one side; the whole mile-long line bends after them, like a river finding a new course.",
        },
        {
          id: "3.3",
          words: "And the herd walks slowly, on purpose: ten to fifteen miles a day, grazing as it goes.",
          screen: "Cattle drift forward, heads down, eating as they walk. A sun arcs across the sky.",
        },
        {
          id: "3.4",
          words: "A thin steer sells for less than a fat one. So a well-walked steer could arrive 80 to 100 pounds heavier than when it left.",
          screen: "One steer, side view, at the start and at the end of the trail. The second is visibly fuller.",
        },
        {
          id: "3.5",
          words: "Day after day, for two or three months. That works when the trail is calm. It isn't always.",
          screen: "Days flicker past over the moving herd. Then clouds gather on the horizon.",
        },
      ],
    },
    {
      title: "When it goes wrong",
      shots: [
        {
          id: "4.1",
          words: "First, rivers. Most cowboys couldn't swim, and some drowned. But the same trick works: get the leaders into the water, and the rest follow them across.",
          screen: "A wide brown river. The leaders wade in and swim; the line follows them, bending with the current, and climbs out on the far bank.",
        },
        {
          id: "4.2",
          words: "Then, night. The herd beds down on open ground. Riders circle it slowly in shifts, singing, to keep the cattle calm.",
          screen: "Darkness. The herd lies still. Two riders circle it in opposite directions; a soft, wordless song.",
        },
        {
          id: "4.3",
          words: "Because what every cowboy dreads is a stampede. A crack of thunder, a flash of lightning, and 3,000 frightened animals run, in the dark.",
          screen: "A lightning flash freezes the herd for an instant. Then everything runs.",
        },
        {
          id: "4.4",
          words: "You cannot stop a stampede from behind. So riders race up beside the leaders, at full gallop, and turn them. If a horse stumbled, its rider could be trampled.",
          screen: "Two riders sprint along the side of the running herd toward its front.",
        },
        {
          id: "4.5",
          words: "Now you turn the leaders.",
          screen: "Overhead, the herd runs in a long line. The viewer drags the leaders into a curve. The line bends after them and winds into a circle. If the viewer does nothing, the riders turn the leaders on their own after a few seconds.",
          touch: { kind: 'bespoke', name: 'Turn the stampede' },
        },
        {
          id: "4.6",
          words: "The herd runs in a circle, tighter and tighter, until it spins itself to a stop. Cowboys called it milling.",
          screen: "The circle slows, tightens, and stops. Dust settles. Silence.",
        },
      ],
    },
    {
      title: "Who rode",
      shots: [
        {
          id: "5.1",
          words: "So who were these riders? In the movies, they all look the same. They didn't.",
          screen: "A row of identical silhouettes. One by one, they turn into different people.",
        },
        {
          id: "5.2",
          words: "Most were young, many still teenagers. Most were White. Estimates say between one in twenty-five and one in four were Black, many born into slavery. Others were Mexican or Mexican American, or Native.",
          screen: "The row of riders, each distinct. No faces in close-up; the light carries them.",
        },
        {
          id: "5.3",
          words: "Many of the skills came from Mexican cowboys, the vaqueros. So did the words: lasso, rodeo, chaps, bronco.",
          say: "Many of the skills came from Mexican cowboys, the vaqueros. So did the words: lasso, rodeo, shaps, bronco.",
          screen: "The four words drift up from a coiled rope, each in Spanish first, then English.",
        },
        {
          id: "5.4",
          words: "And the trails crossed the land of Native nations, who charged a toll to cross.",
          screen: "The trail line crosses a region on the map, Native nations' land. A small toll marker appears at its edge.",
        },
      ],
    },
    {
      title: "The end, and today",
      shots: [
        {
          id: "6.1",
          words: "It didn't last. Within about 25 years, railroads spread across Texas. Barbed wire fenced the open range. And states shut out Texas cattle, whose ticks spread a fever that killed northern cattle.",
          screen: "Track lines grow south into Texas. Fences criss-cross the map. The trail lines fade one by one.",
        },
        {
          id: "6.2",
          words: "Today, trucks do most of the moving. But every summer in Wyoming, riders still walk about 6,500 cattle into the mountains. Some 60 miles.",
          say: "Today, trucks do most of the moving. But every summer in Wyoming, riders still walk about six and a half thousand cattle into the mountains. Some sixty miles.",
          screen: "Mountains, green summer grass. A herd strings out along a valley, riders at its edges.",
        },
        {
          id: "6.3",
          words: "The way a dozen teenagers did it in the 1800s. Steer the leaders. Hold the edges. Let the herd walk.",
          say: "The way a dozen teenagers did it in the eighteen hundreds. [short pause] Steer the leaders. Hold the edges. Let the herd walk.",
          screen: "Overhead again, the same view as Chapter 2: the long line moving, the leaders lit. Hold.",
        },
        {
          id: "6.4",
          heading: "Go deeper",
          words: "",
          screen: "",
          sources: [
            "📖 **Book: Andy Adams, *The Log of a Cowboy* (1903)** (https://gutenberg.org/cache/epub/12797/pg12797-images.html). A novel by a former trail hand, based on his own 1882 drive. Free to read. Read it to ride along.",
            "🎬 **Video: 60 Minutes, \"Green River Drift\"** (https://www.cbsnews.com/news/green-river-drift-cattle-drive-60-minutes-2021-10-17/). The Wyoming drive that still happens, in about 13 minutes.",
            "📰 **Long read: Handbook of Texas, \"Cattle Trailing\"** (https://www.tshaonline.org/handbook/entries/cattle-trailing). The whole history in one place.",
            "🕳️ **Rabbit hole: USDA, \"Cattle Fever Ticks\"** (https://www.nal.usda.gov/collections/stories/cattle-fever-ticks). The tick that redrew the trail map, and the riders who still patrol the border against it.",
          ],
        },
      ],
    },
  ],
};
