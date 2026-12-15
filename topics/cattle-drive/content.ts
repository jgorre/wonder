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
          words: "In Chicago, it could sell for $40 or more. Twenty times as much as it sells for in Texas.",
          say: "[short pause] In Chicago, it could sell for forty dollars or more. Twenty times as much as it sells for in Texas.",
          screen: "The $2 tag swells to $40.",
        },
        {
          id: "1.6",
          words: "But first, it has to reach that railroad in Kansas. Getting the herd there on foot: that's what we call a cattle drive.",
          screen: "A dotted path draws itself from Texas to the end of the track. The herd appears at its start.",
        },
        {
          id: "1.7",
          words: "So: twelve riders, 3,000 animals, and 800 miles of open country. Let's see how a cattle drive actually worked.",
          say: "So: twelve riders, three thousand animals, and eight hundred miles of open country. Let's see how a cattle drive actually worked.",
          screen: "Rise straight up above the herd until it becomes a shape on the land.",
        },
      ],
    },
    {
      title: "The machine",
      shots: [
        {
          id: "2.1",
          words: "From above, the herd looks like a slow-moving river. It stretches out a mile or more.",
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
          say: "At the very back ride the drag riders, pushing the slow and the tired. [short pause] This is the worst job. They eat everyone's dust, all day long.",
          screen: "The tail of the herd disappears into a dust cloud; two riders inside it.",
        },
        {
          id: "2.4",
          words: "Ahead of it all, the trail boss scouts for water and grass. The cook drives the chuck wagon, a kitchen on wheels. And a wrangler minds the horse herd. Each rider has eight to ten horses, and swaps them through the day.",
          screen: "The boss far ahead on a rise. The wagon rolls ahead to the next camp. The horse herd travels off to one side, out of the dust.",
        },
        {
          id: "2.5",
          words: "Hover over a rider to see their job.",
          screen: "The overhead herd, paused. Each rider can be hovered:",
          touch: { kind: 'hover-inspect', items: [
            { md: "**Point:** leads the herd and sets its direction. The best and most trusted riders.", targets: ["point"] },
            { md: "**Swing and flank:** keep the sides of the herd from spreading or straying.", targets: ["swingflank"] },
            { md: "**Drag:** pushes the stragglers. The worst job: dust all day.", targets: ["drag"] },
            { md: "**Trail boss:** picks the route, the water and the camps. Paid about $100 a month or more.", targets: ["boss"] },
            { md: "**Cook:** three meals a day, first aid, and the wagon. Often the second-best paid.", targets: ["cook"] },
            { md: "**Wrangler:** minds the horse herd. Riders swap horses through the day.", targets: ["wrangler"] },
            { md: "**Pay (coin):** a cowboy earned about $25–40 a month.", targets: ["pay"] },
          ] },
        },
        {
          id: "2.6",
          words: "A mile of cattle, and only a dozen riders. How can so few control so many?",
          say: "A mile of cattle, and only a dozen riders. [curious] How can so few control so many?",
          screen: "Pull back: twelve tiny lit riders around a mile of cattle.",
        },
      ],
    },
    {
      title: "The leaders",
      shots: [
        {
          id: "3.1",
          words: "They don't have to control every animal. Cattle are herd animals. The same few tend to take the lead, day after day, and the rest follow wherever those leaders go.",
          screen: "2.6's picture: the riders' lights go out and the herd walks on alone. The camera comes down to its front, where five animals light up gold. They turn off the trail; the camera climbs and the herd's clock runs ahead (\"day after day\"), so the turn is seen to pass down the whole mile: every animal turns where the leaders turned.",
        },
        {
          id: "3.2",
          words: "So the riders steer the leaders, hold the edges, and let the herd walk itself.",
          screen: "Close on the lit leaders: the two point riders return, and one rides in on the lead steer's shoulder until the leaders give way. The camera climbs; the other riders are back on the herd's edges as it reaches them; the whole mile-long line bends after its leaders, like a river finding a new course.",
        },
        {
          id: "3.3",
          words: "And the herd walks slowly, on purpose: ten to fifteen miles a day, for two or three months, grazing as it goes.",
          screen: "Close over the herd: it eases to a dawdle and spreads, heads going down to graze as it walks. Days pass calmly over it: the shadows lengthen, the land goes red and dark, and morning comes back.",
        },
      ],
    },
    {
      title: "What can go wrong",
      shots: [
        {
          id: "4.1",
          words: "Two or three months is a long time. And a lot can go wrong on a cattle drive. The first danger: rivers.",
          screen: "The drive from high up, cloud shadows sliding over the land. The camera drifts ahead of the herd and finds a wide brown river lying across its way.",
        },
        {
          id: "4.2",
          words: "When a river runs deep, the herd has to swim it. In spring, the rivers run high and fast. And many cowboys are bad swimmers.",
          screen: "From above: the whole herd comes up to the bank as one broad column, bunches and stops. Riders come along the water's edge. Red-brown water going by fast, its current drawn in pale lines that swing round eddies, tearing past dead trees stuck in the shallows and carrying others down.",
        },
        {
          id: "4.3",
          words: "Riders drive the leaders into the water, and the rest follow. But if the leaders panic midstream, they swim in a circle. Cattle caught in the middle can be pushed under and drown. Riders have to break the circle, in the water.",
          screen: "The whole herd goes into the water as one unbroken line behind its leaders: in the water each animal is only a head, horns and a wake, and has lost its shadow. Midstream the leaders turn downstream and go on turning; the line winds round them into a ring, and three in its middle go under. A rider comes to the ring's upstream shoulder and turns the animals there out toward the far bank; the ring comes apart from the outside, the rest of the line swims straight across past it, and the herd lands.",
        },
        {
          id: "4.4",
          words: "Sometimes, riders drowned too.",
          screen: "The far bank, quiet. Two riders sit their horses at the water's edge. A saddled horse swims in, climbs out and stands by them, head down. Its long shadow shows the empty saddle.",
        },
        {
          id: "4.5",
          words: "But the danger every cowboy feared most was the stampede. So at night, riders circle the sleeping herd in shifts, singing softly to keep it calm.",
          screen: "Night, under a moon: the same land, blue and dim, with mist lying on it. The herd lies asleep on its bed ground, every animal with a long moon shadow. At the edge, the camp: the wagon, a fire, the hands who are off guard asleep round it. Two riders with lanterns walk their horses round the herd in opposite directions, each in a small pool of warm light.",
        },
        {
          id: "4.6",
          words: "One crack of thunder, and 3,000 terrified, half-wild animals explode into a run in the dark, all at once.",
          say: "One crack of thunder, and three thousand terrified, half-wild animals [short pause] explode into a run in the dark, all at once.",
          screen: "Cloud comes over the moon and the land darkens. Lightning: for an instant the sleeping herd is seen whole in cold light. In the dark after it every animal is up and running the same way at once, away from the camp and its fire. A second flash shows the run.",
        },
        {
          id: "4.7",
          words: "Once a stampede breaks out, you cannot stop it from behind. So riders gallop up beside the leaders and turn them. If a horse stumbles, its rider can be trampled.",
          screen: "The herd runs as a column through the dark and its own dust, its leaders gold. Two riders' lanterns come up its side to the leaders and turn them; the head of the column begins to curl. Lightning flickers, far off.",
        },
        {
          id: "4.8",
          words: "The leaders curve, and the herd follows them into a circle. Tighter and tighter, until it spins itself to a stop. Cowboys called it milling.",
          screen: "From above, the running column winds round its leaders into a coil. The coil turns more and more slowly, and stops. The dust settles and the moon comes out again. Stillness, and two lanterns.",
        },
      ],
    },
    {
      title: "The railroad",
      shots: [
        {
          id: "5.1",
          words: "Two or three months after leaving Texas, the herd reaches Abilene, Kansas.",
          screen: "The film's first picture again: the herd walking past side-on against a low sun. But on the horizon, under the sun, stand the shapes of a town: false fronts, a windmill, a water tank, an engine's smoke, telegraph poles going off east. Its name is lettered over it.",
        },
        {
          id: "5.2",
          words: "The cattle wait on the grass outside town until a buyer comes. Then they're driven into pens, loaded onto trains, and sent east. Most go to Chicago, and some travel on as far as New York.",
          screen: "From above, the grass outside town: the herd spread out grazing, the pens and a waiting train beyond, the town's false fronts lying across the ground as shadows. A rider on a grey horse comes out to the trail boss. Soft cut to the pens: cattle walk up the alley and up a chute into slatted cars; the engine's long shadow lies beside the track; the train pulls out east. Soft cut to the map: a light runs along the track to Chicago, and on to New York.",
        },
        {
          id: "5.3",
          words: "And the riders finally get paid. Many spend much of it in town before heading home to Texas.",
          screen: "The town's street at night, from above: every store front throws lamplight across the street, horses stand tied at the rails, and the riders come up the street out of the dark. Soft cut to morning outside town: a few riders and two spare horses going back the way the herd came, the first thing in the film to travel from right to left.",
        },
        {
          id: "5.4",
          words: "For about 25 years, millions of cattle walked north this way. But then states banned Texas cattle, because they carried ticks that spread a deadly fever to other herds. Railroads reached deeper into Texas. And barbed-wire fences went up across the open country. The long trails closed. But for a while, this is how a dozen riders walked thousands of cattle across hundreds of miles.",
          say: "For about twenty-five years, millions of cattle walked north this way. But then states banned Texas cattle, because they carried ticks that spread a deadly fever to other herds. Railroads reached deeper into Texas. And barbed-wire fences went up across the open country. The long trails closed. [short pause] But for a while, this is how a dozen riders walked thousands of cattle across hundreds of miles.",
          screen: "The map: herds go north along the dotted trail as a stream of lights. Kansas is barred and its southern border comes alight; the lights stop there. Track grows down into Texas. A net of barbed wire spreads over the open country. The trail's dots go out, from the north end back to its start. Soft cut: one last time, the drive from high up, the long line moving, twelve lights round it, the leaders gold.",
        },
        {
          id: "5.5",
          words: "Today, most cattle travel by truck. But watch a herd cross a field, and you'll see what those riders knew. A few lead. The rest follow.",
          say: "Today, most cattle travel by truck. But watch a herd cross a field, and you'll see what those riders knew. [short pause] A few lead. The rest follow.",
          screen: "Present day, morning, from above: a green field, a fence, a road along the top. A cattle truck goes by on the road. A small herd of hornless cattle crosses the field in a loose line along its own worn path, three in front, no riders. On the last words the three glow gold, as in Chapter 3. The camera goes with them. Hold.",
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
