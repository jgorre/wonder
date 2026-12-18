# Process: how a topic gets made

This folder makes the topic flow (BIBLE.md, Part 2) repeatable. Every agent gets a written brief from this folder; nobody improvises one.

## Where each step happens
Rule: words and judgment happen in the chat (Claude as product partner, running agents); code happens in Claude Code. The repo is the hand-off.

| # | Step | Where | Runs | Brief | Output file (in topics/<slug>/) | Gate |
|---|---|---|---|---|---|---|
| 0 | Question | Chat | Claude + Jordan | (conversation) | 00-question.md | 🚦 Jordan |
| 1 | Research | Chat | Claude + research agents | (task-specific) | 02-research.md | |
| 1b | Spine | Chat | Claude (chat) | brief-spine.md | 01-spine.md | 🚦 Jordan |
| 1b+ | Spine review | Chat | fresh agent | brief-story-editor.md (spine mode) | checks/spine-story-edit.md | |
| 2 | Script | Chat | Claude (chat), one chapter first as a taste test | brief-script.md | 03-script.md | 🚦 Jordan (Chapter 1 taste test) |
| 3 | Script checks | Chat | five fresh agents (Opus), in parallel; Claude decides which fixes go in and logs why | brief-story-editor.md, brief-cold-reader.md, brief-fact-check.md, brief-expert-read.md, brief-read-aloud.md | checks/*.md, checks/*-decisions.md | |
| 4 | Storyboard animatic | Claude Code (Opus) | storyboard-grade: plain shapes, Kokoro scratch voice | prompt from chat | playable topic | 🚦 Jordan (story gate, a full watch) |
| 5 | Story fixes | Both | Claude rewrites from Jordan's notes; all five checks re-run for big changes, a light check (fact + read-aloud) for small ones; animatic rebuilt; repeat until the gate passes | | updated script + animatic; checks/story-gate-N.md | 🚦 Jordan |
| 6 | Production | Claude Code (Fable) | 6a concept phase: three directions within the house style (docs/art-direction.md) as stills from a blank skeleton, Jordan picks; 6b chapter by chapter, Jordan watches each live | prompt from chat | finished chapters | 🚦 Jordan, per chapter |
| 7 | Narrator and narration | Jordan (ElevenLabs website) + Claude Code (Opus) | audition voices on one passage; record one take per chapter from the script's spoken text; Opus cuts and swaps them in | prompt from chat | narration clips | 🚦 Jordan, a full watch |
| 8 | Verify | Both | final fact-check of the script (chat) and of on-screen-only facts (checks/onscreen-facts.md, written by Fable); the release check once the topic is locally finished (see "When checks run") | brief-fact-check.md (final mode) | checks/final-*.md | 🚦 Jordan |
| 9 | Ship and retro | Both | | | BIBLE.md updates | |

## Working rules for prompts (learned on cattle-drive, 2026-12-17)
1. **Only the fixes Jordan asked for.** Claude suggests any extra fix separately and adds it only after a yes.
2. **Self-contained when the session is cleared.** A prompt for a cleared session names every file to read; it never leans on "as before" or "the system you built".
3. **Commit your own cleanups before handing off.** Uncommitted edits leak into the next agent's diffs (one leaked description of archived work this way).
4. **Long runs need an awake Mac.** A sleeping Mac freezes Claude Code mid-run.
5. **Scope is agreed, not assumed.** Sound, hosting, licence and performance are separate decisions; nothing is folded into a run because it "comes next".
6. **A prompt never contradicts BIBLE or this file.** If a task needs something different, BIBLE (or this file) changes first, with Jordan's yes. Learned on the volcano experiment (2026-12-18): a prompt asking for "three distinct look directions" and self-decided gates produced a film off the house style.

## Narration (learned on cattle-drive)
- **One narrator per kind of topic, found by audition.** Danny (ElevenLabs) for tech and science; Spuds Oxley (ElevenLabs) for history. Audition 2–3 voices on one passage with range (calm, danger, stillness) before recording a whole topic.
- **Tags only if the narrator needs them.** Spuds reads best with none (stability 100). The script's Say lines keep spoken forms; tags are per narrator.
- **One take per chapter**, not one per topic: a bad line costs one chapter's credits, and the slicing expects chapter files.
- Kokoro stays the scratch voice until the narrator is chosen.

## The context bundle
Every writer and reviewer agent receives, and must read before working:
1. process/soul.md (the standard)
2. BIBLE.md Part 1 (the covenant)
3. docs/art-direction.md (what can be drawn, and how)
4. topics/<slug>/00-question.md and 02-research.md (the only source of facts)
5. Its own brief
Fable (concept phase and production) reads docs/art-direction.md before anything else, every session.
Writers (spine, script) also receive: the touch-moment kit list (below), Jordan's story-gate notes on any earlier draft, and the pilot style stills (docs/style-spike/v1/, docs/pilot/).

## Who writes, who checks (decided 2026-12-13)
Claude in the chat writes the spine and the script, because it holds the topic's energy and Jordan's notes most completely. Agents only check. They report; they never rewrite. Claude decides which fixes go in, so the topic keeps one voice.
Why: the Fable-written draft 3 of topics/chip was more correct but lost the energy, pacing and depth of the pilot's script. It kept the old skeleton and piled precision on top.

## Repair, don't inflate (rules for every revision)
1. **Budget.** When revising an existing script, its shape is the budget: same chapters, roughly the same scene count, each scene within about ±10% of its old word count. A new script gets a budget at the spine stage, from the pilot.
2. **No net growth.** A fix that needs a new line names the line it removes. Fixes are, in order of preference: cut, reorder, swap, a one-line bridge.
3. **Checks flag what's wrong, never what's incomplete.** "Could also mention" is not a finding. Accuracy comes from careful omission, not from adding nuance.
4. **The one test above every check:** does this line help the viewer follow the story from start to answer, or feel the awe of it? If not, it is a cut candidate, however true it is.

## Animatics and production are kept apart (decided 2026-12-15)
Learned from cattle-drive Chapter 1: Fable, given the polished animatic as a "starting point", made a prettier animatic instead of imagining. So:
1. **Animatics are storyboard-grade.** Flat shapes, labels, simple motion: enough to judge the story, deliberately plain so nobody polishes them into production. Cheaper and faster too.
2. **A storyboard-grade animatic stays in place** as the placeholder for chapters not yet produced (plain 2D shapes, white lines on a dark grey background, like chip-v3's): too plain to anchor production. Only a polished animatic, one that could anchor, is archived (a branch and a tag; nothing deleted) and replaced. A blank canvas is never the intended look of an unproduced chapter.
3. **Production starts with a concept phase.** Fable reads docs/art-direction.md first, then proposes three concepts for the topic as stills (the hero frame plus the topic's signature shot), and stops. All three stay inside the house style: they differ in palette, atmosphere and signature image, never in style (no realistic 3D, woodblock or painterly looks). Jordan picks or mixes. Only then is Chapter 1 built.
4. **Fable never opens the archive** (branch, tags, git history) or other topics' placeholder scenes. The pilot's gold-standard Chapter 1 is the only visual reference besides docs/art-direction.md and the style spikes.
5. **Motion bar.** No flipping between a few drawn frames; no gliding or snapping turns. Animals walk with a real gait, riders and objects turn on smooth eased paths, steady 60 fps. Fable checks his own motion by capturing a couple of seconds of frames and looking at them.
6. **Calm camera.** The camera is a patient narrator, not an action cam: slow eased moves, no whip-pans or sudden reframes between shots; when the subject changes, prefer a gentle drift or a cut over a fast travel (Jordan, cattle-drive Chapter 2).

## When checks run (decided 2026-12-18)
One schedule, nothing else:
1. **Every Claude Code run:** typecheck/build, and open the page once to confirm it loads and plays.
2. **Each produced chapter:** Jordan watches it live. That is the test.
3. **When a topic is locally finished (step 8): the release check, run once.** `npm run check:full` (script, voice, layout, beats timing, narrated playthrough, walkthroughs) and `npm run check:flash`, then Jordan plays it through in Safari. Results go in checks/release-check.md.
4. **Before anything goes public:** performance (`npm run check:perf`) and sound are separate decisions, made later. They are not part of any step until Jordan decides them.
Any other check runs only when a prompt asks for it.

## Touch-moment kit (what can be built)
guess-then-reveal (log slider, lock in, reveal), hover-to-inspect, scrubber (drag through a process), zoom (drag through scale), plus at most one bespoke moment per topic when truly earned. No game mechanics, ever. Touch moments never carry essential content.

## Status
Each topic has topics/<slug>/STATUS.md: current step, what's approved, what's waiting on Jordan.
