# 003: Narration

Date: 2026-12-13. Status: a test, on Chapter 1 of the pilot only. Updated the same day, twice: an ElevenLabs API source added as an option, then a take made by hand on the ElevenLabs website made the default for Chapter 1 (see the updates below). Nothing here is settled until Jordan has heard it.

## Update, 2026-12-13: the whole topic narrated (step 4 of flow v2); the shot slows instead of stopping

Status: **in use.** `NARRATED` in `src/voice.ts` is chapters 1–7. Chapter 1 keeps Danny's take; Chapters 2–7 are Kokoro (`am_michael`), the `Say:` line where a shot has one and the Words otherwise (03-script.md v1.4). 7.5 (the sources card) has no voice. All of ai-chip is 110 clips, 415 s of speech, 2.5 MB.

- **The shot slows rather than stops.** Until now, a sentence that ran past the next sentence's mark stopped the shot's timeline dead at that mark until the narrator had finished and taken a breath. Where the timeline carries continuous motion (1.4's turning chip), that read as the whole scene freezing, for 0.3 s even when the sentence overran by 30 ms. Now, when a sentence starts, its clip's length is known, so the player runs the shot's clock just slow enough to reach the next mark as the breath ends (in 1.4: 0.89× and 0.70×). Below 0.35× slowing reads as stuck, so the clock never goes slower than that; anything still left over is a hold at the mark, as before. `check:narration` accepts either, and lists every place the picture still stands still for more than 0.15 s.
- **Clips are loaded a chapter at a time.** When a shot starts, every clip of its chapter and of the next chapter is fetched (and decoded, once sound is allowed). The narrator had been loading only the current and next shot. That was not the cause of the 1.4 freeze: a frame-by-frame probe found no slow frames there, only the hold.

## Update, 2026-12-13: a manual take (Danny) narrates Chapter 1; Kokoro is the fallback

Status: **in use** for Chapter 1 of the pilot. `SOURCE` in [`src/voice.ts`](../../src/voice.ts) is `'manual'`; `'kokoro'` brings Kokoro back with one line and `npm run voice`.

- **The take.** Jordan made Chapter 1 as one continuous take on the ElevenLabs website (not the API): voice **"Danny"** ("Rich, Conversational Narrator"), model **`eleven_v4`**, **stability 50, similarity 75**, on 2026-12-13. Its text was Chapter 1's narration in order, the `Say:` line where a shot has one and the Words otherwise (03-script.md v1.4), audio tags included; the tags are not spoken. It is a 60.0 s WAV (16-bit, mono, 44.1 kHz, 5.3 MB). This is recorded in `MANUAL` in `src/voice.ts` and in the manifest's `takes`.
- **Licence: ElevenLabs free plan.** The take was made on the free plan, which is **non-commercial and requires attribution to ElevenLabs**. It is used only for the private pilot test. Before anything narrated with it is shown publicly, the attribution has to be on screen, and anything commercial needs a paid plan (or another voice).
- **Where the take lives.** `topics/ai-chip/voice/manual/ch1-danny.wav`, on Jordan's machine only. It is over the repository's 2 MB file limit, so git ignores `topics/*/voice/manual/`; **keep a copy somewhere safe**. What is committed is the 17 clips cut from it and the manifest (which records the take's SHA-256 prefix). Without the take, `npm run voice` keeps the committed clips; it is needed only to cut again.
- **What the take does not say.** Shot 1.5's one word, "Guess.", was not in the text the take was made from. 1.5 has no clip (`missing: ['1.5']`) and plays with its words only, silently, in the middle of the narrated chapter (`check:narration` walks it). Kokoro was not used to fill the gap: a second voice for one word mid-chapter would be worse than none. To fix it, make "Guess." in the same voice and settings and it can be cut in the same way.
- **How it is cut** (`scripts/voice-take.ts`, all on this machine, nothing sent anywhere):
  1. Whisper `small.en` (already here through transformers.js, for `--listen`) transcribes the take with the time of every word.
  2. Its words are aligned with the 17 known sentences by edit distance (forgiving "336" for "three hundred and thirty-six"), which gives each sentence's first and last word.
  3. Word times are rough, so each boundary is moved into the measured pause: the longest stretch below speech level (−44 dBFS, in 10 ms steps) between one sentence's last word and the next one's first, ±0.3 s. A boundary with no pause of at least 120 ms is refused, not guessed. Each clip keeps 60 ms before its first sound and 160 ms after its last, never past the pause's middle, with 10 ms and 40 ms fades.
  4. Every clip is checked. Its first and last 20 ms must be below speech level, and Whisper `small.en` and `base.en` must each hear it, on its own, as exactly its sentence. If a recogniser makes a word of the quiet lead (it happened once, below), the clip passes only if the sentence's own sound, without the lead and tail, is heard exactly by both, and the extra word sits at the edge.
  5. Clips are resampled to 24 kHz (windowed sinc) and encoded like every other clip: MP3, mono, 48 kbit/s. Chapter 1: 17 clips, 56.0 s, 342 kB.
- **What the check found.** All 17 clips heard as written, except one note. Cut at its natural start, "Not in your phone." is heard as "It's not in your phone." by both recognisers. The extra word comes from the 60 ms before the "N", which is about −45 dB, close to the room tone (a breath or mouth noise). Without the lead, both hear it exactly, and the result flips with the amount of padding the recognisers are given, so it is a recogniser artefact; it is still worth an ear.
- **Timing against Kokoro.** About the same overall (56.0 s against Kokoro's 54 s for 18 sentences). The directed line is longer: "Let's follow one chip [short pause] from idea — to answer" is 3.7 s against 2.9 s, with two pauses of about 0.4 s where the direction asked for them. The `[short pause]` that opens 1.6 falls between clips, so it is not heard: the player's own pacing decides that gap. `check:narration` counts five places in Chapter 1 where the timeline holds for the narrator.
- **If the words change**, the clips no longer match the script and `npm run check:voice` fails: make a new take (or switch to Kokoro). `npm run voice -- --take 1` cuts Chapter 1's take again.

## Update, 2026-12-13: an ElevenLabs API source, as an option

Status: **built, not yet recorded, not the default.** The first take was refused, and cost nothing: *"Free users cannot use library voices via the API."* Danny is a library voice, so the account needs a paid plan before he can narrate. Until then the switch stays on Kokoro and the committed clips are Kokoro's.

- **One switch**: `SOURCE` in [`src/voice.ts`](../../src/voice.ts), `'elevenlabs'` or `'kokoro'`. Then `npm run voice`.
- **Voice**: "Danny", voice ID `klk1EIvBNZXZ2vDZxoLF`. **Model**: `eleven_v3`. Both are in `ELEVENLABS` in `src/voice.ts`, and in each topic's `manifest.json` once clips are made.
- **Not confirmed through the API.** The key in `.env` may only make speech: asking it for the list of models, for the voice or for the credits left is refused (`models_read`, `voices_read`, `user_read`). From ElevenLabs' documentation, read 2026-12-13: `eleven_v3` exists (5,000 characters a request) and takes audio tags; **`eleven_v4` also exists** (described as the most emotive model, 100,000 characters a request, same tags). We have not switched to it.
- **Whole-chapter takes.** A chapter is sent as one request (its sentences in order: `Say:` where the script has one, the Words otherwise) to the "convert with timestamps" endpoint, which returns the time of every character. The take is cut into one clip a sentence, in the middle of the silence between one sentence's last character and the next one's first, then trimmed and faded like any other clip. The narrator keeps a natural flow across sentences, and the player still gets one file a sentence.
- **Small fixes.** When some sentences of a recorded chapter change, only those are sent, each with its neighbours as context. ElevenLabs' request stitching (passing the neighbours' request IDs) **is not available for `eleven_v3`** (their documentation says so), so for v3 the neighbours' text is sent instead (`previous_text`, `next_text`). The request ID and time of every clip are kept in the manifest, and are sent (IDs under two hours old, at most three) if `ELEVENLABS.stitching` is turned on for a model that accepts them. `npm run voice -- --take 1` records a whole chapter again. This path has not been run against the service yet.
- **Audio tags.** A `Say:` line may carry tags in square brackets (`[curious]`, `[short pause]`). ElevenLabs is given them; for Kokoro they are removed. Captions always show the Words, never the `Say:` line. `[short pause]` is not in ElevenLabs' documented list of tags (their examples use `[pauses]` and an ellipsis); it may work, and needs an ear.
- **Credits.** Each clip carries a fingerprint of its spoken text, the voice and the model; a clip whose fingerprint matches is never made again. The raw take is kept in `.cache/` (not committed), so cutting it again is free. The number of characters is printed before anything is sent, and `npm run voice -- --dry` prints it and sends nothing. Chapter 1 is 957 characters.
- **The key** is `ELEVENLABS_API_KEY` in `.env`, which git ignores. It is never printed: anything the service says is shown with the key taken out. `npm run check:repo` fails if `.env` is tracked or not ignored, or if any tracked file contains something shaped like a key.
- **What this gives up**, against the reasons below for choosing Kokoro: an account and a fee, the script's words leaving the machine, and terms on the output (ElevenLabs' terms need reading before the project is open-sourced; a free plan does not include a commercial licence).

## Decision (the first one: Kokoro)

- **The narrator is Kokoro**, an open text-to-speech model, run on a developer's machine as a build step: `npm run voice`. Nothing is synthesised in the viewer's browser, and nothing is sent to any service.
- **One small sound file per sentence**, committed to the repo beside the topic (`topics/<slug>/voice/`), with a manifest (`manifest.json`) that names each file, the words it says, how long it lasts and a fingerprint of its bytes.
- **The narrator, the pace and which chapters are narrated are set in one file**, [`src/voice.ts`](../../src/voice.ts). Changing the voice is one line (`VOICE`), then `npm run voice`.
- **The narrator says each sentence's Words exactly.** Where the words read badly aloud (a long number, an abbreviation, a unit), the script may give a shot a `Say:` line: the same sentences, written the way they are said. The meaning must not change. `npm run check:script` checks that `content.ts` carries the same `Say:` line as the script and that it has the same number of sentences as the Words.
- **The voice rides on the original pacing.** A narrated shot plays its own timeline; each sentence is spoken at the moment its caption appears. If a sentence is still being spoken when the next is due, the timeline waits at that mark (the picture keeps breathing) and goes on a breath (0.28 s) after the narrator finishes. The narrator is never cut off by the film and never talks over the next sentence.

## Licences (checked 2026-12-13)

What is in the repo and reaches a viewer is only the sound files. Everything else is a build tool.

| Thing | Version | Licence | Where it was checked |
| --- | --- | --- | --- |
| Kokoro weights, as ONNX: `onnx-community/Kokoro-82M-v1.0-ONNX` (fp32) | v1.0 | Apache 2.0 | the model's page on Hugging Face (`license: apache-2.0`), and the original `hexgrad/Kokoro-82M` (the same) |
| The voices (`am_michael`, and the five others on the sample page: `af_heart`, `af_bella`, `am_fenrir`, `bf_emma`, `bm_george`) | v1.0 | Apache 2.0 | they are files in the same two model repositories and are shipped inside `kokoro-js`, under its Apache 2.0 licence file; the model's `VOICES.md` lists no separate terms for any English voice |
| `kokoro-js` (runs the model in Node) | 1.2.1 | Apache 2.0 | npm, and the `LICENSE` file in the package |
| `@huggingface/transformers` (comes with `kokoro-js`) | 3.8.1 | Apache 2.0 | npm |
| `onnxruntime-node` (comes with it) | 1.21.0 | MIT | npm |
| `phonemizer` (comes with `kokoro-js`; turns text into sounds) | 1.2.1 | Apache 2.0 for the package; it contains **eSpeak NG, which is GPL 3** | npm, and the package's README |
| `wasm-media-encoders` (writes the MP3 files) | 0.7.0 | MIT for the package; it contains the **LAME encoder, which is LGPL** | npm, and the package's README |
| Whisper, `Xenova/whisper-small.en` and `whisper-base.en` (for `npm run voice -- --listen`, and for cutting manual takes) | | Apache 2.0 | the models' pages on Hugging Face |
| Chapter 1's manual take (ElevenLabs, voice Danny, `eleven_v4`), and the clips cut from it | 2026-12-13 | ElevenLabs free plan: **non-commercial, attribution required** | stated by Jordan, who made it; see the manual-take update above |

Notes for the day the project is open-sourced:

- **Training data.** Kokoro's model card says it was trained only on permissive or non-copyrighted audio (public domain, Apache or MIT licensed, and synthetic audio from large providers' closed text-to-speech models), and lists the Creative Commons (attribution) data it used. That attribution data is Japanese and French; the model's voice list marks no English voice as needing attribution.
- **eSpeak NG (GPL 3) and LAME (LGPL) are used only while making the files.** They are development dependencies, they are not in this repository and they are not in the built site. Sound produced by running a program is not covered by that program's licence. If the repository is ever published, `package.json` would name them as development dependencies, which is the ordinary way to use them.
- **MP3** has been free of patents since 2017.
- `npm audit` reports known problems in `sharp` and `tar`, which come in underneath `@huggingface/transformers` and `onnxruntime-node`. They are only ever run by `npm run voice`, on our own text.

