/**
 * Makes the narrator's voice: one small sound file for each sentence of each narrated shot,
 * and a manifest that says what each file is and how long it lasts.
 *
 *   npm run voice                 make whatever is missing or out of date
 *   npm run voice -- --all        make everything again
 *   npm run voice -- --samples    also the clips for the voice-sample page (#/voices)
 *   npm run voice -- --listen     afterwards, have a speech recogniser write down what every clip
 *                                 says and compare it with the words (how to "hear" them without ears)
 *   npm run voice -- --only 1.4   just that shot
 *   npm run voice -- --dry        say what would be made and how many characters it would cost; make nothing
 *   npm run voice -- --take 1     (ElevenLabs) record chapter 1 again as one new take
 *                                 (manual takes) cut chapter 1's take again
 *
 * It runs here, on a developer's machine, never in the viewer's browser. Which narrator, and
 * which chapters are narrated, is set in src/voice.ts (SOURCE is the switch).
 * Licences and terms: docs/decisions/003-narration.md.
 *
 * Manual takes (the default) are whole chapters recorded by hand, on the ElevenLabs website,
 * dropped in under topics/<slug>/voice/ and listed in MANUAL in src/voice.ts. Each is cut into
 * one clip a sentence at the sentences' own boundaries (scripts/voice-take.ts: local word
 * timings from Whisper, aligned with the known sentences, then moved into the measured quiet
 * between sentences), and every clip is checked by ear-substitute: two recognisers must each
 * hear exactly its sentence. Nothing is sent anywhere. A take is cut again only if it, or the
 * words, change; the take itself is not in git (too large), so on a machine without it the
 * committed clips are simply kept. A chapter without a take is narrated by Kokoro.
 *
 * Kokoro (the fallback) is an open text-to-speech model with Apache 2.0 weights, run through
 * the kokoro-js package; the model is downloaded once and kept inside node_modules. It is
 * free, so each sentence is simply made on its own.
 *
 * ElevenLabs is a hosted voice and every character sent costs credits, so:
 *   - A chapter is recorded as ONE continuous take (its sentences in order), so the narrator
 *     keeps a natural flow from sentence to sentence. The take comes back with the time of
 *     every character, and is cut into one clip a sentence in the silences between sentences.
 *   - Each clip carries a fingerprint of its spoken text, the voice and the model. A clip whose
 *     fingerprint still matches is never made again. The raw take is kept in .cache/ (not
 *     committed), so cutting it again costs nothing either.
 *   - When a few sentences of a recorded chapter change, only those are made again, each with
 *     its neighbours as context so it sits in the take: their request ids where the model
 *     accepts them (eleven_v3 does not), otherwise their text.
 *   - The number of characters is printed before anything is sent.
 * The key is read from .env (ELEVENLABS_API_KEY), which git ignores. It is never printed.
 *
 * What is said: each sentence of a shot's Words, exactly; or of its `Say:` line in the script,
 * where the words read badly aloud (a long number, an abbreviation) or the narrator needs
 * direction (an audio tag such as [curious]: passed to ElevenLabs, removed for Kokoro).
 *
 * `npm run check:voice` (scripts/check-voice.ts) verifies the result and makes nothing.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createMp3Encoder } from 'wasm-media-encoders';
import type { TopicContent } from '../src/engine/types';
import { AUDIO_TAG, spoken, stripTags } from '../src/engine/util';
import { CANDIDATES, ELEVENLABS, MODEL, NARRATED, NARRATOR, narratorSays, SAMPLE_LINES, SOURCE, SPEED, takeFor, VOICE } from '../src/voice';
import { BITRATE, clipName, type VoiceClip, type VoiceManifest, type VoiceSamples, type VoiceTake } from '../src/engine/voice-files';
import { cutTake, readWav, resample } from './voice-take';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// (a refusal from the voice service is a message for a person, not a stack of code)
process.on('uncaughtException', (e) => {
  console.error(`✗ ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
});
const argv = process.argv.slice(2);
const all = argv.includes('--all');
const withSamples = argv.includes('--samples');
const listen = argv.includes('--listen');
const only = argv.includes('--only') ? argv[argv.indexOf('--only') + 1] : null;
const dry = argv.includes('--dry');
const takeAgain = argv.includes('--take') ? Number(argv[argv.indexOf('--take') + 1]) : null;
const PACKAGE = `kokoro-js@${JSON.parse(readFileSync(join(root, 'node_modules/kokoro-js/package.json'), 'utf8')).version}`;

// ------------------------------------------------------------ the voice

type Tts = { generate(text: string, o: { voice: string; speed: number }): Promise<{ audio: Float32Array; sampling_rate: number }> };
let tts: Tts | null = null;
async function speak(text: string, voice: string): Promise<{ pcm: Float32Array; rate: number }> {
  if (!tts) {
    const { KokoroTTS } = await import('kokoro-js');
    console.log(`loading ${MODEL.id} (${MODEL.dtype})…`);
    tts = (await KokoroTTS.from_pretrained(MODEL.id, { dtype: MODEL.dtype, device: 'cpu' })) as unknown as Tts;
  }
  const out = await tts.generate(text, { voice, speed: SPEED });
  return { pcm: tidy(out.audio, out.sampling_rate), rate: out.sampling_rate };
}

/**
 * Trim the silence the model leaves around a sentence, keep a short tail so the last sound can
 * die away, and fade both ends so no clip can start or stop with a click.
 */
