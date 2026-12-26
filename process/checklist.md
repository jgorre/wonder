# Topic checklist (template)

Every topic has a copy of this list as `topics/<slug>/CHECKLIST.md`. It answers one question at a glance: what is done, and what isn't. Notes and history live in STATUS.md; this file is only the list.

## Rules
- **Every tick carries a date and its proof**, the file (or commit) that shows it was done. No proof, no tick.
- **Marks:** ✅ done · 🚧 in progress · ⬜ not started · ⚠️ stale · ➖ skipped (say who decided and when).
- **Checks go stale.** Each script check names the script commit it read. When `03-script.md` changes after that, the check becomes ⚠️ "stale since <date>". A stale check warns; it does not block the next step. Applying a check's own fixes doesn't make the checks stale if the changed lines get a light check (fact + read-aloud).
- **Whoever finishes a step ticks it:** Claude Code at the end of its run, Claude in chat for chat work. Jordan's gates (🚦) are ticked only on Jordan's word.

## The list

### Story
- [ ] Question 🚦: 00-question.md (incl. colour scheme)
- [ ] Research: 00-02-groundwork.md
- [ ] Spine 🚦: 01-spine.md
- [ ] Script: 03-script.md (last changed: <commit, date>)

### Script checks (each names the script commit it read)
- [ ] Story edit: checks/script-story-edit.md
- [ ] Cold read: checks/script-cold-read.md
- [ ] Fact check: checks/script-fact-check.md
- [ ] Expert read: checks/script-expert-read.md
- [ ] Read-aloud: checks/script-read-aloud.md
- [ ] Decisions logged: checks/script-decisions.md

### Picture
- [ ] Storyboard animatic
- [ ] Story gate 🚦
- [ ] Production, one line per chapter, each 🚦 Jordan's watch
  - [ ] Chapter 1
  - [ ] Chapter 2 (add lines to match the topic)

### Voice
- [ ] Narrator chosen 🚦
- [ ] Narration, one line per chapter (take recorded and cut in)
  - [ ] Chapter 1
  - [ ] Chapter 2 (add lines to match the topic)
- [ ] Full watch with narration 🚦

### Verify
- [ ] Final fact-check of the script: checks/final-fact-check.md
- [ ] On-screen facts reviewed: checks/onscreen-facts.md
- [ ] Release check: check:full, check:flash, Safari play-through: checks/release-check.md

### Ship
- [ ] Homepage card
- [ ] Go deeper: five rungs researched (go-deeper.md, per process/brief-go-deeper.md) 🚦
- [ ] Go deeper page built
- [ ] Retro: BIBLE.md / process updates
