# Style spike, round two: can Diorama and Lumen leave the chip factory?

**Purpose.** Riso is out. The house style is between **A · Lumen** and **C · Diorama**, and it has to carry every future topic, not just chips. This round tests their range on two subjects that flatter neither, and tests whether Diorama can do awe.

| Test | What it asks | What happens |
| --- | --- | --- |
| **Drive** | Can the style show a place and a mood? | A cattle drive at dusk: riders and a herd cross open country while the sun goes down. |
| **Bank** | Can the style explain an everyday system? | Inside a bank: money comes in as deposits and goes out as loans, which turn into a house, a shop and a farm. |
| **4.5, C+** | Can Diorama do awe? | Diorama's tin-plasma shot again, but the room goes dark and the plasma is drawn as real light, the way Lumen draws it. |

Both styles paint each test from one shared beat sheet (`src/spike/shots.ts`): same timing, same herd, same coins. Only the look differs. The three round-one shots (1.3, 4.5, 5.3) are still on the page for reference. Round one, including Riso, is kept in [`round-1/`](round-1/README.md).

## How to look

**Best: run it.** `npm run dev`, then open `http://localhost:5173/#/spike`.

- The page opens on **Range**: both tests in both styles, all four playing together.
- `←` `→` change tab. `1` `2` show one style full size; `3` shows C+ (on the 4.5 tab). `0` or `Esc` goes back to side by side. `space` plays or pauses. `r` restarts.

**Without running anything:**

- Comparison sheets (columns are the styles; rows are moments): [`compare-drive.jpg`](compare-drive.jpg), [`compare-bank.jpg`](compare-bank.jpg), [`compare-4.5.jpg`](compare-4.5.jpg) (three columns: Lumen, Diorama, Diorama + light)
- One still per style per shot: [`stills/`](stills/)
- Recordings are not kept in the repository. `npm run spike:export -- --video` makes them locally in `docs/style-spike/video/`.

![The comparison page](comparison-page.jpg)

---

## Test 1: a cattle drive at dusk

| A · Lumen | C · Diorama |
| --- | --- |
| ![Lumen, cattle drive](stills/lumen-drive.jpg) | ![Diorama, cattle drive](stills/diorama-drive.jpg) |

**Lumen wins this clearly.** It is the best frame in either round.

- **Lumen.** A low camera, the sun on the horizon, and everything else follows: the herd and riders are dark shapes cut out against lit dust, with a thin edge of sunlight on their backs. It has weather, distance and mood. A dusk is light, and light is what Lumen is made of.
  - Its limit shows in the last third. Once the sun is gone, the subject goes with it: the herd sinks into the dark and only the lantern and the nearest rider still read. Lumen can only show a thing by lighting it or by putting light behind it.
  - Every animal is a side-on silhouette. That works for a herd. It would not work for anything you need to see the front or the inside of.
- **Diorama.** A charming toy landscape: bluffs, a creek, long shadows that stretch as the sun drops, a lantern on the chuck wagon after dark. The dusk itself works better than I expected: the whole model shifts from gold to violet and the shadows do the telling.
  - **It cannot show a sky.** The fixed high angle looks down at the ground, so there is no horizon. The sun is a disc in the corner, sinking behind the far edge of the board. For a scene whose subject is the sky, that is a real loss.
  - **Animals are its weak spot.** A steer built from boxes reads as a steer only because of its horns and the context. Sixty of them read as a crowd of blocks. People are fine (a peg and a hat is enough), but anything organic and unfamiliar would need rounder modelling than this kit has.
  - It reads as a map of a cattle drive more than as being at one.

## Test 2: inside a bank

| A · Lumen | C · Diorama |
| --- | --- |
| ![Lumen, bank](stills/lumen-bank.jpg) | ![Diorama, bank](stills/diorama-bank.jpg) |

**Diorama wins this clearly**, and this is the test that matters more: most of any topic is explanation.

- **Diorama.** The roof lifts off and the whole system is on the table at once: savers queue on the left, coins hop to the counter and slide to the vault, stacks grow, then coins leave through the other door and a house, a shop and a farm go up where they land. You can count the coins. You can see the stack shrink when loans start. Nothing needs a label except the two words in the brief.
  - This is what the style is for: objects, where they are, and what moves between them. A cutaway is natural here and would be for a cell, an engine, a port, a kitchen.
  - It is still the most work. The bank is about 45 small models.
