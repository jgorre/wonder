import './style.css';
import { Player, type ShowMode } from './engine/player';
import { setReducedMotion } from './engine/motion';
import { setCaptionMode } from './engine/captions';
import { CanvasSurface } from './engine/canvas';
import { Home } from './home';
import { findTopic, topics } from './topics';

/**
 * Routes (hash-based, so the build works from any static host):
 *   #/                      the homepage: the Question Wall (src/home)
 *   #/<slug>                a topic, from its first shot
 *   #/<slug>/<shot>         a shot, e.g. #/ai-chip/4.5
 *   #/spike                 the style spike: Lumen and Diorama side by side
 *   #/engine-selftest       the engine's self-test for canvas scenes (dev server only)
 * Options for looking at a single frame:
 *   ?t=end | ?t=2.5         freeze the shot at its end or at a time in seconds
 *   ?demo=0.5               put its touch moment in a sample state
 *   ?hud=0                  hide words and chrome      ?debug=1  show the script's Screen line
 *   ?rm=1                   behave as if the system asked for reduced motion
 *   #/voices                the narrator's candidate voices, side by side
 *   #/kit                   the house kit: every block of src/engine/house-kit in motion (docs/house-kit.md)
 * Opened from its card on the wall, a topic begins at once, with sound (or as the viewer last had it). Opened
 * by its address, a narrated topic first asks "Start" (with sound) or "Read instead". To skip the question:
 *   ?sound=off              read instead (there is no sound=on: a browser plays nothing before a click)
 * How the words are shown (captions.ts): the original pacing by default.
 *   ?captions=new           one sentence per beat, for comparison (no voice; ?captions=old to go back)
 * Both work after the address (/?sound=off#/ai-chip/1.1) or after the route (#/ai-chip/1.1?sound=off).
 */
const app = document.getElementById('app')!;
let player: Player | null = null;
let playerSlug = '';

/** This visit came through the wall, so the entry before this one in the browser's history is the wall. */
let throughWall = false;
/** The sound as the viewer last left it, for the next film they open. */
let soundWas = true;

/** A card was clicked. (Straight from the click, not by way of `hashchange`: only a click may start sound.) */
const home = new Home(app, (slug) => {
  history.pushState(null, '', `#/${slug}`);
  throughWall = true;
  route();
});

/** Back to the wall, as the browser's own back button would. */
function toWall() {
  if (throughWall) history.back();
  else {
    history.replaceState(null, '', '#/');
    route();
  }
}

