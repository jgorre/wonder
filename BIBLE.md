# The Bible

The single source of truth for this project. Everyone works from this: Jordan (product owner), Claude in chat (product and thinking partner), and Claude Code (engineer). Update it at every retro. If something here is wrong, fix it here first.

*Working name: `explainers`. The real name is still to be decided.*

---

## Part 1: The Covenant

**Inspiration through a magical learning experience, with uncompromising quality.**

The guiding light is Kurzgesagt. They cover remarkable topics with gorgeous animation, and you leave wanting to *do more*. We do the same, with topics ranging from the sciences to the down-to-earth (how a bank works, what a cowboy actually does, how the chip trade works).

A web app with many topics. You pick one. You get an interactive layman's walkthrough. At the end you understand the gist, and you get curated sources to go deeper. The sources are not ours. Our job ends there.

### What it is
- Open web, no accounts, no ads, no monetization. Free to everyone.
- Saving favorites or progress is out of scope for now.
- Open-sourcing so others can add topics is a possibility, far down the road.

### The rules

**Format: a short animated film you drive.**
- The spine is linear scenes that you step through. Each step is the next *shot of a film*, not the next page: things move in, transform and connect as you advance.
- Each topic has 2–4 optional **touch moments**, small interactions such as dragging a slider to scale something, guessing before a reveal, or hovering over a map. You can always just press next.
- Touch moments come from a **shared interaction kit** (scrubber, guess-then-reveal, zoom, hover-to-inspect, before/after, ...). That is what makes very different topics feel like one product. A topic gets a bespoke moment only when it truly earns it.
- **No game mechanics, ever.** No win/lose states, no scores, no simulations you can fail.

**Length.** About 10 minutes, built from 4–6 chapters of about 2 minutes each. Lecture length (around 45 min) is the absolute ceiling and should almost never be approached. A topic that needs more becomes parts.

**Visuals are made by Claude Code.** No commissioned art, no manual tools. This constraint defines the style.
- Lean into what code does brilliantly: geometric shapes, flat color and gradients, precise scale and zoom, data-driven visuals, particles and generative patterns, typography, smooth motion.
- Avoid what code does poorly: expressive characters, faces, hands, painterly illustration. Any people are kept very simple or abstract. **Systems, objects, places and scale are the stars.**
- Claude Code works with a **screenshot loop** from day one: render, look, critique, fix. Nothing is judged from code alone.
- The art direction is chosen by a style spike: the same scene rendered in 2–3 directions, picked by eye.

**Device.** Laptop first: a wide canvas, pointer and keyboard (arrow keys advance). Mobile must stay readable and work, but nothing is designed around it.

**Reader.** A smart 14-year-old is the floor. Never dumb it down. No term goes unexplained the first time it appears.

**Truth.** Research comes first and every claim is verified. Fast-moving topics carry a visible "last checked" date. One wrong fact kills the magic.

