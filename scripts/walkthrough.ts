/**
 * Headless click-through: proves navigation can never get stuck.
 *
 *   npm run walkthrough            (all topics)
 *   npm run walkthrough ai-chip
 *   npm run walkthrough -- --reduced     the same, as someone who asked their system for reduced motion
 *   npm run walkthrough -- --mobile      the same, on a phone-sized portrait screen
 *
 * In a real browser, at real speed, it:
 *   1. steps forward through every shot with the right arrow. A shot takes at most two
 *      presses (the first finishes it, the second goes on); in beats (one sentence at a time)
 *      every press must bring the next sentence, alone,
 *   2. steps all the way back with the left arrow,
 *   3. clicks through with the mouse and the on-screen buttons. On a touch moment a click on
 *      the scene must do nothing: only the next button (or the arrow key) skips it,
 *   4. uses every touch moment with the mouse and keyboard, then checks "next" still works
 *      (and that a click on the scene advances only once a guess has been locked in; a guess,
 *      once locked in and revealed, carries the film on to the next shot by itself),
 *   5. mashes the keys far faster than anyone would,
 * and fails on any page error.
 *
 *   npm run walkthrough -- --captions=new    the same, with one sentence per beat
 *
 * The sound is off throughout ("Read instead"): the narrated film has its own check,
 * `npm run check:narration`.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Page } from '@playwright/test';
import { createServer } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const only = argv.find((a) => !a.startsWith('--'));
const reduced = argv.includes('--reduced');
const mobile = argv.includes('--mobile');
const beats = argv.includes('--captions=new');

const server = await createServer({ root, logLevel: 'error', server: { port: 5198, hmr: false, watch: null } });
await server.listen();
const base = server.resolvedUrls!.local[0];
const browser = await chromium.launch();

let failures = 0;
const check = (ok: boolean, what: string) => {
  if (!ok) {
    failures++;
    console.error(`  ✗ ${what}`);
  }
  return ok;
};

const state = (page: Page) => page.evaluate(() => window.__explainer.state()!);
const settle = (page: Page) => page.waitForTimeout(60);

async function open(slug: string, shot?: string) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1600, height: 900 },
    deviceScaleFactor: mobile ? 2 : 1,
    hasTouch: mobile,
    isMobile: mobile,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto(`${base}?sound=off${beats ? '&captions=new' : ''}#/${slug}${shot ? `/${shot}` : ''}`);
  await page.waitForFunction((needShot) => !!window.__explainer && (!needShot || !!window.__explainer.state()), !!slug);
  return { page, errors };
}

/** Drag a kit slider from where its handle is to a fraction of its track. */
async function drag(page: Page, to: number) {
  const track = (await page.locator('.kit-slider-track').first().boundingBox())!;
  const handle = (await page.locator('.kit-slider-handle').first().boundingBox())!;
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(track.x + track.width * to, track.y + track.height / 2, { steps: 12 });
  await page.mouse.up();
  await settle(page);
}

type State = Awaited<ReturnType<typeof state>>;
/** The most presses of "next" a shot may need: one a sentence (and one to leave) in beats, two otherwise. */
const pressesFor = (s: State) => (s.captions === 'beats' ? s.sentences + 1 : 2) + (s.titled ? 1 : 0);

/**
 * Press "next" (by `press`) until the shot changes, checking that every press that stays in
 * the shot did what it should: in beats it brought a later sentence, alone; in the earlier
 * mode it showed the rest of the words. Returns how many presses it took.
 */
async function advance(page: Page, id: string, press: () => Promise<unknown>, how: string): Promise<number> {
  let s = await state(page);
  const limit = pressesFor(s);
  let n = 0;
  while (s.id === id && n < limit) {
    const before = s;
    await press();
    n++;
    await settle(page);
    s = await state(page);
    if (s.id !== id) break;
    if (before.titled) {
      // a chapter's title was up, alone: this press ends it and brings the shot's first sentence
      check(!s.titled, `${id}: ${how} did not move on from the chapter's title`);
      check(s.showing.length <= 1, `${id}: ${s.showing.length} sentences on screen at once after ${how}`);
    } else if (s.captions === 'beats') {
      check(s.time > before.time + 0.04, `${id}: ${how} did not move on to the next sentence`);
      check(s.showing.length <= 1, `${id}: ${s.showing.length} sentences on screen at once after ${how}`);
      if (s.showing.length === 1 && before.showing.length === 1) check(s.showing[0] > before.showing[0], `${id}: ${how} did not bring a later sentence`);
    } else check(s.time >= s.wordsDone, `${id}: first ${how} did not reveal the words`);
  }
  return n;
}

