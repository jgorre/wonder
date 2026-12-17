/**
 * Plays the narrated chapters in a real browser, the way a viewer gets them, and checks the
 * voice in use and the "your turn" cue.
 *
 *   npm run check:narration             every narrated chapter (src/voice.ts)
 *   npm run check:narration chip        one topic
 *   npm run check:narration -- --quick  only the first two shots of each part (while working)
 *
 * It answers the start screen with "Start" and watches every narrated shot, twenty times a
 * second, to its end. It fails unless:
 *   - every sentence has a clip the browser can decode, and each lasts what the manifest says;
 *   - every sentence is spoken, in order, at the moment its caption appears in the original
 *     pacing (never before), or as soon as the narrator has finished the sentence before;
 *   - the narrator is never cut off and never talks over the next sentence; where a sentence
 *     runs past its time, the shot's timeline waits for it;
 *   - each sentence's words are on screen while it is spoken (C turns them off);
 *   - each shot waits at its end;
 *   - the "your turn" cue (the large arrow at the right-hand side) shows, breathes and can be
 *     clicked only while the shot is waiting: never while it plays or the narrator speaks;
 *   - the cue lights about half a second after the last narrated word (ARROW_AFTER_WORDS in the
 *     player), whether or not the picture is still moving; what still moves plays on under the
 *     arrow at its own pace, never stopped or jumped (a touch moment, and a shot with no
 *     narration, still wait as before);
 *   - a guess, once locked in, plays its reveal and the film moves on by itself, without the cue
 *     ever asking for a press.
 * Then: → in mid-shot finishes the shot, stops the narrator and shows the words; S turns the
 * sound off and on; C hides the words and shows them again; "Read instead" plays the original captioned film in
 * silence, each caption arriving at its original moment; and the same with reduced motion.
 *
 * (The narrator really speaks in the page; nothing is sent to the speakers.)
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Page } from '@playwright/test';
import { createServer } from 'vite';
import type { VoiceManifest } from '../src/engine/voice-files';
import { NARRATED } from '../src/voice';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const quick = process.argv.includes('--quick');
const onlySlug = process.argv.slice(2).find((a) => !a.startsWith('--'));

const server = await createServer({ root, logLevel: 'error', server: { port: 5192, hmr: false, watch: null } });
await server.listen();
const base = server.resolvedUrls!.local[0];
const browser = await chromium.launch({ args: ['--mute-audio'] });

let failures = 0;
const check = (ok: boolean, what: string) => {
  if (!ok) {
    failures++;
    console.error(`  ✗ ${what}`);
  }
  return ok;
};

/** One look at the page: the player's state, and how the "your turn" arrow really looks. */
const look = (page: Page) =>
  page.evaluate(() => {
    const s = window.__explainer.state()!;
    const arrow = getComputedStyle(document.querySelector('.onward')!);
    return {
      ...s,
      at: performance.now(),
      spoken: window.__explainer.spoken().length,
      arrow: Number(arrow.opacity),
      clickable: arrow.visibility === 'visible',
      pulse: getComputedStyle(document.querySelector('.onward-glow')!).animationName,
    };
  });
type Look = Awaited<ReturnType<typeof look>>;

async function open(hash: string, opts: { reduced?: boolean; query?: string } = {}) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, reducedMotion: opts.reduced ? 'reduce' : 'no-preference' });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto(`${base}${opts.query ?? ''}${hash}`);
  await page.waitForFunction((home) => !!window.__explainer && (home || !!window.__explainer.state()), hash === '#/');
  return { page, errors };
}

/** Watch the current shot until `until` says so (or too long passes), a look every 50 ms. */
async function watch(page: Page, until: (now: Look, all: Look[]) => boolean, limit = 40): Promise<Look[]> {
  const all: Look[] = [];
  const began = Date.now();
  for (;;) {
    const now = await look(page);
    all.push(now);
    if (until(now, all) || Date.now() - began > limit * 1000) return all;
    await page.waitForTimeout(50);
  }
}

