/**
 * Cuts a take recorded by hand (one chapter, its sentences in order, in one sound file) into
 * the narrator's clips, one a sentence, at the sentences' own boundaries. Used by
 * `npm run voice` when SOURCE is 'manual' (src/voice.ts). Everything runs on this machine.
 *
 * How the cuts are found:
 *   1. Where the words are. Whisper (the speech recogniser `npm run voice -- --listen` already
 *      uses, run locally through transformers.js) writes down the take with the time of every
 *      word.
 *   2. Which words are which sentence. What it heard is aligned word by word against the
 *      sentences we know were said (an edit-distance alignment that forgives a recogniser's
 *      spelling of numbers: "336" for "three hundred and thirty-six").
 *   3. Where the quiet is. A recogniser's word times are only roughly right, so each boundary
 *      is moved into the pause between the two sentences, measured from the sound itself:
 *      the longest stretch below speech level between the end of one sentence's last word and
 *      the start of the next one's first. The clip before ends a short tail after its last
 *      sound; the clip after starts a short lead before its first; neither crosses the middle
 *      of the pause. A boundary with no pause is refused, not guessed.
 *   4. Checked. Every clip must start and end in that quiet, and two different recognisers
 *      must each hear it, on its own, as exactly its sentence: nothing cut off, nothing of a
 *      neighbour.
 */
import { readFileSync } from 'node:fs';

// ------------------------------------------------------------ sound in, sound out

/** A WAV file's samples, one channel (two are averaged), as numbers from -1 to 1. 16-bit PCM or 32-bit float. */
export function readWav(path: string): { pcm: Float32Array; rate: number } {
  const buf = readFileSync(path);
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') throw new Error(`${path} is not a WAV file`);
  let p = 12;
  let fmt: { format: number; channels: number; rate: number; bits: number } | null = null;
  let data: Buffer | null = null;
  while (p + 8 <= buf.length) {
    const id = buf.toString('ascii', p, p + 4);
    const len = buf.readUInt32LE(p + 4);
    if (id === 'fmt ') fmt = { format: buf.readUInt16LE(p + 8), channels: buf.readUInt16LE(p + 10), rate: buf.readUInt32LE(p + 12), bits: buf.readUInt16LE(p + 22) };
    if (id === 'data') data = buf.subarray(p + 8, Math.min(buf.length, p + 8 + len));
    p += 8 + len + (len & 1);
  }
  if (!fmt || !data) throw new Error(`${path}: no sound in it`);
  const float = fmt.format === 3 && fmt.bits === 32;
  if (!float && !(fmt.format === 1 && fmt.bits === 16)) throw new Error(`${path}: ${fmt.bits}-bit format ${fmt.format}; only 16-bit PCM and 32-bit float are read`);
  const size = fmt.bits / 8;
  const n = Math.floor(data.length / size / fmt.channels);
  const pcm = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let c = 0; c < fmt.channels; c++) {
      const at = (i * fmt.channels + c) * size;
      s += float ? data.readFloatLE(at) : data.readInt16LE(at) / 32768;
    }
    pcm[i] = s / fmt.channels;
  }
  return { pcm, rate: fmt.rate };
}

/** Change the sample rate, with a proper low-pass first (a windowed sinc), so nothing aliases. */
export function resample(x: Float32Array, from: number, to: number): Float32Array {
  if (from === to) return x.slice();
  const ratio = to / from;
  const fc = 0.5 * Math.min(1, ratio) * 0.94; // cut-off, in cycles per input sample: just below the lower Nyquist
  const half = Math.ceil(16 / Math.min(1, ratio)); // taps either side, in input samples
  const out = new Float32Array(Math.floor(x.length * ratio));
  for (let n = 0; n < out.length; n++) {
    const t = n / ratio;
    const a = Math.max(0, Math.ceil(t - half));
    const b = Math.min(x.length - 1, Math.floor(t + half));
    let sum = 0;
    let weight = 0;
    for (let j = a; j <= b; j++) {
      const d = t - j;
      const sinc = d === 0 ? 1 : Math.sin(2 * Math.PI * fc * d) / (2 * Math.PI * fc * d);
      const w = 0.42 + 0.5 * Math.cos((Math.PI * d) / half) + 0.08 * Math.cos((2 * Math.PI * d) / half); // Blackman
      sum += x[j] * sinc * w;
      weight += sinc * w;
    }
    out[n] = weight ? sum / weight : 0;
  }
  return out;
}

