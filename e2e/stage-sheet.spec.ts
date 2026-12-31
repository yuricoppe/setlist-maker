import { expect, test, type Locator, type Page } from '@playwright/test';
import { addSongs, checkState, chooseInMenu, menuButton, nameField, paste, setShowTime, songRows } from './helpers';

const LONG_NAME = 'O Dia em que a Cidade Inteira Parou pra Ouvir a Última Música da Banda da Rua de Trás';

const isDesktop = (page: Page) => page.viewportSize()!.width >= 900;
const openButton = (page: Page) => page.getByRole('button', { name: 'Folha de palco' });
const printButton = (page: Page) => page.getByRole('button', { name: 'Imprimir' });
const sheet = (page: Page) => page.getByRole('complementary', { name: 'Folha de palco' });
const pages = (page: Page) => sheet(page).getByRole('region', { name: /^Página/ });

/** Pastes this many songs, with one-line names, and more lines after them. */
async function pasteSongs(page: Page, count: number, ...more: string[]) {
  const before = await songRows(page).count();
  const lines = [...Array.from({ length: count }, (_, i) => `Noite de Neon ${i + 1} 3:30`), ...more];
  await paste(page, nameField(page), lines.join('\n'));
  await page.getByRole('button', { name: `Adicionar ${lines.length} músicas` }).click();
  await expect(songRows(page)).toHaveCount(before + lines.length);
}
/** On a computer the sheet is always beside the list. */
async function openSheet(page: Page) {
  if (!isDesktop(page)) await openButton(page).click();
  await expect(sheet(page)).toBeVisible();
}
const letterSize = (song: Locator) => song.evaluate((element) => parseFloat(getComputedStyle(element).fontSize));

/** How many pages come out of the printer (Chromium only). */
async function printedPages(page: Page) {
  const pdf = (await page.pdf({ preferCSSPageSize: true })).toString('latin1');
  return pdf.match(/\/Type\s*\/Page\b/g)!.length;
}

/** Nothing of a song is outside its page, on screen and on paper. */
async function expectNothingCut(page: Page) {
  for (const media of ['screen', 'print'] as const) {
    await page.emulateMedia({ media });
    for (const paper of await pages(page).all()) {
      const outside = await paper.evaluate((element) => {
        const box = element.getBoundingClientRect();
        return [...element.querySelectorAll('h2, li, li *')].filter((part) => {
          const { left, right, top, bottom } = part.getBoundingClientRect();
          return left < box.left || right > box.right || top < box.top || bottom > box.bottom || part.scrollWidth > part.clientWidth + 1 && part.clientWidth > 0;
        }).length;
      });
      expect(outside, media).toBe(0);
    }
  }
  await page.emulateMedia({ media: null });
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    window.print = () => { document.documentElement.dataset.printed = 'yes'; };
  });
  await page.goto('/');
});

test('the sheet has the name, the order and the notes, without the times', async ({ page }, testInfo) => {
  await expect(isDesktop(page) ? printButton(page) : openButton(page), 'with no songs').toBeDisabled();
  await checkState(page, testInfo, 'folha-sem-musicas');
  await page.getByRole('textbox', { name: 'Nome da setlist' }).fill('Sexta no bar');
  await addSongs(page, ['Abertura', '2:15'], ['Maré', '3:46'], ['Bis']);
  await setShowTime(page, '55');
  await chooseInMenu(page, 'Maré', 'Editar');
  const form = page.getByRole('form', { name: /Maré/ });
  await form.getByRole('textbox', { name: 'Anotação' }).fill('afinar em ré');
  await form.getByRole('button', { name: 'Salvar' }).click();
  await openSheet(page);
  await expect(pages(page)).toHaveCount(1);
  await expect(pages(page).getByRole('heading')).toHaveText('Sexta no bar');
  await expect(pages(page).getByRole('listitem')).toHaveText(['1Abertura', '2Maré afinar em ré', '3Bis']);
  await checkState(page, testInfo, 'folha');
  await printButton(page).click();
  await expect(page.locator('html')).toHaveAttribute('data-printed', 'yes');
});

test('on a phone, the sheet opens and closes with the keyboard', async ({ page }) => {
  test.skip(isDesktop(page), 'on a computer the sheet is always there');
  await pasteSongs(page, 20);
  const list = page.getByRole('main');
  await list.evaluate((element) => { element.scrollTop = 200; });
  const back = sheet(page).getByRole('button', { name: 'Voltar' });
  for (const close of ['Escape', 'Enter']) {
    await openButton(page).focus();
    await page.keyboard.press('Enter');
    await expect(back).toBeFocused();
    await expect(songRows(page), 'the list is not there for a screen reader').toHaveCount(0);
    await page.keyboard.press(close);
    await expect(sheet(page)).toBeHidden();
    await expect(openButton(page)).toBeFocused();
    expect(await list.evaluate((element) => element.scrollTop), 'the list stays where it was').toBe(200);
  }
});

