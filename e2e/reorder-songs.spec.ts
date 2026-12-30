import { expect, test, type Page } from '@playwright/test';
import { addSongs, checkState, chooseInMenu, holdAndDrag, menuButton, setAnimationSpeed, setShowTime, songRows } from './helpers';

const handle = (page: Page, song: string) => page.getByRole('button', { name: `Mover ${song}`, exact: true });
const band = (page: Page, song: string) => page.getByRole('list', { name: 'Músicas' }).getByText(song, { exact: true });
const announced = (page: Page, text: string) => page.getByRole('status').filter({ hasText: text });
const dialog = (page: Page, song: string) => page.getByRole('dialog', { name: `Mover ${song}`, exact: true });
const position = (page: Page) => page.getByRole('textbox', { name: 'Posição, de 1 a 3' });
const expectOrder = (page: Page, ...songs: string[]) => expect(songRows(page)).toHaveText(songs.map((song) => new RegExp(song)));

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await addSongs(page, ['Abertura', '4:00'], ['Maré', '3:00'], ['Bis', '2:00']);
});

test('the handle moves a song with the keyboard alone, and the order is saved', async ({ page }, testInfo) => {
  await menuButton(page, 'Abertura').focus();
  await page.keyboard.press('Tab');
  await expect(handle(page, 'Maré')).toBeFocused();
  await expect(page.getByRole('tooltip', { name: 'Mover Maré' })).toBeVisible();
  await checkState(page, testInfo, 'alca-foco');
  await page.keyboard.press('ArrowDown');
  await expectOrder(page, 'Abertura', 'Maré', 'Bis');

  await page.keyboard.press('Enter');
  await expect(handle(page, 'Maré')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('ArrowDown');
  await expectOrder(page, 'Abertura', 'Bis', 'Maré');
  await expect(announced(page, 'Maré, posição 3 de 3')).toBeAttached();
  await expect(handle(page, 'Maré')).toBeFocused();
  await checkState(page, testInfo, 'alca-pega');
  for (let press = 0; press < 3; press++) await page.keyboard.press('ArrowUp');
  await expect(announced(page, 'Maré, posição 1 de 3')).toBeAttached();
  await page.keyboard.press('Enter');
  await expect(handle(page, 'Maré')).toHaveAttribute('aria-pressed', 'false');
  await expect(handle(page, 'Maré')).toBeFocused();
  await page.reload();
  await expectOrder(page, 'Maré', 'Abertura', 'Bis');
});

test('Escape puts a carried song back, and going elsewhere leaves it where it is', async ({ page }) => {
  await chooseInMenu(page, 'Abertura', 'Apagar');
  await handle(page, 'Bis').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowUp');
  await expectOrder(page, 'Bis', 'Maré');
  await page.keyboard.press('Escape');
  await expectOrder(page, 'Maré', 'Bis');
  await expect(announced(page, 'Bis, posição 2 de 2')).toBeAttached();
  await expect(handle(page, 'Bis')).toBeFocused();
  await expect(page.getByRole('button', { name: 'Desfazer' }), 'nothing changed, so the deletion can still be undone').toBeVisible();

  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Tab');
  await expect(menuButton(page, 'Bis')).toBeFocused();
  await page.reload();
  await expectOrder(page, 'Bis', 'Maré');
});

test('the menu moves a song one step, and not past the ends', async ({ page }, testInfo) => {
  await chooseInMenu(page, 'Maré', 'Subir');
  await expectOrder(page, 'Maré', 'Abertura', 'Bis');
  await expect(menuButton(page, 'Maré')).toBeFocused();
  await expect(announced(page, 'Maré, posição 1 de 3')).toBeAttached();
  await menuButton(page, 'Maré').click();
  await expect(page.getByRole('menuitem', { name: 'Subir' })).toBeDisabled();
  await expect(page.getByRole('menuitem', { name: 'Descer' })).toBeEnabled();
  await checkState(page, testInfo, 'menu-primeira');
  await page.getByRole('menuitem', { name: 'Descer' }).click();
  await expectOrder(page, 'Abertura', 'Maré', 'Bis');
  await menuButton(page, 'Bis').click();
  await expect(page.getByRole('menuitem', { name: 'Subir' })).toBeEnabled();
  await expect(page.getByRole('menuitem', { name: 'Descer' })).toBeDisabled();
  await checkState(page, testInfo, 'menu-ultima');
});

test('a song on its own has nowhere to go', async ({ page }) => {
  for (const song of ['Abertura', 'Maré']) await chooseInMenu(page, song, 'Apagar');
  await handle(page, 'Bis').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expectOrder(page, 'Bis');
  await menuButton(page, 'Bis').click();
  for (const item of ['Subir', 'Descer', 'Mover para a posição…']) await expect(page.getByRole('menuitem', { name: item })).toBeDisabled();
});

test('a song goes to a chosen position', async ({ page }, testInfo) => {
  await chooseInMenu(page, 'Abertura', 'Mover para a posição…');
  await expect(position(page)).toBeFocused();
  await expect(position(page)).toHaveValue('1');
  await expect(position(page)).toHaveAttribute('inputmode', 'numeric');
  await checkState(page, testInfo, 'mover');
  for (const wrong of ['0', '4', '', 'dois']) {
    await position(page).fill(wrong);
    await page.keyboard.press('Enter');
    await expect(position(page), wrong).toHaveAccessibleDescription('Escolha uma posição de 1 a 3.');
    await expect(position(page)).toBeFocused();
  }
  await checkState(page, testInfo, 'mover-erro');
  await position(page).fill('3');
  await expect(position(page)).toHaveAccessibleDescription('');
  await page.getByRole('button', { name: 'Mover', exact: true }).click();
  await expect(dialog(page, 'Abertura')).toBeHidden();
  await expectOrder(page, 'Maré', 'Bis', 'Abertura');
  await expect(announced(page, 'Abertura, posição 3 de 3')).toBeAttached();
  await expect(menuButton(page, 'Abertura')).toBeFocused();
  await page.reload();
  await expectOrder(page, 'Maré', 'Bis', 'Abertura');
});

test('the move dialog keeps the focus inside, and leaves the order alone when cancelled', async ({ page }) => {
  await chooseInMenu(page, 'Maré', 'Mover para a posição…');
  await position(page).fill('1');
  for (let press = 0; press < 3; press++) await page.keyboard.press('Tab');
  await expect(position(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog(page, 'Maré')).toBeHidden();
  await expect(menuButton(page, 'Maré')).toBeFocused();
  await chooseInMenu(page, 'Maré', 'Mover para a posição…');
  await position(page).fill('1');
  await page.getByRole('button', { name: 'Cancelar' }).click();
  await expect(menuButton(page, 'Maré')).toBeFocused();
  await expectOrder(page, 'Abertura', 'Maré', 'Bis');
});

test('a carried song stays on screen in a list longer than it', async ({ page }) => {
  await addSongs(page, ...Array.from({ length: 20 }, (_, i): [string, string] => [`Música ${i + 1}`, '3:30']));
  await handle(page, 'Abertura').focus();
  await page.keyboard.press('Enter');
  for (let press = 0; press < 15; press++) await page.keyboard.press('ArrowDown');
  await expect(announced(page, 'Abertura, posição 16 de 23')).toBeAttached();
  await expect(songRows(page).nth(15)).toBeInViewport({ ratio: 1 });
  await expect(handle(page, 'Abertura')).toBeFocused();
  await page.keyboard.press('Escape');
  await handle(page, 'Música 18').focus();
  await page.keyboard.press('Enter');
  for (let press = 0; press < 18; press++) await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Escape');
  await expect(songRows(page).nth(20)).toHaveText(/Música 18/);
  await expect(songRows(page).nth(20)).toBeInViewport({ ratio: 1 });
});

test('undoing a deletion keeps the place a held song was carried to', async ({ page }) => {
  await chooseInMenu(page, 'Maré', 'Apagar');
  await handle(page, 'Bis').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ControlOrMeta+z');
  await expectOrder(page, 'Bis', 'Maré', 'Abertura');
});

test('a song that crosses the end of the show fades to its new colour', async ({ page }) => {
  await setShowTime(page, '8');
  await expect(page.getByText('Fim dos 8 min')).toBeVisible();
  /** Red, green and blue as painted: halfway through a change, the style is written in another colour space. */
  const colour = () =>
    page.evaluate(() => {
      const paint = document.createElement('canvas').getContext('2d')!;
      paint.fillStyle = getComputedStyle([...document.querySelectorAll('.band')].find((each) => each.textContent.includes('Maré'))!).backgroundColor;
      paint.fillRect(0, 0, 1, 1);
      return Array.from(paint.getImageData(0, 0, 1, 1).data).slice(0, 3);
    });
  const before = await colour();
  await menuButton(page, 'Maré').click();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await setAnimationSpeed(page, 0.01);
  await page.getByRole('menuitem', { name: 'Descer' }).click();
  await expectOrder(page, 'Abertura', 'Bis', 'Maré');
  for (const [i, channel] of (await colour()).entries()) expect(Math.abs(channel - before[i]!)).toBeLessThan(20);
  await setAnimationSpeed(page, 10);
  await expect.poll(colour).toEqual([0, 0, 0]);
});

test('songs that change places slide', async ({ page }) => {
  const top = async () => Math.round((await band(page, 'Bis').boundingBox())!.y);
  const before = await top();
  await handle(page, 'Maré').focus();
  await page.keyboard.press('Enter');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await setAnimationSpeed(page, 0.01);
  await page.keyboard.press('ArrowDown');
  await expectOrder(page, 'Abertura', 'Bis', 'Maré');
  expect(Math.abs((await top()) - before), 'still leaving its old place').toBeLessThan(10);
  await setAnimationSpeed(page, 10);
  await expect.poll(top).toBeLessThan(before - 10);
});

test.describe('mouse', () => {
  test.beforeEach(({ hasTouch }) => {
    test.skip(hasTouch, 'needs a mouse');
  });

  test('the handle shows over a song and drags it', async ({ page }, testInfo) => {
    await expect(handle(page, 'Abertura')).toHaveCSS('opacity', '0');
    await band(page, 'Abertura').hover();
    await expect(handle(page, 'Abertura')).toHaveCSS('opacity', '1');
    await handle(page, 'Abertura').hover();
    await checkState(page, testInfo, 'alca-hover');
    const target = (await band(page, 'Bis').boundingBox())!;
    await page.mouse.down();
    await page.mouse.move(target.x, target.y + 30, { steps: 5 });
    await expectOrder(page, 'Maré', 'Bis', 'Abertura');
    await page.screenshot({ path: testInfo.outputPath('arrastando-mouse.png') });
    await page.mouse.up();
    await expect(announced(page, 'Abertura, posição 3 de 3')).toBeAttached();
    await expect(handle(page, 'Abertura')).toBeFocused();
    await page.reload();
    await expectOrder(page, 'Maré', 'Bis', 'Abertura');
  });

  test('Escape gives up a drag, and letting go on the song itself does not open it', async ({ page }) => {
    const target = (await band(page, 'Bis').boundingBox())!;
    await band(page, 'Abertura').hover();
    await handle(page, 'Abertura').hover();
    await page.mouse.down();
    await page.mouse.move(target.x, target.y, { steps: 5 });
    await expectOrder(page, 'Maré', 'Abertura', 'Bis');
    await page.keyboard.press('Escape');
    await expectOrder(page, 'Abertura', 'Maré', 'Bis');
    await page.mouse.up();

    await handle(page, 'Bis').hover();
    await page.mouse.down();
    await page.mouse.move(target.x, target.y + 5, { steps: 5 });
    await page.mouse.up();
    await expectOrder(page, 'Abertura', 'Maré', 'Bis');
    await expect(page.getByRole('form', { name: 'Editar Bis' })).toBeHidden();

    await handle(page, 'Bis').hover();
    await page.mouse.down();
    await page.mouse.move(target.x, target.y + 5, { steps: 5 });
    await page.keyboard.press('Escape');
    // Longer than a timer that only waits for the click of the same moment.
    await page.waitForTimeout(100);
    await page.mouse.up();
    await expect(page.getByRole('form', { name: 'Editar Bis' })).toBeHidden();
  });

  test('a song held with the keyboard keeps its place when the mouse takes another', async ({ page }) => {
    await handle(page, 'Abertura').focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowDown');
    await expectOrder(page, 'Maré', 'Abertura', 'Bis');
    const target = (await band(page, 'Maré').boundingBox())!;
    await band(page, 'Bis').hover();
    await handle(page, 'Bis').hover();
    await page.mouse.down();
    await page.mouse.move(target.x, target.y - 10, { steps: 5 });
    await expectOrder(page, 'Bis', 'Maré', 'Abertura');
    await page.mouse.up();
    await page.reload();
    await expectOrder(page, 'Bis', 'Maré', 'Abertura');
  });
});

test.describe('touch', () => {
  test.beforeEach(({ hasTouch }) => {
    test.skip(!hasTouch, 'needs a touch screen');
  });

  test('holding a song and dragging moves it, without the end of the show', async ({ page }, testInfo) => {
    await setShowTime(page, '8');
    const end = page.getByText('Fim dos 8 min');
    const [line, bis] = [(await end.boundingBox())!, (await band(page, 'Bis').boundingBox())!];
    await holdAndDrag(page, band(page, 'Bis'), -170, async () => {
      await expectOrder(page, 'Bis', 'Abertura', 'Maré');
      expect((await band(page, 'Bis').boundingBox())!.y).toBeLessThan(bis.y - 100);
      expect((await end.boundingBox())!.y).toBeGreaterThan(line.y - 60);
      await page.screenshot({ path: testInfo.outputPath('arrastando.png') });
    });
    await expect(announced(page, 'Bis, posição 1 de 3')).toBeAttached();
    await expect(menuButton(page, 'Bis')).toBeFocused();
    await page.reload();
    await expectOrder(page, 'Bis', 'Abertura', 'Maré');
  });

  test('a drag that the phone interrupts puts the song back, and holding still changes nothing', async ({ page }) => {
    await holdAndDrag(page, band(page, 'Abertura'), 130, () => expectOrder(page, 'Maré', 'Bis', 'Abertura'), 'touchCancel');
    await expectOrder(page, 'Abertura', 'Maré', 'Bis');
    await holdAndDrag(page, band(page, 'Maré'), 0, () => Promise.resolve());
    await expect(page.locator('[data-carry]')).toBeHidden();
    await expectOrder(page, 'Abertura', 'Maré', 'Bis');
    await expect(page.getByRole('form', { name: 'Editar Maré' })).toBeHidden();
  });

  test('a long list scrolls while a song is held at its edge', async ({ page }) => {
    await addSongs(page, ...Array.from({ length: 20 }, (_, i): [string, string] => [`Música ${i + 1}`, '3:30']));
    await songRows(page).first().scrollIntoViewIfNeeded();
    const from = (await band(page, 'Abertura').boundingBox())!;
    await holdAndDrag(page, band(page, 'Abertura'), page.viewportSize()!.height - from.y - 20, async () => {
      await expect(songRows(page).last()).toHaveText(/Abertura/);
      await expect(band(page, 'Abertura')).toBeInViewport();
    });
    await expect(announced(page, 'Abertura, posição 23 de 23')).toBeAttached();
  });

  test('a song held near an edge and moved away from it does not scroll the list', async ({ page }) => {
    await addSongs(page, ...Array.from({ length: 20 }, (_, i): [string, string] => [`Música ${i + 1}`, '3:30']));
    await songRows(page).first().scrollIntoViewIfNeeded();
    const top = async () => (await band(page, 'Abertura').boundingBox())!.y;
    const list = (await page.getByRole('main').boundingBox())!;
    const bottom = list.y + list.height;
    const names = await page.locator('.song').evaluateAll((all, limit) => all.filter((each) => each.getBoundingClientRect().bottom < limit).map((each) => each.textContent), bottom - 5);
    const before = await top();
    await holdAndDrag(page, band(page, names.at(-1)!), -18, async () => {
      await page.waitForTimeout(300);
      expect(await top()).toBe(before);
    });
  });

  test('tapping the menu button moves nothing under the finger', async ({ page }) => {
    const duration = page.getByText('3:00 min');
    const before = (await duration.boundingBox())!;
    await menuButton(page, 'Maré').tap();
    await expect(page.getByRole('menuitem', { name: 'Subir' })).toBeVisible();
    expect(await duration.boundingBox()).toEqual(before);
  });

  test('dragging is hinted once, after a song is moved from the menu', async ({ page }) => {
    const hint = page.getByText('Dá para segurar a faixa e arrastar.');
    await chooseInMenu(page, 'Maré', 'Subir');
    await expect(hint).toBeVisible();
    await page.reload();
    await chooseInMenu(page, 'Maré', 'Descer');
    await expect(hint).toBeHidden();
  });
});