/** The cue must match the turn once the turn has stood for long enough for its fade to finish. */
function checkCue(id: string, looks: Look[], reduced = false) {
  let since = looks[0]?.at ?? 0;
  let wrongTurn = 0;
  looks.forEach((now, i) => {
    if (i > 0 && now.turn !== looks[i - 1].turn) since = now.at;
    // what the turn should be, from the facts (a narrated shot waits once its words are said, its picture still moving or not)
    const waiting = now.voiced && !now.touch ? now.said >= now.sentences && !now.speaking : now.ready && !now.speaking && (!now.voiced || now.said >= now.sentences);
    // (a finished moment that carries the story on is never waiting: the film goes on by itself)
    // (the last shot has nothing to continue to: finished, it simply rests, with no cue)
    const want = !waiting || now.continuing ? 'playing' : now.index === now.count - 1 ? (now.turn === 'over' ? 'over' : '') : now.touch ? (now.turn === 'ready' ? 'ready' : 'open') : 'ready';
    // (the turn is worked out once a frame, so a look taken on the very frame it changes may be one behind)
    wrongTurn = now.turn === want ? 0 : wrongTurn + 1;
    if (wrongTurn === 3) check(false, `${id}: the turn says "${now.turn}" at ${now.time.toFixed(2)} s when it should say "${want}"`);
    if (now.at - since < (now.turn === 'ready' ? 1900 : 600)) return;
    if (now.turn === 'ready') {
      check(now.arrow > 0.95 && now.clickable, `${id}: waiting, but the arrow is not showing (opacity ${now.arrow})`);
      check((now.pulse === 'none') === reduced, `${id}: waiting, and the arrow is ${reduced ? 'moving, with reduced motion asked for' : 'not breathing'}`);
    } else {
      check(now.arrow < 0.05 && !now.clickable, `${id}: the arrow is showing while the shot is ${now.turn || 'not waiting'} (${now.time.toFixed(2)} s, opacity ${now.arrow})`);
    }
  });
}

