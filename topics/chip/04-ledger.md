# Ledger: chip script v3 (base: the pilot's full script)

Written 2026-12-13 by Claude (chat). The working checklist for the v3 spine and script. Base: topics/ai-chip/03-script.md (v1.4). Fable's draft 3 (03-script.md in this folder) is set aside, apart from the borrowings in part 2.
Rules: process/README.md "Repair, don't inflate". Every fix is a cut, a reorder, a swap or a one-line bridge.

## Part 1: Jordan's story-gate notes, each with its fix

The root cause of most notes: the script never gives the viewer **one central picture** of how a chip is made. v3 puts it at the centre: *light draws each layer's pattern onto a light-sensitive coating on the wafer; other machines carve and fill through that pattern; repeat, layer by layer.* The EUV machine is the pen, not the factory.

### Chapter 1
| Where | Note | Fix |
|---|---|---|
| 1.2 | "Somewhere far away" may sting people who live near data centres | Cut "somewhere far away" |
| 1.3 | "Inside:" reads badly | "Inside, there are rows and rows of servers…" |
| 1.5 | Pressing Continue a second time after locking in a guess | Engine: auto-continue after the reveal (done in step 4, keep) |
| 1.7 | "Making it takes many companies…" is fuzzy; the point is that a few companies do what nobody else can | Rewrite with that point plain: a chain of companies, and at a few links only one company on Earth knows how |
| 1.7 → 2.1 | Ch 2 opens "Why does AI need a special chip?" but "special" was never earned | Ch 1 ends "from idea to answer"; Ch 2 opens on the idea: every chip starts as a design, and the design starts with what AI actually does |

### Chapter 2
| Where | Note | Fix |
|---|---|---|
| 2.2–2.4 | Not set up for a total beginner | Make the work concrete: your question becomes numbers; each word of the answer comes from multiplying them by billions of others and adding up. Simple, but staggering in amount, and most of it can happen at once. Keep the geniuses-vs-clerks picture |
| 2.5 | "A plan so detailed it would take a lifetime to look at" means nothing (and NVIDIA does design it) | Cut. Say plainly what designing is: deciding where every switch goes and how they connect. The result is a blueprint |
| 2.6 | Name the company | "NVIDIA" in the voice, not only in the label |
| 2.7 → 3.1 | "Printed onto something" → "what is a chip made of?" doesn't flow | 2.7: a blueprint is just a drawing; to become a chip it has to be built out of something real. 3.1 answers: sand |

### Chapter 3
| Where | Note | Fix |
|---|---|---|
| 3.3 | "These wafers are the canvas": canvas of what? | Say it: every chip is built into the surface of a wafer like this |
| 3.4 | Hover labels say "canvas" too | Silicon: "the base, and the switches themselves" |
| Chapter | More coherent and beginner-friendly than Ch 2 | Keep its shape |

### Chapter 4
| Where | Note | Fix |
|---|---|---|
| 4.1 | "Light itself becomes the problem": dislikes the second half | Replace with the need, made human: the switches are so small that about 1,700 fit across one hair. You can't build that by hand. You print it, with light |
| 4.1 / blueprint | Thought a blueprint was just a schematic; is it physical? | Say it: the blueprint is split into layers, and each layer's pattern is made into a mask, a master plate the light bounces off |
| 4.2 | "Light carries the pattern, the optics shrink it" not followed | This becomes the central picture, step by step: coat, light bounces off the mask, shrinks the pattern onto the coating, the lit parts wash away. Then the need: finer details need light with shorter waves |
| 4.3 → 4.4 | Slider ends on "extreme ultraviolet" but the voice never says it, and the need isn't established | The voice names it after the slider: only extreme ultraviolet is fine enough for the smallest layers. Then 4.4: it doesn't exist naturally on Earth |
| 4.5 | "That flash is the light" | "That flash is the extreme ultraviolet light we need" |
| 4.7 | "There's a catch" before we know what the light is for | Cut "There's a catch". Say what happens next: air and glass would swallow it, so it travels through a vacuum, bouncing off mirrors, off the mask, and down onto the wafer |
| 4.8 | "Literally understand nothing", "why mirrors and Germany?" | Now the mirrors have been seen doing their job, keep one awe line about their smoothness, with the comparison made simple. Cut the Moon and ping-pong ball |
| 4.9 | "Shipping one took four jumbo jets" | "takes" |
| 4.10 | (No note.) Simplify so "Germany" makes sense: ASML in the Netherlands, the only company that can build it; mirrors from ZEISS and laser from TRUMPF in Germany | Shorter, names in the voice |
| 4.11 | "And here's the thing: they sell it" adds nothing | Cut. End the chapter on the question Ch 5 answers: with $380 million, could you buy one and start making chips? |

