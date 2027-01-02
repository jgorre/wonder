/**
 * The narrator.
 *
 * The voice is made on a developer's machine by `npm run voice` (scripts/voice.ts) and
 * committed as small sound files, one a sentence. Nothing is synthesised in the viewer's
 * browser. See docs/decisions/003-narration.md.
 *
 * SOURCE is the one switch between the narrators:
 *   'manual'      takes recorded by hand (a whole chapter in one file, see MANUAL), cut here
 *                 into sentences; a chapter with no take is narrated by Kokoro;
 *   'elevenlabs'  a hosted voice through its API (needs ELEVENLABS_API_KEY in .env, a paid
 *                 plan for library voices, and spends credits);
 *   'kokoro'      the open Kokoro model, run on this machine: free, the fallback.
 * Change it, then run `npm run voice`.
 */
import { spoken, stripTags } from './engine/util';

export const SOURCE = 'manual' as 'manual' | 'elevenlabs' | 'kokoro';

/** A take recorded by hand: one chapter, its sentences in order, in one sound file. */
export interface ManualTake {
  /** The take, under topics/<slug>/voice/. Kept out of git (too large): it lives on the machine that made it. */
  file: string;
  /** Who made it, where, and how: a record, so the take can be made again. */
  service: string;
  voice: string;
  model: string;
  settings: string;
  made: string;
  /** Shots of the chapter the take does not say. They get no clip and play with their words only. */
  missing?: string[];
  /**
   * Shots whose words have changed since the take was made: the scratch voice (Kokoro) says them
   * until the chapter is recorded again. The take still says the old words there, so it cannot be
   * cut again while a shot is listed; its other clips are kept as they are.
   */
  scratch?: string[];
  /**
   * Sentences both recognisers hear as something else although the take says them right, by
   * clip ('2.4-3'): what they write instead (a list, if the two write it differently). Each is a listened-for exception, not a loosened check.
   */
  heardAs?: Record<string, string | string[]>;
}

/** cattle-drive's takes, chapter by chapter, where one needs a note. */
const EXTRA: Record<number, Partial<ManualTake>> = {
  // 1.4's one word ("Guess.") is not in the take
  1: { missing: ['1.4'] },
  // "minds the" with a soft d (as in Danny's take); to confirm by ear at the quick listen
  2: { heardAs: { '2.4-3': 'And a wrangler mines the horse herd.' } },
  // "drowned too": the d runs into the t; to confirm by ear at the quick listen
  4: { heardAs: { '4.4-1': 'Sometimes riders drown too.' } },
};

/** bank's takes, chapter by chapter, where one needs a note. */
const BANK: Record<number, Partial<ManualTake>> = {
  // 1.5's one word ("Guess.") was not in the text the take was made from
  1: { missing: ['1.5'] },
  // "Banks" with a hummed b (voiced, no hiss of a "th"; whisper-medium hears "Banks"), and
  // "promise to", which sounds the same as "promised to"; to confirm by ear at Jordan's listen
  2: { heardAs: { '2.1-2': "Thanks don't print money.", '2.3-4': ['And you promised to pay the bank $10,000 back, almost always with interest.', 'And you promised to pay the bank 10,000 back, almost always with interest.'] } },
  // rewritten 2027-01-01, after the takes (which were made when these chapters were 4 and 5)
  5: { scratch: ['5.1'] },
  6: { scratch: ['6.3'] },
};

/** The takes recorded by hand, by topic and chapter (from 1). Used when SOURCE is 'manual'. */
export const MANUAL: Record<string, Record<number, ManualTake>> = {
  'ai-chip': {
    1: {
      file: 'manual/ch1-danny.wav',
      service: 'ElevenLabs website, free plan',
      voice: 'Danny',
      model: 'eleven_v4',
      settings: 'stability 50, similarity 75',
      made: '2026-12-13',
      // 1.5's one word ("Guess.") was not in the text the take was made from
      missing: ['1.5'],
    },
  },
  // The topic's one narrator: Lauren, whole-chapter takes, all with the same voice and settings.
  // Chapter 4 is new (2027-01-01) and has no take yet: Kokoro says it.
  bank: Object.fromEntries(
    [1, 2, 3, 5, 6].map((n) => [
      n,
      { file: `manual/ch${n}-lauren.wav`, service: 'ElevenLabs website', voice: 'Lauren', model: 'not recorded', settings: 'not recorded', made: '2026-12-26', ...BANK[n] },
    ]),
  ),
  // The topic's one narrator: Spuds Oxley, whole-chapter takes made on the ElevenLabs website on
  // 2026-12-15, with no performance tags and stability at 100. (Danny's takes of Chapters 1-2,
  // and Kokoro for 3-5, are in git history.)
  'cattle-drive': Object.fromEntries(
    [1, 2, 3, 4, 5].map((n) => [
      n,
      { file: `manual/ch${n}-spuds.wav`, service: 'ElevenLabs website', voice: 'Spuds Oxley', model: 'not recorded', settings: 'stability 100, no performance tags', made: '2026-12-15', ...EXTRA[n] },
    ]),
  ),
};

