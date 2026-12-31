import { expect, test, type Page } from '@playwright/test';
import { addSongs, checkState, chooseInMenu, menuButton, nameField, openFields, setShowTime, songRows, verdict } from './helpers';

const setlistName = (page: Page) => page.getByRole('textbox', { name: 'Nome da setlist' });
const toSetlists = (page: Page) => page.getByRole('link', { name: 'Minhas setlists' });
const title = (page: Page) => page.getByRole('heading', { name: 'Minhas setlists' });
const items = (page: Page) => page.getByRole('list', { name: 'Minhas setlists' }).getByRole('listitem');
const newButton = (page: Page) => page.getByRole('button', { name: 'Nova setlist' });
const announced = (page: Page, words: string) => page.getByRole('status').filter({ hasText: words });

/** From the list of setlists or from an open one. */
async function create(page: Page, name: string, ...songs: [string, string?][]) {
  if (await toSetlists(page).isVisible()) await toSetlists(page).click();
  await newButton(page).click();
  await setlistName(page).fill(name);
  if (songs.length > 0) await addSongs(page, ...songs);
}
async function setDate(page: Page, name: string, date: string) {
  await chooseInMenu(page, name, 'Data do show…');
  await page.getByRole('dialog').getByLabel('Data').fill(date);
  await page.getByRole('button', { name: 'Salvar' }).click();
}
/** A date this many days from now, as the field takes it. */
const inDays = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toLocaleDateString('sv');
};
/** The first setlist, from the first visit, with this name and one song. */
async function start(page: Page, name = 'Sexta no bar') {
  await setlistName(page).fill(name);
  await addSongs(page, ['Maré', '3:45']);
  await expect(songRows(page)).toHaveCount(1);
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
});

test('each show has its setlist, and the next show comes first', async ({ page }, testInfo) => {
  await start(page);
  await setShowTime(page, '55');
  await create(page, 'Festival da Praça');
  await create(page, 'Ensaio aberto', ['Bis', '2:00']);
  await toSetlists(page).click();
  await expect(title(page)).toBeVisible();
  await expect(page.getByText('Suas setlists ficam só neste aparelho.')).toBeVisible();
  await expect(items(page)).toHaveText([/Ensaio aberto.*1 música/, /Festival da Praça.*sem músicas/, /Sexta no bar.*1 música, sobram 51 min/]);
  await setDate(page, 'Ensaio aberto', inDays(-3));
  await setDate(page, 'Sexta no bar', inDays(9));
  await expect(menuButton(page, 'Sexta no bar'), 'the focus follows the setlist').toBeFocused();
  await setDate(page, 'Festival da Praça', inDays(2));
  await expect(items(page)).toHaveText([/Festival da Praça.*\d+ [a-z]{3}/, /Sexta no bar/, /Ensaio aberto/]);
  await checkState(page, testInfo, 'minhas-setlists');
  await setDate(page, 'Festival da Praça', '');
  await expect(items(page)).toHaveText([/Sexta no bar/, /Festival da Praça/, /Ensaio aberto/]);

  await page.getByRole('link', { name: /Sexta no bar/ }).click();
  await expect(setlistName(page)).toHaveValue('Sexta no bar');
  await expect(songRows(page)).toHaveText([/Maré/]);
  await page.goto('/');
  await expect(setlistName(page), 'the app opens with the last one').toHaveValue('Sexta no bar');
});

test('the back button of the browser goes from screen to screen', async ({ page }) => {
  await start(page);
  await toSetlists(page).click();
  await newButton(page).click();
  await expect(nameField(page), 'ready to type').toBeFocused();
  await page.goBack();
  await expect(title(page)).toBeVisible();
  await expect(page).toHaveTitle('Minhas setlists');
  await page.goBack();
  await expect(setlistName(page)).toHaveValue('Sexta no bar');
  await expect(page).toHaveTitle('Sexta no bar');
  if (page.viewportSize()!.width >= 900) return;
  const sheet = page.getByRole('complementary', { name: 'Folha de palco' });
  await page.getByRole('button', { name: 'Folha de palco' }).click();
  await expect(sheet).toBeVisible();
  await page.goBack();
  await expect(sheet).toBeHidden();
  await expect(songRows(page)).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Folha de palco' })).toBeFocused();
});

