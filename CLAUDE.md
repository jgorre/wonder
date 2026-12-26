# CLAUDE.md

Read `BIBLE.md` before doing anything. It defines the project's covenant (format, style, quality bar) and the topic flow. Follow its rules over any default instinct, especially:

- No game mechanics. Linear animated scenes, plus a few optional touch moments from the shared kit.
- All visuals are made in code. Use the screenshot loop: render, look, critique, fix. Never judge visuals from code alone.
- Laptop first. Keyboard arrows advance.
- Never put an unverified claim on screen. Text comes from the approved script in `topics/<slug>/`.

**Testing is proportional.** Nothing is production yet. For drafts, animatics and taste tests: run the typecheck/build and open the page once to confirm it loads and plays. That's it. No narration playthroughs, no walkthroughs, no recogniser listen-checks, no check:full, unless the prompt asks for them. Kokoro mispronunciations don't matter; Kokoro is only for drafts. Full checks are for milestones Jordan names: the release check when a topic is locally finished (process/README.md, "When checks run").

No commit hooks: a commit is just a commit. Checks run only when a prompt asks for them: `npm run check` (fast: typecheck, repo, script, voice and air) or `npm run check:full` (slow: everything in `check`, plus beats, the narrated playthrough and the walkthroughs, for milestones Jordan names).

Commit and push your work when a task is done.


The topic process (who does what, where) is in process/README.md; the quality standard is process/soul.md. topics/ai-chip is the private pilot (tag gold-standard-ch1): don't change it unless asked. The real first topic is topics/chip.

Production never opens archive branches, archive tags, git history of a topic, or other topics' placeholder scenes. See process/README.md, 'Animatics and production are kept apart'.

Set-aside items live in HOUSEKEEPING.md. When something is set aside, add it there; when it is done, remove it.

Every topic has a CHECKLIST.md (template: process/checklist.md). When your run finishes a step, tick it there with the date and its proof; never tick Jordan's 🚦 gates yourself.