/**
 * The ElevenLabs narrator: the voice (by its id, with its name for people) and the model.
 * `stitching` says whether the model accepts the request ids of neighbouring clips when one
 * sentence is made again (ElevenLabs: "Request stitching is not available for the eleven_v3
 * model"); without it, the neighbouring sentences' text is sent instead.
 */
export const ELEVENLABS = { voice: 'klk1EIvBNZXZ2vDZxoLF', name: 'Danny', model: 'eleven_v3', stitching: false } as const;

/** The Kokoro narrator. `#/voices` plays the Kokoro candidates side by side. */
export const VOICE = 'am_michael';

/** Speaking pace: 1 is the voice's own. */
export const SPEED = 1;

/** The model the voice comes from, and how its weights are stored (fp32 is the unquantised one). */
export const MODEL = { id: 'onnx-community/Kokoro-82M-v1.0-ONNX', dtype: 'fp32' } as const;

/**
 * Which chapters have a voice so far, by topic. Chapters count from 1 in the order of the topic's
 * content, an interlude included: chip's 4 is its interlude, and its 5 is the script's Chapter 3.
 */
export const NARRATED: Record<string, number[]> = { 'ai-chip': [1, 2, 3, 4, 5, 6, 7], chip: [1, 2, 3, 4, 5, 6, 7], 'chip-v3': [1, 2, 3, 4, 5, 6, 7], 'cattle-drive': [1, 2, 3, 4, 5], bank: [1, 2, 3, 4, 5, 6] };

/** The voices offered on the sample page, with how Kokoro's own voice list describes each. */
export const CANDIDATES: { id: string; who: string }[] = [
  { id: 'af_heart', who: 'American, female' },
  { id: 'af_bella', who: 'American, female' },
  { id: 'am_michael', who: 'American, male' },
  { id: 'am_fenrir', who: 'American, male' },
  { id: 'bf_emma', who: 'British, female' },
  { id: 'bm_george', who: 'British, male' },
];

/** The sentences each candidate reads on the sample page: [shot, sentence number from 1]. */
export const SAMPLE_LINES: Record<string, [string, number][]> = {
  'ai-chip': [
    ['1.1', 3],
    ['1.2', 2],
    ['1.4', 3],
    ['1.6', 2],
  ],
};

/**
 * The narrator in use: what the manifest of a topic's clips must say. With manual takes, this
 * is the Kokoro voice that narrates any chapter without a take; the takes are listed apart.
 */
export const NARRATOR =
  SOURCE === 'elevenlabs'
    ? { source: SOURCE, voice: ELEVENLABS.voice as string, name: ELEVENLABS.name as string, model: ELEVENLABS.model as string, speed: 1 }
    : { source: SOURCE, voice: VOICE as string, name: VOICE as string, model: MODEL.id as string, speed: SPEED };

/** The manual take for a chapter, if manual takes are in use and that chapter has one. */
export const takeFor = (slug: string, chapter: number): ManualTake | undefined => (SOURCE === 'manual' ? MANUAL[slug]?.[chapter] : undefined);

/**
 * What the narrator in use is given for a shot, a sentence at a time. ElevenLabs gets the
 * script's audio tags ([curious]); Kokoro would read them out, so for Kokoro they are removed.
 * A manual take was given the tags too, but they are not spoken, so its clips say the text without them.
 */
export function narratorSays(shot: { words: string; say?: string }, source: string = SOURCE): string[] {
  return source === 'elevenlabs' ? spoken(shot) : spoken(shot).map(stripTags);
}
