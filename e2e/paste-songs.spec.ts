import { expect, test, type Page } from '@playwright/test';
import { addSongs, checkState, chooseInMenu, nameField, paste, reportVisibleArea, setShowTime, songRows, verdict } from './helpers';

const LIST = '*Sexta no bar*\n1. Abertura 2:15\n2. Noite de Neon 3:42\n\n3. Asfalto Quente 3.18 capo na 2\n4. Blink 182';
const dialog = (page: Page) => page.getByRole('dialog', { name: 'Colar lista' });
const text = (page: Page) => dialog(page).getByRole('textbox', { name: 'Uma música por linha' });
const found = (page: Page) => dialog(page).getByRole('listitem');
const summary = (page: Page) => dialog(page).getByRole('status');
/** In the bar under the list. An empty list shows a second one, next to its text. */
const button = (page: Page) => page.getByRole('button', { name: 'Colar lista' }).last();
const announced = (page: Page, words: string) => page.getByRole('status').filter({ hasText: words });

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
});

test('a list pasted into the name field is checked, and then goes after the songs already there', async ({ page }, testInfo) => {
  await addSongs(page, ['Intro', '1:00']);
  await setShowTime(page, '20');
  await paste(page, nameField(page), LIST);
  await expect(summary(page)).toHaveText('4 músicas encontradas, 1 sem duração');
  await expect(announced(page, '4 músicas encontradas, 1 sem duração'), 'on the dialog, and read out as it opens').toHaveCount(2);
  await expect(found(page)).toHaveText([/Abertura.*2:15/, /Noite de Neon.*3:42/, /Asfalto Quente.*capo na 2.*3:18/, /Blink 182.*sem duração/]);
  await expect(page.locator('main'), 'out of reach while the list is checked').toHaveJSProperty('inert', true);
  await expect(page.locator('[data-song]'), 'nothing enters before it is checked').toHaveCount(1);
  await checkState(page, testInfo, 'conferencia-sem-duracao');

  await dialog(page).getByRole('button', { name: 'Adicionar 4 músicas' }).click();
  await expect(dialog(page)).toBeHidden();
  await expect(songRows(page)).toHaveText([/Intro/, /Abertura/, /Noite de Neon/, /Asfalto Quente.*capo na 2/, /Blink 182.*sem duração/]);
  await expect(announced(page, '4 músicas adicionadas')).toBeAttached();
  await expect(verdict(page)).toHaveText(/Sobram até/);
  await expect(nameField(page)).toBeFocused();
  await expect(nameField(page)).toHaveValue('');
  await expect(page.getByRole('textbox', { name: 'Nome da setlist' }), 'the setlist already had songs').toHaveValue('Setlist sem nome');
  await page.reload();
  await expect(songRows(page)).toHaveCount(5);
});

test('the empty list offers to paste, and the text can be corrected while it is checked', async ({ page }, testInfo) => {
  await expect(page.getByText('Sua setlist começa aqui. Digite a primeira música ou cole a lista que você já tem.')).toBeVisible();
  await checkState(page, testInfo, 'vazia');
  await page.getByRole('button', { name: 'Colar lista' }).first().click();
  await expect(text(page)).toBeFocused();
  await expect(dialog(page).getByRole('button', { name: 'Adicionar' })).toBeDisabled();
  await checkState(page, testInfo, 'conferencia-vazia');
  await paste(page, text(page), 'Abertura 2:15\nMaré 3:75');
  await expect(summary(page)).toHaveText('2 músicas encontradas, 1 sem duração');
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Backspace');
  await page.keyboard.type('45');
  await expect(summary(page)).toHaveText('2 músicas encontradas');
  await expect(found(page).last()).toHaveText(/Maré.*3:45/);
  await checkState(page, testInfo, 'conferencia');
  await text(page).fill('Maré');
  await expect(summary(page)).toHaveText('1 música encontrada, 1 sem duração');
  await dialog(page).getByRole('button', { name: 'Adicionar 1 música' }).click();
  await expect(songRows(page)).toHaveText([/Maré/]);
  await expect(nameField(page)).toBeFocused();
});

test('a text with no songs says so and is kept', async ({ page }, testInfo) => {
  await paste(page, nameField(page), '---\n...');
  await expect(summary(page)).toHaveText('Não achei nenhuma música. Cole uma por linha.');
  await expect(text(page)).toHaveValue('---\n...');
  await expect(dialog(page).getByRole('button', { name: 'Adicionar' })).toBeDisabled();
  await checkState(page, testInfo, 'conferencia-nenhuma');
});

