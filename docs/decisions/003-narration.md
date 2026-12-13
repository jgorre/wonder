# 003: Narration

Date: 2026-12-13. Status: a test, on Chapter 1 of the pilot only. Updated the same day: an ElevenLabs API source added as an option, not the default (see the update below). Nothing here is settled until Jordan has heard it.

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
| Whisper, `Xenova/whisper-small.en` and `whisper-base.en` (only for `npm run voice -- --listen`) | | Apache 2.0 | the models' pages on Hugging Face |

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

- MP3, one channel, 24,000 samples a second, 48 kbit/s: about 6 kB for each second spoken. Chapter 1 is 18 files, 54 seconds, 328 kB. A whole ten-minute topic would be about 3.5 MB, loaded a shot ahead as it plays.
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