test('a copy starts the next show from an earlier one, with the keyboard', async ({ page }) => {
  await start(page);
  await setShowTime(page, '55');
  await toSetlists(page).press('Enter');
  await expect(page.getByRole('link', { name: /Sexta no bar/ })).toBeFocused();
  await setDate(page, 'Sexta no bar', inDays(2));
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: 'Duplicar' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(setlistName(page)).toHaveValue('Sexta no bar (cópia)');
  await expect(songRows(page)).toHaveText([/Maré/]);
  await expect(verdict(page)).toHaveText(/Sobram 51 min/);
  await openFields(page);
  await addSongs(page, ['Bis', '2:00']);
  await toSetlists(page).press('Enter');
  await expect(items(page), 'the first one did not change, and only it has a date').toHaveText([/Sexta no bar1 música.*\d+ [a-z]{3}/, /Sexta no bar \(cópia\)2 músicas, sobram 48 min$/]);
});

test('a deleted setlist can come back, and the focus goes to the next one', async ({ page }, testInfo) => {
  await start(page, 'A');
  await create(page, 'B');
  await create(page, 'C');
  await toSetlists(page).click();
  await chooseInMenu(page, 'B', 'Apagar');
  await expect(items(page)).toHaveText([/^C/, /^A/]);
  await expect(menuButton(page, 'A')).toBeFocused();
  await expect(announced(page, 'B foi apagada.')).toBeAttached();
  await checkState(page, testInfo, 'setlist-apagada');
  await page.keyboard.press('ControlOrMeta+z');
  await expect(items(page)).toHaveText([/^C/, /^B/, /^A/]);
  await expect(menuButton(page, 'B')).toBeFocused();
  await expect(announced(page, 'B voltou')).toBeAttached();
  await chooseInMenu(page, 'A', 'Apagar');
  await expect(menuButton(page, 'B'), 'the one before, when there is none after').toBeFocused();
  await page.getByRole('button', { name: 'Dispensar' }).click();
  await expect(menuButton(page, 'B')).toBeFocused();
  await chooseInMenu(page, 'B', 'Apagar');
  await chooseInMenu(page, 'C', 'Apagar');
  await expect(page.getByText('Nenhuma setlist por aqui.')).toBeVisible();
  await expect(newButton(page)).toBeFocused();
  await checkState(page, testInfo, 'minhas-setlists-vazia');
  await page.reload();
  await expect(page.getByText('Nenhuma setlist por aqui.')).toBeVisible();
  await newButton(page).click();
  await expect(setlistName(page)).toHaveValue('Setlist sem nome');
});

test('many setlists scroll, and a long name wraps', async ({ page }, testInfo) => {
  await start(page);
  const long = 'O Dia em que a Cidade Inteira Parou pra Ouvir a Banda da Rua de Trás no Festival da Praça';
  await page.evaluate((name) => {
    const data = JSON.parse(localStorage.getItem('setlist-maker')!);
    const [first] = data.setlists;
    data.setlists = Array.from({ length: 30 }, (_, i) => ({ ...first, id: i === 0 ? first.id : `x${i}`, name: i === 1 ? name : 'Sexta no bar' }));
    localStorage.setItem('setlist-maker', JSON.stringify(data));
  }, long);
  await page.reload();
  await toSetlists(page).click();
  await expect(items(page), 'equal names are fine').toHaveCount(30);
  const [short, wrapped] = [(await items(page).nth(2).boundingBox())!, (await items(page).nth(1).boundingBox())!];
  const name = (await page.getByText(long).boundingBox())!;
  expect(name.height).toBeGreaterThan((await page.getByText('Sexta no bar').first().boundingBox())!.height);
  expect(name.y + name.height).toBeLessThanOrEqual(wrapped.y + wrapped.height);
  expect(name.x + name.width).toBeLessThanOrEqual(short.x + short.width);
  await checkState(page, testInfo, 'muitas-setlists');
  await items(page).last().scrollIntoViewIfNeeded();
  await expect(newButton(page)).toBeInViewport({ ratio: 1 });
});