## Why Kokoro, and why files

- **Free, local, and the licence is clean.** Apache 2.0 weights mean the sound files can be shipped, kept and open-sourced with no account, fee or usage terms attached.
- **Small and quick enough to be a build step.** The model is 82 million parameters (about 330 MB to download, once, into `node_modules`). Chapter 1's eighteen sentences take about half a minute on a laptop's processor.
- **Files, not synthesis in the browser.** `kokoro-js` could run in the page, but that would mean a 330 MB download for every viewer, a wait before the first word, and a voice we had never heard. A file is something we can listen to, check and keep.
- **One file a sentence** is what makes the pacing work: the player needs to know where each sentence starts and how long it lasts, and a change to one sentence remakes one file.

## The files

- MP3, one channel, 24,000 samples a second, 48 kbit/s: about 6 kB for each second spoken. Chapter 1 is 18 files, 54 seconds, 328 kB. A whole ten-minute topic would be about 3.5 MB, loaded a chapter ahead as it plays (ai-chip: 2.5 MB).
- MP3 because every browser plays it, including the one the checks run in.
- Each clip is trimmed to the sentence (30 ms before the first sound, 140 ms after the last) and faded at both ends, so clips can follow one another closely without a click.
- The same text, voice and pace always give the same file on the same machine, so `npm run voice` only remakes what has changed.

