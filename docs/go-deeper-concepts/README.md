# Go deeper: three layouts (bank)

Stills only, made 2026-12-26 for Jordan to pick from. Nothing here is the page: nothing is wired to the player, nothing moves, and the links go nowhere.

**Jordan picked C on 2026-12-27, and it is built** (topics/bank/scenes/deeper.ts). The stills keep that round's draft words and the rungs' old names; the page's words were rewritten plain (topics/bank/go-deeper-page.md).

All three use the same picks (topics/bank/go-deeper.md), the same backdrop (the film's last shot, the web of promises, taken from the real film), the film's own green, and the same type: the serif for titles, the sans-serif for everything else. They differ in how the five rungs share the frame.

**The words on the stills are a draft.** Every fact is from go-deeper.md, shortened to fit (docs/go-deeper-concepts/copy.ts). The final wording is for the build step.

## A. One page

![One page](a-one-page.jpg)

Everything at once, as a page. The four picks stand in a row along one thread; under them, on a brighter thread, "Make it your path" takes the lower half with the fields of study and the three jobs. The web is far back, dim and out of focus.

- **For:** nothing is hidden and nothing needs pressing. A viewer sees all five rungs in one look and can compare them.
- **Against:** it is the densest of the three and the least like the film, and its text is small (15 px on a 1600-wide frame). The backdrop does almost nothing. The path is bigger than the picks, but it reads as the second row of a table more than as the heart of the page.
- **Phone:** the columns stack into one long column, and the page scrolls.

## B. One rung a shot

![Rung 1](b-rung-1.jpg)
![Rung 2](b-rung-2.jpg)
![Rung 3](b-rung-3.jpg)
![Rung 4](b-rung-4.jpg)
![Rung 5](b-rung-5.jpg)

Go deeper as five silent shots after the film. Each rung has the frame to itself: the pick large, its one line in the serif, time and price, and one button. The ladder on the left shows all five rungs and where you are, and each rung can be clicked. The film's arrow moves to the next rung; with each one the camera is a little further into the web. The last rung is the path, and only there does "More questions" come up.

- **For:** it is the film's own grammar, the type is large enough to read from across a room, and the backdrop stays alive and beautiful. Each pick gets real attention.
- **Against:** it takes four presses to reach the path, which is meant to be the heart. A viewer who leaves after the first rung never sees the rest, though the ladder names them. The arrow comes back after BIBLE says the film is over ("Why not the big arrow"), so that note would need changing.
- **Phone:** works as it is, one rung a screen.

## C. The path through the web

![The path](c-path.jpg)

The picture carries the page. One thread is lit in the dim web: it leaves you (the film's phone), runs through four lights, one per pick, and opens into three threads that end at the three jobs. Left to right is how much of yourself you give it: five minutes, an evening, a try, a group of people, a working life. The fields of study sit where the path is named.

- **For:** it is one frame, with everything visible, and it is made of the film's own things: a thread is a promise, and this one is yours. The path is where the thread leads, so the heart of the page is also the end of the picture. Nothing needs pressing.
- **Against:** it has the least room for words. The jobs lose their one-line description and keep only the day and the honest note, and its text is as small as A's (15 px on a 1600-wide frame; in B the reading text is 17 and up). A topic with long titles, or four jobs, would be tight. A topic with no path rung still works: the thread simply ends at the fourth light.
- **Phone:** the picture has to turn: the thread runs down the screen with the picks beside it and the jobs at the bottom. That is a second layout to design.

## What I'd pick

C, with B's last shot kept in mind as the fallback if C's words prove too small on Jordan's own screen. C is the only one where the page is a picture rather than text laid over one, and it answers "where do I go from here?" with a line that starts at you.

## What none of the stills show

- **Motion.** The backdrop is frozen here; in the page it keeps playing. In C the lit thread would carry slow beads of light, as the film's threads do.
- **The hover and focus states** of the links.
- **The Citéco game played through** (go-deeper.md's caveat): still to do before the page goes live.

## Making the stills again

```
npx tsx docs/go-deeper-concepts/backdrop.ts   # the film's last shot, frozen, without words or controls
npx tsx docs/go-deeper-concepts/render.ts     # all seven stills; or: render.ts a | b | c
```

To look at one in a browser: `npm run dev`, then `/docs/go-deeper-concepts/index.html?layout=a` (or `layout=b&rung=1` to `5`, or `layout=c`).
