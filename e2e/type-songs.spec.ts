import { expect, test } from '@playwright/test';
import { addSongs, checkState, durationField, nameField, setShowTime, songRows, verdict } from './helpers';

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
});

test('a setlist is built with the keyboard alone and is still there on the next visit', async ({ page }) => {
  await expect(nameField(page)).toBeFocused();
  for (const [name, duration] of [['Abertura', '2:15'], ['Noite de Neon', '342']] as const) {
    await page.keyboard.type(name);
    await page.keyboard.press('Tab');
    await expect(durationField(page)).toBeFocused();
    await page.keyboard.type(duration);
    await page.keyboard.press('Enter');
    await expect(nameField(page)).toBeFocused();
    await expect(nameField(page)).toHaveValue('');
  }
  await page.getByRole('textbox', { name: 'Nome da setlist' }).fill('Sexta no bar');
  await setShowTime(page, '10');
  await expect(verdict(page)).toHaveText('Sobram 3 min');

  await page.reload();

  await expect(songRows(page)).toHaveText([/Abertura.*2:15/, /Noite de Neon.*3:42/]);
  await expect(page.getByRole('textbox', { name: 'Nome da setlist' })).toHaveValue('Sexta no bar');
  await expect(verdict(page)).toHaveText('Sobram 3 min');
});

test('the empty setlist is ready to type in, in Portuguese and with no script errors', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Setlist Maker' })).toBeAttached();
  await expect(page.getByText('Sua setlist começa aqui.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Nome da setlist' })).toHaveValue('Setlist sem nome');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await checkState(page, testInfo, 'vazia');
  expect(errors).toEqual([]);
});

test('the duration field shows how it read the text, and explains what it cannot read', async ({ page }, testInfo) => {
  await nameField(page).fill('Maré');
  await durationField(page).fill('345');
  await expect(durationField(page)).toHaveAccessibleDescription('3 min 45 s');
  await checkState(page, testInfo, 'duracao-interpretada');
  await nameField(page).focus();
  await expect(durationField(page)).toHaveValue('3:45');

  await durationField(page).fill('3:75');
  await page.keyboard.press('Enter');

  await expect(durationField(page)).toBeFocused();
  await expect(durationField(page)).toHaveValue('3:75');
  await expect(durationField(page)).toHaveAccessibleDescription('Não entendi essa duração. Para 3:45, digite 345.');
  await expect(nameField(page)).toHaveValue('Maré');
  await expect(songRows(page)).toHaveCount(0);
  await expect(page.getByRole('status').filter({ hasText: 'Não entendi essa duração.' })).toBeAttached();
  await checkState(page, testInfo, 'erro-duracao');

  await nameField(page).fill('');
  await page.keyboard.press('Enter');
  await nameField(page).fill('Maré');
  await expect(durationField(page), 'fixing one field keeps the error of the other').toHaveAttribute('aria-invalid', 'true');
});

test('a blank name adds nothing and says what is missing', async ({ page }, testInfo) => {
  await addSongs(page, ['   ', '3:00']);
  await expect(songRows(page)).toHaveCount(0);
  await expect(nameField(page)).toBeFocused();
  await expect(nameField(page)).toHaveAccessibleDescription('Digite o nome da música.');
  await checkState(page, testInfo, 'erro-nome');
});

test('a double tap on add creates one song and no error', async ({ page }) => {
  await nameField(page).fill('Corre');
  await page.getByRole('button', { name: 'Adicionar', exact: true }).dblclick();
  await expect(songRows(page)).toHaveCount(1);
  await expect(nameField(page)).not.toHaveAttribute('aria-invalid', 'true');
});

