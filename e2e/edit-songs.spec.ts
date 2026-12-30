import { expect, test, type Page } from '@playwright/test';
import { addSongs, checkState, chooseInMenu, durationField, menuButton, nameField, paste, reportVisibleArea, setAnimationSpeed, setShowTime, songRows, swipe, verdict } from './helpers';

const editForm = (page: Page, song: string) => page.getByRole('form', { name: `Editar ${song}`, exact: true });
const band = (page: Page, song: string) => page.getByRole('list', { name: 'Músicas' }).getByText(song, { exact: true });
const undo = (page: Page) => page.getByRole('button', { name: 'Desfazer' });
const announced = (page: Page, text: string) => page.getByRole('status').filter({ hasText: text });

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await addSongs(page, ['Abertura', '4:00'], ['Maré', '3:00'], ['Bis', '2:00']);
});

test("a song's menu opens from the keyboard and names its song", async ({ page }, testInfo) => {
  const button = menuButton(page, 'Maré');
  await menuButton(page, 'Abertura').focus();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Mover Maré' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(button).toBeFocused();
  await expect(page.getByRole('tooltip', { name: 'Mais ações para Maré' })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem')).toHaveText(['Editar', 'Subir', 'Descer', 'Mover para a posição…', 'Apagar']);
  await expect(page.getByRole('menuitem', { name: 'Editar' })).toBeFocused();
  await checkState(page, testInfo, 'menu');
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();

  await button.click();
  await page.getByRole('menuitem', { name: 'Apagar' }).hover();
  await expect(page.getByRole('menuitem', { name: 'Apagar' })).toBeFocused();
  await page.screenshot({ path: testInfo.outputPath('menu-hover.png') });
});

test('a song is corrected and gets a note, with the keyboard alone', async ({ page }, testInfo) => {
  await setShowTime(page, '20');
  await menuButton(page, 'Maré').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  const form = editForm(page, 'Maré');
  await expect(form.getByRole('textbox', { name: 'Nome' })).toBeFocused();
  await expect(form.getByRole('textbox', { name: 'Duração' })).toHaveValue('3:00');
  await checkState(page, testInfo, 'em-edicao');
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('Maré Alta');
  await page.keyboard.press('Tab');
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('500');
  await expect(form).toContainText('5 min');
  await page.keyboard.press('Tab');
  await page.keyboard.type('afinar em ré');
  await page.keyboard.press('Enter');

  await expect(songRows(page)).toHaveText([/Abertura/, /Maré Alta.*afinar em ré.*5:00/, /Bis/]);
  await expect(menuButton(page, 'Maré Alta')).toBeFocused();
  await expect(verdict(page)).toHaveText('Sobram 8 min');
  await checkState(page, testInfo, 'com-anotacao');

  await page.reload();
  await expect(songRows(page).nth(1)).toHaveText(/Maré Alta.*afinar em ré/);
  await chooseInMenu(page, 'Maré Alta', 'Editar');
  await editForm(page, 'Maré Alta').getByRole('textbox', { name: 'Anotação' }).fill(' ');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(songRows(page).nth(1)).not.toContainText('afinar em ré');
});

test('an edit that cannot be saved keeps the text, and cancelling leaves the song as it was', async ({ page }, testInfo) => {
  await chooseInMenu(page, 'Maré', 'Editar');
  const form = editForm(page, 'Maré');
  const [name, duration] = [form.getByRole('textbox', { name: 'Nome' }), form.getByRole('textbox', { name: 'Duração' })];
  await duration.fill('3:75');
  await page.keyboard.press('Enter');
  await expect(duration).toBeFocused();
  await expect(duration).toHaveValue('3:75');
  await expect(duration).toHaveAccessibleDescription('Não entendi essa duração. Para 3:45, digite 345.');
  await checkState(page, testInfo, 'erro-na-edicao');
  await name.fill(' ');
  await page.keyboard.press('Enter');
  await expect(name).toBeFocused();
  await expect(announced(page, 'Digite o nome da música.')).toBeAttached();

  await page.keyboard.press('Escape');
  await expect(form).toBeHidden();
  await expect(menuButton(page, 'Maré')).toBeFocused();
  await expect(songRows(page).nth(1)).toHaveText(/Maré.*3:00/);
});

test('two songs can be edited at once, and neither loses its text', async ({ page }) => {
  await chooseInMenu(page, 'Maré', 'Editar');
  await editForm(page, 'Maré').getByRole('textbox', { name: 'Nome' }).fill('Maré Alta');
  await chooseInMenu(page, 'Bis', 'Editar');
  await expect(editForm(page, 'Maré').getByRole('textbox', { name: 'Nome' })).toHaveValue('Maré Alta');
});

test('a deleted song leaves at once, and undo puts it back in its place', async ({ page }, testInfo) => {
  await chooseInMenu(page, 'Maré', 'Apagar');
  await expect(songRows(page)).toHaveText([/Abertura/, /Bis/]);
  await expect(announced(page, 'Maré saiu da setlist.')).toBeAttached();
  await expect(menuButton(page, 'Bis')).toBeFocused();
  await checkState(page, testInfo, 'desfazer');

  await undo(page).click();
  await expect(songRows(page)).toHaveText([/Abertura/, /Maré.*3:00/, /Bis/]);
  await expect(announced(page, 'Maré voltou para a setlist')).toBeAttached();
  await expect(menuButton(page, 'Maré')).toBeFocused();
  await expect(undo(page)).toBeHidden();
});

test('the undo notice stays until the next action or until it is dismissed', async ({ page }) => {
  await page.clock.install();
  await page.reload();
  await chooseInMenu(page, 'Maré', 'Apagar');
  await page.clock.fastForward('01:00:00');
  await expect(undo(page)).toBeVisible();
  await page.getByRole('button', { name: 'Dispensar' }).click();
  await expect(undo(page)).toBeHidden();
  await expect(menuButton(page, 'Bis')).toBeFocused();

  await chooseInMenu(page, 'Bis', 'Apagar');
  await expect(menuButton(page, 'Abertura'), 'with no next song, the previous one').toBeFocused();
  await setShowTime(page, '20');
  await expect(undo(page)).toBeHidden();
});

test('deleting the only song shows the empty list, ready to type in', async ({ page }) => {
  for (const song of ['Abertura', 'Maré', 'Bis']) await chooseInMenu(page, song, 'Apagar');
  await expect(page.getByText('Sua setlist começa aqui.')).toBeVisible();
  await expect(nameField(page)).toBeFocused();
  await undo(page).click();
  await expect(songRows(page)).toHaveText([/Bis/]);
});

test('the whole edit form stays above the keyboard, with the verdict on top', async ({ page }) => {
  await setShowTime(page, '99');
  await addSongs(page, ...Array.from({ length: 20 }, (_, i): [string, string] => [`Música ${i + 1}`, '3:30']));
  await chooseInMenu(page, 'Música 12', 'Editar');
  for (const visible of [420, 300]) {
    await reportVisibleArea(page, visible);
    const inView = async () => {
      const [form, top] = await Promise.all([editForm(page, 'Música 12').boundingBox(), verdict(page).boundingBox()]);
      return top!.y >= 0 && form!.y >= top!.y + top!.height && form!.y + form!.height <= visible;
    };
    await expect.poll(inView, `${visible} px`).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(menuButton(page, 'Música 12')).toBeInViewport();
});

test('a deleted song slides out, and only then the songs below and the end of the show move up', async ({ page }) => {
  await setShowTime(page, '8');
  const places = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('.end-of-show, .song')].map((line) => `${line.textContent} ${Math.round(line.getBoundingClientRect().y)}`),
    );
  await expect(page.getByText('Fim dos 8 min')).toBeVisible();
  const before = await places();
  await menuButton(page, 'Maré').click();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await setAnimationSpeed(page, 0.05);
  await page.getByRole('menuitem', { name: 'Apagar' }).click();
  await expect(songRows(page), 'the song is already gone').toHaveCount(2);
  expect(before, 'nothing else has moved yet').toEqual(expect.arrayContaining((await places()).filter((place) => !place.startsWith('Maré'))));
  await setAnimationSpeed(page, 10);
  await expect.poll(async () => (await places()).at(-1)).not.toBe(before.at(-1));
});

