/**
 * Checks the narrator's files against the script, without making or playing anything.
 *
 *   npm run check:voice
 *
 * For every narrated chapter (src/voice.ts) it fails unless:
 *   - every sentence of every shot has a clip, and the clip says that sentence (or its spoken
 *     form from the script's Say line): a changed word means `npm run voice` must be run again;
 *   - every clip is the file the manifest describes (same bytes), in the configured voice;
 *   - every clip lasts as long as the manifest says (measured from the file itself);
 *   - no sound file is lying about that the manifest does not name.
 * With manual takes (SOURCE 'manual'), a chapter that has a take must have been cut from it:
 * the manifest records the take as src/voice.ts describes it, every clip says it came from the
 * take, the shots the take does not say have no clip, and, where the take is on this machine
 * (it is not in git), it is the same file the clips were cut from.
 * The voice-sample page's clips are checked the same way, if they have been made.
 *
 * (`npm run check:narration` then plays the chapter in a browser and checks the voice in use.)
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { TopicContent } from '../src/engine/types';
import { spoken, stripTags } from '../src/engine/util';
import { clipName, type VoiceClip, type VoiceManifest, type VoiceSamples } from '../src/engine/voice-files';
import { CANDIDATES, MODEL, NARRATED, NARRATOR, narratorSays, SAMPLE_LINES, SOURCE, takeFor, VOICE } from '../src/voice';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sha = (data: Buffer) => createHash('sha256').update(data).digest('hex').slice(0, 16);

/** How long an MP3 lasts, by walking its frames. Null if it is not one. */
export function mp3Seconds(data: Buffer): number | null {
  const RATES = [[11025, 12000, 8000], null, [22050, 24000, 16000], [44100, 48000, 32000]] as const; // by version bits: 2.5, -, 2, 1
  const KBPS1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
  const KBPS2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
  let i = 0;
  // (a tag some encoders put first)
  if (data.subarray(0, 3).toString('latin1') === 'ID3') i = 10 + ((data[6] & 0x7f) << 21) + ((data[7] & 0x7f) << 14) + ((data[8] & 0x7f) << 7) + (data[9] & 0x7f);
  let seconds = 0;
  let frames = 0;
  while (i + 4 <= data.length) {
    if (data[i] !== 0xff || (data[i + 1] & 0xe0) !== 0xe0) return frames ? seconds : null;
    const version = (data[i + 1] >> 3) & 3;
    const layer = (data[i + 1] >> 1) & 3;
    const rates = RATES[version];
    const rate = rates?.[(data[i + 2] >> 2) & 3];
    const kbps = (version === 3 ? KBPS1 : KBPS2)[data[i + 2] >> 4];
    if (layer !== 1 || !rate || !kbps) return null; // layer III only
    const samples = version === 3 ? 1152 : 576;
    const length = Math.floor(((samples / 8) * kbps * 1000) / rate) + ((data[i + 2] >> 1) & 1);
    seconds += samples / rate;
    frames++;
    i += length;
  }
  return frames ? seconds : null;
}

/** An encoder pads what it is given (a little silence at each end): a file may be this much longer than its sound, never shorter. */
const PAD = 0.13;

const problems: string[] = [];
let clipsChecked = 0;
let bytes = 0;
let seconds = 0;

function checkClip(dir: string, where: string, clip: VoiceClip | undefined, text: string, file: string) {
  if (!clip) return void problems.push(`${where}: no clip for "${text}"`);
  if (clip.file !== file) problems.push(`${where}: the manifest names ${clip.file}, expected ${file}`);
  if (clip.said !== text) problems.push(`${where}: the clip says "${clip.said}" but the script now says "${text}"`);
  const path = join(dir, clip.file);
  if (!existsSync(path)) return void problems.push(`${where}: ${clip.file} is missing`);
  const data = readFileSync(path);
  if (data.length !== clip.bytes || sha(data) !== clip.sha) problems.push(`${where}: ${clip.file} is not the file the manifest describes`);
  const real = mp3Seconds(data);
  if (real === null) problems.push(`${where}: ${clip.file} is not an MP3 file`);
  else if (real < clip.seconds - 0.005 || real > clip.seconds + PAD) problems.push(`${where}: ${clip.file} lasts ${real.toFixed(3)} s, the manifest says ${clip.seconds.toFixed(3)} s`);
  clipsChecked++;
  bytes += data.length;
  seconds += clip.seconds;
}