test('the verdict follows the songs and the show time, complete and partial', async ({ page }, testInfo) => {
  await addSongs(page, ['Abertura', '4:00'], ['O Dia em que a Cidade Inteira Parou pra Ouvir a Banda Tocar', '5:30']);
  await expect(page.getByRole('button', { name: 'Quanto tempo vocês têm de show?' })).toBeVisible();
  await expect(verdict(page)).toBeEmpty();
  await checkState(page, testInfo, 'sem-tempo-do-show');

  for (const [minutes, text, state] of [['15', 'Sobram 5 min', 'sobra'], ['10', 'No tempo', 'no-tempo'], ['8', 'Passa 2 min', 'passa']] as const) {
    await setShowTime(page, minutes);
    await expect(verdict(page)).toHaveText(text);
    await checkState(page, testInfo, state);
  }
  await expect(songRows(page).nth(0)).not.toContainText('Fim dos 8 min');
  await expect(songRows(page).nth(1)).toContainText('Fim dos 8 min');

  await addSongs(page, ['Sem relógio']);
  await expect(songRows(page).nth(2)).toContainText('sem duração');
  await expect(page.getByText('+ 1 música sem duração')).toBeVisible();
  for (const [minutes, text, state] of [['8', 'Passa 3 min', 'passa-parcial'], ['12', 'Sobram até 1 min', 'no-tempo-parcial'], ['11', 'Sobram até 0 min', 'limite-parcial'], ['20', 'Sobram até 9 min', 'sobra-parcial']] as const) {
    await setShowTime(page, minutes);
    await expect(verdict(page)).toHaveText(text);
    await checkState(page, testInfo, state);
  }

  await setShowTime(page, '');
  await expect(verdict(page)).toBeEmpty();
  await checkState(page, testInfo, 'sem-tempo-parcial');
});

test('show time and interval are changed next to the total, and wrong text is explained', async ({ page }, testInfo) => {
  await addSongs(page, ['A', '3:00'], ['B', '3:00']);
  await setShowTime(page, '10');
  await expect(verdict(page)).toHaveText('Sobram 3 min');

  await page.getByRole('button', { name: /Intervalo/ }).click();
  const interval = page.getByRole('textbox', { name: /Intervalo/ });
  await expect(interval).toBeFocused();
  await interval.fill('90');
  await page.getByRole('button', { name: 'Mais 5 segundos' }).click();
  await expect(verdict(page)).toHaveText('Sobram 2 min');
  await page.keyboard.press('Escape');
  await expect(verdict(page), 'Escape puts back what was there').toHaveText('Sobram 3 min');
  await expect(interval).toBeHidden();
  await page.getByRole('button', { name: /Intervalo/ }).click();
  await interval.fill('90');
  await page.keyboard.press('Escape');
  await expect(interval).toBeHidden();
  await expect(verdict(page), 'typed text too').toHaveText('Sobram 3 min');

  await page.getByRole('button', { name: /Intervalo/ }).click();
  await interval.fill('meio');
  await expect(interval).toHaveAccessibleDescription('Não entendi esse intervalo. Para 30 segundos, digite 30.');
  await checkState(page, testInfo, 'erro-intervalo');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: /Intervalo/ })).toBeFocused();
  await expect(page.getByRole('button', { name: /Intervalo/ })).toContainText('0:30');
  await page.getByRole('button', { name: /Intervalo/ }).click();
  await interval.fill('90');
  await page.keyboard.press('Enter');
  await expect(verdict(page)).toHaveText('Sobram 2 min');

  await page.getByRole('button', { name: /Tempo do show/ }).click();
  const showTime = page.getByRole('textbox', { name: /Tempo do show/ });
  await showTime.fill('0');
  await expect(showTime).toHaveAccessibleDescription('Não entendi esse tempo. Para 55 minutos, digite 55.');
  await checkState(page, testInfo, 'erro-tempo-do-show');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: /Tempo do show/ })).toContainText('10 min');

  await page.getByRole('button', { name: /Tempo do show/ }).click();
  await showTime.fill('20');
  await page.mouse.click(5, 500);
  await expect(verdict(page), 'closing with a tap outside keeps what was typed').toHaveText('Sobram 12 min');
});

test('a song and the verdict it causes are announced', async ({ page }) => {
  await addSongs(page, ['A', '3:00']);
  await expect(page.getByRole('status').filter({ hasText: 'A adicionada, posição 1 de 1' })).toBeAttached();
  await setShowTime(page, '20');
  await addSongs(page, ['B', '3:00']);
  await expect(page.getByRole('status').filter({ hasText: 'B adicionada, posição 2 de 2' })).toBeAttached();
  await expect(verdict(page)).toHaveText('Sobram 13 min');
});