**The ending.** Every topic ends with a deliberate closing turn back to the reader (why this matters, what's still unsolved, where you could fit in), then 3–4 curated sources (for example one book, one video, one long read, one rabbit hole), each with a sentence on why it is worth your time.

### Production rules
Learned while building the first animatic. These apply to every topic.

- **Touch moments never carry essential content.** Anything the viewer needs to understand must also be in the Words, so someone who skips every touch moment still gets the whole story.
- **Captions and navigation.** One sentence per beat: each sentence appears alone and whole in the same spot, replacing the previous one; the scene stays calm while it can be read, and the big motion plays between sentences. Sentences advance on their own at reading pace; each shot waits for → at its end. → / space / click: moves on (never skipping a shot's motion). ← goes back. ↑ / ↓ / Enter work the touch moment; clicking the scene during a touch moment never advances. Next always works.
- **On-screen text beyond the Words.** Short labels, slider labels and prompts ("Drag to guess") are allowed without being in the script. Any number, name or claim shown on screen must be in the script and come from the fact sheet.
- **Sources are links.** The script lists each end-of-topic source with a verified URL, not just a title.
- **No harmful flashing.** Rapid flashes (e.g. the tin plasma) must stay below accessibility flash thresholds, and the experience respects the system's reduced-motion setting.
- **Scripts stay machine-checkable.** Keep the `Words:` / `Screen:` format so the build can verify every on-screen word against the approved script.
- **Phones:** every shot must be readable and navigable on a phone. Touch moments may be simplified there, but must never block progress.
- **Dependencies:** check the licence of anything that would matter if the project is ever open-sourced (GSAP has its own licence, not an open-source one).

**The homepage** must inspire awe from the first second and foreshadow the experiences to come. Concept agreed 2026-12-12: **the Question Wall.**
- **Tiles are windows, not thumbnails.** Each topic is a tile showing a small living scene from that topic, looping very gently at all times and coming fully alive on hover.
- **The question is the hero.** Topics appear as questions in beautiful type ("What does a cowboy actually do all day?"), never as categories.
- **The click is the magic moment.** Clicking a tile expands it to fill the screen, and its scene becomes the topic's first shot: no page load, no cut.
- **A calm first second.** Tiles fade in one after another and their scenes wake as they appear. A one-line header with the name; almost nothing else. At the bottom, a short note on what this is (free, no ads, no accounts, made to make you curious).
- **One featured tile** for the newest topic, larger than the rest, so a launch feels like an event.
- **One wall, no grouping for now.** Grouping or search comes later, when the number of topics demands it.
- Rejected: a navigable "living world" map, a powers-of-ten zoom, and a cold-open montage (impractical on repeat visits).

**Quality.** Be vicious about quality. We have an engineer who can iterate endlessly, so "good enough" is never a reason to stop.

---

## Part 2: The Topic Flow

How a new topic gets made. This is v1, and we expect to change it as we learn.

Roles: **Jordan** holds the gates 🚦. **Claude (chat)** owns steps 0–3 and the fact-check in step 6. **Claude Code** owns steps 4–5. Every gate sits where changes are still cheap.

### 0. The question
- One sentence: *what will someone understand at the end that they don't now?*
- The awe hook: why would a smart 14-year-old care?
- Scope check: is this one topic or two?
- 🚦 **Gate:** Jordan says "yes, that's the one."

### 1. Rough storyboard
- One page of chapters and beats in plain words, written from intuition, before any research.
- Its real job is to expose what we don't know. Every beat becomes a research question.

### 2. Research
- Verify every claim, and hunt for the surprising facts. The best beats usually come from research.
- Outputs: a fact sheet with sources, candidate end-of-topic sources, and a revised storyboard.

### 3. Script
- For each step: the exact words, and what is on screen.
- Touch moments are picked from the kit. Bespoke ones are flagged as exceptions.
- 🚦 **Gate (the most important one):** Jordan reads it start to finish. If the words alone don't make you curious, no animation will save it.

### 4. Animatic
- Claude Code builds the whole topic end to end with rough placeholder visuals and real pacing.
- Tests flow and timing before any effort goes into beauty.
- 🚦 **Gate:** Jordan clicks through it. Does it drag? Does it land?

### 5. Production
- Real visuals and motion, built scene by scene with the screenshot loop.

### 6. Verify
- On-screen text is fact-checked against the fact sheet by a fresh agent that did not write it.
- **Expert read:** a fresh agent reads the script as a skeptical professional in the field and flags wording an insider would wince at (amateur terms, broken analogies, oversimplifications). Real terms get named once, taught in the same breath. Run it at the script stage, before production, when changes are cheap.
- Performance and accessibility checks.
- A fresh-eyes playthrough, ideally by a real human who isn't Jordan.
- 🚦 **Gate:** Jordan's vicious review.

### 7. Ship and retro
- It goes live with a "last checked" date.
- Retro: does the kit need a new primitive? Should the flow change? Fold what we learned back into this bible.

### Narration (decided 2026-12-13)
- **Voice is the direction.** Each topic is narrated; the narrator speaks each sentence on the original shot pacing, holding the animation if a sentence runs long. Each shot waits for → at its end, so the viewer can sit with any moment as long as they like.
- **Subtitles are on by default** (toggle with C). "Read instead" gives the captioned version without sound.
- **A clear "your turn" cue:** the forward button is calm while a shot plays and clearly comes alive (with "Continue") when it's waiting.
- **Voice quality is a gate of its own.** Kokoro (free, local) works but sounds a little bland; ElevenLabs is the next candidate if Kokoro can't be made more expressive.
- Rejected: auto-advancing one-sentence captions (too slow, unclear when to press); scrolling; cutting the script into short phrases (loses educational power).

### Model budget (operational)
Fable usage is limited (about half of the plan's usage), so it is spent only where it shows on screen.
- **Fable:** new shots and visual production, showpiece moments, style decisions, engine design, and work where the quality bar is fuzzy.
- **Opus:** integration and plumbing (APIs, narration, build steps, checks), fixes from clear review notes, script and text updates, housekeeping.
- Keep Fable runs small: one chapter at a time, clear sessions between jobs, taste tests before builds.
- Planned experiment: produce one simpler chapter (e.g. Ch 3) with Opus and compare it against the Fable chapters.

### Taste test first
Any new medium or big idea (a voice, sound, a new interaction) gets a quick, raw taste test before any build: a few samples to listen to or look at, no integration. Only build once the sample passes.

### The gold standard (the private pilot)
The first ai-chip topic is our **private pilot**. We build it all the way to finished, with its script frozen at v1.2, to find out what's really possible and to nail every part of the craft and the process. When it's done it gets saved permanently and kept for ourselves: it is the gold standard every future topic is measured against. The public chips topic is made separately afterwards, starting from the pilot and adjusting the content. The point of the pilot is the craft (engine, kit, style, motion, quality bar, process), not the content.

### Notes
- The first topic is slower by design: it also has to produce the style spike, the interaction kit and the screenshot loop. Topic two is the real test of this flow.
- Each topic's working files (question, storyboard, fact sheet, script) live in `topics/<topic-slug>/`.

---

## Topic backlog
- **In progress:** *how the chip that powers AI gets made* (`topics/ai-chip/`). Step 0 approved 2026-12-12.
- The wider chip trade: memory, everyday chips, assembly and testing (split off from ai-chip).
- How a bank works (`topics/bank/`): steps 0–2 drafted 2026-12-12, step 0 awaiting Jordan's gate.
- What a cowboy actually does / how a cattle drive works (`topics/cattle-drive/`): steps 0–2 drafted 2026-12-12, step 0 awaiting Jordan's gate.
- How a ranch operates (the economics of a ranch)

---

## Changelog
- 2026-12-13: narration chosen (voice on the original pacing, subtitles on by default); taste-test-first rule added.
- 2026-12-12: added the expert read to step 6; captions change to one sentence per beat (read, then watch).
- 2026-12-12: house style found: art direction v1 approved after the first motion test. Open question parked for the first full run-through: do the captions read like subtitles, and can viewers read the words and watch the animation at the same time?
- 2026-12-12: art direction v1 replaces v0: show the idea, not the world; angle rule; a palette per topic; stills before motion (docs/art-direction.md).
- 2026-12-12: style rethink: neither spike style meets the bar; art direction v0 in docs/art-direction.md (one world, two lenses, one light).
- 2026-12-12: homepage concept agreed: the Question Wall.
- 2026-12-12: the first ai-chip build becomes the private pilot and gold standard.
- 2026-12-12: added production rules from the first animatic.
- 2026-12-12: v1 of the covenant and the topic flow.