// ------------------------------------------------------------ loudness

/** Loudness is measured in 10 ms steps, each over the 30 ms around it. */
const STEP = 0.01;
/** Louder than this (dB below full scale) is speech, or a breath. The take's quiet between sentences sits near -50 (or is digital silence, near -85). */
const SPEECH_DB = -44;
/** The shortest quiet that counts as a pause between two sentences. */
const MIN_PAUSE = 0.12;
/** Kept before a sentence's first sound and after its last, if the pause allows (never past its middle). */
const LEAD = 0.06;
const TAIL = 0.16;
/** Fades, so no clip starts or stops with a click. */
const FADE_IN = 0.01;
const FADE_OUT = 0.04;

function levels(pcm: Float32Array, rate: number): Float32Array {
  const step = Math.round(STEP * rate);
  const out = new Float32Array(Math.ceil(pcm.length / step));
  for (let f = 0; f < out.length; f++) {
    const a = Math.max(0, (f - 1) * step);
    const b = Math.min(pcm.length, (f + 2) * step);
    let s = 0;
    for (let i = a; i < b; i++) s += pcm[i] * pcm[i];
    out[f] = 10 * Math.log10(s / Math.max(1, b - a) + 1e-12);
  }
  return out;
}

/** The loudest 10 ms (dB) within [a, b) seconds of the raw sound. */
function peakLevel(pcm: Float32Array, rate: number, a: number, b: number): number {
  const step = Math.round(STEP * rate);
  let top = -120;
  for (let i = Math.max(0, Math.round(a * rate)); i + step <= Math.min(pcm.length, Math.round(b * rate)); i += Math.max(1, step >> 1)) {
    let s = 0;
    for (let j = 0; j < step; j++) s += pcm[i + j] * pcm[i + j];
    top = Math.max(top, 10 * Math.log10(s / step + 1e-12));
  }
  return top;
}

// ------------------------------------------------------------ words

type Asr = (pcm: Float32Array, options?: Record<string, unknown>) => Promise<unknown>;
const recognisers = new Map<string, Asr>();
async function recogniser(id: string, dtype?: string): Promise<Asr> {
  if (!recognisers.has(id)) {
    const { pipeline } = await import('@huggingface/transformers');
    recognisers.set(id, (await pipeline('automatic-speech-recognition', id, dtype ? { dtype: dtype as 'q8' } : {})) as unknown as Asr);
  }
  return recognisers.get(id)!;
}
/** The recogniser that times the words, and the two that check the clips. */
const TIMER = { id: 'Xenova/whisper-small.en', dtype: 'q8' };
const LISTENERS: { id: string; dtype?: string }[] = [TIMER, { id: 'Xenova/whisper-base.en' }];

const NUMBER_WORDS = new Set('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million billion trillion and'.split(' '));
const TEENS = 'eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const DECADES = 'twenties thirties forties fifties sixties seventies eighties nineties'.split(' ');
/** A recogniser's way of writing numbers undone: "3,000" is 3000, "$40" is "40 dollars", "$40 billion" is "40 billion dollars", "3%" is "3 percent", "1930s" is "nineteen thirties". */
const tokens = (s: string) =>
  s.toLowerCase().replace(/(\d),(?=\d{3})/g, '$1').replace(/\$(\d+)( (?:thousand|million|billion|trillion)\b)?/g, '$1$2 dollars').replace(/%/g, ' percent').replace(/\b(1[1-9])([2-9])0s\b/g, (_, c: string, d: string) => `${TEENS[+c - 11]} ${DECADES[+d - 2]}`).replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
const numeric = (w: string) => /^\d+$/.test(w);

/** How unlike a word we expect is from one the recogniser wrote: 0 the same, 1 different. */
function unlike(want: string, heard: string): number {
  if (want === heard) return 0;
  if (numeric(heard) && NUMBER_WORDS.has(want)) return 0.3;
  if (want.length >= 4 && heard.length >= 4 && editDistance(want, heard) <= 1) return 0.5;
  return 1;
}
function editDistance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

/**
 * "three hundred and thirty six billion" -> "336 billion", "three thousand" -> "3000" and the
 * year "eighteen sixty seven" -> "1867", so a clip heard as digits still matches its words.
 */
