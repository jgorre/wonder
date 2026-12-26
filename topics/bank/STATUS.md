# Status: bank

| Step | State |
|---|---|
| 0 Question | ✅ approved by Jordan 2026-12-19 (00-question.md) |
| 1 Research | ✅ 00-02-groundwork.md (2026-12-12), re-checked by the script fact-check 2026-12-19 |
| 1b Spine | ✅ approved by Jordan 2026-12-19 (01-spine.md) |
| 2 Script | ✅ 03-script.md, last changed 2026-12-26 (6441771) after the five checks |
| 3 Checks | ✅ all five re-run 2026-12-26 on 6f9d5ab; fixes per checks/script-decisions.md. Not re-read since the fixes |
| 4 Storyboard animatic | ✅ draft 2 built 2026-12-20: all 5 chapters, Kokoro scratch voice, one touch moment (the guess in 1.5). `npm run dev`, then #/bank/1.1 |
| 5 Story gate | 🚦 waiting on Jordan: the story gate for Chapters 3–5, and a re-watch of Chapters 1–2 |
| 6a Concept phase | ✗ the three directions were rejected by Jordan 2026-12-25 and deleted. The look follows BIBLE's "The look"; the colour scheme is green (00-question.md) |
| 7 Production | 🚧 Chapter 1 produced and approved 2026-12-25. Chapters 2 to 5 produced 2026-12-25, waiting on Jordan's watch. No storyboard scenes are left. Words and Kokoro voice match 03-script.md. `npm run dev`, then #/bank/1.1 |
| Narration | 🚧 Chapter 1: Lauren's take cut in 2026-12-26, waiting on Jordan's listen. Chapters 2 to 5 keep the Kokoro scratch voice until their takes come (`topics/bank/voice/manual/chN-lauren.wav`, not in git) |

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

