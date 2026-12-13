/**
 * The narrator.
 *
 * The voice is made on a developer's machine by `npm run voice` (scripts/voice.ts) and
 * committed as small sound files, one a sentence. Nothing is synthesised in the viewer's
 * browser. See docs/decisions/003-narration.md.
 *
 * SOURCE is the one switch between the two narrators:
 *   'elevenlabs'  a hosted voice (needs ELEVENLABS_API_KEY in .env, and spends credits);
 *   'kokoro'      the open Kokoro model, run on this machine: free, the fallback.
 * Change it, then run `npm run voice`.
 */
import { spoken, stripTags } from './engine/util';

export const SOURCE = 'kokoro' as 'elevenlabs' | 'kokoro';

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

/** Which chapters have a voice so far, by topic (chapters count from 1). */
export const NARRATED: Record<string, number[]> = { 'ai-chip': [1] };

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

/** The narrator in use: what the manifest of a topic's clips must say. */
export const NARRATOR =
  SOURCE === 'elevenlabs'
    ? { source: SOURCE, voice: ELEVENLABS.voice as string, name: ELEVENLABS.name as string, model: ELEVENLABS.model as string, speed: 1 }
    : { source: SOURCE, voice: VOICE as string, name: VOICE as string, model: MODEL.id as string, speed: SPEED };

/**
 * What the narrator in use is given for a shot, a sentence at a time. ElevenLabs gets the
 * script's audio tags ([curious]); Kokoro would read them out, so for Kokoro they are removed.
 */
export function narratorSays(shot: { words: string; say?: string }, source: string = SOURCE): string[] {
  return source === 'elevenlabs' ? spoken(shot) : spoken(shot).map(stripTags);
}
