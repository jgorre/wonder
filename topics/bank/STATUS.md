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
| 7 Production | 🚧 Chapter 1 produced and approved 2026-12-25. Chapters 2 to 5 produced 2026-12-25 and brought in line with "words on screen are rare" the same day (notes at the end), waiting on Jordan's watch. No storyboard scenes are left. Words and Kokoro voice match 03-script.md. `npm run dev`, then #/bank/1.1 |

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
- 2.6: the interest is thin bars of light on the bank's roof, the same in 2.7. Five payments come along your promise; each one's light comes apart as it arrives (the money is gone) and the number at the bank steps down from 10,000 to 0.
- 2.7: the bank's promises go out over the top to four borrowers as the stack of new money grows; a weight (the rules) comes down on the stack; the stack and the weight then leave the picture, the borrowers' promises come back underneath, and one is not kept.
- The person figure and the printing press of the storyboard are not drawn: people are phones, and "nobody printed it" is left to the narrator (Jordan, 2026-12-25).
- Checked: typecheck and build; the screenshot loop on every shot; motion strips of 2.1 and 2.6; `npm run check:perf -- bank 2.x` on every shot (no dropped frames, 1.8 to 2.6 ms a frame against the 6 ms budget). Not run: `npm run check`, the narrated playthrough, the walkthroughs.

Notes from step 7, Chapter 3 (2026-12-25):
- Interest is the same thin bars of light as in 2.6, wherever it lands: on the bank's roof (what it charges) and in your app (the little it pays you). What a borrower pays travels as large beads on the deeper thread; what the bank pays out, as small beads on the bright one.
- 3.1 follows the script's Screen line (the storyboard drew something older): borrowers' interest comes in, a little goes out along the bank's promise to you, and a thread that begins to reach for the bank next door fades again.
- 3.2: the two flows are measured as two bars of light above the bank; the part of "charges" that stands above "pays" is the difference. Fees (a card, a transfer between two accounts) add a small bar on top.
- 3.3: the two bars shrink away and Chapter 1's glass plane comes up as "enormous amounts"; a speck rises from every part of it for as long as the shot waits, and they gather into the figure.
- 3.4: the two-sided ledger is gone (the script no longer introduces one). The bank of 3.2 tips a little off true and one of its pillars loses its steadiness, slowly, nothing near a flash.
- Checked: typecheck and build; the screenshot loop on every shot; a motion strip of 3.3; `npm run check:perf -- bank 3.x` on every shot (no dropped frames, 2.0 to 3.3 ms a frame against the 6 ms budget). Not run: `npm run check`, the narrated playthrough, the walkthroughs.

Notes from step 7, Chapter 4 (2026-12-25):
- A crowd is a field of small phones, as in 1.4; nobody is drawn as a figure. A call, a tap and a piece of news are all the same thing: a thin ring of light widening. A bank in trouble loses its light; a fallen one tips and sinks a little.
- 4.1: light runs fast along the bank's promise to you; a home of solid light sits at the end of a deeper thread with thirty marks on it, and one point of light takes forty seconds to come back along it. A small clock of light stands for "time".
- 4.2: every phone calls at once; five banknotes pay the five nearest and the cash is "empty"; the rest keep calling for as long as the shot waits. The loans are four homes at the ends of slow threads.
- 4.3: the bank is fully lit until the rush: one ring of fear crosses the field much faster than anything else moves, each phone it passes begins to shake and tap, light pours out along their promises, and the bank goes dim and tips.
- 4.4: the news is rings from the bank; each phone wakes as it arrives; then taps, and the bank's light drains from the top down. "$40 BILLION" is the figure, "IN ONE DAY" beneath it.
- 4.5: the unlit bank, morning coming up slowly along the floor, dust. 4.6: Chapter 1's phone and its number; its promise now trails off towards a dim bank.
- Checked: typecheck and build; the screenshot loop on every shot; motion strips of 4.2 and 4.3; `npm run check:perf -- bank 4.x` on every shot (no dropped frames, 1.7 to 2.4 ms a frame; 4.4 showed one hitch in one run of three, as 2.1 did). Not run: `npm run check`, the narrated playthrough, the walkthroughs.

Notes from step 7, Chapter 5 (2026-12-25):
- One new thing: a safety net is woven of threads of light (light.ts, `net`), so a guarantee is made of the same stuff as a promise. It hangs under your number in 5.1, catches the accounts in 5.2 and carries the insured money in 5.5.
- 5.2: the accounts at a bank are bars of light. The bank's light goes out, the bars settle into the net and stay lit; the limit is a dashed line of light. Silicon Valley Bank's bars stand mostly above it, dimmer there, and that part drifts away for as long as the shot waits. The limit sits low so that most of Silicon Valley Bank's money is above it; the share is not to scale.
- 5.3: the savers' money is solid; the owners' money on top of it is a soft, see-through cushion that gives when an unlit "bad loan" lands on it. The loans keep coming while the shot waits; the cushion wears down a little and then holds.
- 5.4 reads left to right: the central bank (larger, a little dimmer, further back), a thick thread, the healthy bank, and banknotes going out to the people who are calling.
- 5.5: banks pass slowly, the years marked under them; now and then one goes dark and tips. The insured money under them never changes.
- 5.6: the paycheck lands on the phone as in 1.1 and the number is named "a promise". Then a slow pull back: the phone becomes one light among many, and threads are made, carry their light, and go again for as long as the shot waits. The web thins out above the subtitles. The storyboard's nets and the word "trust" are not in the script's Screen line and are not drawn.
- The words' and the chrome's green (look.css) used to be loaded by the storyboard's parts.ts; with no storyboard scene left, light.ts loads it.
- Checked: typecheck and build; the screenshot loop on every shot; motion strips of 5.2 and 5.6; `npm run check:perf -- bank 5.x` on every shot (1.3 to 2.2 ms a frame against the 6 ms budget; 5.4 dropped 11 frames in its first run and none in three more, 5.1 one frame in one run of two). Not run: `npm run check`, the narrated playthrough, the walkthroughs.

