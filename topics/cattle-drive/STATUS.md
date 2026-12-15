# Status: cattle-drive

Current step: 6 (production). Jordan picked the "Long shadows" concept (concepts/README.md) and approved it for Chapter 1. 2026-12-15: Chapters 1 and 2 (shots 1.1–2.6) are built on the topic's herd system (herd/: gait, camera, sprites, renderer; reused through Chapter 5).

- Chapter 1 (scenes/ch1.ts), polished after Jordan's review: 1.5's steers are silhouettes like the rest of the chapter and light carries the worth (the Texas steer dim, the Chicago steer backlit and glowing); the map shots (1.2, 1.3, 1.6) frame the whole lower 48 with air round it; 1.7 untouched. New Words for 1.5 and 1.7.
- Chapter 2 (scenes/ch2.ts, scenes/ch2/): one drive seen from overhead (scenes/ch2/drive.ts: 640 cattle strung out along a mile of winding trail, twelve hands, the chuck wagon and its team, 96 spare horses, dust that thickens toward the tail). Riders appear as they are named; the 2.5 hover uses the living map's small-caps lettering and hairline labels with the script's cards; 2.6 pulls back to twelve lights round the mile. The drive's pictures are painted ahead of time, a few milliseconds at a go, while the viewer is at the 1.4 guess.
- Stills: stills/ch1/ and stills/ch2/. The 60 fps motion captures (.mp4) are on disk only: recordings are never committed, so the repo holds a sheet of every fifth frame of each; remake them with `npm run motion -- cattle-drive 1.1 4 2`, `… 1.7 7.8 2`, `… 2.1 1.6 2` and `… 2.6 0.8 2`.
- Chapters 3–5 are still the blank skeleton (scenes/skeleton.ts): empty dark canvases with captions and Kokoro voice. Chapter 2's leading steers are kept as their own list (theDrive().leaders) for Chapter 3.
- Waiting on Jordan's review of Chapter 2. Open points put to Jordan: three drag riders are drawn (the 2.3 Screen line says two) so that the hands number twelve; 640 drawn cattle stand for 3,000.
- Borrowing still agreed for later: rim light's darkness for night (4.5–4.8). Earlier visual work is archived and is not to be opened or described to production.

History (story only):
- Step 0 question: approved 2026-12-14 (00-question.md).
- Step 1 research: 00-02-groundwork.md, 02b-research-gaps.md, 02c-research-rivers-arrival.md.
- Step 1b spine: story-edited, approved by Jordan 2026-12-14.
- Steps 2–5: script v1 → story gate 1 (checks/story-gate-1.md) → v2 → Jordan's second watch → v3 (checked; checks/v3-light-check.md). The script's words are locked.
- Narration: Kokoro scratch voice until production is approved; Danny (ElevenLabs) after.
