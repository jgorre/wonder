# Expert read: script v3 (chip)

Read as a fab process engineer, lithography specialist, chip architect and packaging engineer. 2026-12-13.

## Would an insider respect this?
Mostly, yes. The central picture is right and well protected. Light draws a stencil, and other machines deposit, etch and clean. The switches sit at the bottom, with copper wires in carved grooves above. EUV is used only for the finest layers. Several lines are more careful than most popular explainers: "built right into the surface", "it draws the pattern; everything else happens in other machines", "carved as grooves and filled with copper". Insiders would catch on four kinds of wording. First, "only one kind of light is fine enough" overclaims, because DUV with multiple exposures made 7 nm chips. Second, "the film washes away where the light lands" makes development sound instant and universal. Third, CoWoS is described as "a thin slice of silicon", which is not what Rubin sits on. Fourth, two screen notes overgeneralise: every bottom layer glows violet, and one speck turns a cluster of chips red. All of these can be fixed at the same length or shorter.

## Findings (most important first)

| Location | Current wording | Why an insider winces | Suggested wording | Severity |
|---|---|---|---|---|
| 4.5 | "For the smallest details of all, only one kind of light is fine enough: extreme ultraviolet." | Not true as stated. TSMC's 7 nm chips and today's Chinese 7/5 nm chips were printed with DUV light, using several exposures per layer. EUV is the only light that prints the finest details *in one go*. A litho specialist would object straight away. | "For the smallest details of all, the finest light we have is extreme ultraviolet." | would scoff |
| 6.3 words + screen | "Chip and memory sit side by side on a thin slice of silicon packed with wires." / Screen: "locks onto a thin silicon plate" | That describes CoWoS-S, the older version. Blackwell and Rubin use CoWoS-L, where small silicon bridges are embedded in a larger wiring layer that is not a solid silicon slice. A packaging engineer would say "that's not what Rubin sits on." | "Chip and memory sit side by side on a thin base packed with tiny wires." Screen: "locks onto a thin wiring layer, then a sturdier base." | would wince |
| 4.2 | "Where the light lands, the film washes away, leaving the pattern behind." | It reads as if the light dissolves the film on contact. In reality the light changes the film chemically, and a later bake and rinse (development) removes it. In many advanced layers the *unlit* part is what gets removed, so "where the light lands" should not sound like a law. | "Where the light lands, the film changes, and a rinse washes it off, leaving the pattern behind." (one word longer; or cut "like camera film" to pay for it) | would wince |
| 4.2 screen | "The lit parts dissolve" (at the moment the beam lands) | Same issue on screen. | "The lit parts change colour; a rinse sweeps them away; the pattern stands in the film." | would wince |
| 5.3 screen | "The bottom layers glow violet; the upper ones, plain blue." | It suggests every bottom layer is EUV. Even at 3 nm, most layers at the bottom (implants, wells, less critical cuts) are printed with DUV. EUV covers only a minority of critical layers. The words ("Only the finest layers") are right; the picture is not. | "A few of the bottom layers glow violet; all the rest, plain blue." | would wince |
| 5.3 | "Higher up, older machines are good enough." | DUV scanners are not old machines; ASML still builds and sells new ones. They use an older *kind* of light. "Older machines" sounds like second-hand equipment. Saying "longer waves" also links back to 4.3/4.4. | "Higher up, longer waves are good enough." | nitpick |
| 5.5 screen | "A dust particle drifts onto the wafer. Under it, a cluster of chips turns red." | One speck kills at most the one die it lands on, not a cluster. A yield engineer would notice. | "Under it, one chip turns red." | nitpick |
| 4.8 screen (+ words) | "bouncing from mirror to mirror, off the mask, and down onto the wafer" / screen: mirrors, then mask, then wafer | The mirrors that shrink the pattern (the famous ZEISS ones in 4.9) sit *after* the mask. The words can stay; the screen should not jump from the mask straight to the wafer. | Keep the words. Screen: "...strikes the plate from 4.1, zigzags down through more mirrors, and lands on the coated wafer." | nitpick |
| 4.2 | "Light bounces off the mask" | True for EUV, but this is the general description of lithography. On the DUV machines that print most layers, light shines *through* the mask. A neutral verb avoids the problem, and 4.8 still gets the EUV bounce. | "Light hits the mask, picks up its pattern..." | nitpick |
| 4.2 | "is shrunk four times smaller" | "Four times smaller" bothers precise people; what actually happens is 4x linear reduction. | "is shrunk to a quarter of its size onto that film" | nitpick |
| 4.1 | "You print it, with light." | Light prints a pattern, not the switches. The script makes exactly this point in 5.1, so the opening line should not contradict it. | "You print its pattern, with light." | nitpick |
| 6.1 / 6.3 screen | "one chip lifts out" ... chip + memory | Rubin's 336 billion (1.6, "on one chip") is spread over two dies in one package. If the screen packages a single die, the chip architect sees a contradiction. Words unchanged. | Screen: "two chips lift out and sit side by side, working as one." | nitpick |
| 4.5 | "It doesn't exist naturally on Earth." | A physicist would add that the Sun makes it, but air absorbs it high up. It is defensible as said. Change it only if a line is being touched anyway. | Optional: "It never reaches the ground naturally." | nitpick |

Checked and fine as written: 4.6 (tin, pre-pulse pancake, plasma; "that flash is the light" is acceptable), 4.7, 4.9, 4.10, 4.11, 4.12, 5.1, 5.2 (deposit → print → etch → clean → check is a fair one-layer loop; coating, development, resist strip and polishing are omissions, not errors), 5.6, 5.7–5.9, 3.2, 3.5.

## Especially good: do not touch
- 3.3 "Every chip is built right into the surface of a wafer like this." Insiders like "into the surface".
- 3.2 "even a tiny number of stray atoms changes how silicon carries electricity." This gives the right reason for purity (unwanted doping).
- 4.1 "each layer becomes a mask: a master plate holding its pattern."
- 4.8 "Air and glass would swallow this light. So it travels through a vacuum, bouncing from mirror to mirror, off the mask..." The physics is correct, and it quietly shows that the EUV mask is a mirror too.
- 5.1 "That machine does one thing: it draws the pattern. Everything else happens in other machines." This is the line fab people wish every explainer had.
- 5.3 "the switches at the bottom, then wires stacked above them, carved as grooves and filled with copper." The damascene process, said in plain words.
- 5.3 "Only the finest layers need the extreme ultraviolet machine."
- 5.9 "The secret isn't the machine. It's decades of know-how in getting hundreds of steps right, at enormous scale."
- 4.11 ASML + ZEISS + TRUMPF as a coalition.