test('cancelling leaves the setlist as it was, and the focus where it was', async ({ page }) => {
  await addSongs(page, ['Intro', '1:00']);
  await nameField(page).fill('Cor');
  await paste(page, nameField(page), LIST);
  await expect(dialog(page), 'so that a phone shows what was found, not its keyboard').toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();
  await expect(nameField(page)).toBeFocused();
  await expect(nameField(page)).toHaveValue('Cor');
  // Just after a song is added, a tap may be the second of a double tap.
  await expect(async () => {
    await button(page).click();
    await expect(dialog(page)).toBeVisible({ timeout: 100 });
  }).toPass();
  await text(page).fill(LIST);
  await dialog(page).getByRole('button', { name: 'Cancelar' }).click();
  await expect(button(page)).toBeFocused();
  await expect(songRows(page)).toHaveCount(1);
});

test('a single line goes into the name field like any other text', async ({ page }) => {
  await paste(page, nameField(page), 'Noite de Neon\n');
  await expect(nameField(page)).toHaveValue('Noite de Neon');
  await expect(dialog(page)).toBeHidden();
});

test('a tap outside does not lose the text', async ({ page }) => {
  await button(page).click();
  await text(page).fill(LIST);
  await page.mouse.click(5, 5);
  await expect(text(page)).toHaveValue(LIST);
});

test('a long list scrolls inside, and the buttons stay where they are', async ({ page }) => {
  await button(page).click();
  const cancel = dialog(page).getByRole('button', { name: 'Cancelar' });
  const field = async () => (await text(page).boundingBox())!.y;
  const before = [(await cancel.boundingBox())!.y, await field()];
  await text(page).fill(Array.from({ length: 100 }, (_, i) => `${i + 1}. Música ${i + 1} 3:30`).join('\n'));
  await expect(summary(page)).toHaveText('100 músicas encontradas');
  expect([(await cancel.boundingBox())!.y, await field()]).toEqual(before);
  await dialog(page).getByRole('list').focus();
  await page.keyboard.press('End');
  await expect(found(page).last()).toBeInViewport();
  await reportVisibleArea(page, 420);
  await expect.poll(async () => { const box = (await cancel.boundingBox())!; return box.y + box.height; }).toBeLessThanOrEqual(420);
});

test('typing a list by hand moves nothing and shows no error between two keys', async ({ page }) => {
  await button(page).click();
  const box = () => text(page).boundingBox();
  const before = await box();
  const seen = await page.evaluateHandle(() => {
    const messages: string[] = [];
    new MutationObserver(() => messages.push(document.querySelector('.dialog output')!.textContent!)).observe(document.querySelector('.dialog')!, { childList: true, characterData: true, subtree: true });
    return messages;
  });
  await text(page).pressSequentially('1. Mar');
  await expect(summary(page)).toHaveText('1 música encontrada, 1 sem duração');
  expect((await seen.jsonValue()).join()).not.toContain('Não achei');
  expect(await box()).toEqual(before);
  await text(page).fill('...');
  await expect(summary(page), 'after a pause').toHaveText('Não achei nenhuma música. Cole uma por linha.');
  expect(await box()).toEqual(before);
});

test('undoing the typing does not bring back a song deleted before', async ({ page }) => {
  await addSongs(page, ['Intro', '1:00'], ['Maré', '3:45']);
  await chooseInMenu(page, 'Intro', 'Apagar');
  await expect(songRows(page)).toHaveCount(1);
  await expect(async () => {
    await button(page).click();
    await expect(dialog(page)).toBeVisible({ timeout: 100 });
  }).toPass();
  await text(page).pressSequentially('Bis');
  await page.keyboard.press('ControlOrMeta+z');
  await expect(text(page)).not.toHaveValue('Bis');
  await page.keyboard.press('ControlOrMeta+z');
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();
  await expect(songRows(page)).toHaveText([/Maré/]);
});

test('with text at 200% on a narrow phone, nothing in the dialog overlaps or is cut', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  await button(page).click();
  await text(page).fill(Array.from({ length: 100 }, (_, i) => `Música ${i} 3:30`).join('\n') + '\nMaré');
  await expect(found(page)).toHaveCount(101);
  const count = (await summary(page).boundingBox())!;
  expect(count.y + count.height).toBeLessThanOrEqual((await dialog(page).getByRole('list').boundingBox())!.y);
  expect(await page.locator('.modal').evaluate((modal) => modal.scrollWidth - modal.clientWidth)).toBe(0);
});

test('a pasted list does not change the name that the person gave to the setlist', async ({ page }) => {
  const setlistName = page.getByRole('textbox', { name: 'Nome da setlist' });
  await setlistName.fill('Sábado');
  await paste(page, nameField(page), LIST);
  await dialog(page).getByRole('button', { name: 'Adicionar 4 músicas' }).click();
  await expect(songRows(page)).toHaveCount(4);
  await expect(setlistName).toHaveValue('Sábado');
});
