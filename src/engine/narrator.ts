/**
 * The narrator: plays the voice clips `npm run voice` made, one sentence at a time.
 *
 * It only plays. When each sentence is said is the player's business (it speaks a sentence at
 * the moment its caption would have appeared, and holds the picture if the narrator is still
 * on the sentence before). Nothing is synthesised here: the clips are small files.
 *
 * A browser will not make a sound until the viewer has clicked or pressed something, so the
 * narrator is silent until `unlock()` is called from inside such a gesture (the Start button).
 * Clips are fetched before that, so the first sentence does not wait for the network.
 */

/** One sentence, as the topic hands it to the player. */
export interface Clip {
  url: string;
  seconds: number;
}

interface Loaded {
  bytes: Promise<ArrayBuffer | null>;
  buffer: AudioBuffer | null;
  decoding: boolean;
  failed: boolean;
  /** When it was first asked for, to notice a clip that never arrives. */
  asked: number;
  /** The quiet at the end of the decoded clip, after its last word (seconds). */
  tail: number;
}

/**
 * The quiet at the end of a clip: from the end of its last word to the end of the file. The
 * last word ends with the last 10 ms that rise above 3% of the clip's loudest sample (about -30 dB).
 */
function tailOf(buffer: AudioBuffer): number {
  const d = buffer.getChannelData(0);
  let peak = 0;
  for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
  const win = Math.max(1, Math.round(buffer.sampleRate * 0.01));
  for (let i = d.length - win; i >= 0; i -= win) {
    for (let j = i; j < i + win; j++) if (Math.abs(d[j]) > 0.03 * peak) return buffer.duration - (i + win) / buffer.sampleRate;
  }
  return 0;
}

/** What was said and when, for the recording script's soundtrack (performance.now() milliseconds). */
export interface Spoken {
  url: string;
  at: number;
  seconds: number;
  /** Set if it was cut short: how long it actually played. */
  cut?: number;
}

const now = () => performance.now() / 1000;

/**
 * The browser's sound output: one for the page, shared by every film in turn, because making one can hold
 * everything still for a tenth of a second or more. `speaker` is the narrator who has it now.
 */
let output: AudioContext | null = null;
let speaker: Narrator | null = null;
/** Make it ahead of time, at a moment when nothing is moving. It stays silent until a click (see unlock). */
export function warmSound() {
  try {
    output ??= new AudioContext({ latencyHint: 'interactive' });
  } catch {
    // (no sound here: unlock says so when it is asked)
  }
}

export class Narrator {
  private ac: AudioContext | null = null;
  private clips = new Map<string, Loaded>();
  private playing: { node: AudioBufferSourceNode; gain: GainNode; entry: Spoken; began: number } | null = null;
  /** When the last sentence ended (seconds, performance clock). */
  private ended = -Infinity;
  /** When the last word of the sentence being said, or of the last one said, ends or ended (seconds, performance clock). */
  private wordsEnd = -Infinity;
  private onVisibility = () => {
    // A hidden tab stops drawing, so the picture stops: the voice must stop with it.
    if (!this.ac) return;
    if (document.hidden) void this.ac.suspend();
    else void this.ac.resume();
  };
  readonly log: Spoken[] = [];