## How a voice is chosen without ears

Claude Code cannot hear. What it can do is have a speech recogniser (Whisper) write down what each clip says and compare that with the words: `npm run voice -- --listen`. That catches a mispronounced or swallowed word; it says nothing about whether a voice is pleasant. The narrator has to be chosen by a person, by ear, on the sample page (`#/voices`).

For the first pick, all six candidate voices read all of Chapter 1 to two recognisers:

| Voice | Kokoro's own grade | Heard differently from the words (of 18 sentences, two recognisers) |
| --- | --- | --- |
| `am_michael` (American, male) | C+ | none |
| `bf_emma` (British, female) | B- | once: "phone" as "phones" |
| `am_fenrir` (American, male) | C+ | "on one chip" as "on one ship", by both |
| `bm_george` (British, male) | C | "Guess." as "Gazzle" and "GASL", by both |
| `af_heart` (American, female) | A | "one chip" as "one ship" three times; "Guess." as "Gas" |
| `af_bella` (American, female) | A- | "one chip" as "one ship", "chips" as "tips", "Guess." as "Gas" |

Kokoro's best-graded voices blur "ch" after "one" in exactly the phrase this topic cannot afford to blur ("on one chip"), and Kokoro's own notes warn that every voice is weaker on very short utterances ("Guess."). `am_michael` was the only voice heard as written every time, so it is the default. This is evidence about clarity, not about taste.

