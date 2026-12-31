import { AxeBuilder } from '@axe-core/playwright';
import { expect, type Locator, type Page, type TestInfo } from '@playwright/test';

export const songRows = (page: Page) => page.getByRole('list', { name: 'Músicas', exact: true }).getByRole('listitem');
export const verdict = (page: Page) => page.getByRole('status', { name: 'Resultado do tempo' });
export const nameField = (page: Page) => page.getByRole('textbox', { name: 'Música', exact: true });
export const durationField = (page: Page) => page.getByRole('textbox', { name: 'Duração' });

/** A setlist with songs opens with the fields closed. */
export const openFields = (page: Page) => page.getByRole('button', { name: 'Adicionar música' }).click();

/** Adds songs the way a person does. The fields must be open. */
export async function addSongs(page: Page, ...songs: [name: string, duration?: string][]) {
  for (const [name, duration = ''] of songs) {
    await nameField(page).fill(name);
    await durationField(page).fill(duration);
    await page.getByRole('button', { name: 'Adicionar', exact: true }).click();
  }
}

export async function setShowTime(page: Page, minutes: string) {
  await page.getByRole('button', { name: /Tempo do show|Quanto tempo/ }).click();
  await page.getByRole('textbox', { name: /Tempo do show/ }).fill(minutes);
  await page.keyboard.press('Enter');
}

/** A state of the spec: scanned for accessibility violations and captured as evidence. */
export async function checkState(page: Page, testInfo: TestInfo, name: string) {
  // On touch, React Aria waits up to 0.6 s for the phone's keyboard before it shows a popover.
  for (const dialog of await page.locator('.popover, .overlay, .modal').all()) await expect(dialog).toHaveCSS('opacity', '1');
  // Before the scan: axe scrolls the page, and a popover closes on scroll.
  await page.screenshot({ path: testInfo.outputPath(`${name}.png`) });
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations, name).toEqual([]);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, `${name}: no sideways scrolling`).toBeLessThanOrEqual(0);
}

export const menuButton = (page: Page, song: string) => page.getByRole('button', { name: `Mais ações para ${song}`, exact: true });

export async function chooseInMenu(page: Page, song: string, item: string) {
  await menuButton(page, song).click();
  await page.getByRole('menuitem', { name: item, exact: true }).click();
}

/** What Safari on the iPhone reports when its keyboard opens or the person zooms, which no emulator reproduces. */
export async function reportVisibleArea(page: Page, height: number, scale = 1) {
  await page.evaluate(
    (area) => {
      Object.defineProperty(window.visualViewport, 'height', { value: area.height, configurable: true });
      Object.defineProperty(window.visualViewport, 'scale', { value: area.scale, configurable: true });
      window.visualViewport!.dispatchEvent(new Event('resize'));
    },
    { height, scale },
  );
}

/** A finger that goes down on an element, moves and lifts, through the browser's own touch input (Chromium only). */
export async function swipe(page: Page, from: Locator, { x = 0, y = 0 }: { x?: number; y?: number }, beforeLift?: () => Promise<void>) {
  const box = (await from.boundingBox())!;
  const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const session = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', part = 0) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: start.x + x * part, y: start.y + y * part }] });
  await touch('touchStart');
  for (let step = 1; step <= 10; step++) await touch('touchMove', step / 10);
  await beforeLift?.();
  await touch('touchEnd');
}

/** A finger that holds an element until it comes loose from the list, and then drags it (Chromium only). */
export async function holdAndDrag(page: Page, from: Locator, y: number, beforeLift: () => Promise<void>, end: 'touchEnd' | 'touchCancel' = 'touchEnd') {
  const box = (await from.boundingBox())!;
  const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const session = await page.context().newCDPSession(page);
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
  await expect(page.locator('[data-carry="carried"]')).toBeAttached();
  for (let step = 1; step <= 10; step++) {
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: start.x, y: start.y + (y * step) / 10 }] });
  }
  await beforeLift();
  await session.send('Input.dispatchTouchEvent', { type: end, touchPoints: [] });
}

/** Pastes a text with the real keys, copied from a field that is gone afterwards. */
export async function paste(page: Page, into: Locator, text: string) {
  await into.evaluate((field, value) => {
    // An open dialog keeps the focus to itself.
    const source = (field.closest('[role="dialog"]') ?? document.body).appendChild(document.createElement('textarea'));
    source.id = 'clipboard-source';
    source.value = value;
    source.select();
  }, text);
  await page.keyboard.press('ControlOrMeta+c');
  await page.evaluate(() => document.getElementById('clipboard-source')!.remove());
  await into.focus();
  await page.keyboard.press('ControlOrMeta+v');
}

/** Slows every animation down, so that its first moment can be seen (Chromium only). */
export async function setAnimationSpeed(page: Page, playbackRate: number) {
  const session = await page.context().newCDPSession(page);
  await session.send('Animation.enable');
  await session.send('Animation.setPlaybackRate', { playbackRate });
}