  constructor() {
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  /** Call from inside a click or key press. Returns false if this browser cannot play sound at all. */
  unlock(): boolean {
    try {
      this.ac ??= output ??= new AudioContext({ latencyHint: 'interactive' });
      speaker = this;
      if (this.ac.state === 'suspended' && !document.hidden) void this.ac.resume();
    } catch {
      return false;
    }
    for (const [url, c] of this.clips) this.decode(url, c);
    return true;
  }

  get unlocked() {
    return !!this.ac;
  }

  /** Fetch clips ahead of time. Safe to call again and again. */
  preload(clips: Clip[]) {
    for (const { url } of clips) {
      if (this.clips.has(url)) continue;
      const c: Loaded = {
        bytes: fetch(url).then((r) => (r.ok ? r.arrayBuffer() : null), () => null),
        buffer: null,
        decoding: false,
        failed: false,
        asked: now(),
        tail: 0,
      };
      this.clips.set(url, c);
      void c.bytes.then((b) => {
        if (!b) c.failed = true;
      });
      this.decode(url, c);
    }
  }

  private decode(_url: string, c: Loaded) {
    const ac = this.ac;
    if (!ac || c.buffer || c.decoding || c.failed) return;
    c.decoding = true;
    void c.bytes
      .then((b) => (b ? ac.decodeAudioData(b.slice(0)) : null))
      .then(
        (buffer) => {
          c.buffer = buffer;
          if (buffer) c.tail = tailOf(buffer);
          else c.failed = true;
        },
        () => {
          c.failed = true;
        },
      )
      .finally(() => {
        c.decoding = false;
      });
  }

  /** 'ready' to play at once, still 'loading', or 'failed' (missing, unreadable, or far too slow). */
  status(clip: Clip): 'ready' | 'loading' | 'failed' {
    const c = this.clips.get(clip.url);
    if (!c) {
      this.preload([clip]);
      return 'loading';
    }
    if (c.buffer) return 'ready';
    if (c.failed || now() - c.asked > 8) return 'failed';
    return 'loading';
  }

  /** How long a decoded clip really lasts (the check compares this with the manifest). */
  lengthOf(clip: Clip): number | null {
    return this.clips.get(clip.url)?.buffer?.duration ?? null;
  }

  get speaking() {
    return !!this.playing;
  }

  /** True while the browser is actually playing sound (false if it has suspended or closed the output). */
  get running() {
    return this.ac?.state === 'running';
  }

  /** Seconds since the last sentence ended (a long time, if nothing has been said yet). */
  get quietFor() {
    return this.playing ? 0 : now() - this.ended;
  }

  /**
   * Seconds since the last word of the last sentence was said: negative while it is still to
   * come, and a long time if nothing has been said yet. The quiet a clip ends on does not count
   * as speech, so this can pass zero a moment before the clip itself ends.
   */
  get sinceWords() {
    return now() - this.wordsEnd;
  }

  /** Forget the last sentence: the next one need not leave a breath after it (a new shot). */
  fresh() {
    this.ended = -Infinity;
    this.wordsEnd = -Infinity;
  }

  /** Say a clip now. Returns false if it could not start (not ready, or something is being said). */
  say(clip: Clip): boolean {
    const ac = this.ac;
    const loaded = this.clips.get(clip.url);
    const buffer = loaded?.buffer;
    if (!ac || !buffer || this.playing) return false;
    if (ac.state === 'suspended' && !document.hidden) void ac.resume();
    const node = ac.createBufferSource();
    node.buffer = buffer;
    const gain = ac.createGain();
    node.connect(gain).connect(ac.destination);
    const entry: Spoken = { url: clip.url, at: performance.now(), seconds: buffer.duration };
    const playing = { node, gain, entry, began: now() };
    node.onended = () => {
      if (this.playing === playing) {
        this.playing = null;
        this.ended = now();
      }
    };
    this.playing = playing;
    this.wordsEnd = playing.began + buffer.duration - (loaded?.tail ?? 0);
    this.log.push(entry);
    node.start();
    return true;
  }

  /** Stop whatever is being said, on a short fade so it never ends with a click. */
  stop(fade = 0.09) {
    const p = this.playing;
    if (!p || !this.ac) return;
    this.playing = null;
    this.ended = now();
    this.wordsEnd = Math.min(this.wordsEnd, this.ended);
    p.entry.cut = now() - p.began;
    p.node.onended = null;
    const t = this.ac.currentTime;
    try {
      p.gain.gain.setValueAtTime(p.gain.gain.value, t);
      p.gain.gain.linearRampToValueAtTime(0, t + fade);
      p.node.stop(t + fade + 0.02);
    } catch {
      p.node.disconnect();
    }
  }

  destroy() {
    this.stop(0);
    document.removeEventListener('visibilitychange', this.onVisibility);
    // (unless the next film has it already)
    if (speaker === this) {
      void this.ac?.suspend();
      speaker = null;
    }
    this.ac = null;
    this.clips.clear();
  }
}