for (const [slug, chapters] of Object.entries(NARRATED)) {
  const dir = join(root, 'topics', slug, 'voice');
  const { content } = (await import(pathToFileURL(join(root, 'topics', slug, 'content.ts')).href)) as { content: TopicContent };
  if (!existsSync(join(dir, 'manifest.json'))) {
    problems.push(`${slug}: no voice has been made (topics/${slug}/voice/manifest.json is missing)`);
    continue;
  }
  const manifest = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8')) as VoiceManifest;
  const source = manifest.source ?? 'kokoro';
  if (source !== SOURCE || manifest.voice !== NARRATOR.voice || manifest.speed !== NARRATOR.speed || manifest.model !== NARRATOR.model || (SOURCE !== 'elevenlabs' && manifest.dtype !== MODEL.dtype)) {
    problems.push(`${slug}: the clips were made with ${source}: ${manifest.voice} (pace ${manifest.speed}, ${manifest.model}); src/voice.ts now asks for ${SOURCE}: ${NARRATOR.voice} (pace ${NARRATOR.speed}, ${NARRATOR.model})`);
  }
  const narrated = chapters.flatMap((n) => content.chapters[n - 1].shots.filter((s) => !s.sources || !!s.words));
  const takeOf = new Map(chapters.flatMap((n) => content.chapters[n - 1].shots.map((s) => [s.id, n] as const)));
  for (const n of chapters) {
    const t = takeFor(slug, n);
    const had = manifest.takes?.[n];
    if (!t) {
      if (had) problems.push(`${slug} chapter ${n}: the manifest says it was cut from ${had.file}, but src/voice.ts has no take for it`);
      continue;
    }
    if (!had) {
      problems.push(`${slug} chapter ${n}: src/voice.ts has a take for it (${t.file}), but its clips were not cut from one`);
      continue;
    }
    if (had.file !== t.file || had.voice !== t.voice || had.model !== t.model || had.settings !== t.settings || had.made !== t.made || had.missing.join() !== (t.missing ?? []).join())
      problems.push(`${slug} chapter ${n}: the manifest's take (${had.file}, ${had.voice}, ${had.model}) is not the one src/voice.ts describes (${t.file}, ${t.voice}, ${t.model})`);
    const path = join(dir, t.file);
    if (existsSync(path) && sha(readFileSync(path)) !== had.sha) problems.push(`${slug} chapter ${n}: ${t.file} is not the take the clips were cut from`);
  }
  for (const shot of narrated) {
    const take = takeFor(slug, takeOf.get(shot.id)!);
    const clips = manifest.shots[shot.id] ?? [];
    if (take?.missing?.includes(shot.id)) {
      if (clips.length) problems.push(`${slug} ${shot.id}: the take does not say this shot, but the manifest has clips for it`);
      continue;
    }
    // (a shot rewritten since the take is the scratch voice's until the chapter is recorded again)
    const fromTake = !!take && !take.scratch?.includes(shot.id);
    for (const c of clips) if (!!c.take !== fromTake) problems.push(`${slug} ${shot.id}: ${c.file} ${c.take ? 'was cut from a take, but this shot should not be' : 'was not cut from the chapter\'s take'}`);
    const sentences = narratorSays(shot);
    if (clips.length > sentences.length) problems.push(`${slug} ${shot.id}: ${clips.length} clips for ${sentences.length} sentences`);
    sentences.forEach((text, k) => checkClip(dir, `${slug} ${shot.id} sentence ${k + 1}`, clips[k], text, clipName(shot.id, k)));
  }
  for (const id of Object.keys(manifest.shots)) {
    if (!narrated.some((s) => s.id === id)) problems.push(`${slug}: the manifest has clips for ${id}, which is not a narrated shot`);
  }
  const named = new Set(Object.values(manifest.shots).flatMap((clips) => clips.map((c) => c.file)));
  for (const f of readdirSync(dir)) if (f.endsWith('.mp3') && !named.has(f)) problems.push(`${slug}: ${f} is not in the manifest`);

  // the sample page
  const samplesDir = join(dir, 'samples');
  if (existsSync(join(samplesDir, 'samples.json'))) {
    const samples = JSON.parse(readFileSync(join(samplesDir, 'samples.json'), 'utf8')) as VoiceSamples;
    const shots = content.chapters.flatMap((c) => c.shots);
    const lines = (SAMPLE_LINES[slug] ?? []).map(([id, n]) => stripTags(spoken(shots.find((s) => s.id === id)!)[n - 1]));
    for (const { id } of CANDIDATES) {
      lines.forEach((text, k) => checkClip(samplesDir, `${slug} sample ${id} line ${k + 1}`, samples.voices[id]?.[k], text, `${id}-${k + 1}.mp3`));
    }
    if (SOURCE === 'kokoro' && !CANDIDATES.some((c) => c.id === VOICE)) problems.push(`${slug}: the narrator (${VOICE}) is not among the voices on the sample page`);
  }
}

if (problems.length) {
  console.error(`✗ voice check: ${problems.length} problem(s). Run \`npm run voice\` (add --samples for the sample page) to make the clips again.`);
  for (const p of problems) console.error('  - ' + p);
  process.exit(1);
}
console.log(`✓ voice check: ${clipsChecked} clips (${SOURCE === 'manual' ? `manual takes; ${NARRATOR.name} otherwise` : NARRATOR.name}, ${SOURCE}), ${seconds.toFixed(0)} s, ${(bytes / 1000).toFixed(0)} kB; every narrated sentence has its clip, and each lasts what the manifest says`);