function tidy(pcm: Float32Array, rate: number): Float32Array {
  const LOUD = 0.006;
  let a = 0;
  let b = pcm.length - 1;
  while (a < b && Math.abs(pcm[a]) < LOUD) a++;
  while (b > a && Math.abs(pcm[b]) < LOUD) b--;
  a = Math.max(0, a - Math.round(0.03 * rate));
  b = Math.min(pcm.length - 1, b + Math.round(0.14 * rate));
  const out = pcm.slice(a, b + 1);
  const fadeIn = Math.min(out.length, Math.round(0.008 * rate));
  const fadeOut = Math.min(out.length, Math.round(0.05 * rate));
  for (let i = 0; i < fadeIn; i++) out[i] *= i / fadeIn;
  for (let i = 0; i < fadeOut; i++) out[out.length - 1 - i] *= i / fadeOut;
  return out;
}

const encoder = await createMp3Encoder();
function mp3(pcm: Float32Array, rate: number): Buffer {
  encoder.configure({ sampleRate: rate, channels: 1, bitrate: BITRATE });
  // (the encoder hands back a view of its own memory each time: copy before asking again)
  const body = Buffer.from(encoder.encode([pcm]));
  const tail = Buffer.from(encoder.finalize());
  return Buffer.concat([body, tail]);
}

const sha = (data: Buffer | string) => createHash('sha256').update(data).digest('hex').slice(0, 16);

/** Every clip made in this run, kept for --listen. */
const made: { file: string; text: string; pcm: Float32Array; rate: number }[] = [];

/** Make one clip, unless the file that is there already says these words in this voice. */
async function clip(dir: string, file: string, text: string, voice: string, was: VoiceClip | undefined, fresh: boolean): Promise<VoiceClip> {
  const path = join(dir, file);
  if (!fresh && was && was.said === text && existsSync(path) && sha(readFileSync(path)) === was.sha) return was;
  const { pcm, rate } = await speak(text, voice);
  const data = mp3(pcm, rate);
  writeFileSync(path, data);
  made.push({ file: path, text, pcm, rate });
  const seconds = Math.round((pcm.length / rate) * 1000) / 1000;
  console.log(`  ${file}  ${seconds.toFixed(2)} s  ${(data.length / 1000).toFixed(1)} kB  "${text}"`);
  return { file, said: text, seconds, bytes: data.length, sha: sha(data) };
}

const readJson = <T>(path: string): T | null => (existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as T) : null);
const writeJson = (path: string, value: unknown) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n');

// ------------------------------------------------------------ ElevenLabs

interface Alignment {
  characters: string[];
  character_start_times_seconds: number[];
  character_end_times_seconds: number[];
}
/** What one request gave back, as it is kept in .cache/ so it never has to be asked for twice. */
interface Take {
  text: string;
  voice: string;
  model: string;
  request: string;
  made: string;
  rate: number;
  audio_base64: string;
  alignment: Alignment | null;
}
const RATE = 24000;
/** Characters sent to ElevenLabs in this run. */
let spent = 0;