test('up to 20 songs fit on one page, and more add a page without smaller letters', async ({ page, browserName }, testInfo) => {
  await page.getByRole('textbox', { name: 'Nome da setlist' }).fill('Sexta no bar');
  await pasteSongs(page, 8);
  await openSheet(page);
  const first = pages(page).first().getByRole('listitem').first();
  const large = await letterSize(first);
  const back = async () => isDesktop(page) || (await sheet(page).getByRole('button', { name: 'Voltar' }).click());
  await back();
  await pasteSongs(page, 12);
  await expect(songRows(page)).toHaveCount(20);
  await openSheet(page);
  await expect(pages(page)).toHaveCount(1);
  await expect(pages(page).getByText(/^\d de \d$/), 'one page needs no number').toHaveCount(0);
  const small = await letterSize(first);
  expect(small).toBeLessThan(large);
  if (browserName === 'chromium') expect(await printedPages(page)).toBe(1);
  await checkState(page, testInfo, 'folha-20-musicas');

  await back();
  await addSongs(page, ['Bis', '4:00']);
  await openSheet(page);
  await expect(pages(page)).toHaveCount(2);
  await expect(pages(page).getByRole('heading')).toHaveText(['Sexta no bar', 'Sexta no bar']);
  await expect(pages(page).getByText(/^\d de \d$/)).toHaveText(['1 de 2', '2 de 2']);
  await expect(pages(page).last().getByRole('listitem')).toHaveText(['21Bis']);
  expect(await letterSize(first)).toBe(small);
  expect(await letterSize(pages(page).last().getByRole('listitem'))).toBe(small);
  if (browserName === 'chromium') expect(await printedPages(page)).toBe(2);
  await pages(page).last().scrollIntoViewIfNeeded();
  await checkState(page, testInfo, 'folha-21-musicas');
});

test('long names wrap and are never cut, on screen or on paper', async ({ page, browserName }, testInfo) => {
  await page.getByRole('textbox', { name: 'Nome da setlist' }).fill(LONG_NAME);
  await pasteSongs(page, 3, ...Array.from({ length: 12 }, () => `${LONG_NAME} 3:00 emenda na próxima sem parar`), `${'Aaah'.repeat(30)} 2:00`);
  await openSheet(page);
  await expect(pages(page).getByRole('listitem')).toHaveCount(16);
  const count = await pages(page).count();
  expect(count, 'more pages, although there are fewer than 20 songs').toBeGreaterThan(1);
  await expectNothingCut(page);
  if (browserName === 'chromium') expect(await printedPages(page)).toBe(count);
  await checkState(page, testInfo, 'folha-nomes-longos');
});

const controls: [string, (page: Page) => Promise<void>, (page: Page) => Locator][] = [
  ['the paste dialog', (page) => page.getByRole('button', { name: 'Colar lista' }).click(), (page) => page.getByRole('dialog')],
  ['the menu of a song', (page) => menuButton(page, 'Maré').click(), (page) => page.getByRole('menu')],
  ['the interval field', (page) => page.getByRole('button', { name: /Intervalo/ }).click(), (page) => page.getByRole('dialog')],
];
for (const [what, open, control] of controls) {
  test(`only the sheet prints, also with ${what} open`, async ({ page }) => {
    await addSongs(page, ['Abertura', '2:15'], ['Maré', '3:46']);
    await chooseInMenu(page, 'Abertura', 'Apagar');
    await expect(async () => {
      await open(page);
      await expect(control(page)).toBeVisible({ timeout: 200 });
    }).toPass();
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.paper li:visible')).toHaveText(['1Maré']);
    for (const each of await page.locator('button, input, textarea, [role="dialog"], [role="menu"], [role="status"]').all()) await expect(each).toBeHidden();
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)).toBe('rgb(255, 255, 255)');
  });
}

test('the preview ends with its last page, and opens again at the first song', async ({ page }) => {
  await pasteSongs(page, 41);
  await openSheet(page);
  await expect(pages(page)).toHaveCount(3);
  const scroller = sheet(page);
  const left = await scroller.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
    return element.getBoundingClientRect().bottom - [...element.querySelectorAll('.paper:not(.model)')].at(-1)!.getBoundingClientRect().bottom;
  });
  expect(left, 'only the margin').toBeLessThan(40);
  if (isDesktop(page)) return;
  await page.keyboard.press('Escape');
  await openSheet(page);
  expect(await scroller.evaluate((element) => element.scrollTop)).toBe(0);
});

test('a window that grows with the preview open shows the list again, ready to use', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 760 });
  await addSongs(page, ['Abertura', '2:15'], ['Maré', '3:46']);
  await chooseInMenu(page, 'Abertura', 'Apagar');
  await expect(songRows(page)).toHaveCount(1);
  await openSheet(page);
  await page.setViewportSize({ width: 915, height: 412 });
  await expect(printButton(page)).toBeFocused();
  await page.keyboard.press('ControlOrMeta+z');
  await expect(songRows(page)).toHaveCount(2);
  await page.setViewportSize({ width: 412, height: 760 });
  await expect(sheet(page), 'the list is not covered again').toBeHidden();
});

test('the three buttons take one row on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  const rows = await Promise.all(['Colar lista', 'Copiar como texto', 'Folha de palco'].map(async (name) => (await page.getByRole('button', { name }).last().boundingBox())!.y));
  expect(new Set(rows).size).toBe(1);
});

test('a setlist with no name prints with no title, on as many pages as the preview shows', async ({ page, browserName }, testInfo) => {
  for (const [more, count] of [[20, 1], [1, 2]] as const) {
    await pasteSongs(page, more, ...(more === 1 ? ['Bis 4:00'] : []));
    await openSheet(page);
    await expect(pages(page)).toHaveCount(count);
    await expect(pages(page).getByRole('heading')).toHaveCount(0);
    await expect(pages(page).getByText('Setlist sem nome')).toHaveCount(0);
    await expectNothingCut(page);
    if (browserName === 'chromium') expect(await printedPages(page)).toBe(count);
    await checkState(page, testInfo, `folha-sem-nome-${count}`);
    if (!isDesktop(page)) await page.keyboard.press('Escape');
  }
  await expect(pages(page).getByText(/^\d de \d$/)).toHaveText(isDesktop(page) ? ['1 de 2', '2 de 2'] : []);
});