for (const [slug, chapters] of Object.entries(NARRATED)) {
  if (onlySlug && slug !== onlySlug) continue;
  const manifest = JSON.parse(readFileSync(join(root, 'topics', slug, 'voice', 'manifest.json'), 'utf8')) as VoiceManifest;
  const probe = await open('#/', { query: '?sound=off' });
  const topic = (await probe.page.evaluate(() => window.__explainer.topics())).find((t) => t.slug === slug)!;
  await probe.page.close();
  // every shot of the narrated chapters, in order; a shot with no clip (one a manual take does not say) plays silently among them
  let walk = topic.shots.filter((s) => chapters.includes(s.chapter + 1)).map((s) => s.id);
  let ids = walk.filter((id) => manifest.shots[id]);
  if (quick) ids = walk = walk.slice(0, 2).filter((id) => manifest.shots[id]);
  const silent = walk.filter((id) => !manifest.shots[id]);
  console.log(`\n${slug}: ${ids.length} narrated shots (${manifest.name ?? manifest.voice})${silent.length ? `; without a voice: ${silent.join(', ')}` : ''}`);

  /** A shot with no clip, among narrated ones: it plays to its end with nothing said and nothing held. */
  const passSilently = async (page: Page, id: string, before: number, label = '') => {
    const looks = await watch(page, (now) => now.turn !== 'playing' && (now.turn !== '' || now.index === now.count - 1));
    check(looks[0].id === id, `expected ${id}${label}, at ${looks[0].id}`);
    check(looks.every((l) => !l.voiced && !l.speaking && !l.held && l.spoken === before), `${id}${label}: has no clip, but something was said or held`);
    check(looks[looks.length - 1].turn !== 'playing', `${id}${label}: never finished`);
    console.log(`  ${id}${label}: no clip; played silently, then waited`);
  };

  // ---------------------------------------------------------------- the chapter, with sound
  {
    const { page, errors } = await open(`#/${slug}/${ids[0]}`);
    let s = await look(page);
    check(s.gate && s.sound === null, 'a narrated topic should open on its start screen');
    await page.mouse.click(40, 40);
    await page.waitForTimeout(300);
    s = await look(page);
    check(s.gate && s.time < 0.05, 'a click beside the buttons should not start the film');
    await page.locator('.gate-start').click();
    s = await look(page);
    check(!s.gate && s.sound === true, '"Start" should turn the sound on and begin');

    let held = 0;
    let before = 0;
    const slowed: number[] = [];
    /** The longest the cue took to light after the narrator had finished, beyond the picture's own motion. */
    let lateness = 0;
    let lateAt = '';
    const stops: string[] = [];
    const began = Date.now();
    for (const [n, id] of walk.entries()) {
      if (!manifest.shots[id]) {
        await passSilently(page, id, before);
        if (n < walk.length - 1) await page.keyboard.press('ArrowRight');
        continue;
      }
      const clips = manifest.shots[id];
      let carried = false;
      const done = (now: Look) => now.turn === 'ready' || now.turn === 'open' || (now.turn === '' && now.index === now.count - 1 && now.ready);
      const looks = await watch(page, done);
      const first = looks[0];
      check(first.id === id, `expected ${id}, at ${first.id}`);
      check(first.voiced, `${id}: should be narrated`);
      check(first.sentences === clips.length, `${id}: ${clips.length} clips for ${first.sentences} sentences`);

      // every clip decodes, and lasts what the manifest says
      const lengths = await page.evaluate(() => window.__explainer.clipLengths());
      clips.forEach((c, k) => {
        const real = lengths[k];
        check(real !== null && real !== undefined && Math.abs(real - c.seconds) < 0.13, `${id} sentence ${k + 1}: the browser's ${real?.toFixed(3) ?? 'no'} s is not the manifest's ${c.seconds} s`);
      });

      // every sentence spoken, in order, never early, never over the next, never cut
      const log = (await page.evaluate(() => window.__explainer.spoken())).slice(before);
      check(log.length === clips.length, `${id}: ${log.length} sentences spoken, of ${clips.length}`);
      log.forEach((entry, k) => {
        check(entry.url.includes(clips[k]?.file.replace('.mp3', '') ?? '?'), `${id}: sentence ${k + 1} was spoken out of order`);
        check(entry.cut === undefined, `${id}: sentence ${k + 1} was cut off`);
        if (k > 0) check(entry.at >= log[k - 1].at + log[k - 1].seconds * 1000 + 200, `${id}: sentence ${k + 1} began ${(entry.at - log[k - 1].at - log[k - 1].seconds * 1000).toFixed(0)} ms after sentence ${k} ended (talking over it, or no breath)`);
        // the moment it began, on the shot's own clock: the first look in which it had been started
        const began = looks.find((l) => l.said > k);
        if (check(!!began, `${id}: sentence ${k + 1} was never started`)) {
          check(began!.time >= first.cues[k] - 0.02, `${id}: sentence ${k + 1} began at ${began!.time.toFixed(2)} s, before its caption's moment (${first.cues[k]} s)`);
          check(began!.time <= first.cues[k] + 0.25, `${id}: sentence ${k + 1} began at ${began!.time.toFixed(2)} s, long after its caption's moment (${first.cues[k]} s)`);
        }
        // a sentence longer than its time in the original pacing must have made the timeline
        // wait for it: slowed down on the way to the next mark, or (past the slowest pace) held there
        const gap = (first.cues[k + 1] ?? Infinity) - first.cues[k];
        if (clips[k].seconds > gap + 0.05) {
          const waited = looks.some((l) => l.said === k + 1 && (l.rate < 1 || (l.held && Math.abs(l.time - first.cues[k + 1]) < 0.02)));
          check(waited, `${id}: sentence ${k + 1} (${clips[k].seconds} s) is longer than its ${gap.toFixed(2)} s, but the timeline did not wait for it`);
          if (waited) held++;
          const slowest = Math.min(...looks.filter((l) => l.said === k + 1).map((l) => l.rate));
          if (slowest < 1) slowed.push(slowest);
        }
      });
      for (const l of looks) {
        if (l.held && !check(l.said < l.sentences, `${id}: the timeline is held with nothing left to say`)) break;
      }
      // where the picture stood still waiting for the narrator (a hold, not a slowdown)
      let from: Look | null = null;
      looks.forEach((l, i) => {
        if (l.held && !from) from = l;
        const ends = !looks[i + 1]?.held;
        if (from && l.held && ends) {
          const stood = (l.at - from.at) / 1000 + 0.05;
          if (stood > 0.15) stops.push(`${id} before sentence ${from.said + 1}: ${stood.toFixed(2)} s`);
          from = null;
        }
      });
      clips.forEach((_, k) => {
        check(looks.some((l) => l.voiced && l.said === k + 1 && l.showing.includes(k)), `${id}: sentence ${k + 1}'s words never showed while it was narrated`);
      });
      const end = looks[looks.length - 1];
      check((end.ready || (!end.touch && end.turn === 'ready')) && end.said >= end.sentences, `${id}: did not reach its end (${end.time.toFixed(1)} of ${end.duration.toFixed(1)} s)`);

      // the cue lights about half a second after the last word (a little less after the clip's
      // end, which carries the quiet after the word), whether or not the picture is still moving
      const finished = looks.find((l) => l.said >= l.sentences && !l.speaking);
      if (check(!!finished, `${id}: the narrator never finished`) && !end.touch) {
        const late = end.at - finished!.at;
        if (late > lateness) [lateness, lateAt] = [late, id];
        check(late < 400, `${id}: the cue lit ${(late / 1000).toFixed(2)} s after the narrator finished`);
      }

      // it waits: nothing more is said, nothing moves on
      const waiting = await watch(page, (_now, all) => all.length > 30);
      check(waiting.every((l) => l.id === id && l.spoken === before + clips.length), `${id}: did not wait at its end`);
      // what was still moving when the cue lit plays on under it in real time: never stopped, never jumped
      [end, ...waiting].forEach((l, i, all) => {
        const prev = all[i - 1];
        if (!prev || prev.time >= prev.settle - 0.05) return;
        // (once its motion has ended the clock goes straight to the end: what is left is reading time, with nothing moving)
        const ran = Math.min(l.time, prev.settle) - prev.time;
        const real = (l.at - prev.at) / 1000;
        const reached = l.time >= prev.settle - 0.05;
        check((reached || ran > real * 0.5) && ran < real + 0.15, `${id}: under the arrow, the picture's clock went ${ran.toFixed(2)} s in ${real.toFixed(2)} s (at ${prev.time.toFixed(2)} s, its motion ends at ${prev.settle.toFixed(2)} s)`);
      });

      if (end.touch && end.touch !== 'guess-reveal') {
        // another kind of touch moment: open until it is used, or ready if the shot itself played
        // it through (a narrator walking a zoom to its end); the check skips it with →
        check(end.turn === 'open' || end.turn === 'ready', `${id}: a touch moment at the end of its shot should be "open" or "ready", not "${end.turn}"`);
        checkCue(id, [...looks, ...waiting]);
      } else if (end.touch) {
        // a guess: open until it is used; locked in, the answer is revealed and the film moves on by itself
        check(end.turn === 'open', `${id}: a touch moment waiting to be used should be "open", not "${end.turn}"`);
        checkCue(id, [...looks, ...waiting]);
        const handle = (await page.locator('.kit-slider-handle').boundingBox())!;
        await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
        await page.mouse.down();
        await page.mouse.move(handle.x + 160, handle.y + handle.height / 2, { steps: 12 });
        await page.mouse.up();
        await page.locator('.kit-button').click();
        const locked = Date.now();
        const after = await watch(page, (now) => now.id !== id, 12);
        const stay = after.filter((l) => l.id === id);
        check(after[after.length - 1].id !== id, `${id}: after the guess was locked in, the film did not move on by itself`);
        check(stay.every((l) => l.turn !== 'ready' && l.arrow < 0.05), `${id}: the arrow came up after the guess was locked in: the film should carry on by itself`);
        check(stay.some((l) => l.settled), `${id}: the answer was never revealed`);
        const took = (Date.now() - locked) / 1000;
        check(took > 1.5 && took < 6, `${id}: moved on ${took.toFixed(1)} s after the guess was locked in (the answer needs a moment, but no more)`);
        checkCue(id, stay);
        console.log(`  ${id}: guess locked in; the answer was revealed and the film moved on by itself after ${took.toFixed(1)} s`);
        carried = true;
      } else checkCue(id, [...looks, ...waiting]);

      console.log(`  ${id}: ${clips.length} sentence(s) spoken on cue; ${end.duration.toFixed(1)} s of timeline took ${((end.at - first.at) / 1000).toFixed(1)} s`);
      before = (await look(page)).spoken;
      // (a guess carried the film on by itself: it is already at the next shot)
      if (n < walk.length - 1 && !carried) await page.keyboard.press('ArrowRight');
    }
    console.log(`  the timeline waited for the narrator ${held} time(s)${slowed.length ? ` (slowed ${slowed.length} time(s), to ${Math.min(...slowed).toFixed(2)}× at the slowest)` : ''}; no sentence was cut off or talked over`);
    console.log(stops.length ? `  the picture stood still for the narrator: ${stops.join('; ')}` : '  the picture never stood still for the narrator');
    console.log(`  the cue lit at most ${(Math.max(0, lateness) / 1000).toFixed(2)} s after the narrator had finished${lateAt ? ` (${lateAt})` : ''}`);
    console.log(`  played start to finish in ${((Date.now() - began) / 60000).toFixed(1)} min (touch moments used or skipped at once)`);
    check(errors.length === 0, `page errors: ${[...new Set(errors)].join(' | ')}`);
    await page.close();
  }

  // ---------------------------------------------------------------- → , ← , S and C
  {
    // (a shot with several sentences, so there is a middle to interrupt)
    const id = ids.find((x) => manifest.shots[x].length >= 3) ?? ids[0];
    const next = topic.shots[topic.shots.findIndex((x) => x.id === id) + 1].id;
    const { page, errors } = await open(`#/${slug}/${id}`);
    await page.keyboard.press('ArrowRight'); // the start screen: → is "Start"
    let s = await look(page);
    check(!s.gate && s.sound === true, 'on the start screen, → should start with sound');
    await watch(page, (now) => now.said >= 2 && now.speaking);
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(350);
    s = await look(page);
    check(s.id === id && s.ready, `${id}: → in mid-shot should finish the shot, not leave it`);
    check(!s.speaking, `${id}: → in mid-shot should stop the narrator`);
    check(s.showing.length === s.sentences, `${id}: after → in mid-shot the shot's words should all be showing (${s.showing.length} of ${s.sentences})`);
    const cut = await page.evaluate(() => window.__explainer.spoken().at(-1));
    check(cut?.cut !== undefined, `${id}: the narrator should have been stopped mid-sentence`);
    await page.waitForTimeout(1900);
    s = await look(page);
    check(s.turn === 'ready' && s.arrow > 0.95, `${id}: a finished shot should say it is the viewer's turn`);
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(200);
    s = await look(page);
    check(s.id === next, `${id}: the second → should go to ${next}`);

    // ← : back to the finished shot, silent, with its words
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(900);
    s = await look(page);
    check(s.id === id && s.ready && !s.speaking && !s.voiced, `${id}: ← should show the finished shot, in silence`);
    check(s.showing.length === s.sentences, `${id}: stepping back should show the shot's words`);
    check(s.turn === 'ready', `${id}: stepping back lands on a shot that is waiting`);

    // S: off in mid-shot is the captioned shot from that frame on; on again starts the shot over, narrated
    await page.keyboard.press('r');
    await watch(page, (now) => now.said >= 1 && now.speaking && now.time > 0.8);
    const said = (await look(page)).spoken;
    await page.keyboard.press('s');
    await page.waitForTimeout(300);
    s = await look(page);
    check(s.sound === false && !s.speaking && !s.voiced, `${id}: S should turn the sound off`);
    check(s.showing.length >= 1, `${id}: with the sound off the words should show`);
    const t0 = s.time;
    await page.waitForTimeout(1200);
    s = await look(page);
    check(s.time > t0 + 0.8, `${id}: with the sound off the shot should carry on (from ${t0.toFixed(2)} to ${s.time.toFixed(2)} s)`);
    check(s.spoken === said, `${id}: nothing should be said with the sound off`);
    await page.keyboard.press('s');
    await page.waitForTimeout(250);
    s = await look(page);
    check(s.sound === true && s.voiced && s.time < 1, `${id}: S again should start the shot over with its voice`);

    // C: the words are on while they are spoken; C hides them, and C again shows them
    await watch(page, (now) => now.speaking && now.time > 0.8);
    s = await look(page);
    check(s.captionsOn && s.showing.length >= 1 && s.voiced, `${id}: the words should show while they are narrated`);
    await page.keyboard.press('c');
    await page.waitForTimeout(500);
    s = await look(page);
    check(!s.captionsOn && s.showing.length === 0 && s.voiced, `${id}: C should hide the words while they are narrated`);
    await page.keyboard.press('c');
    await page.waitForTimeout(500);
    s = await look(page);
    check(s.captionsOn && s.showing.length >= 1, `${id}: C again should show them`);
    console.log(`  ${id}: → finishes and silences, ← steps back, S and C switch: ok`);
    check(errors.length === 0, `page errors: ${[...new Set(errors)].join(' | ')}`);
    await page.close();
  }

  // ---------------------------------------------------------------- "Read instead": the original film
  for (const reduced of [false, true]) {
    const { page, errors } = await open(`#/${slug}/${ids[0]}`, { reduced });
    await page.locator('.gate-read').click();
    let s = await look(page);
    check(!s.gate && s.sound === false, '"Read instead" should begin with the sound off');
    for (const id of ids.slice(0, quick ? 1 : 2)) {
      const began = Date.now();
      const looks = await watch(page, (now) => now.turn === 'ready');
      const first = looks[0];
      check(looks.every((l) => !l.voiced && !l.speaking && l.spoken === 0 && !l.held), `${id}: nothing should be said, or held, when reading`);
      if (!reduced) {
        // each caption arrives at its original moment, and the shot takes exactly its own length
        first.cues.forEach((cue, k) => {
          const seen = looks.find((l) => l.showing.includes(k));
          check(!!seen && seen.time >= cue - 0.02 && seen.time <= cue + 0.3, `${id}: caption ${k + 1} appeared at ${seen?.time.toFixed(2)} s, not at its ${cue} s`);
        });
        const took = (Date.now() - began) / 1000;
        check(Math.abs(took - first.duration) < 0.6, `${id}: reading, the shot took ${took.toFixed(1)} s, not its ${first.duration.toFixed(1)} s`);
      }
      const end = looks[looks.length - 1];
      check(end.showing.length === end.sentences, `${id}: reading, all the words should be up at the end`);
      checkCue(id, [...looks, ...(await watch(page, (_now, all) => all.length > 24))], reduced);
      await page.keyboard.press('ArrowRight');
    }
    s = await look(page);
    console.log(`  read instead${reduced ? ' (reduced motion)' : ''}: silent, captions on their original cues, cue only while waiting: ok`);
    check(errors.length === 0, `page errors: ${[...new Set(errors)].join(' | ')}`);
    await page.close();
  }

  // ---------------------------------------------------------------- with sound, reduced motion
  {
    const { page, errors } = await open(`#/${slug}/${ids[0]}`, { reduced: true });
    await page.locator('.gate-start').click();
    let before = 0;
    for (const id of quick ? ids.slice(0, 1) : walk) {
      if (!manifest.shots[id]) {
        await passSilently(page, id, before, ' (reduced motion)');
        await page.keyboard.press('ArrowRight');
        continue;
      }
      const clips = manifest.shots[id];
      const looks = await watch(page, (now) => now.turn === 'ready' || now.turn === 'open' || (now.turn === '' && now.index === now.count - 1 && now.ready));
      check(looks[looks.length - 1].turn !== 'playing', `${id} (reduced motion): never finished`);
      const log = (await page.evaluate(() => window.__explainer.spoken())).slice(before);
      check(log.length === clips.length && log.every((e) => e.cut === undefined), `${id} (reduced motion): ${log.length} of ${clips.length} sentences spoken whole`);
      log.forEach((entry, k) => {
        if (k > 0) check(entry.at >= log[k - 1].at + log[k - 1].seconds * 1000 + 200, `${id} (reduced motion): sentence ${k + 1} talks over sentence ${k}`);
      });
      checkCue(id, [...looks, ...(await watch(page, (_now, all) => all.length > 24))], true);
      before = (await look(page)).spoken;
      await page.keyboard.press('ArrowRight');
    }
    console.log('  with sound, reduced motion: every sentence spoken whole, in turn: ok');
    check(errors.length === 0, `page errors: ${[...new Set(errors)].join(' | ')}`);
    await page.close();
  }
}

await browser.close();
await server.close();
console.log(failures ? `\n${failures} failure(s)` : '\nAll good: the narrator keeps to the original pacing, and the cue shows only while a shot is waiting.');
process.exit(failures ? 1 : 0);