function parseHash() {
  const [path, query = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const [slug, shot] = path.split('/').filter(Boolean);
  return { slug, shot, params: new URLSearchParams(query) };
}

let disposeSpike: (() => void) | null = null;
let disposeVoices: (() => void) | null = null;
let disposeKit: (() => void) | null = null;
let captionsSet = false;

function route() {
  const { slug, shot, params } = parseHash();
  // The style spike is a comparison tool, not a topic. It loads only when asked for.
  if (slug === 'spike') {
    player?.destroy();
    player = null;
    playerSlug = '';
    home.hide();
    document.title = 'Style spike · iWonder';
    if (!disposeSpike) {
      disposeSpike = () => {};
      void import('./spike/index').then((m) => {
        if (disposeSpike) disposeSpike = m.renderSpike(app);
      });
    }
    return;
  }
  disposeSpike?.();
  disposeSpike = null;
  // The voice-sample page: the same sentences in each candidate voice, to pick the narrator by ear.
  if (slug === 'voices') {
    player?.destroy();
    player = null;
    playerSlug = '';
    home.hide();
    document.title = 'Voices · iWonder';
    if (!disposeVoices) {
      disposeVoices = () => {};
      void import('./voices').then((m) => {
        if (disposeVoices) disposeVoices = m.renderVoices(app);
      });
    }
    return;
  }
  disposeVoices?.();
  disposeVoices = null;
  // The house kit's demo page: every block a new topic starts from, on a loop.
  if (slug === 'kit') {
    player?.destroy();
    player = null;
    playerSlug = '';
    home.hide();
    document.title = 'House kit · iWonder';
    if (!disposeKit) {
      disposeKit = () => {};
      void import('./kit-demo').then((m) => {
        if (disposeKit) disposeKit = m.renderKit(app);
      });
    }
    return;
  }
  disposeKit?.();
  disposeKit = null;
  const topic = slug ? findTopic(slug) : undefined;
  if (params.has('rm')) setReducedMotion(params.get('rm') === '1');
  const captions = params.get('captions') ?? new URLSearchParams(location.search).get('captions');
  if (captions && !captionsSet) {
    // (once: after that the M key decides, and stepping through shots must not undo it)
    captionsSet = true;
    setCaptionMode(captions === 'old' || captions === 'flow' ? 'flow' : 'beats');
  }
  const soundParam = params.get('sound') ?? new URLSearchParams(location.search).get('sound');
  const sound = soundParam === 'off' || soundParam === '0' ? false : null;

  if (!topic) {
    document.title = 'iWonder';
    throughWall = false;
    const leaving = player;
    if (!leaving) {
      void home.show();
      return;
    }
    player = null;
    soundWas = leaving.soundOn ?? soundWas;
    leaving.rest();
    void home.close(playerSlug, () => leaving.destroy());
    playerSlug = '';
    return;
  }

  const t = params.get('t');
  if (!player || playerSlug !== topic.content.slug) {
    // From the wall the film grows out of its card; it waits there until the card has grown.
    const grows = home.up && home.has(topic.content.slug) && t === null;
    player?.destroy();
    if (!grows) home.direct();
    playerSlug = topic.content.slug;
    const film = (player = new Player(home.film, topic, {
      sound,
      onExit: toWall,
      onShot: (id) => {
        const target = `#/${playerSlug}/${id}`;
        // replaceState: stepping through shots should not fill the browser history.
        if (location.hash.split('?')[0] !== target) history.replaceState(null, '', target);
      },
    }));
    document.title = `${topic.content.title} · iWonder`;
    if (grows) {
      const at = shot ? Math.max(0, film.indexOf(shot)) : 0;
      // (the browser's forward button: the wall is behind this entry too)
      throughWall = true;
      // sound needs a click somewhere on this page: without one yet, the film asks as it does when opened by its address
      if (navigator.userActivation?.hasBeenActive ?? true) film.ready(sound ?? soundWas, at);
      home.open(playerSlug, at === 0, (from) => film.begin(at, from));
      return;
    }
  }
  // (still waiting for its card to grow)
  if (!player.begun && home.growing) return;

  const index = shot ? Math.max(0, player.indexOf(shot)) : 0;
  const mode: ShowMode = t === null ? 'play' : t === 'end' ? Number.MAX_VALUE : Number(t);
  if (params.get('hud') === '0') player.setHud(false);
  if (params.get('debug') === '1') player.setDebug(true);
  player.show(index, mode);
  const demo = params.get('demo');
  if (demo !== null) player.demo(Number(demo));
}

window.addEventListener('hashchange', route);
route();

/** Hooks for the screenshot loop and the headless walkthrough (see /scripts). */
const api = {
  topics: () =>
    topics.map((t) => ({
      slug: t.content.slug,
      title: t.content.title,
      hidden: !!t.content.hidden,
      shots: t.content.chapters.flatMap((c, chapter) =>
        c.shots.map((s) => ({ id: s.id, chapter, touch: s.touch?.kind ?? null, hasScene: !!s.sources || s.id in t.scenes })),
      ),
    })),
  state: () => (player?.begun ? player.state() : null),
  /** Open a shot frozen at `at` seconds ('end' for its finished state). */
  freeze: (id: string, at: number | 'end' = 'end') => {
    if (!player) return null;
    player.decide();
    player.show(player.indexOf(id), at === 'end' ? Number.MAX_VALUE : at);
    return player.state();
  },
  /** Play a shot in real time, entering from the previous shot the way a viewer would. */
  play: (id: string) => {
    if (!player) return null;
    player.decide();
    const i = player.indexOf(id);
    if (i > 0) {
      player.show(i - 1, 'end');
      player.next();
    } else player.show(0, 'play');
    return player.state();
  },
  /** Play a shot from its start, with no shot before it (the style spike's motion tab). */
  start: (id: string) => {
    if (!player) return null;
    player.decide();
    player.show(player.indexOf(id), 'play');
    return player.state();
  },
  /** Carry on, in real time, from wherever `freeze` left the shot. */
  resume: () => player?.resume(),
  demo: (p: number) => player?.demo(p),
  /** Switch how the words are shown ('beats' or 'flow'), and play the current shot again. */
  captions: (mode: 'beats' | 'flow') => player?.setCaptions(mode),
  /** Freeze the current shot at a moment of its timeline with the film's clock held where it is told: what moves between two such frames is the shot's own motion, not its idling. */
  hold: (time: number, film: number) => player?.seek(time, film),
  /** Answer the start screen the way a viewer would: true for "Start" (with sound), false for "Read instead". */
  choose: (sound: boolean) => player?.choose(sound),
  /** Sound on or off (the S key), and the words shown (the default) or hidden while they are narrated (the C key). */
  sound: (on: boolean) => player?.setSound(on),
  showCaptions: (on: boolean) => player?.setCaptionsOn(on),
  /** What the narrator has said so far and when (performance.now() milliseconds): the recording's soundtrack. */
  spoken: () => player?.spoken() ?? [],
  /** How long each of the current shot's clips lasts once the browser has decoded it. */
  clipLengths: () => player?.clipLengths() ?? [],
  /** Canvas scenes: how long recent frames took to paint (the performance check). */
  paint: (reset = false) => player?.paintStats(reset) ?? null,
  /** Make every canvas paint take at least this long (the performance check's own test). */
  handicap: (ms: number) => {
    CanvasSurface.handicapMs = ms;
  },
};
declare global {
  interface Window {
    __explainer: typeof api;
  }
}
window.__explainer = api;