/** The key, from the environment or .env. Never printed: anything the service says is shown with the key taken out. */
function elevenKey(): string {
  const env = join(root, '.env');
  if (!process.env.ELEVENLABS_API_KEY && existsSync(env)) process.loadEnvFile(env);
  const key = process.env.ELEVENLABS_API_KEY?.trim();
  if (!key) throw new Error('No ELEVENLABS_API_KEY. Put it in .env (which git ignores), or set SOURCE to \'kokoro\' in src/voice.ts.');
  return key;
}

/** Ask ElevenLabs to say `text`, with the time of every character. `context` helps a single sentence sit among its neighbours. */
async function eleven(text: string, context: Record<string, unknown> = {}): Promise<Take> {
  const key = elevenKey();
  const ask = async (body: Record<string, unknown>) => {
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${ELEVENLABS.voice}/with-timestamps?output_format=pcm_${RATE}`, {
      method: 'POST',
      headers: { 'xi-api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    return { res, raw: await res.text() };
  };
  let { res, raw } = await ask({ text, model_id: ELEVENLABS.model, ...context });
  if (res.status >= 400 && res.status < 500 && res.status !== 401 && res.status !== 429 && Object.keys(context).length) {
    // (a refused request costs nothing; some models do not take a neighbour's text or request ids)
    console.log(`  ElevenLabs refused the neighbours' context (${res.status}); asking again without it`);
    ({ res, raw } = await ask({ text, model_id: ELEVENLABS.model }));
  }
  if (!res.ok) throw new Error(`ElevenLabs said ${res.status}: ${raw.replaceAll(key, '[key]').slice(0, 600)}`);
  spent += text.length;
  const json = JSON.parse(raw) as { audio_base64: string; alignment: Alignment | null };
  return { text, voice: ELEVENLABS.voice, model: ELEVENLABS.model, request: res.headers.get('request-id') ?? '', made: new Date().toISOString(), rate: RATE, audio_base64: json.audio_base64, alignment: json.alignment };
}

/** The sound of a take: 16-bit samples, one channel. */
function pcmOf(take: Take): Float32Array {
  const bytes = Buffer.from(take.audio_base64, 'base64');
  const out = new Float32Array(bytes.length >> 1);
  for (let i = 0; i < out.length; i++) out[i] = bytes.readInt16LE(i * 2) / 32768;
  return out;
}

/** The fingerprint that decides whether a clip must be made again: what is said, by which voice, with which model. */
const keyOf = (text: string) => sha(['elevenlabs', ELEVENLABS.voice, ELEVENLABS.model, text].join('\n'));

/**
 * When each sentence starts and ends in a take, from the time of each character. `at` is where
 * each sentence begins in the take's text. An audio tag is not speech, so a sentence starts at
 * its first spoken character and ends at its last. Works whether or not the service's
 * characters include the tags.
 */
function sentenceTimes(take: Take, lines: { text: string; at: number }[]): { start: number; end: number }[] {
  const a = take.alignment;
  if (!a) throw new Error('ElevenLabs gave no character timings for this take');
  const text = take.text;
  const tag = new Array<boolean>(text.length).fill(false);
  for (const m of text.matchAll(AUDIO_TAG)) tag.fill(true, m.index, m.index + m[0].length);
  // which of the service's characters each of ours is (-1: it has none)
  const chars = a.characters.flatMap((c, j) => Array.from(c.length ? c : ' ', () => j));
  const flat = a.characters.map((c) => (c.length ? c : ' ')).join('');
  const where = new Array<number>(text.length).fill(-1);
  if (flat === text) for (let i = 0; i < text.length; i++) where[i] = chars[i];
  else {
    let j = 0;
    for (let i = 0; i < text.length; i++) {
      if (tag[i] || /\s/.test(text[i])) continue;
      while (j < flat.length && /\s/.test(flat[j])) j++;
      if (flat[j] !== text[i]) throw new Error(`The take's character timings do not follow its text at "${text.slice(i, i + 24)}" (they have "${flat.slice(j, j + 24)}"). The take is kept in .cache/; nothing more was spent.`);
      where[i] = chars[j++];
    }
  }
  return lines.map((l) => {
    const said = [...l.text].map((_, n) => l.at + n).filter((i) => !tag[i] && !/\s/.test(text[i]) && where[i] >= 0);
    return { start: a.character_start_times_seconds[where[said[0]]], end: a.character_end_times_seconds[where[said[said.length - 1]]] };
  });
}

