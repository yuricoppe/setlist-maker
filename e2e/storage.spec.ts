import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { addSongs, checkState, nameField, openFields, songRows } from './helpers';

const WARNING = 'Suas mudanças não estão sendo salvas neste aparelho.';

const stored = (page: Page) => page.evaluate(() => Object.fromEntries(Object.entries(localStorage)));

test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

test('when saving fails a warning stays, editing goes on, and it leaves once saving works again', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    const save = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (!document.documentElement.dataset.full) return save.call(this, key, value);
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await page.goto('/');
  await page.evaluate(() => { document.documentElement.dataset.full = 'yes'; });
  await addSongs(page, ['A', '3:00'], ['B', '3:00']);
  await expect(page.getByRole('alert')).toContainText(WARNING);
  await expect(songRows(page)).toHaveCount(2);
  await checkState(page, testInfo, 'nao-salvo');

  await page.evaluate(() => { delete document.documentElement.dataset.full; });
  await addSongs(page, ['C', '3:00']);
  await expect(page.getByText(WARNING)).toBeHidden();
  await page.reload();
  await expect(songRows(page)).toHaveCount(3);
});

test('with storage blocked the app still opens and says that nothing is saved', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('blocked', 'SecurityError'); } });
  });
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText(WARNING);
  await addSongs(page, ['A', '3:00']);
  await expect(songRows(page)).toHaveCount(1);
});

const damages: Record<string, (text: string) => string> = {
  'cut short': (text) => text.slice(0, -5),
  'not JSON': () => 'olá',
  'null': () => 'null',
  'from a newer version': (text) => text.replace(/"version":\d+/, '"version":999'),
  'with a song of the wrong type': (text) => text.replace('"songs":[{', '"songs":[7,{'),
  'with a duration of the wrong type': (text) => text.replace('"duration":180', '"duration":"três"'),
  'with a show time of a fraction of a minute': (text) => text.replace('"interval":30', '"interval":30,"showTime":1'),
  'of the first version with no setlist': () => '{"version":1,"openId":"a","setlists":[]}',
  'with an id that does not fit in an address': (text) => text.replaceAll(/"(openId|id)":"[^"]*"/g, '"$1":"a/b"'),
  'with a date that does not exist': (text) => text.replace('"interval":30', '"interval":30,"date":"2026-02-30"'),
};

for (const [name, damage] of Object.entries(damages)) {
  test(`stored data ${name} is kept until the person decides`, async ({ page }, testInfo) => {
    await page.goto('/');
    await addSongs(page, ['A', '3:00']);
    await expect(songRows(page)).toHaveCount(1);
    const before = await stored(page);
    const damaged = Object.fromEntries(Object.entries(before).map(([key, text]) => [key, damage(text)]));
    expect(damaged).not.toEqual(before);
    await page.evaluate((entries) => { for (const [key, text] of Object.entries(entries)) localStorage.setItem(key, text); }, damaged);

    await page.reload();

    await expect(page.getByText('Não consegui abrir suas setlists salvas.')).toBeVisible();
    expect(await stored(page)).toEqual(damaged);
    if (name !== 'cut short') return;

    await expect(page.getByText('Se começar do zero, serão substituídas: baixe antes.')).toBeVisible();
    await checkState(page, testInfo, 'dados-ilegiveis');
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Baixar os dados' }).click()]);
    expect(await readFile(await download.path(), 'utf8')).toBe(Object.values(damaged)[0]);
    await page.getByRole('button', { name: 'Começar do zero' }).click();
    await expect(nameField(page)).toBeFocused();
    await addSongs(page, ['Nova', '3:00']);
    await page.reload();
    await expect(songRows(page)).toHaveText([/Nova/]);
  });
}

test('setlists saved by the first version of the app still open', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('setlist-maker', '{"version":1,"openId":"a","setlists":[{"id":"a","name":"Sexta no bar","interval":30,"songs":[{"id":"s","name":"Maré"}]}]}'));
  await page.reload();
  await expect(songRows(page)).toHaveText([/Maré/]);
  await openFields(page);
  await addSongs(page, ['Bis']);
  await page.reload();
  await expect(songRows(page)).toHaveCount(2);
});

test('starting over in one tab does not erase what another has already started', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('setlist-maker', 'olá'));
  await page.reload();
  const other = await context.newPage();
  await other.goto('/');
  await expect(other.getByRole('button', { name: 'Começar do zero' })).toBeVisible();
  await page.getByRole('button', { name: 'Começar do zero' }).click();
  await addSongs(page, ['Nova', '3:00']);
  await expect(songRows(other), 'the data can be read now').toHaveText([/Nova/]);
});
