# Pilot, Chapter 1, round 2: status

13 December 2026. Chapter 1 now plays one sentence per beat, in script v1.3 words, with the five review notes done. It plays at `#/ai-chip/1.1`. Chapters 2 to 7 are still the animatic; only their words and labels changed (to v1.3).

## How to switch caption modes

- Press **M** while watching. The current shot starts again in the other mode, and a small note at the top says which one you are in.
- Or put it in the address: `?captions=old` for the earlier mode, `?captions=new` to go back. It goes straight after the address `npm run dev` prints, before the `#`: for example `http://localhost:5173/?captions=old#/ai-chip/1.1`.

The art is identical in both. Each shot keeps two timing tables, one per mode.

## What changed

**One sentence per beat.** One sentence is on screen at a time, always in the same spot, and it appears whole. It is held for reading time (0.6 s plus 0.3 s a word, never under 1.6 s), fades out, and only then does the picture make its move. While a sentence is up, only idle motion runs: the air, the camera's breathing, the chip's switches. Each shot ends on its last move with no sentence up, and waits for →.

- → goes to the next sentence (the picture dissolves to where that sentence begins). At the end of a shot it goes to the next shot.
- Touch moments still wait.
- Chapter 1 is about 2 min 20 s played straight through in the new mode, against about 1 min 5 s in the earlier one.

**Script v1.3.** Every word, label and on-screen text matches `03-script.md` (47 shots, 1,127 words).

**Review notes.**

| Note | What I did |
| --- | --- |
| Orbs pop | Each orb now drifts on a fixed path and fades to nothing before it reaches the edge of the frame or the lit middle. The air's clock carries across every change of shot, and its brightness can only change gradually. |
| 1.5 misclick | During any touch moment, a click on the scene does nothing. In 1.5 you lock in with a lit button, "Lock in my guess"; only then does a click advance. → and the next button still skip the whole moment. |
| "Optional" too quiet | Every touch moment shows one line under the picture: "Drag to guess · or press → to skip" ("tap ›" on a phone). It goes once you have locked in. |
| 1.2 phone outline | Redrawn as one closed line that draws on from the top and meets itself. |
| 1.2 "found it" | The building stays dark while the light dives. The light hangs over it for a moment, goes in, and the slits light up from the middle outward with a soft flash. |

![1.2: the phone outline drawing on](pilot/ch1b/phone.jpg)
![1.2: the arrival](pilot/ch1b/found-it.jpg)
![1.5: a guess, the button, the hint](pilot/ch1b/guess.jpg)

## Checks

- `npm run check` passes in full. It now includes two new checks:
  - `check:beats` steps through each Chapter 1 shot a tenth of a second at a time with idle motion stopped, and fails if the picture changes at all while a sentence is up, or if two sentences are up together. All seven shots pass.
  - `check:air` follows every orb through half an hour of film and fails if one ever changes faster than a slow fade. Passes.
- I recorded Chapter 1 in the new mode, with a guess, and went through it at two frames a second (293 frames). No sentence is on screen during any move. I recorded the earlier mode too: it plays as before, plus the new 1.2 arrival.
- Flash check: all seven shots pass, normal and reduced motion.
- Frame rate (`check:perf`): all seven shots hold 60 frames a second (painting takes about 2 ms a frame against a 6 ms budget; two dropped frames in the whole chapter).
- Phone: checked upright and sideways. I found and fixed one slip there: upright, the words sat far below the picture.

To watch the recording yourself: `npx tsx scripts/record.ts ai-chip 1.1 1.7 --guess --frames 0.5` writes a `.webm` and the frame sheets to `shots/rec/`.

## Needs your eye

1. **What → does mid-sentence.** I took the brief literally: → jumps to the next sentence, so it skips the move in between. The alternative is that → ends the reading and plays the move straight away. Say if you want that instead.
2. **←** still goes back a whole shot, to its finished picture with its last sentence showing. It could step back one sentence instead.
3. **The chapter title gets its own beat.** In the first recording the title card was still up when the first sentence arrived, which is two things to read at once. In the new mode the title now shows alone for about 3 s and the first sentence waits. This adds a quiet 3 s to the start of each chapter.
4. **Reading pace.** 0.6 s plus 0.3 s a word. The longest sentence (1.7, 19 words) is held for 6.3 s. It is one line in `src/engine/captions.ts` if it feels slow or fast.
5. **Two timing choices I made to fit the rhythm.** In 1.3 the zoom now stops on the server while its sentence is read, then goes on into the chip. In 1.4 each turn of the chip follows its own sentence.
6. **1.6 after a guess** shows the number at once (you have just seen it land), so it does not count up again.
7. **Animatic touch moments** (3.4, 4.3, 5.3, 6.5) follow the same click rule and show the same hint line. Their own small hints are gone.
8. **v1.3 changes that touched animatic pictures**, not just words: 5.3's loop has a fifth step ("check"), and 6.5's zoom has one level fewer (no "computer").
9. **BIBLE.md's "Navigation" production rule** still describes the earlier mode ("the first press completes the current shot's text"). I did not edit it.
10. This commit includes your uncommitted files as they were: `BIBLE.md`, `02-research.md`, `03-script.md`, `05-expert-read.md`.