function numerals(words: string[]): string[] {
  const UNITS: Record<string, number> = {};
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ').forEach((w, i) => (UNITS[w] = i));
  'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ').forEach((w, i) => (UNITS[w] = 20 + 10 * i));
  const out: string[] = [];
  let n: number | null = null; // the number so far
  let part = 0; // its last group below a thousand
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (w in UNITS) {
      const v = UNITS[w];
      // a year said in two halves: "eighteen" then "sixty" (or "nineteen" "twelve")
      if (n !== null && part === n && part >= 10 && part <= 99 && v >= 10) part = n = n * 100 + v;
      else {
        n = (n ?? 0) + v;
        part += v;
      }
    } else if (w === 'hundred' && n !== null) {
      n += part * 99;
      part *= 100;
    } else if (w === 'thousand' && n !== null) {
      n = n * 1000;
      part = 0;
    } else if (w === 'and' && n !== null && words[i + 1] in UNITS) continue;
    else {
      if (n !== null) out.push(String(n));
      n = null;
      part = 0;
      out.push(w);
    }
  }
  if (n !== null) out.push(String(n));
  return out;
}
/** Two transcripts say the same thing (case, punctuation, a dash and the spelling of numbers aside). */
export const sameWords = (a: string, b: string) => numerals(tokens(a)).join(' ') === numerals(tokens(b)).join(' ');

/** Silence either side, as a recogniser expects, at 16,000 samples a second. */
function forListening(pcm: Float32Array, rate: number): Float32Array {
  const x = resample(pcm, rate, 16000);
  const pad = 0.4 * 16000;
  const out = new Float32Array(x.length + 2 * pad);
  out.set(x, pad);
  return out;
}

/** A word the recogniser heard, and when (seconds in the take). */
type Heard = { w: string; start: number; end: number };

/** The words of one stretch of the take, `from` seconds in. Over 30 s the recogniser works in overlapping chunks and joins them itself. */
async function hearWords(x: Float32Array, from: number): Promise<Heard[]> {
  const asr = await recogniser(TIMER.id, TIMER.dtype);
  const out = (await asr(x, { return_timestamps: 'word', chunk_length_s: 30, stride_length_s: 5 })) as { chunks: { text: string; timestamp: [number, number | null] }[] };
  return out.chunks.flatMap((c) => tokens(c.text).map((w) => ({ w, start: from + c.timestamp[0], end: from + (c.timestamp[1] ?? c.timestamp[0]) })));
}

/** The take in pieces short enough to be heard in one go, each split in the middle of the longest quiet 12 to 26 s in. */
function pieces(pcm: Float32Array, rate: number): { from: number; to: number }[] {
  const db = levels(pcm, rate);
  const total = pcm.length / rate;
  const out: { from: number; to: number }[] = [];
  let from = 0;
  while (total - from > 26) {
    const b = Math.round((from + 26) / STEP);
    let best: [number, number] | null = null;
    for (let f = Math.round((from + 12) / STEP); f < b; f++) {
      if (db[f] >= SPEECH_DB) continue;
      let g = f;
      while (g + 1 < b && db[g + 1] < SPEECH_DB) g++;
      if (!best || g - f > best[1] - best[0]) best = [f, g];
      f = g;
    }
    if (!best) throw new Error(`No quiet between ${(from + 12).toFixed(0)} and ${(from + 26).toFixed(0)} s to split the take at`);
    const to = ((best[0] + best[1] + 1) / 2) * STEP;
    out.push({ from, to });
    from = to;
  }
  return [...out, { from, to: total }];
}

/**
 * Each sentence's first and last word in the take, from the recogniser's word times. If a sentence
 * is not found, the take is heard again in pieces split at its pauses: joining its own chunks, the
 * recogniser can drop several seconds of speech (bank's Chapter 1 lost 28 to 40 s that way).
 */
async function wordTimes(pcm: Float32Array, rate: number, sentences: string[], log: (s: string) => void): Promise<{ start: number; end: number }[]> {
  const x = resample(pcm, rate, 16000);
  try {
    return align(await hearWords(x, 0), sentences);
  } catch (e) {
    const parts = pieces(pcm, rate);
    if (parts.length < 2) throw e;
    log(`  a sentence was not found; hearing the take again in ${parts.length} pieces, split at its pauses…`);
    const heard: Heard[] = [];
    for (const p of parts) heard.push(...(await hearWords(x.slice(Math.round(p.from * 16000), Math.round(p.to * 16000)), p.from)));
    return align(heard, sentences);
  }
}

