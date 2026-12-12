# Pilot, Chapter 1: status

12 December 2026. Chapter 1 (shots 1.1 to 1.7) is produced in the v1 house style and plays at `#/ai-chip/1.1`. Committed locally, not pushed. Chapters 2 to 7 are untouched and still the animatic.

![Chapter 1, one frame from each shot](pilot/ch1/sheet.jpg)

## What's done

**Housekeeping.** `docs/style-spike/v1/round-2/tab.png` (3.1 MB) is now `tab.jpg` (0.75 MB). Nothing linked to the PNG. `npm run check` passes in full.

**The seven shots.** Words are exactly script v1.2 (`npm run check:script`: 47 shots, 1,062 words, all match). Chip palette, chip air, intensity low throughout; it rises in two places only: the reveal in 1.5 and the rack in 1.6.

| Shot | What you see |
| --- | --- |
| 1.1 | The chat, the answer writing itself a line at a time, then both bubbles fold into one point of light. |
| 1.2 | The point of light inside a phone outline; pull back to a globe; it flies over the curve and dives to a long low building whose slits light up. |
| 1.3 | One zoom through five pictures of a few shapes each: building, rows, one rack, one computer, one chip. Every slit but the one we enter goes dark first, so the light leads the eye in. |
| 1.4 | The chip turns one way and the other, comes back face on, and its die comes alive with switches. |
| 1.5 | The chip steps up; a line of light with a bead on it runs from one thousand to one trillion. The chip works harder the higher you guess. The answer arrives as a blade of light on the line and the number above it. |
| 1.6 | The number, then the switches pour out of the chip and fill a dot map of the world. On the last sentence the chip is one small light in a rack and the map blazes. |
| 1.7 | The map goes out, the chip returns to the middle and divides into five stations on a faint chain. A light runs the chain and each station drops one into its chapter marker in the bar. |

**One film.** Every join but one is a cut on a matching picture (1.1→1.2 the point of light, 1.2→1.3 the building, 1.3→1.4→1.5 the chip, 1.6→1.7 the map and rack). 1.5→1.6 is a short dissolve, because 1.5 ends differently depending on whether you guessed. The air, the camera's breathing and the chip's switches run on one clock across cuts, so nothing jumps.

**1.2 and 1.3 are symbols.** No modelled city, interior or server room. The building is a slab with 24 slits of light; rows are 4 × 17 small cabinets; a rack is a cabinet with eight trays; a computer is a tray with four chips. All straight on.

**1.5 in the house style.** The kit's slider and reveal are restyled (hairline track, a bead of light, small-caps labels, serif number, a blade of light for the answer), and the light around them is painted in the scene, so it reads as part of the picture. The moment is still optional and carries nothing essential: skip it and 1.6 counts the number up for you.

**Checks, per shot.**

- 60 fps: all seven pass `check:perf` (painting takes about 2 ms a frame against a 6 ms budget; one dropped frame in the whole chapter).
- Flash: all seven pass, normal and reduced motion.
- Reduced motion: each shot is a few stills, one per sentence, and each still is a finished picture (I checked what each one shows and adjusted two).
- Phone: checked upright and sideways. Small labels now have a minimum size so they stay readable on a phone held sideways.
- Motion: I looked at 12 to 20 frame strips of every shot and at real-time recordings of the joins. `npx tsx scripts/record.ts ai-chip 1.1 1.7 --guess` makes the recording if you want to watch it as a file.

**Engine changes** (small, all used by this chapter; described in the README):

- `ctx.look('house')`: produced shots wear the house style, the rest keep the animatic look.
- `frame.film`: the clock that runs on across cuts.
- A canvas shot now dissolves in over the previous one instead of both fading through dark.
- Captions in the house style break at sentence ends; a caption over three lines becomes one balanced paragraph.
- `ctx.lightChapter()` lights a chapter marker in the bar (used by 1.7).
- The guess-reveal kit takes row positions, and writes the guess on its mark.
- The house drawing helpers moved from the spike into `src/engine/house.ts`.

## The shot I'm least happy with: 1.2

The end of it. The globe and the flight are good, but the landing is a dive towards a horizon line and a building that fades up on it. It reads, and it stays symbolic, but the building arrives rather than being found, and the ground is a flat band of dark blue. It is the one place in the chapter where the picture is plain rather than beautiful. I would want another pass at how the building first appears (for example, as one glint on the horizon that the dive resolves into the slab) before calling it finished.

Second place: the first second of the zoom in 1.3, where all slits but one go dark. It solved a real flash problem and it does lead the eye, but the dimming is quick and slightly mechanical.

## Needs your eye

1. **1.6 after a guess.** If you guessed in 1.5, the number is already on screen, so 1.6 holds it in place instead of counting up again. If you skipped, it counts up as the script says. I think that is the right reading of "shots join by matching pictures", but it means guessers never see the count. Your call.
2. **The rack in 1.6.** The script's Screen line for 1.6 mentions only the number and the map. I added the rack symbol from 1.3 on the third sentence ("one rack of these machines"), with no number or label on it. Say if you would rather the map alone carried it.
3. **The counter while it runs** shows passing values on the way to 336,000,000,000, as the animatic did. Only the final number is a claim, and it comes from the script.
4. **Station signs in 1.7.** Five small line signs (sheet, disc and grains, box with light, saw-tooth roof, chip with stack), carried over from the animatic's set and redrawn. They will come back in chapter 7, so worth a look now.
5. **Phone held upright.** The picture is small there. Two things are tight: the twelve-digit number under the chip in 1.6 is about 9 px tall, and the five station names in 1.7 do not fit side by side, so each is shown only while its station is alight. Sideways is fine.
6. **The chapter-marker light in 1.7** pulses each chapter's part of the bar and fades. The markers do not stay lit. If "they become the chapter markers" should leave something behind, tell me what.
7. **Your edits to `BIBLE.md` and `docs/art-direction.md`** (v1 approved) were uncommitted; I included them in this commit, as last time.
8. **A new data file.** `topics/ai-chip/world.ts` is a dot map made from Natural Earth's land outline (public domain). The script that makes it is `scripts/world-dots.ts`; the outline itself is not in the repo.

One note on the flash check for 1.3: it reports three flashes a second in one cell mid-zoom, which is the limit, not over it. I measured that cell on full-size frames and its brightness changes smoothly; the count comes from fine lines shimmering in the checker's very small screenshots. It passes either way.