- **Lumen.** A night-time cross-section: the vault glows with however many coins it holds, coins are points of light arcing in and out, and the borrowers' buildings are dark outlines until the money arrives and their windows come on. That last idea is good, and it is pure Lumen: money as light.
  - **But the explanation is thin.** The moving parts are small dots; the people, counters and half-built buildings are dark shapes on a dark ground and you have to look for them. Half the frame is empty night. To make ordinary things readable I had to give each one a reason to glow (lamps, lit edges on new walls), and that is the pattern for the whole style: every unlit object is a problem to solve.
  - It also had to turn the subject into a metaphor to work at all. "Money is light" is fine once. A style that needs a light metaphor for every topic will run out.

## Test 3: can Diorama do awe?

| C · Diorama (as in round one) | C+ · Diorama + light |
| --- | --- |
| ![Diorama 4.5](stills/diorama-4.5.jpg) | ![Diorama + light 4.5](stills/diorama-light-4.5.jpg) |

**Yes, if it is allowed to turn the lights off.**

- Same models, same angle, same lobed sun. The only changes: just before the second blast the room dims to deep indigo, and from then on the plasma gives off light. It throws a pool on the floor, the grooves in the floor catch it, the rings rolling out are light, the laser is a hot line, and the machine housings are lit on the side that faces it.
- Against the bright periwinkle room, the round-one plasma was a nice shape. Against the dark, the same shape is the only bright thing in the frame, and "hotter than the surface of the Sun" lands. Look at the third and fourth rows of [`compare-4.5.jpg`](compare-4.5.jpg).
- It is still warmer and more toy-like than Lumen's version, which remains the more physical of the two. I think that is right for this product: it is awe in our own voice.
- **What it costs.**
  - Flash risk goes up. Light on a dark room is far more contrast than paint on a bright one, and my first version failed the flash check during the fast pulse train (five flashes a second in places). The fix: once the blasts come quickly, the body of light holds steady and only its heart and the laser beat. It now passes with margin. Any lights-down moment needs the same care.
  - It needs a rule, or it will spread. I would allow it once or twice per topic, for the moments the script calls spectacle, and always with a visible dimming first so the dark has a cause.

---

## How each style handled range

| | A · Lumen | C · Diorama |
| --- | --- | --- |
| A place, a mood (Drive) | **Strong.** The best frame of the spike. | Fair. Pleasant, but no sky, and animals are blocks. |
| An everyday system (Bank) | Fair. Pretty; the mechanism is small and dim. | **Strong.** The clearest explanation in the spike. |
| Scale (1.3, round one) | Good ending, weak opening (dark building). | **Strong.** One continuous model, nothing swapped. |
| Spectacle (4.5) | **Strong.** | Soft as built. **Good with borrowed light (C+).** |
| Explanation (5.3, round one) | Good. | Good. |
| Ordinary, unlit things | Weak. Each needs a reason to glow. | Strong. That is all it draws. |
| Living things | Silhouettes only. | People fine; animals blocky. |
| Sky, weather, horizon | Strong. | Not available at this camera angle. |
| Words on screen | Sit on the picture; need care every shot. | Sit on a card; always readable. |
| Looks like ours | Least. It is how technology videos already look. | More, though isometric is common in software marketing. |
| Paint cost | Cheap. | Cheap. |
| Work per shot | Less. | More: every object is a small model. |

The pattern is consistent across both rounds. **Lumen is a style for things that shine, and Diorama is a style for things that are.** Each failed, mildly, exactly where the other won.

## Recommendation: C · Diorama, with borrowed light for spectacle

I would build the pilot and the product in **Diorama, with the C+ rule**: matte models in a bright room by default, and the lights go down for the one or two moments per topic that the script marks as spectacle.

1. **Explanation is most of every topic, and Diorama explains.** The bank is the proof. Its weakest frames are still clear; Lumen's weakest frames are dark pictures you peer into.
2. **Its gap could be closed; Lumen's could not.** Diorama's gap was awe, and borrowing light closes most of it (test 3). Lumen's gap is ordinary unlit things, and I found no way to borrow that: adding matte, lit objects to Lumen stops it being Lumen.
3. **It has more range across subjects.** Money, kitchens, cells, ships, cities and machines are all objects in space. Topics about light and energy are the minority, and C+ covers their big moments.
4. **It is more ours**, and words on a card stay readable without per-shot work.