interface Line {
  shot: string;
  k: number;
  file: string;
  text: string;
  key: string;
  was?: VoiceClip;
}

/** Write one ElevenLabs clip. */
function keep(dir: string, l: Line, pcm: Float32Array, take: Take): VoiceClip {
  const data = mp3(pcm, take.rate);
  writeFileSync(join(dir, l.file), data);
  made.push({ file: join(dir, l.file), text: stripTags(l.text), pcm, rate: take.rate });
  const seconds = Math.round((pcm.length / take.rate) * 1000) / 1000;
  console.log(`  ${l.file}  ${seconds.toFixed(2)} s  ${(data.length / 1000).toFixed(1)} kB  "${l.text}"`);
  return { file: l.file, said: l.text, seconds, bytes: data.length, sha: sha(data), key: l.key, request: take.request, made: take.made };
}

/**
 * One chapter with the ElevenLabs narrator. Returns its clips by shot, or null in a dry run.
 * Nothing is sent for a sentence whose clip is there and whose fingerprint has not changed.
 */
async function elevenChapter(slug: string, dir: string, chapter: number, shots: { id: string; words: string; say?: string }[], had: Record<string, VoiceClip[]>): Promise<Record<string, VoiceClip[]> | null> {
  const lines: Line[] = shots.flatMap((shot) => narratorSays(shot).map((text, k) => ({ shot: shot.id, k, file: clipName(shot.id, k), text, key: keyOf(text), was: had[shot.id]?.[k] })));
  const current = (l: Line) => !!l.was && l.was.key === l.key && l.was.said === l.text && existsSync(join(dir, l.file)) && sha(readFileSync(join(dir, l.file))) === l.was.sha;
  const again = all || takeAgain === chapter;
  const stale = lines.filter((l) => again || only === l.shot || !current(l));
  const clips = new Map<Line, VoiceClip>(lines.filter((l) => !stale.includes(l)).map((l) => [l, l.was!]));
  const byShot = () => Object.fromEntries(shots.map((s) => [s.id, lines.filter((l) => l.shot === s.id).map((l) => clips.get(l)!)]));
  if (!stale.length) {
    console.log(`  chapter ${chapter}: ${lines.length} clips, nothing has changed: 0 characters`);
    return byShot();
  }

  if (again || stale.length === lines.length) {
    // ---- one take for the whole chapter: sentences a space apart, shots a paragraph apart
    let text = '';
    const placed = lines.map((l, i) => {
      text += i === 0 ? '' : l.k === 0 ? '\n\n' : ' ';
      const at = text.length;
      text += l.text;
      return { text: l.text, at };
    });
    const cacheDir = join(root, '.cache', 'voice', slug);
    const cacheFile = join(cacheDir, `chapter-${chapter}-${keyOf(text)}.json`);
    let take = again ? null : readJson<Take>(cacheFile);
    if (take) console.log(`  chapter ${chapter}: one take of ${text.length} characters, already on this machine (.cache/): 0 characters to send`);
    else {
      console.log(`  chapter ${chapter}: one take, ${lines.length} sentences, ${text.length} characters to send (${ELEVENLABS.name}, ${ELEVENLABS.model})`);
      if (dry) return null;
      take = await eleven(text);
      mkdirSync(cacheDir, { recursive: true });
      writeJson(cacheFile, take); // before anything else: a mistake in the cutting must not cost a second take
    }
    if (dry) return null;
    const pcm = pcmOf(take);
    const times = sentenceTimes(take, placed);
    // cut in the middle of the silence between one sentence's last sound and the next one's first
    const cuts = [0, ...times.slice(1).map((t, i) => (times[i].end + t.start) / 2), pcm.length / take.rate];
    console.log(`  take ${take.request || '(no request id)'}: ${(pcm.length / take.rate).toFixed(1)} s`);
    lines.forEach((l, i) => {
      const gap = i ? times[i].start - times[i - 1].end : Infinity;
      if (gap < 0.06) console.log(`  ! only ${(gap * 1000).toFixed(0)} ms of silence before ${l.file}: listen to this join`);
      clips.set(l, keep(dir, l, tidy(pcm.slice(Math.round(cuts[i] * take.rate), Math.round(cuts[i + 1] * take.rate)), take.rate), take));
    });
    return byShot();
  }

  // ---- a few sentences changed: make only those, each among its neighbours
  const chars = stale.reduce((n, l) => n + l.text.length, 0);
  console.log(`  chapter ${chapter}: ${stale.length} of ${lines.length} sentences changed, ${chars} characters to send (${ELEVENLABS.name}, ${ELEVENLABS.model}); --take ${chapter} would record the whole chapter again`);
  if (dry) return null;
  // (ElevenLabs: request ids no older than two hours, at most three, the nearest last)
  const fresh = (c?: VoiceClip) => !!c?.request && !!c.made && Date.now() - Date.parse(c.made) < 2 * 3600 * 1000;
  const ids = (from: Line[]) => [...new Set(from.map((l) => clips.get(l)).filter(fresh).map((c) => c!.request!))];
  for (const l of stale) {
    const i = lines.indexOf(l);
    const context: Record<string, unknown> = {};
    if (i > 0) context.previous_text = stripTags(lines.slice(Math.max(0, i - 2), i).map((x) => x.text).join(' '));
    if (i < lines.length - 1) context.next_text = stripTags(lines.slice(i + 1, i + 3).map((x) => x.text).join(' '));
    if (ELEVENLABS.stitching) {
      const before = ids(lines.slice(0, i)).slice(-3);
      const after = ids(lines.slice(i + 1)).slice(0, 3);
      if (before.length) context.previous_request_ids = before;
      if (after.length) context.next_request_ids = after;
    }
    const take = await eleven(l.text, context);
    clips.set(l, keep(dir, l, tidy(pcmOf(take), take.rate), take));
  }
  return byShot();
}