test('a song keeps its colour when its fields open', async ({ page }) => {
  const colour = () => page.evaluate(() => getComputedStyle(document.querySelectorAll('.band')[1]!).backgroundColor);
  const before = await colour();
  await menuButton(page, 'Maré').click();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await setAnimationSpeed(page, 0.05);
  await page.getByRole('menuitem', { name: 'Editar' }).click();
  await expect(editForm(page, 'Maré')).toBeVisible();
  expect(await colour()).toBe(before);
});

test('focus goes to the next song even while it is being edited', async ({ page }) => {
  await page.getByRole('button', { name: 'Fechar' }).click();
  await chooseInMenu(page, 'Bis', 'Editar');
  await chooseInMenu(page, 'Maré', 'Apagar');
  await expect(editForm(page, 'Bis').getByRole('textbox', { name: 'Nome' })).toBeFocused();
});

test('undo is one key away, and stays when a setting is opened and left as it was', async ({ page }) => {
  await chooseInMenu(page, 'Maré', 'Apagar');
  await page.getByRole('button', { name: /Intervalo/ }).click();
  await expect(page.getByRole('textbox', { name: /Intervalo/ })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: /Intervalo/ })).toBeFocused();
  await expect(undo(page)).toBeVisible();
  await page.keyboard.press('ControlOrMeta+z');
  await expect(songRows(page)).toHaveCount(3);
  await page.keyboard.press('ControlOrMeta+z');
  await expect(songRows(page)).toHaveCount(3);
});