### Chapter 5 (weakest)
Jordan's statement of what the chapter must convey: there is a process, it builds layers, it takes time, and the environment has to be absolutely perfect or chips come out broken. Plus: how the machine relates to the rest of the factory.
| Where | Note | Fix |
|---|---|---|
| 5.1 | (Question now asked at the end of Ch 4, so it's fresh) | Answer at once: no. The machine only draws |
| 5.2 | "A press doesn't make the book": incoherent | Cut the press. Explain one layer as a loop of machines: lay down a film, draw the pattern (the EUV machine), carve away what isn't covered, clean, check |
| 5.3 | Drag to build a chip came before the loop was explained | Loop first (5.2), then: dozens of layers, switches at the bottom, copper wires above; only the finest layers need EUV. Then the scrubber |
| 5.4 | (No note.) Keep: hundreds of steps, about three months, one speck of dust can ruin a chip | "About three months" (02b correction) |
| 5.5 | Air stuff confusing | One comparison only: city air holds tens of millions of specks per cubic metre; the air around the wafers, almost none |
| 5.6 | "Here's how we know the newest machine isn't enough": a callback to a question asked four scenes earlier, assumes the creator's brain | Bridge from the dust beat: getting hundreds of steps right is the real skill, which is why owning the machines isn't enough. Then the Samsung story |
| 5.6–5.8 | "A rival", "the other company": absurd hiding of names | Samsung and TSMC by name. Drop the word "yield" (load) |
| Chapter | Relation of machine to the rest | Answered by 5.1–5.3 |

### Chapter 6
| Where | Note | Fix |
|---|---|---|
| 6.1 | Chip / die / pair / partner: "a linguistic hell hole" | Avoid "die" and "partner". "The wafer is cut into separate chips. Our AI chip is actually two of them, joined together." Then the new need: the clerks are starving |
| 6.4 | "During the AI boom", as if it's over | Swap for the dated, sourced fact: in 2023, TSMC's chairman said the AI chip shortage was really a shortage of this step, packaging |
| Rest | Jordan stopped here; don't assume it's fine | Own read: 6.2–6.3 are clear; name the memory makers only if the publish-day recheck allows; 6.5 fine |

### Chapter 7 (not reviewed by Jordan; own read)
| Where | Problem | Fix |
|---|---|---|
| 7.1 | The recap must match the chapters as they now are | Recap in the new order: design, sand, light, layers, memory |
| 7.3–7.4 | Fine. Geopolitics stays one sentence | Keep |

### Other
- The Continue cue lighting late: engine, fixed in step 4 (verify in the animatic).

## Part 2: Borrowed from Fable's draft 3
| What | Where in v3 | Replaces |
|---|---|---|
| About 1,700 switches fit across one human hair (02b ✅, arithmetic) | 4.1 | "light itself becomes the problem" |
| About a hundred kilometres of wire in a fingernail-sized area (fact-check: "about", not "more than") | 3.4 copper hover, and once in 5.3 | "close to 100 km" per chip |
| 2023: TSMC's chairman said the shortage was packaging (02b ✅) | 6.4 | "During the AI boom" |

## Part 3: The budget
The pilot's script: 1,137 spoken words over 47 scenes (Ch 1: 158 · Ch 2: 158 · Ch 3: 85 · Ch 4: 277 · Ch 5: 227 · Ch 6: 127 · Ch 7: 105). Fable's draft 3: about 1,900.
v3 limit: about 1,250 words total (+10%). Each chapter within about ±15% of its old count. Ch 5 may grow a little, since it gains the loop; Ch 4 pays for it with the Moon line and "they sell it".

## Part 4: New or changed claims for the fact-check
- 1,700 per hair; about 100 km of wire per fingernail-sized area; only the finest layers need EUV (02b §9); about three months in the fab (02b); the 2023 TSMC chairman quote (02b).
- Mirror smoothness comparison, if reworded (check the 0.1 mm figure and any paper comparison).
- How lithography works (coat, expose, develop, etch or fill): common knowledge, but the expert read should confirm the wording.
- Copper filled into carved grooves (expert-read addition, not yet in the fact sheets).