test('a date typed by half is not taken for no date', async ({ page }, testInfo) => {
  await start(page);
  await toSetlists(page).click();
  await setDate(page, 'Sexta no bar', '2027-01-17');
  await chooseInMenu(page, 'Sexta no bar', 'Data do show…');
  const field = page.getByRole('dialog').getByLabel('Data');
  await expect(field).toHaveValue('2027-01-17');
  await field.focus();
  await page.keyboard.press('Backspace');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(field).toHaveAccessibleDescription('Falta uma parte da data. Para ficar sem data, apague tudo.');
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await checkState(page, testInfo, 'data-incompleta');
  await page.keyboard.press('Escape');
  await expect(items(page)).toHaveText([/17 jan/]);

  await chooseInMenu(page, 'Sexta no bar', 'Data do show…');
  await field.fill('0027-01-17');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(field).toHaveAccessibleDescription('Escreva o ano com quatro números, como 2027.');
});

test('two tabs follow each other, and the last change stays', async ({ page, context }, testInfo) => {
  await start(page);
  const other = await context.newPage();
  await other.goto('/');
  await expect(songRows(other)).toHaveCount(1);
  await openFields(other);
  await addSongs(other, ['Bis', '2:00']);
  await expect(songRows(page)).toHaveCount(2);
  await create(other, 'Festival', ['Abertura', '1:00']);
  await expect(songRows(other)).toHaveCount(1);
  await expect(setlistName(page), 'each tab stays where it is').toHaveValue('Sexta no bar');
  await addSongs(page, ['Telhado', '3:00']);
  await toSetlists(other).click();
  await expect(items(other)).toHaveText([/Festival.*1 música/, /Sexta no bar.*3 músicas/]);

  await chooseInMenu(other, 'Sexta no bar', 'Apagar');
  await expect(page.getByRole('heading', { name: 'Esta setlist foi apagada em outra aba.' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Restaurar' })).toBeFocused();
  await checkState(page, testInfo, 'apagada-em-outra-aba');
  await page.getByRole('button', { name: 'Restaurar' }).click();
  await expect(songRows(page)).toHaveCount(3);
  await expect(items(other)).toHaveCount(2);
  await expect(other.getByRole('button', { name: 'Desfazer' }), 'nothing left to undo').toBeHidden();

  await chooseInMenu(other, 'Sexta no bar', 'Apagar');
  await page.getByRole('link', { name: 'Minhas setlists' }).click();
  await expect(items(page)).toHaveText([/Festival/]);
});

/** From here on, this tab cannot save, until the function returned is called. */
async function fillStorage(page: Page) {
  await page.evaluate(() => {
    const save = Storage.prototype.setItem;
    Object.assign(window, { free: () => { Storage.prototype.setItem = save; } });
    Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
  });
  return () => page.evaluate(() => (window as unknown as { free: () => void }).free());
}

test('a tab that could not save for a while does not undo what the others saved', async ({ page, context }) => {
  await start(page, 'A');
  await create(page, 'B', ['Bis']);
  const other = await context.newPage();
  await other.goto('/');
  await expect(setlistName(other)).toHaveValue('B');
  await toSetlists(page).click();
  await page.getByRole('link', { name: /^A/ }).click();
  const free = await fillStorage(page);
  await setlistName(page).fill('A mudada');
  await expect(page.getByRole('alert')).toContainText('não estão sendo salvas');
  await setlistName(other).fill('B mudada');
  await create(other, 'C');
  await free();
  await setlistName(page).fill('A mudada de novo');
  await expect(page.getByRole('alert')).toBeHidden();
  await toSetlists(page).click();
  await expect(items(page)).toHaveText([/^C/, /^B mudada/, /^A mudada de novo/]);
  await toSetlists(other).click();
  await expect(items(other)).toHaveText([/^C/, /^B mudada/, /^A mudada de novo/]);
});

test('what was being typed is still there when a setlist deleted in another tab comes back', async ({ page, context }) => {
  await start(page);
  await nameField(page).fill('Telh');
  await page.getByRole('button', { name: 'Colar lista' }).click();
  const pasting = page.getByRole('dialog', { name: 'Colar lista' });
  await expect(async () => {
    if (!(await pasting.isVisible())) await page.getByRole('button', { name: 'Colar lista' }).click();
    await expect(pasting).toBeVisible({ timeout: 200 });
  }).toPass();
  await pasting.getByRole('textbox').fill('Bis 2:00');
  const other = await context.newPage();
  await other.goto('/#/minhas-setlists');
  await chooseInMenu(other, 'Sexta no bar', 'Apagar');
  await page.getByRole('button', { name: 'Restaurar' }).click();
  await expect(pasting.getByRole('textbox')).toHaveValue('Bis 2:00');
  await page.keyboard.press('Escape');
  await expect(nameField(page)).toHaveValue('Telh');
});

test('only a setlist deleted in another tab is said to be', async ({ page, context }) => {
  const other = await context.newPage();
  await other.goto('/');
  await start(page);
  await expect(setlistName(other), 'its own was never saved').toHaveValue('Sexta no bar');
  await toSetlists(page).click();
  await chooseInMenu(page, 'Sexta no bar', 'Apagar');
  await page.goBack();
  await expect(page.getByText('Nenhuma setlist por aqui.')).toBeVisible();
  await expect(page.getByText('foi apagada em outra aba')).toBeHidden();
});

test('coming back to Minhas setlists finds it where it was', async ({ page, context }) => {
  await start(page);
  await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem('setlist-maker')!);
    data.setlists = Array.from({ length: 40 }, (_, i) => ({ ...data.setlists[0], id: i === 0 ? data.setlists[0].id : `x${i}`, name: `Show ${i}` }));
    localStorage.setItem('setlist-maker', JSON.stringify(data));
  });
  await page.goto('/#/minhas-setlists');
  await page.reload();
  const link = page.getByRole('link', { name: /^Show 20/ });
  await link.scrollIntoViewIfNeeded();
  const before = (await link.boundingBox())!.y;
  await link.click();
  await expect(page.getByRole('heading', { level: 1, name: 'Show 20' }), 'it says which one opened').toBeFocused();
  const other = await context.newPage();
  await other.goto('/#/setlist/x3');
  await expect(setlistName(other)).toHaveValue('Show 3');
  await toSetlists(page).click();
  await expect(link).toBeFocused();
  expect((await link.boundingBox())!.y).toBe(before);
});