test('a wrong duration does not move the buttons away from a tap', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await chooseInMenu(page, 'Maré', 'Editar');
  await editForm(page, 'Maré').getByRole('textbox', { name: 'Duração' }).fill('3:75');
  await page.getByRole('button', { name: 'Cancelar' }).click({ position: { x: 20, y: 3 } });
  await expect(editForm(page, 'Maré')).toBeHidden();
});

test('typed text survives the fields closing', async ({ page }) => {
  await nameField(page).fill('Corre');
  await durationField(page).fill('3:20');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Adicionar música' }).click();
  await expect(nameField(page)).toHaveValue('Corre');
  await nameField(page).fill('');
  for (const song of ['Abertura', 'Maré', 'Bis']) await chooseInMenu(page, song, 'Apagar');
  await nameField(page).fill('Vento Sul');
  await undo(page).click();
  await expect(nameField(page)).toHaveValue('Vento Sul');
  await expect(durationField(page)).toHaveValue('3:20');
});

test('the menu buttons share a column on the narrowest phones', async ({ page }) => {
  await addSongs(page, ['O Dia em que a Cidade Inteira Parou']);
  for (const width of [320, 360]) {
    await page.setViewportSize({ width, height: 640 });
    const columns = await page.getByRole('button', { name: /Mais ações/ }).evaluateAll((buttons) => buttons.map((each) => each.getBoundingClientRect().right));
    expect(new Set(columns).size, `${width} px`).toBe(1);
  }
});