test('the fields open and close at the end of the list', async ({ page }, testInfo) => {
  await addSongs(page, ['A', '3:00']);
  await page.reload();
  await expect(nameField(page)).toBeHidden();
  const toggle = page.getByRole('button', { name: 'Adicionar música' });
  await checkState(page, testInfo, 'com-itens');
  await toggle.click();
  await expect(nameField(page)).toBeFocused();
  await addSongs(page, ['B'], ['C']);
  await expect(songRows(page)).toHaveCount(3);
  await page.keyboard.press('Escape');
  await expect(nameField(page)).toBeHidden();
  await expect(toggle).toBeFocused();
});

test('with 100 songs the verdict and the field in use are both on screen, also on a short screen', async ({ page }, testInfo) => {
  await setShowTime(page, '55');
  await addSongs(page, ...Array.from({ length: 100 }, (_, i): [string, string] => [`Música ${i + 1}`, '3:30']));
  await expect(songRows(page)).toHaveCount(100);
  for (const height of [844, 420, 300, 180]) {
    await page.setViewportSize({ width: 390, height });
    await nameField(page).focus();
    await expect(nameField(page)).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('button', { name: 'Adicionar', exact: true })).toBeInViewport({ ratio: 1 });
    await expect(verdict(page)).toBeInViewport({ ratio: 1 });
    const [field, top] = await Promise.all([nameField(page).boundingBox(), verdict(page).boundingBox()]);
    expect(field!.y).toBeGreaterThanOrEqual(top!.y + top!.height);
  }
  await checkState(page, testInfo, 'cem-musicas-tela-baixa');
});

test("the phone's keyboard brings the field into view, and zooming leaves the list where it is", async ({ page }) => {
  await setShowTime(page, '55');
  await addSongs(page, ...Array.from({ length: 30 }, (_, i): [string, string] => [`Música ${i + 1}`, '3:30']));
  await nameField(page).focus();
  // Safari on the iPhone reports its keyboard only through visualViewport, which no emulator reproduces.
  const report = (height: number, scale: number) =>
    page.evaluate((viewport) => {
      Object.defineProperty(window.visualViewport, 'height', { value: viewport.height, configurable: true });
      Object.defineProperty(window.visualViewport, 'scale', { value: viewport.scale, configurable: true });
      window.visualViewport!.dispatchEvent(new Event('resize'));
    }, { height, scale });

  await songRows(page).first().scrollIntoViewIfNeeded();
  await report(200, 2);
  await expect(songRows(page).first()).toBeInViewport();
  await report(page.viewportSize()!.height, 1);
  await expect(songRows(page).first()).toBeInViewport();

  const visible = 260;
  await report(visible, 1);
  for (const target of [nameField(page), verdict(page)]) {
    await expect.poll(async () => { const box = (await target.boundingBox())!; return box.y >= 0 && box.y + box.height <= visible; }).toBe(true);
  }
});

test('text at 200% stays in one column with nothing cut', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await addSongs(page, ['Coração de Garagem', '4:23'], ['Sem relógio']);
  await setShowTime(page, '55');
  await page.addStyleTag({ content: 'html{font-size:200%}' });
  await expect(verdict(page)).toBeInViewport({ ratio: 1 });
  for (const control of await page.getByRole('button').or(page.getByRole('textbox')).all()) {
    const box = await control.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(390);
  }
  const word = await songRows(page).first().getByText('Coração de Garagem').evaluate((name) => {
    const range = document.createRange();
    range.setStart(name.firstChild!, 0);
    range.setEnd(name.firstChild!, 'Coração'.length);
    return range.getClientRects().length;
  });
  expect(word, 'no break inside a word').toBe(1);
  await checkState(page, testInfo, 'texto-200');

  await page.addStyleTag({ content: 'html{font-size:100%} *{letter-spacing:.12em!important;word-spacing:.16em!important;line-height:1.5!important}' });
  const [box, right] = await verdict(page).evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return [range.getBoundingClientRect().right, window.innerWidth];
  });
  expect(box, 'the headline wraps with wider text spacing').toBeLessThanOrEqual(right!);
});

test('a very long song never takes more than the screen', async ({ page }) => {
  await addSongs(page, ['Curta', '3:00'], ['Média', '9:00'], ['Jam', '99']);
  const [short, medium, long] = await Promise.all([0, 1, 2].map(async (i) => (await songRows(page).nth(i).boundingBox())!.height));
  expect(medium).toBeGreaterThan(short!);
  expect(long).toBeGreaterThan(medium!);
  expect(long).toBeLessThan(page.viewportSize()!.height / 2);
});
