/**
 * The narrator.
 *
 * The voice is made on a developer's machine by `npm run voice` (scripts/voice.ts), with the
 * open Kokoro text-to-speech model, and committed as small sound files, one a sentence. Nothing
 * is synthesised in the viewer's browser. See docs/decisions/003-narration.md.
 *
 * To change the narrator: change VOICE, then run `npm run voice`. `#/voices` plays the
 * candidates side by side.
 */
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
