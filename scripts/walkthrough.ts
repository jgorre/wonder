/**
 * Headless click-through: proves navigation can never get stuck.
 *
 *   npm run walkthrough            (all topics)
 *   npm run walkthrough ai-chip
 *   npm run walkthrough -- --reduced     the same, as someone who asked their system for reduced motion
 *   npm run walkthrough -- --mobile      the same, on a phone-sized portrait screen
 *
 * In a real browser, at real speed, it:
 *   1. steps forward through every shot with the right arrow (at most two presses a shot),
 *   2. steps all the way back with the left arrow,
 *   3. clicks through with the mouse and the on-screen buttons,
 *   4. uses every touch moment with the mouse and keyboard, then checks "next" still works,
 *   5. mashes the keys far faster than anyone would,
 * and fails on any page error.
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
  await page.goto(`${base}#/${slug}${shot ? `/${shot}` : ''}`);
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

async function run(slug: string, ids: string[], touch: Record<string, string>, chapterStarts: string[]) {
  console.log(`\n${slug}: ${ids.length} shots`);

  // 1. forward with the keyboard
  {
    const { page, errors } = await open(slug);
    let presses = 0;
    for (let i = 0; i < ids.length; i++) {
      check((await state(page)).id === ids[i], `forward: expected ${ids[i]}, at ${(await state(page)).id}`);
      if (i === ids.length - 1) break;
      await page.keyboard.press('ArrowRight');
      presses++;
      await settle(page);
      let s = await state(page);
      if (s.id === ids[i]) {
        // first press showed the rest of the words; the second must move on
        check(s.time >= s.wordsDone, `${ids[i]}: first press did not reveal the words`);
        await page.keyboard.press('ArrowRight');
        presses++;
        await settle(page);
        s = await state(page);
      }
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
      for (let n = 0; n < 2 && (await state(page)).id === ids[i]; n++) {
        await page.mouse.click(60, 60); // an empty corner of the stage
        await settle(page);
      }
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
    await page.waitForTimeout(1000); // let the short prompt finish appearing

    if (kind === 'guess-reveal') {
      await page.keyboard.press('Enter'); // nothing guessed yet: Enter just moves on
      await settle(page);
      check((await state(page)).id === next, `${id}: Enter with no guess should advance`);
      await page.keyboard.press('ArrowLeft');
      await settle(page);
      await drag(page, 0.7);
      await page.keyboard.press('ArrowUp');
      await page.locator('.kit-button').click();
      await page.waitForTimeout(1300);
      check(await page.locator('.kit-guess-answer').isVisible(), `${id}: the answer should be revealed`);
      check((await page.locator('.kit-slider-mark').count()) === 2, `${id}: guess and answer should both be marked`);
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
    check((await state(page)).id === id, `${id}: using the touch moment must not navigate`);

    await page.mouse.click(60, 60);
    await settle(page);
    if ((await state(page)).id === id) {
      await page.mouse.click(60, 60);
      await settle(page);
    }
    check((await state(page)).id === next, `${id}: next must work after using the touch moment`);
    check(errors.length === 0, `${id}: page errors: ${[...new Set(errors)].join(' | ')}`);
    await page.close();
  }
  console.log(`  touch moments (${Object.keys(touch).join(', ')}): used, then advanced`);

  // 5. mash the keys
  {
    const { page, errors } = await open(slug);
    for (let i = 0; i < ids.length * 2 + 10; i++) await page.keyboard.press('ArrowRight');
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