test('a second tap does nothing on the screen that just opened', async ({ page }) => {
  await start(page);
  await toSetlists(page).click();
  const box = (await items(page).first().boundingBox())!;
  await page.mouse.move(box.x + 60, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.up();
  await expect(songRows(page)).toHaveCount(1);
  await page.evaluate(() => {
    // Whatever opened, a song is under the finger.
    Object.assign(document.querySelector<HTMLElement>('[data-song]')!.style, { inset: '0', position: 'fixed' });
  });
  await page.mouse.down();
  await page.mouse.up();
  await expect(page.getByRole('form', { name: /Editar/ })).toBeHidden();
});

test('with text at 200% the name of the setlist has a line of its own', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await start(page);
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  const [name, link] = [(await setlistName(page).boundingBox())!, (await toSetlists(page).boundingBox())!];
  expect(name.y).toBeGreaterThanOrEqual(link.y + link.height);
  expect(name.width).toBeGreaterThan(link.width);
});

test('when nothing can be saved, the list of setlists says so too', async ({ page }) => {
  await start(page);
  await toSetlists(page).click();
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
  await chooseInMenu(page, 'Sexta no bar', 'Apagar');
  await expect(page.getByRole('alert')).toHaveText('Suas mudanças não estão sendo salvas neste aparelho.');
});