// ------------------------------------------------------------ manual takes

/**
 * One chapter cut from a take recorded by hand. Returns its clips by shot and the take's record.
 * The cut is made again only if the take or the words have changed (or with --all / --take).
 */
async function manualChapter(slug: string, dir: string, chapter: number, shots: { id: string; words: string; say?: string }[], old: VoiceManifest | null): Promise<{ clips: Record<string, VoiceClip[]>; take: VoiceTake } | null> {
  const t = takeFor(slug, chapter)!;
  const missing = t.missing ?? [];
  const scratch = t.scratch ?? [];
  const path = join(dir, t.file);
  const where = `topics/${slug}/voice/${t.file}`;
  const cutShots = shots.filter((s) => !missing.includes(s.id) && !scratch.includes(s.id));
  const lines = cutShots.flatMap((shot) => narratorSays(shot).map((text, k) => ({ shot: shot.id, k, file: clipName(shot.id, k), text })));
  const have = existsSync(path);
  const takeSha = have ? sha(readFileSync(path)) : null;
  const was = old?.source === 'manual' ? old.takes?.[chapter] : undefined;
  const record = (seconds: number): VoiceTake => ({ file: t.file, sha: takeSha ?? was!.sha, seconds, service: t.service, voice: t.voice, model: t.model, settings: t.settings, made: t.made, missing });
  const byShot = (clipOf: (l: (typeof lines)[number]) => VoiceClip) => Object.fromEntries(cutShots.map((s) => [s.id, lines.filter((l) => l.shot === s.id).map(clipOf)]));

  const current = (l: (typeof lines)[number]) => {
    const c = old?.shots[l.shot]?.[l.k];
    return !!c?.take && c.said === l.text && existsSync(join(dir, l.file)) && sha(readFileSync(join(dir, l.file))) === c.sha;
  };
  const sameTake = !!was && was.file === t.file && was.model === t.model && was.voice === t.voice && was.settings === t.settings && (takeSha === null || takeSha === was.sha);
  if (!all && takeAgain !== chapter && sameTake && lines.every(current)) {
    console.log(`  chapter ${chapter}: cut from ${t.file} (${t.voice}, ${t.model}), nothing has changed${have ? '' : ' (the take is not on this machine; the committed clips are kept)'}`);
    return { clips: byShot((l) => old!.shots[l.shot][l.k]), take: record(was!.seconds) };
  }
  if (scratch.length) throw new Error(`Chapter ${chapter} must be cut again, but its take says old words in ${scratch.join(', ')}. Record the chapter again, then take them off \`scratch\` in src/voice.ts.`);
  if (!have) throw new Error(`Chapter ${chapter} must be cut again, but its take (${where}) is not on this machine. It is not in git: see docs/decisions/003-narration.md. Put it back, or set SOURCE to 'kokoro' in src/voice.ts.`);
  console.log(`  chapter ${chapter}: cutting ${t.file} (${t.voice}, ${t.model}) into ${lines.length} sentences${missing.length ? ` (the take does not say ${missing.join(', ')})` : ''}`);
  if (dry) return null;

  const { pcm, rate } = readWav(path);
  const cuts = await cutTake(pcm, rate, lines.map((l) => l.text), console.log, lines.map((l) => t.heardAs?.[l.file.replace(/\.mp3$/, '')]));
  let bad = 0;
  const cutClips: VoiceClip[] = lines.map((l, i) => {
    const c = cuts[i];
    // the web's copy: 24,000 samples a second, as every other clip, then MP3
    const out = resample(c.pcm, rate, RATE);
    const data = mp3(out, RATE);
    writeFileSync(join(dir, l.file), data);
    made.push({ file: join(dir, l.file), text: l.text, pcm: out, rate: RATE });
    const seconds = Math.round((out.length / RATE) * 1000) / 1000;
    if (c.problems.length) bad++;
    console.log(
      `  ${c.problems.length ? '✗' : '✓'} ${l.file.padEnd(10)} ${c.start.toFixed(2).padStart(5)}–${c.end.toFixed(2).padEnd(5)} s  ${seconds.toFixed(2)} s  quiet ${(c.quietBefore * 1000).toFixed(0).padStart(4)} / ${(c.quietAfter * 1000).toFixed(0).padStart(4)} ms  "${l.text}"` +
        c.heard.map((h, j) => `\n${' '.repeat(16)}heard (${j ? 'base.en' : 'small.en'}): ${h}`).join('') +
        (c.problems.length ? `\n${' '.repeat(16)}✗ ${c.problems.join('; ')}` : '') +
        (c.notes.length ? `\n${' '.repeat(16)}note: ${c.notes.join('; ')}` : ''),
    );
    return { file: l.file, said: l.text, seconds, bytes: data.length, sha: sha(data), take: { start: Math.round(c.start * 1000) / 1000, end: Math.round(c.end * 1000) / 1000 } };
  });
  if (bad) throw new Error(`${bad} clip(s) of chapter ${chapter} did not cut cleanly (above). The manifest was not changed.`);
  return { clips: byShot((l) => cutClips[lines.indexOf(l)]), take: record(Math.round((pcm.length / rate) * 1000) / 1000) };
}