**What you give up, stated plainly:**

- **Atmosphere.** Nothing in Diorama will look like Lumen's cattle drive. Skies, horizons, weather and distance are out of reach at the fixed angle. If you want the product to feel cinematic first and clear second, choose Lumen.
- **Speed of production.** Diorama is the slower style to draw. Forty-seven shots of small models is a lot of models. A shared library of parts will help from the second topic on, not the first.
- **Organic subjects are unproven.** Animals were its weakest result here. A biology or nature topic would need rounder forms than the kit has now.

**Two things I would test early if you pick Diorama** (neither is built):

- **A second sanctioned camera.** A straight-on, eye-level view of the same models (a stage set, not a tabletop) for the few shots that need a horizon, a cross-section or a graph. One fixed angle was the main risk in round one and the cattle drive confirms it.
- **Rounder living things**: one animal and one crowd, modelled properly.

**If you pick Lumen instead**, it needs a firm rule for unlit objects before anything else, and I would expect the explanation-heavy chapters (2, 3 and 5 of the pilot) to be the hard part.

I am fairly confident in this, more than I was in round one's recommendation. The two tests pointed the same way as the first three shots, and the awe question had a clear answer. It is still a judgement by eye and it is yours to make.

---

## Notes that apply to both

- **Text on screen.** The range tests are not from a script. Their caption is your brief, word for word, marked "Range test"; the only labels are `deposits` and `loans`. There are no numbers or claims.
  - "Deposits in, loans out" is the textbook simplification of what banks do. It is fine as a style test, but **it is not what a real bank topic should show.** The bank topic's own groundwork (`topics/bank/00-02-groundwork.md`, drafted separately the same day) records the Bank of England's view that this story is mostly wrong: a loan creates a new deposit. The real topic's picture would be a different one.
- **People** are kept abstract, per the bible: pegs with a head (Diorama), silhouettes (Lumen).
- **Flash safety.** All eleven shots pass `npm run check:flash -- --spike` (at most three flashes a second in any one place). The one failure this round was the first version of C+ (above), now fixed.
- **Paint cost** per frame at 1600×900 on this laptop, in milliseconds (typical / worst). The budget at 60 frames a second is about 16 ms. Both styles are cheap everywhere; the Diorama cattle drive is the heaviest thing here (about 500 small boxes and their shadows) and is still well inside the budget.

| | 1.3 | 4.5 | 5.3 | Drive | Bank |
| --- | --- | --- | --- | --- | --- |
| A · Lumen | 1.7 / 6.5 | 0.2 / 0.4 | 0.2 / 1.3 | 0.6 / 1.7 | 0.2 / 2.4 |
| C · Diorama | 0.4 / 0.8 | 0.1 / 0.3 | 0.4 / 0.8 | 2.5 / 3.1 | 0.2 / 0.9 |
| C+ · Diorama + light | n/a | 0.1 / 0.3 | n/a | n/a | n/a |

These measure the drawing commands, not the whole frame, so read them as "cheap", not as exact figures.

- **What I toned down or left rough**, so you are judging the real thing:
  - Diorama's herd is 62 animals, Lumen's 54, out of the 96 in the beat sheet; more than that became clutter in both.
  - Lumen's horses and steers are simple profiles. Close up they would need more drawing.
  - Lumen's bank fills only the top 60% of the frame. A closer framing would help it, but not change the finding.
  - C+ is one shot. The dimming rule has not been tried on a second kind of spectacle.

## Files

- `src/spike/shots.ts`: the shared beat sheets (timing, words, the herd, the coins).
- `src/spike/lumen/`, `src/spike/diorama/`: one folder per style, with a `kit.ts` (the style's drawing vocabulary) and one painter per shot. `drive.ts` and `bank.ts` are this round's. `diorama/tin.ts` holds both the plain and the light version of 4.5.
- `src/spike/index.ts`, `spike.css`: the comparison page.
- `npm run spike:shots -- <lumen|diorama|diorama-light|all> <shot> [seconds...]`: freeze frames for the screenshot loop. Shots are `1.3`, `4.5`, `5.3`, `drive`, `bank`.
- `npm run spike:export`: regenerate the stills and sheets in this folder (`-- --video` for recordings, which stay out of git).
- Riso's code was deleted. It is in git history (commit `859aa1f`) and its write-up and stills are in [`round-1/`](round-1/README.md).
