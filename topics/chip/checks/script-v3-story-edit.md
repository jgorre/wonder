# Story edit: chip script v3 (script mode)

Reviewed 2026-12-13 against 01-spine-v3.md.

## Verdict
Yes, this works as a story for a beginner. The question chain holds from 1.1 to 7.4: every chapter ends on a question the next one answers, every need comes before its solution, and the central picture (light draws a pattern, other machines carve through it, repeat) is drawn in Ch 4 and finished in Ch 5. What's left is one place where the central picture gets blurry, two places that say the same thing twice, and about 50 words of growth in Ch 2 and 3 that the spine didn't call for.

## Findings (most important first)

**1. 4.2 / 5.2: two different "films" | weakens**
Problem: 4.2's light-sensitive layer is a "film". 5.2's first step "lays down a thin film", and then "the light machine draws the pattern on it". A beginner will hear these as the same film, so the stencil (print the coating, then carve the material under it) blurs at the exact moment the central picture is finished.
Fix (swap, no growth): in 4.2 call it a *coating* each time ("The wafer gets a coating that reacts to light, like camera film… shrunk onto that coating. Where the light lands, the coating washes away…"), which matches the Screen line and the spine. Use "film" only in 5.2.

**2. 5.7 and 5.9 say the same thing | weakens**
Problem: 5.7 opens "Getting all of this right, again and again, is the real challenge." 5.9 lands it properly after the Samsung evidence: "The secret isn't the machine. It's decades of know-how…" Saying it first spends the payoff before the proof.
Fix (cut): delete the first sentence of 5.7. "Samsung owns the same machines as TSMC…" works as the turn. Saves 11 words.

**3. 6.1: the answer to "why not?" is delayed | weakens**
Problem: 5.10 asks why one chip can't answer. 6.1 replies "First, the wafer is cut into its separate chips", which is a process step and not the reason, and then starts a second "But". The real answer (the clerks starve without data) comes one sentence late.
Fix (cut): delete "First, the wafer is cut into its separate chips." and let the Screen show the dicing as it already does. Start with "Remember the army of clerks?" Saves 9 words.

**4. Ch 2 over budget for no reason (199 words; spine 160, pilot 150) | polish**
Most of the growth comes from 2.5's switch-adding line, which the spine asks for. The rest is extra:
- 2.4: "called a CPU" and "usually a GPU" bring in two terms that never come back. Cut both (6 words).
- 2.5: "deciding where each of those billions of switches goes, and how they connect" → "deciding where each switch goes" (7 words). The billions were set up in 1.4 and 2.2.
That brings it to about 186.

**5. Ch 3 over budget (126; spine 85) | polish**
The spine's 85 didn't include 3.5, which the spine itself moved here (29 words), so most of this is legitimate. The extra is wordiness:
- 3.2: "It has to be, because even a tiny number of stray atoms changes how silicon carries electricity." → "Even a few stray atoms change how it carries electricity." (saves 7)
- 3.3: "Every chip is built right into the surface of a wafer like this." → "Every chip is built into a wafer's surface." (saves 5)
That brings it to about 114.

**6. 6.2: "Three companies make nearly all of this kind of memory." | polish**
This fails the one test. It names no one, nothing builds on it, and 7.3 already makes the "no single company" point. Cut it (10 words).

**7. Ch 4 (317; spine 270) | polish, no structural cut**
The growth is the mask, coating and wavelength setup (4.1–4.3) (spine-mandated; it fixes the old "solution before need" failure). Keep it. Only small trims: 4.2 "four times smaller" → "smaller", and 4.6 "the extreme ultraviolet light we need" → "the light we need", since 4.5 has just named it.

Net effect if all are taken: about −55 words, to roughly 1,215. That is inside the spine's ~1,250 and needs no new lines.

## What is strong and must be kept
- **The hand-offs.** 3.5 → 4.1, 4.12 → 5.1 and 5.10 → 6.1 each answer a question asked one line earlier.
- **Need before solution in Ch 4.** Short waves come before extreme ultraviolet light (4.3 → 4.5), and air swallowing the light comes before the vacuum (4.8). "The machine only draws" (5.1). These fix the pilot's worst failures.
- **One whole layer before "dozens"** (5.2 → 5.4), with the scrubber after the explanation.
- **Callbacks the viewer still holds:** the clerks (2.4 → 6.1), tin, the mask, the chat answer (1.1 → 6.4) and the five stations (1.7 → 7.1).
- **Earned awe and named companies:** 336 billion after a guess, the hair, tin, the packaging shortage, NVIDIA/TSMC, ASML, Samsung vs TSMC.
- **7.4's closing turn.** Keep it as written.