test.describe('gestures', () => {
  test.beforeEach(({ hasTouch }) => {
    test.skip(!hasTouch, 'needs a touch screen');
  });
  test('swiping left deletes, a short swipe does nothing', async ({ page }, testInfo) => {
    await swipe(page, band(page, 'Maré'), { x: -40 });
    await expect(songRows(page)).toHaveCount(3);
    await swipe(page, band(page, 'Maré'), { x: -150 }, async () => {
      await page.screenshot({ path: testInfo.outputPath('deslizando-apagar.png') });
    });
    await expect(songRows(page)).toHaveText([/Abertura/, /Bis/]);
    await undo(page).tap();
    await expect(songRows(page)).toHaveCount(3);
  });

  test('swiping right edits, and so does a tap', async ({ page }, testInfo) => {
    await swipe(page, band(page, 'Maré'), { x: 150 }, async () => {
      await page.screenshot({ path: testInfo.outputPath('deslizando-editar.png') });
    });
    await expect(editForm(page, 'Maré').getByRole('textbox', { name: 'Nome' })).toBeFocused();
    await page.keyboard.press('Escape');
    // Just after a song is added, a tap counts as the second of a double tap.
    await expect(async () => {
      await band(page, 'Bis').tap();
      await expect(editForm(page, 'Bis').getByRole('textbox', { name: 'Nome' })).toBeFocused({ timeout: 100 });
    }).toPass();
  });

  test('pulling the list down creates a song at the top', async ({ page }, testInfo) => {
    await swipe(page, band(page, 'Abertura'), { y: 60 });
    await expect(page.getByRole('textbox', { name: 'Música no topo' })).toBeHidden();
    await swipe(page, band(page, 'Abertura'), { y: 160 }, async () => {
      await expect(page.getByText('Solte para criar no topo')).toBeVisible();
      await page.screenshot({ path: testInfo.outputPath('puxando.png') });
    });
    await expect(page.getByRole('textbox', { name: 'Música no topo' })).toBeFocused();
    await checkState(page, testInfo, 'musica-no-topo');
    await page.keyboard.type('Intro');
    await page.keyboard.press('Enter');
    await expect(songRows(page)).toHaveText([/Intro/, /Abertura/, /Maré/, /Bis/]);
    await expect(announced(page, 'Intro adicionada, posição 1 de 4')).toBeAttached();
  });

  test('fields closed or a hint dismissed leave the focus on screen', async ({ page }) => {
    await addSongs(page, ...Array.from({ length: 30 }, (_, i): [string, string] => [`Música ${i + 1}`, '3:30']));
    await songRows(page).first().scrollIntoViewIfNeeded();
    await swipe(page, band(page, 'Abertura'), { y: 160 });
    await page.keyboard.press('Escape');
    await expect(page.locator(':focus')).toBeInViewport();
    await chooseInMenu(page, 'Música 25', 'Editar');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Dispensar' }).tap();
    await expect(menuButton(page, 'Música 25')).toBeFocused();
    await expect(page.locator(':focus')).toBeInViewport();
  });

  test('a list pasted into the field at the top goes to the top', async ({ page }) => {
    const before = await songRows(page).count();
    await swipe(page, band(page, 'Abertura'), { y: 160 });
    await paste(page, page.getByRole('textbox', { name: 'Música no topo' }), 'Intro 2:15\nMaré 3:45');
    await page.getByRole('button', { name: 'Adicionar 2 músicas' }).click();
    await expect(songRows(page)).toHaveCount(before + 2);
    await expect(songRows(page).nth(0)).toContainText('Intro');
    await expect(songRows(page).nth(1)).toContainText('Maré');
    await expect(page.getByRole('status').filter({ hasText: '2 músicas adicionadas no topo' })).toBeAttached();
    await expect(menuButton(page, 'Intro')).toBeFocused();
    await expect(songRows(page).first()).toBeInViewport();
  });

  test('dragging up and down a long list only scrolls it', async ({ page }) => {
    await addSongs(page, ...Array.from({ length: 20 }, (_, i): [string, string] => [`Música ${i + 1}`, '3:30']));
    await songRows(page).first().scrollIntoViewIfNeeded();
    await swipe(page, band(page, 'Música 3'), { x: -30, y: -300 });
    await expect(songRows(page)).toHaveCount(23);
    await expect(songRows(page).first()).not.toBeInViewport();
    await swipe(page, band(page, 'Música 8'), { y: 100 });
    await expect(page.getByRole('textbox', { name: 'Música no topo' })).toBeHidden();
  });

  test('a gesture is hinted once, after the same thing was done from the menu', async ({ page }, testInfo) => {
    const hint = page.getByText('Dá para deslizar para a esquerda para apagar.');
    await chooseInMenu(page, 'Maré', 'Apagar');
    await expect(hint).toBeHidden();
    await undo(page).tap();
    await expect(hint).toBeVisible();
    await checkState(page, testInfo, 'dica');
    await page.getByRole('button', { name: 'Dispensar' }).tap();
    await page.reload();
    await chooseInMenu(page, 'Maré', 'Apagar');
    await undo(page).tap();
    await expect(hint).toBeHidden();

    await swipe(page, band(page, 'Maré'), { x: 150 });
    await page.keyboard.press('Escape');
    await chooseInMenu(page, 'Maré', 'Editar');
    await page.keyboard.press('Escape');
    await expect(page.getByText('Dá para deslizar para a direita para editar.'), 'the gesture is already known').toBeHidden();
  });
});

test('gestures are not hinted where there is no touch', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'needs a device without touch');
  await chooseInMenu(page, 'Maré', 'Editar');
  await durationField(page).first().press('Escape');
  await expect(menuButton(page, 'Maré')).toBeFocused();
  await expect(page.getByText('Dá para deslizar')).toBeHidden();
});
