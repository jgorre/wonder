# Status: bank

| Step | State |
|---|---|
| 0 Question | ✅ approved by Jordan 2026-12-19 (00-question.md) |
| 1 Research | ✅ 00-02-groundwork.md (2026-12-12), re-checked by the script fact-check 2026-12-19 |
| 1b Spine | ✅ approved by Jordan 2026-12-19 (01-spine.md) |
| 2 Script | ✅ draft 2 (03-script.md), 2026-12-20: Chapters 1–2 rewritten after Jordan's story-gate notes, and 4.2 |
| 3 Checks | ✅ all five run on draft 1, 2026-12-19; fixes per checks/script-decisions.md. Not re-run on draft 2 |
| 4 Storyboard animatic | ✅ draft 2 built 2026-12-20: all 5 chapters, Kokoro scratch voice, one touch moment (the guess in 1.5). `npm run dev`, then #/bank/1.1 |
| 5 Story gate | 🚦 waiting on Jordan: the story gate for Chapters 3–5, and a re-watch of Chapters 1–2 |
| 6a Concept phase | ✗ the three directions were rejected by Jordan 2026-12-25 and deleted. The look follows BIBLE's "The look"; the colour scheme is green (00-question.md) |
| 7 Production | 🚧 Chapter 1 produced 2026-12-25 (the fourth version; the three before it were taken out the same day), waiting on Jordan's watch. Chapters 2–5 are the storyboard animatic, numbered to the script. Words and Kokoro voice match 03-script.md. `npm run dev`, then #/bank/1.1 |

Notes from step 4:
- The example amounts (2,000 in the app, a 10,000 loan) are made up; listed in checks/onscreen-facts.md.
- Chapter 2 draws money one way only: the bank's promise turns solid white when it becomes money; your promise stays a dashed grey paper at the bank.
- 3.4 still shows the two-sided ledger ("what it owns / what it owes"), which draft 2 no longer introduces in Chapter 1. Look at it with Chapter 3's opening (checks/script-decisions.md, Draft 2).

2026-12-24, Jordan: the script is close enough; production starts now. The five checks are not re-run on this draft (Jordan's call).

Notes from step 7, Chapter 1 (2026-12-25):
- The vocabulary (topics/bank/light.ts): things you can hold are solid light (a lit face, a bright top edge, a glow, a reflection on the floor). A promise is a thread of light with beads travelling along it: it has no body. Motes carry one shape into the next (1.2).
- 1.4 to 1.7: all the money in a country is a plane of dark glass, 100 columns across, so each column is 1%. Money that is only a number is a tile of light in the glass. Cash stands up out of it as blocks: 3 columns of 100, to scale. In the guess (1.5) the money stands up as cash as far as the viewer's guess, then all but the sliver sinks back.
- The person figure of the storyboard is not drawn: "you" is the phone.
- Checked: typecheck and build; the screenshot loop on every shot; motion read frame by frame on the 1.2 dissolve and the 1.4 assembly; `npm run check:perf -- bank 1.x` on every shot (no dropped frames, 1.9 to 3.6 ms a frame against the 6 ms budget). Not run: `npm run check`, the narrated playthrough, the walkthroughs.
- 2026-12-25, the glare taken out of Chapter 1 (mildly; the look is kept). The cause was the bloom, which was added on top of bodies that were already bright and turned them white: it is now screened, so its glow in the dark air is the same but it no longer piles up on a lit body. With it: lit bodies top out at a pale mint and not white (C.lit), numbers are pale with a smaller glow (C.number, and the guess's answer in look.css), a large question mark is mint, a large stand of cash in the guess is dimmer than the sliver, and the threads in 1.4 are faint where they all leave the bank's roof. Measured on 52 stills: the worst frame's near-white area went from about 12,000 pixels to about 1,300 (of 1,040,000 above the subtitles). Checked: typecheck, build, the screenshot loop, 1.4 played live. Subtitles and the rest of the kit unchanged.