## Trade-offs

- **`npm install` is heavier**: about 290 MB more in `node_modules` (mostly `onnxruntime-node`), and the model downloads on the first `npm run voice`. None of it is needed to run, build or check the site; only to make a voice.
- **A changed word means a remade clip.** `npm run check:voice` fails if a clip no longer says what the script says, so a stale voice cannot ship unnoticed.
- **A machine voice.** It does not act. Emphasis, a pause for effect, a smile in the voice: none of that can be directed, beyond punctuation and the `Say:` line.
- **No audio in the screenshot loop.** A browser's screen recording is silent. `scripts/record.ts --voice` records the narrated pacing as a silent film, its frames labelled with the sentence being spoken; hearing it means opening the site.

## Considered and not chosen

- **The browser's own speech (`speechSynthesis`)**: free and no files, but a different voice on every machine, no way to know how long a sentence will take, and no way to check it.
- **A hosted voice service**: better voices, but an account, a fee, terms on the output, and the script leaving the machine.
- **Piper**: also local and open; its voices are a mix of licences that would each need checking, and the quality is a step below Kokoro's.
- **The Python `kokoro` package**: the reference implementation, with a better text-to-sounds front end (`misaki`). It would add Python to a project that has none. Worth a look if pronunciation becomes the limit.
- **One file per shot**: fewer files, but the player would have to guess where each sentence begins.