async function run(slug: string, ids: string[], touch: Record<string, string>, chapterStarts: string[]) {
  console.log(`\n${slug}: ${ids.length} shots`);

  // 1. forward with the keyboard
  {
    const { page, errors } = await open(slug);
    let presses = 0;
    for (let i = 0; i < ids.length; i++) {
      check((await state(page)).id === ids[i], `forward: expected ${ids[i]}, at ${(await state(page)).id}`);
      if (i === ids.length - 1) break;
      presses += await advance(page, ids[i], () => page.keyboard.press('ArrowRight'), 'press');
      const s = await state(page);
      check(s.id === ids[i + 1], `${ids[i]}: could not advance (still at ${s.id})`);
    }
    await page.keyboard.press('ArrowRight');
    check((await state(page)).id === ids[ids.length - 1], 'next at the last shot should stay there');
    console.log(`  forward (keyboard, skipping as fast as possible): ${presses} presses`);

    // 2. all the way back
    for (let i = ids.length - 1; i > 0; i--) {
      await page.keyboard.press('ArrowLeft');
      await settle(page);
      const s = await state(page);
      check(s.id === ids[i - 1], `back: expected ${ids[i - 1]}, at ${s.id}`);
      check(s.ready, `back: ${s.id} should show its finished state`);
    }
    await page.keyboard.press('ArrowLeft');
    check((await state(page)).id === ids[0], 'back at the first shot should stay there');
    console.log('  back (keyboard): ok');
    check(errors.length === 0, `page errors: ${[...new Set(errors)].join(' | ')}`);
    await page.close();
  }

  // 3. mouse: clicks on the stage, then the on-screen buttons
  {
    const { page, errors } = await open(slug);
    for (let i = 0; i < ids.length - 1; i++) {
      if (touch[ids[i]]) {
        // a touch moment: a click on the scene does nothing; the next button skips it
        const before = await state(page);
        await page.mouse.click(60, 60);
        await settle(page);
        const after = await state(page);
        // (in beats the words change only on a press; in the original pacing they arrive on their own, so there only the shot is compared)
        const same = before.captions === 'beats' ? after.showing.join() === before.showing.join() : true;
        check(after.id === ids[i] && same, `${ids[i]}: a click on the scene must not advance during a touch moment (at ${after.id}; words ${before.showing.join() || 'none'} then ${after.showing.join() || 'none'})`);
        await advance(page, ids[i], () => page.locator('.nav-next').click(), 'click on the next button');
      } else await advance(page, ids[i], () => page.mouse.click(60, 60), 'click'); // an empty corner of the stage
      check((await state(page)).id === ids[i + 1], `click: stuck at ${ids[i]}`);
    }
    await page.locator('.nav-prev').click();
    await settle(page);
    check((await state(page)).id === ids[ids.length - 2], 'the back button should go back one shot');
    await page.locator('.nav-next').click();
    await settle(page);
    check((await state(page)).id === ids[ids.length - 1], 'the next button should go forward one shot');
    // Jump to the last chapter but one (or the last, in a short topic) by its marker.
    const marker = Math.max(0, Math.min(2, chapterStarts.length - 1));
    await page.locator('.chap').nth(marker).click();
    await settle(page);
    check((await state(page)).id === chapterStarts[marker], 'clicking a chapter marker should jump to that chapter');
    console.log('  mouse (stage clicks, buttons, chapter markers): ok');
    check(errors.length === 0, `page errors: ${[...new Set(errors)].join(' | ')}`);
    await page.close();
  }

  // 4. every touch moment: use it, then make sure next still works
  for (const [id, kind] of Object.entries(touch)) {
    const { page, errors } = await open(slug, id);
    // On a topic's last shot there is nowhere to go: next must simply do nothing.
    const next = ids[ids.indexOf(id) + 1] ?? id;
    // (opened on its own, the shot first shows its chapter's title, alone: wait for that to go)
    await page.waitForFunction(() => !window.__explainer.state()!.titled);
    await page.waitForTimeout(1000); // let the short prompt finish appearing

    if (kind === 'guess-reveal') {
      await page.keyboard.press('Enter'); // nothing guessed yet: Enter just moves on
      await settle(page);
      check((await state(page)).id === next, `${id}: Enter with no guess should advance`);
      await page.keyboard.press('ArrowLeft');
      await settle(page);
      check(await page.locator('.touch-hint').isVisible(), `${id}: the hint should be showing`);
      await drag(page, 0.7);
      await page.keyboard.press('ArrowUp');
      // a guess that is not locked in yet: a stray click must still not jump ahead
      await page.mouse.click(60, 60);
      await settle(page);
      check((await state(page)).id === id, `${id}: a click on the scene must not advance before the guess is locked in`);
      await page.locator('.kit-button').click();
      await page.waitForTimeout(1300);
      check(await page.locator('.kit-guess-answer').isVisible(), `${id}: the answer should be revealed`);
      check((await page.locator('.kit-slider-mark').count()) === 2, `${id}: guess and answer should both be marked`);
      check((await state(page)).settled, `${id}: the moment should be finished once the guess is locked in`);
      check(!(await page.locator('.touch-hint').isVisible()), `${id}: the hint should go once the guess is locked in`);
      // the answer has its moment, then the story carries on by itself: no press needed
      await page.waitForFunction((want) => window.__explainer.state()!.id === want, next, { timeout: 8000 }).catch(() => {});
      check((await state(page)).id === next, `${id}: after the answer, the film should move on to ${next} by itself`);
    } else if (kind === 'hover-inspect') {
      const targets = page.locator('.kit-target');
      const n = await targets.count();
      for (let i = 0; i < n; i++) await targets.nth(i).hover();
      check((await page.locator('.kit-target.is-seen').count()) === n, `${id}: every target should respond to hover`);
      check(!(await page.locator('.kit-card-body.is-hint').count()), `${id}: the card should show an item`);
      await page.keyboard.press('ArrowDown');
    } else if (kind === 'scrubber') {
      await drag(page, 0.6);
      await drag(page, 1);
      await drag(page, 0.2);
      await page.keyboard.press('ArrowUp');
    } else if (kind === 'zoom') {
      await page.mouse.move(800, 300);
      for (let i = 0; i < 12; i++) await page.mouse.wheel(0, 60);
      await drag(page, 1);
      await page.waitForTimeout(600);
    } else {
      await drag(page, 0.5);
      await drag(page, 1); // bespoke moments here lock at the end
      await page.keyboard.press('ArrowUp');
    }
    if (kind !== 'guess-reveal') check((await state(page)).id === id, `${id}: using the touch moment must not navigate`);

    if (kind === 'guess-reveal') {
      // (already carried on to the next shot)
    } else if ((await state(page)).settled) {
      // finished: a click on the scene advances again
      await advance(page, id, () => page.mouse.click(60, 60), 'click');
    } else {
      // nothing to finish: a click on the scene never advances, the arrow key always does
      await page.mouse.click(60, 60);
      await settle(page);
      check((await state(page)).id === id, `${id}: a click on the scene must not advance during a touch moment`);
      await advance(page, id, () => page.keyboard.press('ArrowRight'), 'press');
    }
    check((await state(page)).id === next, `${id}: next must work after using the touch moment`);
    check(errors.length === 0, `${id}: page errors: ${[...new Set(errors)].join(' | ')}`);
    await page.close();
  }
  console.log(`  touch moments (${Object.keys(touch).join(', ')}): used, then advanced`);

  // 5. mash the keys
  {
    const { page, errors } = await open(slug);
    for (let i = 0; i < ids.length * 6 + 10; i++) await page.keyboard.press('ArrowRight');
    await settle(page);
    check((await state(page)).id === ids[ids.length - 1], 'mashing next should end on the last shot');
    for (let i = 0; i < 40; i++) await page.keyboard.press(i % 3 === 0 ? 'ArrowRight' : 'ArrowLeft');
    for (let i = 0; i < ids.length + 10; i++) await page.keyboard.press('ArrowLeft');
    await settle(page);
    check((await state(page)).id === ids[0], 'mashing back should end on the first shot');
    await page.waitForTimeout(600);
    check((await page.locator('.layer').count()) === 1, 'only one shot should be mounted after the dust settles');
    check(errors.length === 0, `page errors: ${[...new Set(errors)].join(' | ')}`);
    console.log('  key mashing: ok');
    await page.close();
  }
}

const probe = await open('');
const topics = await probe.page.evaluate(() => window.__explainer.topics());
await probe.page.close();

for (const t of topics) {
  if (only && t.slug !== only) continue;
  const touch: Record<string, string> = {};
  for (const s of t.shots) if (s.touch) touch[s.id] = s.touch;
  const chapterStarts = t.shots.filter((s, i) => i === 0 || s.chapter !== t.shots[i - 1].chapter).map((s) => s.id);
  await run(t.slug, t.shots.map((s) => s.id), touch, chapterStarts);
}

await browser.close();
await server.close();
console.log(failures ? `\n${failures} failure(s)` : '\nAll good: navigation never got stuck.');
process.exit(failures ? 1 : 0);
