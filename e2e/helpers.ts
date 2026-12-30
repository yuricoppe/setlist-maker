import { AxeBuilder } from '@axe-core/playwright';
import { expect, type Page, type TestInfo } from '@playwright/test';

export const songRows = (page: Page) => page.getByRole('list', { name: 'Músicas' }).getByRole('listitem');
export const verdict = (page: Page) => page.getByRole('status', { name: 'Resultado do tempo' });
export const nameField = (page: Page) => page.getByRole('textbox', { name: 'Música', exact: true });
export const durationField = (page: Page) => page.getByRole('textbox', { name: 'Duração' });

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
  await page.keyboard.press('Escape');
}

/** A state of the spec: scanned for accessibility violations and captured as evidence. */
export async function checkState(page: Page, testInfo: TestInfo, name: string) {
  // On touch, React Aria waits up to 0.6 s for the phone's keyboard before it shows a popover.
  for (const dialog of await page.locator('.popover').all()) await expect(dialog).toHaveCSS('opacity', '1');
  // Before the scan: axe scrolls the page, and a popover closes on scroll.
  await page.screenshot({ path: testInfo.outputPath(`${name}.png`) });
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations, name).toEqual([]);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, `${name}: no sideways scrolling`).toBeLessThanOrEqual(0);
}