/** Which of the words heard are which sentence's: its first word's start and its last one's end. */
function align(heard: Heard[], sentences: string[]): { start: number; end: number }[] {
  const want = sentences.flatMap((s, k) => tokens(s).map((w) => ({ w, k })));

  // align the words we expect with the words heard (edit distance; a gap costs less than two mismatches)
  const GAP = 0.7;
  const n = want.length;
  const m = heard.length;
  const cost = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  for (let i = 1; i <= n; i++) cost[i][0] = i * GAP;
  for (let j = 1; j <= m; j++) cost[0][j] = j * GAP;
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++) cost[i][j] = Math.min(cost[i - 1][j] + GAP, cost[i][j - 1] + GAP, cost[i - 1][j - 1] + unlike(want[i - 1].w, heard[j - 1].w));
  const match = new Array<number>(n).fill(-1);
  for (let i = n, j = m; i > 0 && j > 0; ) {
    const u = unlike(want[i - 1].w, heard[j - 1].w);
    if (cost[i][j] === cost[i - 1][j - 1] + u) {
      if (u < 1) match[i - 1] = j - 1;
      i--;
      j--;
    } else if (cost[i][j] === cost[i - 1][j] + GAP) i--;
    else j--;
  }
  return sentences.map((s, k) => {
    const found = want.map((x, i) => (x.k === k ? match[i] : -1)).filter((j) => j >= 0);
    if (!found.length) throw new Error(`The take does not seem to say sentence ${k + 1}, "${s}". If it was left out, list its shot under \`missing\` in MANUAL (src/voice.ts).`);
    return { start: heard[found[0]].start, end: heard[found[found.length - 1]].end };
  });
}

// ------------------------------------------------------------ the cut

export interface Cut {
  text: string;
  /** Where the clip begins and ends in the take (seconds). */
  start: number;
  end: number;
  /** The quiet before and after the sentence's own sound (seconds). */
  quietBefore: number;
  quietAfter: number;
  /** The clip, faded at both ends, at the take's rate. */
  pcm: Float32Array;
  /** Where the sentence's own sound begins and ends (seconds in the take): the clip minus its quiet lead and tail. */
  sound: { from: number; to: number };
  /** What the two recognisers heard in the clip on its own. */
  heard: string[];
  /** Problems found when checking it: empty means clean. */
  problems: string[];
  /** Things worth a listen that are not problems. */
  notes: string[];
}

