# The Bible

The single source of truth for this project. Everyone works from this: Jordan (product owner), Claude in chat (product and thinking partner), and Claude Code (engineer). Update it at every retro. If something here is wrong, fix it here first.

*Working name: `explainers`. The real name is still to be decided.*

---

## Part 1: The Covenant

**Inspiration through a magical learning experience, with uncompromising quality.**

The guiding light is Kurzgesagt. They cover remarkable topics with gorgeous animation, and you leave wanting to *do more*. We do the same, with topics ranging from the sciences to the down-to-earth (how a bank works, what a cowboy actually does, how the chip trade works).

A web app with many topics. You pick one. You get an interactive layman's walkthrough. At the end you understand the gist, and you're inspired. Inspiring people is only half the job; the other half is giving that inspiration somewhere to go. Every topic ends with Go deeper: concrete next steps for the fire it just lit, the best things to watch, read, try or join, and where the topic allows, a route into a career (what to study, where it leads), so the spark turns into something before life gets in the way. The sources are not ours, but pointing the way is.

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

**The look.** Uncompromising quality: every film should look absolutely amazing, engaging and mind-blowingly satisfying to watch, visuals people remember. Production takes the storyboard animatic and makes it gorgeous: free and creative, each film finding its own visuals. Dark and atmospheric. Simple and elegant, always in service of the idea and its wonder, with nothing on screen fighting for attention. Things are made of light: simple, clean shapes that still have substance, glow and depth, never cluttered props, textures or stock icons. The storyboard animatic says what happens in each shot, not how it looks. Words and symbols drawn inside the picture use the clean sans-serif; the subtitles keep their serif.

Each topic's colour scheme is decided at the question gate and written in its 00-question.md.

**Device.** Laptop first: a wide canvas, pointer and keyboard (arrow keys advance). Mobile must stay readable and work, but nothing is designed around it.

**Reader.** A smart 14-year-old is the floor. Never dumb it down. No term goes unexplained the first time it appears.

**Truth.** Research comes first and every claim is verified. Fast-moving topics carry a visible "last checked" date. One wrong fact kills the magic.

**The ending and Go deeper.** The film's last shot turns back to the viewer (why this matters, what's still unsolved, where you could fit in). Then comes Go deeper, at the end of the film: no narration. Behind it, one of the film's most beautiful moments keeps playing, calm and not busy (usually the last shot). On top of it, made with the same care as the film, five rungs, one best pick each:
1. **Five more minutes:** one video or article that keeps the feeling going tonight.
2. **An evening:** a book, podcast or course that properly deepens it.
3. **Try it:** something hands-on the viewer can actually do.
4. **Join:** where people who care about this gather.
5. **Make it your path:** fields of study and two or three real jobs, each with what you'd actually do all day. Country-neutral. Only where the topic allows; where it does, it's the heart of the page.

Each pick has one line on why it's worth it, how long it takes, and a working link; free or cheap where possible. Everyone sees the same page. The picks are researched and checked like facts (process/brief-go-deeper.md).

### Production rules
Learned while building the first animatic. These apply to every topic.

