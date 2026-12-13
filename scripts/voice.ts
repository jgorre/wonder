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
 *
 * It runs here, on a developer's machine, never in the viewer's browser. The voice is Kokoro
 * (an open text-to-speech model with Apache 2.0 weights), run through the kokoro-js package;
 * the model is downloaded once and kept inside node_modules. The narrator, the pace and
 * which chapters are narrated are set in src/voice.ts. Licences: docs/decisions/003-narration.md.
 *
 * What is said: each sentence of a shot's Words, exactly; or of its `Say:` line in the script,
 * where the words read badly aloud (a long number, an abbreviation).
 *
 * `npm run check:voice` (scripts/check-voice.ts) verifies the result and makes nothing.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createMp3Encoder } from 'wasm-media-encoders';
import type { TopicContent } from '../src/engine/types';
import { spoken } from '../src/engine/util';
import { CANDIDATES, MODEL, NARRATED, SAMPLE_LINES, SPEED, VOICE } from '../src/voice';
import { BITRATE, clipName, type VoiceClip, type VoiceManifest, type VoiceSamples } from '../src/engine/voice-files';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const all = argv.includes('--all');
const withSamples = argv.includes('--samples');
const listen = argv.includes('--listen');
const only = argv.includes('--only') ? argv[argv.indexOf('--only') + 1] : null;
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

// ------------------------------------------------------------ topics

for (const [slug, chapters] of Object.entries(NARRATED)) {
  const dir = join(root, 'topics', slug, 'voice');
  mkdirSync(dir, { recursive: true });
  const { content } = (await import(pathToFileURL(join(root, 'topics', slug, 'content.ts')).href)) as { content: TopicContent };
  const old = readJson<VoiceManifest>(join(dir, 'manifest.json'));
  // a different narrator, pace or model: nothing that is there can be kept
  const sameVoice = !!old && old.voice === VOICE && old.speed === SPEED && old.model === MODEL.id && old.dtype === MODEL.dtype && old.package === PACKAGE;
  const manifest: VoiceManifest = { model: MODEL.id, dtype: MODEL.dtype, package: PACKAGE, voice: VOICE, speed: SPEED, format: `mp3, mono, ${BITRATE} kbit/s`, shots: {} };

  console.log(`${slug}: narrator ${VOICE}, chapters ${chapters.join(', ')}`);
  for (const chapter of chapters) {
    for (const shot of content.chapters[chapter - 1].shots) {
      if (shot.sources) continue;
      const sentences = spoken(shot);
      const had = sameVoice ? (old!.shots[shot.id] ?? []) : [];
      const clips: VoiceClip[] = [];
      for (const [k, text] of sentences.entries()) {
        const fresh = all || !sameVoice || (!!only && only === shot.id);
        clips.push(only && only !== shot.id && had[k] ? had[k] : await clip(dir, clipName(shot.id, k), text, VOICE, had[k], fresh));
      }
      manifest.shots[shot.id] = clips;
    }
  }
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
    const lines = (SAMPLE_LINES[slug] ?? []).map(([id, n]) => ({ shot: id, sentence: n, text: spoken(shots.find((s) => s.id === id)!)[n - 1] }));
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