Words and pace, Chapters 2 to 5 (2026-12-25, after BIBLE's new sentence: the narrator does the explaining; words on screen are rare). Chapter 1 is untouched. The script, the words and the voice are unchanged; only the pictures changed. Checked for each chapter: typecheck and build, the screenshot loop on every shot, one shot played live. Not run: `npm run check`, check:perf, the narrated playthrough, the walkthroughs.
- Chapter 2. Words left: "your account" in the app, and the two promises' names ("the bank's promise to you", "your promise to the bank"), because the picture cannot tell the two threads apart without them. Gone: loans, savings, a bank, a borrower, your bank, you, the seller, account, you can spend it, new money, to pay back, + interest, only a promise, printed (2.4), typed, the new money, gone, interest, over the years, the rules, will they pay it back?
  - 2.1: 1.7's "printed", its notes and its question mark leave in the first second. The glass is lit in larger patches by fewer threads, each slower (about four in the air at once, where there were ten or more).
  - 2.2: the cash is already on its way when the shot opens, slower and fewer; set aside, it slows to a stop where it is and its light leaves it.
  - 2.3: the two threads take twice as long to be drawn; what you owe is a number on a plate at the bank, with no words.
  - 2.4 (Jordan's notes): no "printed" and no vanishing banknote; no "only a promise"; "your promise to the bank" leaves as the money is born, and "the bank's promise to you" leaves as the keys come up. The keys are pressed more slowly.
  - 2.5: the payment, the car and the money going round all take about half as long again.
  - 2.6: the strip of "the new money", "gone" and the ring of "over the years" are not drawn any more. Five payments, not twelve, about two in the air at once.
  - 2.7: the stack of new money and the weight on it leave before the borrowers' promises come back, so the picture holds one idea at a time.
- Chapter 3. Words left: "your account" in the app, "pays" and "charges" under the two bars (a bar cannot say what it measures), and the script's own label in 3.3 (3 MONTHS, ≈ $85 BILLION). Gone: borrowers, your bank, interest (twice), you, another bank, accounts, loans, the difference, the gap, fees, cards, transfers.
  - 3.1: the interest the bank pays you sets off half as often and travels more slowly; the thread that reaches for the other bank takes longer to come and go.
  - 3.2: the light on every thread runs at about half its speed; the bars rise more slowly; the bracket marks the difference with no word; the fees arrive half as often.
  - 3.3: fewer specks (300, not 420), rising at a little over half the speed; the figure comes up more slowly.
  - 3.4: no words; the tilt and the unsteady pillar come on more slowly.
- Chapter 4. Words left: "your account" in the app, and the script's own labels (BANK RUN; SILICON VALLEY BANK · 2023; $40 BILLION, IN ONE DAY). Gone: you, whenever you like, a home loan, 30 years, cash, empty, loans, not paid back for years, shut down, your bank.
  - 4.1: the light on your promise still runs much faster than the home loan's, but at a little over half its old speed; the thirty marks come up over twice the time.
  - 4.2: each phone calls about half as often; the five banknotes go out more slowly; where the cash stood is an empty outline, with no word.
  - 4.3: the fear is still the fastest thing in the picture, but everything is slower round it: it crosses at 330 units a second (it was 460), the phones tremble more gently, each taps about half as often, and half as many specks of light leave at once.
  - 4.4: the name and the year leave before the figure comes, in the same place. News, taps and draining light all at about half their old rate.
  - 4.5: the "shut down" plate is gone: the unlit bank and the morning say it.
  - 4.6: no "your bank"; the question mark stays, as in Chapter 1.
- Chapter 5. Words left: "your account" in the app; the script's three labels (DEPOSIT INSURANCE, CAPITAL, CENTRAL BANK), each up while the narrator names it and gone before the picture gets to work; "Silicon Valley Bank" under its accounts in 5.2 (a picture cannot say a name); "savers' money" and "owners' money" in 5.3 (two layers that look alike); and in 5.6 the two echoes of Chapter 1, "paycheck" and "a promise" (the one thing the narrator leaves unsaid). Gone: your bank, guaranteed, your money, the limit, in the EU: 100,000 euros, above the limit, you, owners, bad loan, the bank for banks, a healthy bank, lends, insured money, since the 1930s.
  - 5.1: the three nets come up one after another, more slowly.
  - 5.2: the bank fails, the accounts settle and the picture moves aside for Silicon Valley Bank over about half as long again; half as many specks leave above the line, more slowly.
  - 5.3: a bad loan lands every 3.6 seconds (it was 2.3); the owners' money arrives at half the rate.
  - 5.4: the calls, the lending and the banknotes going out all at about half their old rate.
  - 5.5: the banks pass at 34 units a second (it was 54); the insured money is a plain bar in its net.
  - 5.6: the pull back takes 7.5 seconds (it was 5) and the last widening 6 (it was 4).
