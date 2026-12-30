import { expect, test, type Page } from '@playwright/test';
import { addSongs, checkState, chooseInMenu, nameField, songRows } from './helpers';

const copyButton = (page: Page) => page.getByRole('button', { name: 'Copiar como texto' });
const refused = (page: Page) => page.getByRole('dialog', { name: 'Copiar como texto' });
const announced = (page: Page) => page.getByRole('status').filter({ hasText: 'Setlist copiada' });

const refuseToCopy = (page: Page) =>
  page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new DOMException('no', 'NotAllowedError')) } });
  });
const failToSave = (page: Page) =>
  page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
  });

test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

test('the copied setlist, pasted back, gives the same songs', async ({ page, context, browserName }, testInfo) => {
  // A headless Chromium asks for what a person's tap already allows.
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-write']);
  await page.goto('/');
  await expect(copyButton(page), 'with no songs').toBeDisabled();
  await addSongs(page, ['Live 4:20', '3:00'], ['Blink 182', '']);
  const rows = await songRows(page).allTextContents();
  const width = (await copyButton(page).boundingBox())!.width;
  await copyButton(page).click();
  const copied = page.getByRole('button', { name: 'Copiado', exact: true });
  await expect(copied).toBeFocused();
  await expect(announced(page)).toBeAttached();
  expect((await copied.boundingBox())!.width, 'the bar does not move').toBe(width);
  await checkState(page, testInfo, 'copiado');
  await expect(copyButton(page), 'and it can be used again').toBeVisible();

  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(songRows(page)).toHaveCount(0);
  await nameField(page).focus();
  await page.keyboard.press('ControlOrMeta+v');
  await page.getByRole('button', { name: 'Adicionar 2 músicas' }).click();
  await expect(songRows(page)).toHaveText(rows);
});

test('when the browser refuses to copy, the text is there to copy by hand', async ({ page }, testInfo) => {
  await refuseToCopy(page);
  await page.goto('/');
  await addSongs(page, ['Abertura', '2:15'], ['Maré', '3:45'], ['Bis', '']);
  await chooseInMenu(page, 'Abertura', 'Apagar');
  await expect(songRows(page)).toHaveCount(2);
  await copyButton(page).press('Enter');
  const text = refused(page).getByRole('textbox', { name: 'Setlist como texto' });
  await expect(text).toBeFocused();
  await expect(text).toHaveValue('*Setlist sem nome*\n1. Maré 3:45\n2. Bis --:--');
  await expect(text).toHaveAccessibleDescription('O navegador não deixou copiar. Selecione o texto abaixo.');
  expect(await text.evaluate((field: HTMLTextAreaElement) => field.selectionEnd - field.selectionStart), 'already selected').toBe((await text.inputValue()).length);
  await expect(announced(page)).not.toBeAttached();
  await checkState(page, testInfo, 'copia-recusada');
  await page.keyboard.press('ControlOrMeta+z');
  await page.keyboard.press('Tab');
  await expect(refused(page).getByRole('button', { name: 'Fechar' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(refused(page)).toBeHidden();
  await expect(copyButton(page)).toBeFocused();
  await expect(songRows(page), 'nothing was undone behind the dialog').toHaveCount(2);
});

test('the warning that nothing is saved offers to copy', async ({ page, context, browserName }, testInfo) => {
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-write']);
  await failToSave(page);
  await page.goto('/');
  await addSongs(page, ['Abertura', '2:15']);
  await expect(page.getByRole('alert')).toHaveText('Suas mudanças não estão sendo salvas neste aparelho. Copie a setlist como texto para não perder.');
  await checkState(page, testInfo, 'nao-salvo-com-copia');
  await copyButton(page).first().click();
  await expect(announced(page)).toBeAttached();
  await expect(page.getByRole('button', { name: 'Copiado', exact: true })).toHaveCount(1);
});