// ------------------------------------------------------------ topics

for (const [slug, chapters] of Object.entries(NARRATED)) {
  const dir = join(root, 'topics', slug, 'voice');
  mkdirSync(dir, { recursive: true });
  const { content } = (await import(pathToFileURL(join(root, 'topics', slug, 'content.ts')).href)) as { content: TopicContent };
  const old = readJson<VoiceManifest>(join(dir, 'manifest.json'));
  // a different narrator, pace or model: nothing that is there can be kept
  const eleven = SOURCE === 'elevenlabs';
  // (manual takes and Kokoro share the Kokoro voice: Kokoro narrates any chapter without a take)
  const kind = (s: string) => (s === 'manual' ? 'kokoro' : s);
  const sameSource = !!old && kind(old.source ?? 'kokoro') === kind(SOURCE) && old.voice === NARRATOR.voice && old.speed === NARRATOR.speed && old.model === NARRATOR.model;
  const sameVoice = sameSource && (eleven || (old!.dtype === MODEL.dtype && old!.package === PACKAGE));
  const takes = chapters.map((n) => takeFor(slug, n)).filter((t) => !!t);
  const manifest: VoiceManifest = eleven
    ? { source: SOURCE, model: NARRATOR.model, voice: NARRATOR.voice, name: NARRATOR.name, speed: NARRATOR.speed, format: `mp3, mono, ${BITRATE} kbit/s`, shots: {} }
    : { source: SOURCE, model: MODEL.id, dtype: MODEL.dtype, package: PACKAGE, voice: VOICE, speed: SPEED, format: `mp3, mono, ${BITRATE} kbit/s`, shots: {} };
  if (SOURCE === 'manual') {
    // (a topic with no take at all is simply Kokoro's)
    manifest.name = takes.length ? [...new Set(takes.map((t) => `${t.voice} (${t.model}, manual take)`))].concat(takes.length < chapters.length ? [`${VOICE} otherwise`] : []).join('; ') : VOICE;
    manifest.takes = {};
  }

  console.log(`${slug}: narrator ${manifest.name ?? NARRATOR.name} (${SOURCE}), chapters ${chapters.join(', ')}`);
  let planned = false;
  /** One shot in the Kokoro voice, a clip a sentence. */
  const kokoroShot = async (shot: { id: string; words: string; say?: string }) => {
    const had = sameVoice ? (old!.shots[shot.id] ?? []).map((c) => (c.take ? undefined : c)) : [];
    const clips: VoiceClip[] = [];
    for (const [k, text] of narratorSays(shot).entries()) {
      const fresh = all || !sameVoice || (!!only && only === shot.id);
      clips.push(only && only !== shot.id && had[k] ? had[k] : await clip(dir, clipName(shot.id, k), text, VOICE, had[k], fresh));
    }
    manifest.shots[shot.id] = clips;
  };
  for (const chapter of chapters) {
    const shots = content.chapters[chapter - 1].shots.filter((s) => !s.sources || !!s.words);
    if (takeFor(slug, chapter)) {
      const cut = await manualChapter(slug, dir, chapter, shots, old);
      if (cut) {
        Object.assign(manifest.shots, cut.clips);
        manifest.takes![chapter] = cut.take;
        for (const shot of shots) if (takeFor(slug, chapter)!.scratch?.includes(shot.id)) await kokoroShot(shot);
      } else planned = true;
      continue;
    }
    if (eleven) {
      const clips = await elevenChapter(slug, dir, chapter, shots, sameVoice ? old!.shots : {});
      if (clips) Object.assign(manifest.shots, clips);
      else planned = true;
      continue;
    }
    if (dry) {
      console.log(`  chapter ${chapter}: Kokoro runs on this machine and costs nothing; a dry run has nothing to count`);
      planned = true;
      continue;
    }
    for (const shot of shots) await kokoroShot(shot);
  }
  if (planned) continue; // a dry run: nothing is written
  writeJson(join(dir, 'manifest.json'), manifest);
  // nothing is left behind that the manifest does not name
  const named = new Set(Object.values(manifest.shots).flatMap((clips) => clips.map((c) => c.file)));
  for (const f of readdirSync(dir)) if (f.endsWith('.mp3') && !named.has(f)) rmSync(join(dir, f));
  const total = Object.values(manifest.shots).flat();
  console.log(`  ${total.length} clips, ${total.reduce((n, c) => n + c.seconds, 0).toFixed(1)} s, ${(total.reduce((n, c) => n + c.bytes, 0) / 1000).toFixed(0)} kB`);

  // The sample page: the same few sentences in each candidate voice.
  const samplesDir = join(dir, 'samples');
  const samplesFile = join(samplesDir, 'samples.json');
  if (withSamples) {
    mkdirSync(samplesDir, { recursive: true });
    const oldS = readJson<VoiceSamples>(samplesFile);
    const same = !!oldS && oldS.speed === SPEED && oldS.model === MODEL.id && oldS.dtype === MODEL.dtype && oldS.package === PACKAGE;
    const shots = content.chapters.flatMap((c) => c.shots);
    const lines = (SAMPLE_LINES[slug] ?? []).map(([id, n]) => ({ shot: id, sentence: n, text: stripTags(spoken(shots.find((s) => s.id === id)!)[n - 1]) }));
    const samples: VoiceSamples = { model: MODEL.id, dtype: MODEL.dtype, package: PACKAGE, speed: SPEED, lines, voices: {} };
    for (const { id } of CANDIDATES) {
      console.log(`${slug}: sample voice ${id}`);
      const had = same ? (oldS!.voices[id] ?? []) : [];
      samples.voices[id] = [];
      for (const [k, line] of lines.entries()) samples.voices[id].push(await clip(samplesDir, `${id}-${k + 1}.mp3`, line.text, id, had[k], all || !same));
    }
    writeJson(samplesFile, samples);
    const namedS = new Set(Object.values(samples.voices).flatMap((clips) => clips.map((c) => c.file)));
    for (const f of readdirSync(samplesDir)) if (f.endsWith('.mp3') && !namedS.has(f)) rmSync(join(samplesDir, f));
  }
}

