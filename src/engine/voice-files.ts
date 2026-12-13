/**
 * The narrator's files, as `npm run voice` leaves them in topics/<slug>/voice/: one clip a
 * sentence, and a manifest that names each clip, the words it says and how long it lasts.
 * Shared by the script that makes them, the check that verifies them, and the player.
 */

/** Speech, one channel, at this many kilobits a second: about 6 kB for each second spoken. */
export const BITRATE = 48;

/** The file for sentence `k` (from 0) of a shot: "1.4-3.mp3". */
export const clipName = (shot: string, k: number) => `${shot}-${k + 1}.mp3`;

export interface VoiceClip {
  file: string;
  /** What the narrator says: the sentence itself, or its spoken form from the script's Say line. */
  said: string;
  /** How long the clip lasts. */
  seconds: number;
  bytes: number;
  /** The start of the file's SHA-256, so a clip that has been swapped or damaged is noticed. */
  sha: string;
  /** Hosted narrator only: a fingerprint of the spoken text, the voice and the model. Unchanged means never made again. */
  key?: string;
  /** Hosted narrator only: the id of the request that made this clip (a whole-chapter take shares one), and when. */
  request?: string;
  made?: string;
  /** Cut from a manual take: where in the chapter's take the clip begins and ends (seconds). */
  take?: { start: number; end: number };
}

/** A chapter's manual take, as the manifest records it. */
export interface VoiceTake {
  /** Under the topic's voice folder; not in git. */
  file: string;
  /** The start of the take's SHA-256: a different take means the clips are cut again. */
  sha: string;
  seconds: number;
  service: string;
  voice: string;
  model: string;
  settings: string;
  made: string;
  /** Shots the take does not say. */
  missing: string[];
}

export interface VoiceManifest {
  /** 'kokoro' (also when absent), 'elevenlabs' or 'manual'. With 'manual', the fields below describe the Kokoro voice of any chapter without a take. */
  source?: string;
  /** 'manual' only: the chapters cut from a take recorded by hand, by chapter number. */
  takes?: Record<string, VoiceTake>;
  model: string;
  /** Kokoro only: how the weights are stored, and the package that ran them. */
  dtype?: string;
  package?: string;
  voice: string;
  /** The voice's name for people, where its id is not one. */
  name?: string;
  speed: number;
  format: string;
  /** Shot id -> its clips, one a sentence, in order. */
  shots: Record<string, VoiceClip[]>;
}

/** The voice-sample page's clips: the same lines in each candidate voice. */
export interface VoiceSamples {
  model: string;
  dtype: string;
  package: string;
  speed: number;
  lines: { shot: string; sentence: number; text: string }[];
  /** Voice id -> one clip a line. */
  voices: Record<string, VoiceClip[]>;
}

/**
 * The clips the player needs, from a manifest and the addresses the bundler gave its files
 * (`import.meta.glob('./voice/*.mp3', { eager: true, query: '?url', import: 'default' })`).
 * A shot is left out unless every one of its clips is there.
 */
export function clipsOf(manifest: VoiceManifest, urls: Record<string, string>): Record<string, { url: string; seconds: number }[]> {
  const byFile = new Map(Object.entries(urls).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1), url]));
  const out: Record<string, { url: string; seconds: number }[]> = {};
  for (const [shot, clips] of Object.entries(manifest.shots)) {
    if (clips.every((c) => byFile.has(c.file))) out[shot] = clips.map((c) => ({ url: byFile.get(c.file)!, seconds: c.seconds }));
  }
  return out;
}