/** Cut a take into one clip a sentence, and check every clip. */
export async function cutTake(pcm: Float32Array, rate: number, sentences: string[], log: (s: string) => void = console.log, heardAs: (string | string[] | undefined)[] = []): Promise<Cut[]> {
  const total = pcm.length / rate;
  log(`  timing the words (${TIMER.id}, on this machine)…`);
  const words = await wordTimes(pcm, rate, sentences, log);
  const db = levels(pcm, rate);
  const frame = (t: number) => Math.max(0, Math.min(db.length - 1, Math.round(t / STEP)));

  /** The longest quiet stretch between a sentence's last word and the next one's first (with a little slack either side). */
  const pause = (k: number) => {
    const a = frame(words[k].end - 0.3);
    const b = frame(words[k + 1].start + 0.3);
    let best: [number, number] | null = null;
    for (let f = a; f <= b; f++) {
      if (db[f] >= SPEECH_DB) continue;
      let g = f;
      while (g + 1 <= b && db[g + 1] < SPEECH_DB) g++;
      if (!best || g - f > best[1] - best[0]) best = [f, g];
      f = g;
    }
    if (!best || (best[1] - best[0] + 1) * STEP < MIN_PAUSE)
      throw new Error(`No pause between sentence ${k + 1} and ${k + 2} ("…${sentences[k].slice(-24)}" / "${sentences[k + 1].slice(0, 24)}…") near ${words[k].end.toFixed(2)} s: refusing to guess a cut`);
    return { from: best[0] * STEP, to: (best[1] + 1) * STEP };
  };
  const pauses = sentences.slice(1).map((_, k) => pause(k));

  // the take's first and last sounds
  let first = 0;
  while (first < db.length && db[first] < SPEECH_DB) first++;
  let last = db.length - 1;
  while (last > 0 && db[last] < SPEECH_DB) last--;
  const soundFrom = [first * STEP, ...pauses.map((p) => p.to)];
  const soundTo = [...pauses.map((p) => p.from), (last + 1) * STEP];

  const cuts: Cut[] = [];
  for (const [k, text] of sentences.entries()) {
    const before = k ? pauses[k - 1] : { from: 0, to: soundFrom[0] };
    const after = k < pauses.length ? pauses[k] : { from: soundTo[k], to: total };
    const earliest = k ? (before.from + before.to) / 2 : 0;
    const latest = k < pauses.length ? (after.from + after.to) / 2 : total;
    // A take's quiet is not silence: it can blip just above speech level for 10 ms (a breath, the
    // room). If the edge lands on one, it moves to the nearest truly quiet point in the same pause.
    const quietAt = (a: number) => peakLevel(pcm, rate, a, a + 0.02) < SPEECH_DB;
    const settle = (want: number, lo: number, hi: number, at: (t: number) => boolean) => {
      for (let d = 0; d <= 0.15; d += 0.005)
        for (const t of [want - d, want + d]) if (t >= lo && t <= hi && at(t)) return t;
      return want;
    };
    const start = settle(Math.max(soundFrom[k] - LEAD, earliest), earliest, Math.max(earliest, soundFrom[k] - 0.02), quietAt);
    const end = settle(Math.min(soundTo[k] + TAIL, latest), Math.min(latest, soundTo[k] + 0.04), latest, (t) => quietAt(t - 0.02));
    const clip = pcm.slice(Math.round(start * rate), Math.round(end * rate));
    const problems: string[] = [];
    // starts and ends in the quiet: the raw sound in the clip's first and last 20 ms is below speech level
    const head = peakLevel(pcm, rate, start, start + 0.02);
    const tail = peakLevel(pcm, rate, end - 0.02, end);
    if (head >= SPEECH_DB) problems.push(`starts in sound (${head.toFixed(0)} dB)`);
    if (tail >= SPEECH_DB) problems.push(`ends in sound (${tail.toFixed(0)} dB)`);
    const fadeIn = Math.min(clip.length, Math.round(FADE_IN * rate));
    const fadeOut = Math.min(clip.length, Math.round(FADE_OUT * rate));
    for (let i = 0; i < fadeIn; i++) clip[i] *= i / fadeIn;
    for (let i = 0; i < fadeOut; i++) clip[clip.length - 1 - i] *= i / fadeOut;
    cuts.push({ text, start, end, quietBefore: before.to - before.from, quietAfter: after.to - after.from, pcm: clip, sound: { from: soundFrom[k], to: soundTo[k] }, heard: [], problems, notes: [] });
  }

  // every clip, on its own, to two recognisers
  log(`  checking every clip (${LISTENERS.map((l) => l.id).join(', ')})…`);
  const hear = async (x: Float32Array) => {
    const out: string[] = [];
    for (const l of LISTENERS) out.push(((await (await recogniser(l.id, l.dtype))(forListening(x, rate))) as { text: string }).text.trim());
    return out;
  };
  for (const [k, c] of cuts.entries()) {
    c.heard = await hear(c.pcm);
    if (c.heard.some((h) => sameWords(h, c.text))) continue;
    // a sentence listed in the take's `heardAs`: both must hear exactly that (or one of those) instead
    const instead = heardAs[k] === undefined ? [] : [heardAs[k]].flat();
    if (instead.length && c.heard.every((h) => instead.some((x) => sameWords(h, x)))) {
      c.notes.push(`heard as "${instead.join('" / "')}", accepted in MANUAL (src/voice.ts)`);
      continue;
    }
    // A recogniser sometimes makes a word of a breath or a mouth noise in the quiet lead or tail
    // ("It's not in your phone"). That passes only if the sentence's own sound, without the
    // quiet around it, is heard exactly by both, and the extra words sit only at the edges.
    const core = await hear(pcm.slice(Math.round(c.sound.from * rate), Math.round(c.sound.to * rate)));
    const want = numerals(tokens(c.text)).join(' ');
    const atEdges = c.heard.every((h) => ` ${numerals(tokens(h)).join(' ')} `.includes(` ${want} `));
    if (core.every((h) => sameWords(h, c.text)) && atEdges) c.notes.push(`the quiet lead or tail was heard as an extra word; the sentence's own sound alone was heard exactly by both ("${core[0]}")`);
    else c.problems.push(`not heard as exactly this sentence${core.length ? ` (its own sound alone was heard as "${core.join('" / "')}")` : ''}`);
  }
  return cuts;
}