Notes from step 7, Chapter 2 (2026-12-25):
- It continues Chapter 1's vocabulary and adds one thing: a promise that is never money (yours, to pay the bank back) is a deeper green thread, underneath; the bank's promise to you is the bright one, over the top. Money that is only a number is light with no body: it lights up in the glass (2.1), in your app (2.4), and travels as a point of light with its amount (2.5).
- 2.1 opens on 1.7's dark glass: each thread from the bank lands and lights a patch of it; a patch goes dark again after a while and is lit by a new loan, so the waiting loop never fills up or empties.
- 2.2: the common picture (savers' cash handed on to a borrower) is not struck through; the cash stops and the picture loses its light.
- 2.6: the interest is thin bars of light on the bank's roof, the same in 2.7. The money the loan made is ten pieces of light in a strip of glass, going out one by one as "to pay back" counts down.
- 2.7: the bank's promises go out over the top to four borrowers as the stack of new money grows; "the rules" come down on the stack; then the borrowers' promises come back underneath, and one is not kept.
- The person figure and the printing press of the storyboard are not drawn: people are phones.
- Checked: typecheck and build; the screenshot loop on every shot; motion strips of 2.1 and 2.6; `npm run check:perf -- bank 2.x` on every shot (no dropped frames, 1.8 to 2.6 ms a frame against the 6 ms budget). Not run: `npm run check`, the narrated playthrough, the walkthroughs.
- 2026-12-25, Jordan's notes on Chapter 2 (only these): 2.1 no longer shows "printed" or banknotes arriving at the sliver, only the bank making its loans (the sliver of cash still stands at the edge of the glass, as 1.7 left it). 2.3: the words under the new number are "new money", not "you can spend it", so 2.4 opens with them already there. 2.4 opens without the two promises' names; "only a promise", the banknote and "printed" are gone, and the keys with "typed" are the only thing that comes up between the two threads. 2.6: "over the years" and its circle, "your promise to the bank" and "gone" are removed, and the empty strip fades out with the last of the new money, so the shot rests on the bank with the interest on its roof. Checked: typecheck, build, the screenshot loop on the four shots.

Notes from step 7, Chapter 3 (2026-12-25):
- Interest is the same thin bars of light as in 2.6, wherever it lands: on the bank's roof (what it charges) and in your app (the little it pays you). What a borrower pays travels as large beads on the deeper thread; what the bank pays out, as small beads on the bright one.
- 3.1 follows the script's Screen line (the storyboard drew something older): the picture 2.6 came to rest on (your bank with the interest on its roof, and you), and a little light going the other way, along the bank's promise to you.
- 3.2: the two flows are measured as two bars of light above the bank; the part of "charges" that stands above "pays" is the difference. Fees (a card, a transfer between two accounts) add a small bar on top.
- 3.3: the two bars shrink away and Chapter 1's glass plane comes up as "enormous amounts"; a speck rises from every part of it for as long as the shot waits, and they gather into the figure.
- 3.4: the two-sided ledger is gone (the script no longer introduces one). The bank of 3.2 tips a little off true and one of its pillars loses its steadiness, slowly, nothing near a flash.
- Checked: typecheck and build; the screenshot loop on every shot; a motion strip of 3.3; `npm run check:perf -- bank 3.x` on every shot (no dropped frames, 2.0 to 3.3 ms a frame against the 6 ms budget). Not run: `npm run check`, the narrated playthrough, the walkthroughs.
- 2026-12-25, Jordan's note on Chapter 3 (only this): 3.1 is simpler. The borrowers and their threads, the bank next door and the thread reaching for it are gone, with their labels. What is left is your bank with the interest on its roof, you, and one piece of light at a time going along the bank's promise into your account, where it leaves a few thin bars named "interest": never more than three, against the bank's ten. Checked: typecheck, build, the screenshot loop and a motion strip of the shot.

Notes from step 7, Chapter 4 (2026-12-25):
- A crowd is a field of small phones, as in 1.4; nobody is drawn as a figure. A call, a tap and a piece of news are all the same thing: a thin ring of light widening. A bank in trouble loses its light; a fallen one tips and sinks a little.
- 4.1: light runs fast along the bank's promise to you; a home of solid light sits at the end of a deeper thread with thirty marks on it, and one point of light takes forty seconds to come back along it. A small clock of light stands for "time".
- 4.2: every phone calls at once, and they all keep calling for as long as the shot waits. The loans are four homes at the ends of slow threads.
- 4.3: the bank is fully lit until the rush: one ring of fear crosses the field much faster than anything else moves, each phone it passes begins to shake and tap, light pours out along their promises, and the bank goes dim and tips.
- 4.4: the news is rings from the bank; each phone wakes as it arrives; then taps, and the bank's light drains from the top down. "$40 BILLION" is the figure, "IN ONE DAY" beneath it.
- 4.5: the unlit bank, a plate that says "shut down", morning coming up slowly along the floor, dust. 4.6: Chapter 1's phone and its number; its promise now trails off towards a dim bank.
- Checked: typecheck and build; the screenshot loop on every shot; motion strips of 4.2 and 4.3; `npm run check:perf -- bank 4.x` on every shot (no dropped frames, 1.7 to 2.4 ms a frame; 4.4 showed one hitch in one run of three, as 2.1 did). Not run: `npm run check`, the narrated playthrough, the walkthroughs.
- 2026-12-25, Jordan's note on Chapter 4 (only this): 4.2 no longer has a pile of cash. The banknotes that paid the five nearest phones, the words "cash" and "empty" and the dashed box are gone: nobody is paid, everyone keeps calling, and what the bank owns is the loans on the other side, coming back slowly. Checked: typecheck, build, the screenshot loop and a motion strip of the shot.

Notes from step 7, Chapter 5 (2026-12-25, rebuilt the same day to the script's "Promises behind promises": five shots, no owners' cushion):
- The chapter is one picture built from front to back. In front: you, your bank, and the thread between them, "your bank's promise" (as 4.6 leaves it). Behind that: deposit insurance, a low curtain of fine threads of light right across the picture (light.ts, `curtain`), whose top edge is the limit; its own promise is a second thread, from the curtain to you. Behind everything: the central bank, a hall of broad pillars wider than the picture. The first version's safety net (light.ts, `net`) is gone.
- 5.1: the question from 4.6 is answered (the thread is whole, the bank steady); on "Behind it, there are more promises" the curtain, the second thread and the hall come up faintly behind.
- 5.2: your bank goes dark and tips, its promise goes out, and the second thread pays you. The curtain's edge becomes a dashed line, "the limit". Then the accounts as bars of light: "most people", all under the edge.
- 5.3: five banks in a row under the lit hall, a thread from it standing ready to each. The middle one's customers call, it dims, the central bank's thread thickens ("lends") and it pays them.
- 5.4: banks pass slowly with their accounts beside them, year marks under the floor; now and then one goes dark and tips, and the accounts beside it stay lit inside the curtain. It goes on for as long as the shot waits.
- 5.5: the paycheck lands on the phone as in 1.1; the bank's promise, then the whole stack behind it; then a slow pull back to the web of promises, where threads are made, carry their light and go again for as long as the shot waits.
- 5.5's words are the film's longest: five lines of subtitles at the usual size, which ran into the controls. For this film a caption that long is set a size smaller and a little wider (look.css), so it is four.
- The words' and the chrome's green (look.css) used to be loaded by the storyboard's parts.ts; with no storyboard scene left, light.ts loads it.
- 2026-12-26, the script's changes to 5.2 and 5.4 (only these): words and Kokoro voice synced (5.2-1 and 5.4-2 made again; the Silicon Valley Bank clip is gone). 5.2: Silicon Valley Bank's accounts, their two labels and the light drifting away are removed; the limit reads "in America: 250,000 dollars"; "most people" now stand in the middle of the picture, and their accounts go up and down a little, never reaching the limit, for as long as the shot waits. 5.4: "insured money" is gone; on "below that limit" the curtain's edge becomes the dashed line of 5.2, named "the limit". Checked: `npm run check:script bank`, typecheck, build, the screenshot loop on both shots.
- Checked: `npm run check:script bank`; typecheck and build; the screenshot loop on every shot; motion strips of 5.1, 5.2 and 5.5; `npm run check:perf -- bank 5.x` shot by shot (1.7 to 2.2 ms a frame against the 6 ms budget, no dropped frames); the page opened once at #/bank/5.1. Not run: `npm run check`, the narrated playthrough, the walkthroughs.

2026-12-26, Jordan's note on the paycheck (only this): in 1.1 and 5.5 the paycheck is a comet, not a pill with the word on it (light.ts, `comet`). It comes in over the top left with a bright head, a fine streak, a breath of dust and sparks that are left hanging and go out, and is taken into the number; the ring, the count and everything after it are as they were. The word "paycheck" is no longer drawn (the narrator says it as the comet lands), so it is off the lists in checks/onscreen-facts.md. In 5.5 the comet takes the same second and a half as in 1.1, so it comes in about two seconds into the shot. Checked: typecheck, build, the screenshot loop and motion strips of both shots.

2026-12-26, narration, Chapter 1 (only this): Lauren (ElevenLabs website; model and settings not recorded) replaces Kokoro, 15 clips cut from `manual/ch1-lauren.wav`. 1.5's one word ("Guess.") is not in the take, so 1.5 plays silently with its words (`missing` in src/voice.ts). The shots retime themselves to the new clips. The cutter (scripts/voice-take.ts) now hears a take again in pieces when a sentence is not found, and reads "3%" as "3 percent". Checked: every clip heard as its sentence during the cut; typecheck and build; the page opened once at #/bank/1.1. Not run: `npm run check`, the narrated playthrough, the walkthroughs.

2026-12-26, Chapters 2 to 5 synced to the script changes in 6441771 (only these: 2.1, 2.6, 2.7, 3.2, 4.1, 4.2, 5.2, 5.3, 5.4): content.ts, 14 Kokoro clips (4.2 and 5.2 now have three sentences each), and the pictures' timing.
- 4.2: a strip of dark glass over the bank with one piece of light in it, "ready to pay out" (light, not cash: Jordan's note of 2026-12-25 stands); the loans come up on "The rest is tied up in those loans".
- 5.2: the bank fails, the insurance pays and the limit comes up on their new words; "in America: 250,000 dollars" waits for its own sentence.
- 5.4: no limit is shown. The curtain has no top edge here (light.ts, `curtain`, `open`), the dashed line and "the limit" are gone, and "insured money" is named under the accounts of each bank that has gone dark.
- 2.1, 2.7, 5.3: timing only. 2.6, 3.2, 4.1: the pictures already matched. 2.7's and 3.2's captions are a size smaller (look.css), because their last line touched the controls.
- 5.3's new last words, "against the loans it's still waiting on", are not drawn.
- Checked: `npm run check:script bank`, typecheck, build, stills of all nine shots, the page opened once. Not run: `npm run check`, the narrated playthrough, the walkthroughs.

2026-12-26, 4.2 synced to its new line after the light check (only this): content.ts and two Kokoro clips (4.2-2, 4.2-3). The picture is unchanged; the loans now come up on "Most of what it has is loans, which it can't cash in today". Checked: `npm run check:script bank`, typecheck, build, stills of 4.2 in the real player before and at the end of the last sentence. Not run: `npm run check`, the narrated playthrough, the walkthroughs.

2026-12-26, 5.3 synced to its shorter line (only this; Jordan cut "against the loans it's still waiting on"): content.ts and one Kokoro clip (5.3-2). The picture is unchanged; "lends" is retimed so it still comes up on the word "lend". Checked: `npm run check:script bank`, typecheck, build, 5.3 played once in the real player. Not run: `npm run check`, the narrated playthrough, the walkthroughs.