- **Touch moments never carry essential content.** Anything the viewer needs to understand must also be in the Words, so someone who skips every touch moment still gets the whole story.
- **Captions and navigation.** One sentence per beat: each sentence appears alone and whole in the same spot, replacing the previous one; the scene stays calm while it can be read, and the big motion plays between sentences. Sentences advance on their own at reading pace; each shot waits for → at its end. → / space / click: moves on (never skipping a shot's motion). ← goes back. ↑ / ↓ / Enter work the touch moment; clicking the scene during a touch moment never advances. Next always works.
- **On-screen text beyond the Words.** Short labels, slider labels and prompts ("Drag to guess") are allowed without being in the script. Any number, name or claim shown on screen must either be in the script, or be listed in the topic's checks/onscreen-facts.md with its source and pass the final fact-check.
- **Motion bar.** No flipping between a few drawn frames; no gliding or snapping turns. Animals walk with a real gait, riders and objects turn on smooth eased paths, steady 60 fps. Check motion by capturing a couple of seconds of frames and looking at them.
- **Calm camera.** The camera is a patient narrator, not an action cam: slow eased moves, no whip-pans or sudden reframes between shots; when the subject changes, prefer a gentle drift or a cut over a fast travel.
- **Sources are links.** The script lists each end-of-topic source with a verified URL, not just a title.
- **No harmful flashing.** Rapid flashes (e.g. the tin plasma) must stay below accessibility flash thresholds, and the experience respects the system's reduced-motion setting.
- **Scripts stay machine-checkable.** Keep the `Words:` / `Screen:` format so the build can verify every on-screen word against the approved script.
- **Phones:** every shot must be readable and navigable on a phone. Touch moments may be simplified there, but must never block progress.
- **Dependencies:** check the licence of anything that would matter if the project is ever open-sourced (GSAP has its own licence, not an open-source one).

**The homepage** must inspire awe from the first second and foreshadow the experiences to come. Concept agreed 2026-12-12: **the Question Wall.**
- **Tiles are windows, not thumbnails.** Each topic is a tile showing a small living scene from that topic, looping very gently at all times and coming fully alive on hover.
- **The question is the hero.** Topics appear as questions in beautiful type ("What does a cowboy actually do all day?"), never as categories.
- **The click is the magic moment.** Clicking a tile expands it to fill the screen and flows into the topic's first shot: no page load, no cut. **Softened 2026-12-18:** the card shows the topic's signature image. When that is also the first shot (the cattle drive), the move is one continuous shot; when it isn't (the chip opens on a chat bubble), the hand-off from card to first shot is designed, never a plain fade. The opening hook is never bent to fit the card. The chip's card is the glowing chip.
- **A calm first second.** Tiles fade in one after another and their scenes wake as they appear. A one-line header with the name; almost nothing else. At the bottom, a short note on what this is (free, no ads, no accounts, made to make you curious).
- **One featured tile** for the newest topic, larger than the rest, so a launch feels like an event.
- **One wall, no grouping for now.** Grouping or search comes later, when the number of topics demands it.
- **Refined 2026-12-17, after the first concept round:** the wall is **cards with air**: separate cards with real gaps between them on a calm background, never touching, never a seamless strip. **The question is written on the card itself**, legible at any size. Each card is still a **living scene** (gentle loop, fully alive on hover), and **one featured card** is larger. The background is open: calm, but deep and amazing.
- **The card question** is the question as it would pop into someone's head: short (about 3–7 words), plain everyday words, no numbers, no "actually", no clever framing ("How did a cattle drive work?", "How are AI chips made?"). It is not the film's opening hook; the film can open far more specifically.
- **Decided 2026-12-17 (round 5, docs/site-concepts-5/):** Eclipse cards in layout A. The featured card sits top-left at about two thirds of the width, with two small cards stacked to its right and a row of three below. Every card has the same anatomy: a dark face with the question large on the left, and the scene glowing out of the dark on the right. Small cards are the featured card scaled down, all wide and the same size. The last words of each question take the scene's colour. Each card's light escapes softly round its edge, and that is the only light on the dark wall: no coloured pools, never neon. The order of the cards affects how the wall looks.
- **On trial from 2026-12-17: the way out** (Claude Code's proposal, for Jordan to judge in the film; not decided). The closing page with its sources stays up for as long as the viewer likes, and nothing ever sends them back on its own. Once the page has finished arriving, a small calm cue comes up at the bottom centre in the film's own light: a tiny drawing of the wall with one card lit, and the words **"More questions"**. It, →, space or Enter fold the film back into the card it came from, with the other questions coming up around it. Esc, the title and the browser's back button do the same from anywhere in a film.
  - *Why stay put:* the ending hands the viewer real books and films. A countdown or an automatic "next" would hurry them past the best thing on the page.
  - *Why fold back:* the film leaves the way it came. The viewer ends up looking at the question they arrived with, and can now answer it.
  - *Why "More questions":* it says what is there, and the aim is inspiration: one answer should leave you wanting the next question. No ratings, no sharing, no "you finished!".
  - *Why not the big arrow:* on this page it would lie across the sources' links, and it means "the film goes on", which is no longer true.
- **Empty slots are quiet placeholder cards until real topics fill them** (2026-12-19): the same size and shape as a card, a faint dark face with the softest edge, and nothing on it. No question, no scene, no "coming soon", and nothing to click. The wall never shows a topic that does not exist.
- Rejected: a navigable "living world" map, a powers-of-ten zoom, and a cold-open montage (impractical on repeat visits).

**Quality.** Be vicious about quality. We have an engineer who can iterate endlessly, so "good enough" is never a reason to stop.

---

## Part 2: The Topic Flow

How a new topic gets made. **v2 (2026-12-13).** We expect to keep adjusting it.

Roles: **Jordan** holds the gates 🚦. **Claude (chat)** does product and research, and writes the spine and the script. **Fresh agents** only check; they never rewrite. **Claude Code (Opus)** does storyboard animatics, narration and plumbing. **Claude Code (Fable)** does the art.

Principles: story before facts: every scene answers the question the viewer is holding and leaves them with the next. Name companies whenever it makes an example clearer. Jordan never gates a raw script; he gates a watchable story. Fable starts only after the story is proven. Kokoro narrates every draft; the topic's narrator records only once a chapter's words are locked. Checks run on one schedule (process/README.md, "When checks run"): build-and-load every run, Jordan's live watch per chapter, one release check per finished topic; performance and sound later.

**The step table (who does what, where, and every gate) lives in one place: process/README.md.** In short: question 🚦 → research → spine 🚦 → script → five checks → storyboard animatic 🚦 story gate → story fixes 🚦 → production, each chapter 🚦 → narrator and narration 🚦 → verify 🚦 → ship and retro. No step or gate is skipped unless Jordan says so.

Each topic's working files (question, spine, research, script, checks, STATUS.md) live in `topics/<slug>/`.

**Operating detail lives in `process/`:** where each step runs (chat or Claude Code), the context bundle every agent receives, and a written brief for every agent role. Start with `process/README.md`; the standard itself is `process/soul.md`. No agent brief is ever improvised.

### Narration (decided 2026-12-13)
- **Voice is the direction.** Each topic is narrated; the narrator speaks each sentence on the original shot pacing, holding the animation if a sentence runs long. Each shot waits for → at its end, so the viewer can sit with any moment as long as they like.
- **Subtitles are on by default** (toggle with C). "Read instead" gives the captioned version without sound.
- **A clear "your turn" cue:** about 0.5 s after the last narrated word ends, a large, calm chevron of light (">", called the arrow) comes up at the right-hand side of the screen, vertically centred and a little in from the edge, and breathes slowly; that whole side is clickable. It does not wait for motion: anything still moving plays on to its natural end under the arrow, and never stops, jumps or restarts when the arrow comes up or when the viewer moves on. **A shot never ends on a frozen frame** (decided 2026-12-19): while the viewer waits on the arrow, the shot's own animation keeps going, its action repeating or continuing seamlessly for as long as they wait (chip-v3 4.6 is the model: its waiting loop is the scene itself, still alive). No camera moves, zoom or drift for this, and nothing new added to the picture: only the scene's own motion, kept alive in a loop that is calm, has no visible restart or jump, and follows the flash rules. Exceptions: a touch moment's arrow still waits for the viewer, and a shot with no narration waits out its reading time. While the narrator speaks there is no arrow. (The 0.5 s is one setting for every topic: `ARROW_AFTER_WORDS` in src/engine/player.ts.) **The arrow is one shape on every topic, coloured in the topic's palette** (decided 2026-12-19, and redrawn that day: a plain chevron, ">", two strokes in one even weight with round ends and no shaft, drawn once in src/engine/player.ts; stills in docs/arrow/).
- **One narrator per kind of topic, chosen by audition** (process/README.md, "Narration"): Danny for tech and science, Spuds Oxley for history. Kokoro is only the scratch voice for drafts. ElevenLabs Starter (commercial licence) is required before anything is public.
- Rejected: auto-advancing one-sentence captions (too slow, unclear when to press); scrolling; cutting the script into short phrases (loses educational power).

### What "finished" means for a topic (decided 2026-12-17)
A topic is **locally finished** when all of these hold. Sound, deployment, the ElevenLabs licence and slow-machine performance are separate decisions, outside this definition for now.
1. Its story passed every gate, and both its spoken and on-screen facts passed the final fact-check.
2. Every chapter is produced, to the motion bar and the calm-camera rule.
3. Its final narrator is recorded.
4. It has its Question Wall tile (a gently looping living scene and its question in type) and the expand transition from tile into its first shot.
5. It has its way out at the end (on trial: see "The homepage" in Part 1).
6. A local release check passed: a full narrated playthrough, and Safari.

### Model budget (operational)
Fable usage is limited (about half of the plan's usage), so it is spent only where it shows on screen.
- **Fable:** new shots and visual production, showpiece moments, style decisions, engine design, and work where the quality bar is fuzzy.
- **Opus:** integration and plumbing (APIs, narration, build steps, checks), fixes from clear review notes, script and text updates, housekeeping.
- Keep Fable runs small: one chapter at a time, clear sessions between jobs, taste tests before builds.

### Taste test first
Any new medium or big idea (a voice, sound, a new interaction) gets a quick, raw taste test before any build: a few samples to listen to or look at, no integration. Only build once the sample passes.

### The gold standard
The pilot's Chapter 1 (ai-chip, tagged in git as `gold-standard-ch1`), the chip film (topics/chip-v3) and the cattle drive (topics/cattle-drive) are examples of the level we aim for, never looks to copy. The cattle drive is also the first finished topic (2026-12-17): the reference for a whole topic's story, pacing and process, from question to final narration. The rest of the ai-chip topic is no longer a throwaway pilot: it becomes the real first topic, built once through flow v2.

### Notes
- The first topic is slower by design: it also has to produce the style spike, the interaction kit and the screenshot loop. Topic two is the real test of this flow. (Done: cattle-drive went from question to finished topic in five days, 2026-12-13 to 2026-12-17.)
- Each topic's working files (question, storyboard, fact sheet, script) live in `topics/<topic-slug>/`.

---

## Topic backlog
Jordan picks the topics. Updated 2026-12-19.
- **Finished:** *How did a cattle drive work?* (`topics/cattle-drive/`), 2026-12-17. Parked: sound, licence, hosting, slow-machine performance.
- **Paused:** *How are AI chips made?* (`topics/chip/`, film in `topics/chip-v3/`). Art produced; the script needs more work with Jordan (Chapters 4–7 not yet reviewed). Tackled in pieces.
- **Parked:** *Why do volcanoes erupt?* (`topics/volcanoes/`), 2026-12-19; text kept for a restart.
- **Next up (not started unless noted):**
  - How does a bank work? (`topics/bank/`: steps 0–2 drafted 2026-12-12, never gated; restart from the question)
  - What is the theory of relativity?
  - How do electric car batteries work?
  - Nuclear: energy or the bomb (angle to decide)
  - The wider chip trade: memory, everyday chips, assembly and testing (split off from the chip)
- Dropped: how a ranch operates (too close to the cattle drive).

---

## Changelog
- 2026-12-26 (Jordan): the covenant: inspiring is half the job; Go deeper gives the inspiration somewhere to go, including a route into a career where the topic allows. Go deeper to be redesigned from the ground up.
- 2026-12-25 (Jordan): the look: things are made of light with substance, glow and depth (not bare outlines); the sans-serif is for words inside the picture, the subtitles keep their serif.
- 2026-12-25 (Jordan): the look is now three sentences (Part 1, "The look"); the chip film is no longer the visual reference.
- 2026-12-25 (Jordan): all art rules scrapped. The chip film is the visual reference; topics change the colour scheme and veer only when the topic calls for it.
- 2026-12-19: the house-style rules and the house kit are replaced by 'What every film should feel like' and a concept phase that is never skipped; Screen lines describe intent; the volcano is parked again.
- 2026-12-19: the house kit (docs/house-kit.md, src/engine/house-kit, #/kit): what works in the pilot's Chapter 1, the chip film and the wall, as blocks that take a palette. New production starts from it (Production rules).
- 2026-12-18: document cleanup. One house style for every topic (docs/art-direction.md); 3D only when a shot truly needs it; the pilot's Chapter 1 is the visual reference, the cattle drive the reference for story and process. Motion bar and calm camera moved into the production rules. The step table lives only in process/README.md; BIBLE's stale table removed (Fable no longer writes scripts; one narrator per kind of topic; checks only on request; on-screen-only facts allowed when listed and checked).
- 2026-12-17: the real homepage is built (src/home): the wall, cards that grow into their films, and a way out at the end of a topic, which is on trial (Part 1, "The homepage").
- 2026-12-17: Question Wall refined: cards with air, the question on the card, plain card questions (Part 1, "The homepage").
- 2026-12-17: defined a "locally finished" topic (Part 2). Working name: iWonder.
- 2026-12-17: the "your turn" arrow comes up about 0.5 s after the last narrated word, no longer waiting for motion; motion plays on under it (Narration).
- 2026-12-17: retro after the first finished topic (cattle-drive). Process table updated to the flow as actually run (parallel checks, storyboard animatic, concept phase, chapter-by-chapter production with live watches, narrator audition, on-screen facts check). New: working rules for prompts; one narrator per kind of topic; tags optional per narrator.
- 2026-12-15: animatics become storyboard-grade and are archived before production; production starts from a blank skeleton with a concept phase (three directions as stills); motion bar added (process/README.md).
- 2026-12-13: chip script reset. The pilot's full script (right pacing, depth and energy) becomes the base; Fable's draft 3 is set aside (too long and dense). Claude in the chat now writes spines and scripts; agents only check, in "repair, don't inflate" mode (process/README.md).
- 2026-12-13: flow v2.1 after the first story gate: a Fable-written spine (gated) before the script; Fable writes the script; story editor and cold reader added before fact-check and expert read. The first full script failed the story gate (fact-first, no through-line); ai-chip restarts from the question with the new process.
- 2026-12-13: topic flow v2 (checks before gates, narrated animatic as the story gate, Kokoro drafts, Danny for locked chapters). Chapter 1 is the pilot and gold standard; the rest of ai-chip becomes the real first topic.
- 2026-12-13: narration chosen (voice on the original pacing, subtitles on by default); taste-test-first rule added.
- 2026-12-12: added the expert read to step 6; captions change to one sentence per beat (read, then watch).
- 2026-12-12: house style found: art direction v1 approved after the first motion test. Open question parked for the first full run-through: do the captions read like subtitles, and can viewers read the words and watch the animation at the same time?
- 2026-12-12: art direction v1 replaces v0: show the idea, not the world; angle rule; a palette per topic; stills before motion (docs/art-direction.md).
- 2026-12-12: style rethink: neither spike style meets the bar; art direction v0 in docs/art-direction.md (one world, two lenses, one light).
- 2026-12-12: homepage concept agreed: the Question Wall.
- 2026-12-12: the first ai-chip build becomes the private pilot and gold standard.
- 2026-12-12: added production rules from the first animatic.
- 2026-12-12: v1 of the covenant and the topic flow.