if (SOURCE === 'elevenlabs') console.log(dry ? '\nA dry run: nothing was sent.' : `\nElevenLabs characters sent in this run: ${spent}`);

// ------------------------------------------------------------ listening

if (listen) {
  if (!made.length) console.log('\nNothing new to listen to (add --all to hear everything again).');
  else {
    console.log('\nlistening (a speech recogniser writes down what it hears)…');
    // (kokoro-js brings this package with it; it is not used at any other time)
    const { pipeline } = await import('@huggingface/transformers');
    const hear = await pipeline('automatic-speech-recognition', 'Xenova/whisper-small.en', { dtype: 'q8' });
    // a second, different recogniser, asked only when the first disagrees with the words
    const hearAgain = await pipeline('automatic-speech-recognition', 'Xenova/whisper-base.en');
    const write = async (by: typeof hear, pcm: Float32Array) => ((await by(pcm)) as { text: string }).text.trim();
    // (a recogniser writes numbers and some words its own way: those are not mishearings)
    const SAME: Record<string, string> = { forty: '40', centre: 'center' };
    // (a recogniser never hears a dash)
    const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean).map((w) => SAME[w] ?? w).join(' ');
    let odd = 0;
    for (const c of made) {
      // (a recogniser expects a little quiet around speech; the clips are trimmed close)
      const quiet = Math.round(0.4 * c.rate);
      const padded = new Float32Array(c.pcm.length + 2 * quiet);
      padded.set(c.pcm, quiet);
      const pcm = to16k(padded, c.rate);
      const heard = await write(hear, pcm);
      const ok = plain(heard) === plain(c.text);
      const second = ok ? '' : await write(hearAgain, pcm);
      if (!ok) odd++;
      console.log(`  ${ok ? '✓' : '?'} ${c.file.slice(root.length + 1)}\n      wrote: ${c.text}\n      heard: ${heard}${ok ? '' : `\n      a second recogniser heard: ${second}${plain(second) === plain(c.text) ? '   (as written)' : ''}`}`);
    }
    console.log(odd ? `\n${odd} clip(s) heard differently from how they are written: listen to those.` : '\nEvery clip was heard as written.');
  }
}

/** The recogniser wants 16,000 samples a second. */
function to16k(pcm: Float32Array, rate: number): Float32Array {
  if (rate === 16000) return pcm;
  const step = rate / 16000;
  const out = new Float32Array(Math.floor(pcm.length / step));
  for (let i = 0; i < out.length; i++) {
    // average the samples each new one stands for (a plain low-pass), then read between them
    const x = i * step;
    const j = Math.floor(x);
    const f = x - j;
    const a = (pcm[j - 1] ?? pcm[j]) * 0.25 + pcm[j] * 0.5 + (pcm[j + 1] ?? pcm[j]) * 0.25;
    const b = pcm[j] * 0.25 + (pcm[j + 1] ?? pcm[j]) * 0.5 + (pcm[j + 2] ?? pcm[j + 1] ?? pcm[j]) * 0.25;
    out[i] = a + (b - a) * f;
  }
  return out;
}
