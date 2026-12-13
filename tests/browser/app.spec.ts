import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
test('complete demo: wishlist, exclusions, draw and stable reveal', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Ciao, Sofia' })).toBeVisible()
  await page.getByRole('button', { name: 'Disattiva musica' }).click()
  await page.screenshot({
    path: 'docs/screenshots/village-desktop.png',
    fullPage: true,
    animations: 'disabled',
  })
  await page.getByRole('button', { name: 'Il mio profilo', exact: true }).click()
  await page.getByLabel('Soprannome').fill('La regina dei biscotti')
  await page.getByRole('button', { name: 'Salva profilo' }).click()
  await expect(page.getByRole('status')).toContainText('Profilo salvato')
  await page.getByLabel('Cosa mi piace').fill('Libri e tè caldo')
  await page.getByRole('button', { name: 'Aggiungi un desiderio' }).click()
  await page.getByLabel('Nome desiderio 2').fill('Un puzzle di Natale')
  await page.getByLabel('Link desiderio 2').fill('https://example.com/puzzle')
  await page.getByRole('button', { name: 'Salva wishlist' }).click()
  await expect(page.getByRole('status')).toContainText('Wishlist salvata')
  await page.reload()
  await expect(page.getByLabel('Nome desiderio 2')).toHaveValue('Un puzzle di Natale')
  await page.getByRole('button', { name: 'Organizzazione', exact: true }).click()
  await page.getByLabel('Donatore da escludere').selectOption({ label: 'Sofia' })
  await page.getByLabel('Destinatario da escludere').selectOption({ label: 'Luca' })
  await page.getByRole('button', { name: 'Aggiungi esclusione' }).click()
  await expect(page.locator('.exclusions-list>div')).toHaveCount(2)
  await page.getByRole('button', { name: 'Avvia l’estrazione' }).click()
  await expect(page.getByRole('dialog')).toContainText('6 elfi confermati')
  await page.getByRole('button', { name: 'Sì, estrai i nomi' }).click()
  await expect(page.getByRole('heading', { name: 'Nomi estratti. Niente ricorsi.' })).toBeVisible()
  await page.getByRole('button', { name: 'Il mio regalo', exact: true }).click()
  await page.getByRole('button', { name: 'Apri il pacchetto', exact: true }).click()
  const recipient = page.locator('.recipient-card h2')
  await expect(recipient).toBeVisible()
  const name = await recipient.textContent()
  expect(name).not.toBe('Sofia')
  expect(name).not.toBe('Luca')
  await page.screenshot({
    path: 'docs/screenshots/regalo-desktop.png',
    fullPage: true,
    animations: 'disabled',
  })
  await page.reload()
  await page.getByRole('button', { name: 'Apri il pacchetto', exact: true }).click()
  await expect(recipient).toHaveText(name!)
  await page.getByRole('button', { name: 'Demo interattiva' }).click()
  await page.getByLabel('Mostra gli strumenti dell’organizzatore').uncheck()
  await page.getByRole('button', { name: 'Esplora il villaggio' }).click()
  await expect(page.getByRole('button', { name: 'Organizzazione', exact: true })).toHaveCount(0)
  expect(errors).toEqual([])
})
test('mobile navigation, layout, music preference and accessible dialogs', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Ciao, Sofia' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  )
  await page.screenshot({
    path: 'docs/screenshots/village-mobile.png',
    fullPage: true,
    animations: 'disabled',
  })
  await page.getByRole('button', { name: 'Apri menu' }).click()
  await expect(page.getByRole('navigation')).toBeVisible()
  await expect(page.locator('.music-copy span')).toHaveText('Jingle Bells · volume civile')
  await page.getByRole('button', { name: 'Disattiva musica' }).click()
  await expect(page.getByRole('button', { name: 'Attiva musica' })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
  for (const path of ['profile', 'admin', 'gift']) {
    await page.goto(`/#/${path}`)
    await expect(page.locator('.page-heading h1')).toBeVisible()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true)
    if (path === 'profile')
      await page.screenshot({
        path: 'docs/screenshots/profilo-mobile.png',
        fullPage: true,
        animations: 'disabled',
      })
  }
  await page.getByRole('button', { name: 'Apri menu' }).click()
  await page.getByRole('button', { name: 'Gli elfi di famiglia', exact: true }).click()
  await page.getByLabel('Cerca un elfo').fill('Giulia')
  await expect(page.locator('.elf-card')).toHaveCount(1)
  await expect(page.getByRole('heading', { name: 'Giulia' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  )
  await page.getByRole('button', { name: 'Demo interattiva' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.reload()
  await page.getByRole('button', { name: 'Apri menu' }).click()
  await expect(page.getByRole('button', { name: 'Attiva musica' })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
})
test('event creation and blocked real invitations in demo', async ({ page }) => {
  await page.goto('/#/admin')
  await page.getByRole('button', { name: 'Genera invito per Luca' }).click()
  await expect(page.getByRole('alert')).toContainText('non sono reali')
  await page.getByRole('button', { name: 'Nuova edizione' }).click()
  await page.getByLabel('Nome dell’evento').fill('Il prossimo Natale')
  await page.getByLabel('Il tuo nome da partecipante').fill('Marta')
  await page.getByRole('button', { name: 'Crea il villaggio', exact: true }).click()
  await expect(page.locator('.admin-summary h2')).toHaveText('Il prossimo Natale')
  await expect(page.getByRole('button', { name: 'Avvia l’estrazione' })).toBeDisabled()
  await page.getByLabel('Nome nuovo partecipante').fill('Francesca')
  await page.getByRole('button', { name: 'Aggiungi partecipante' }).click()
  await expect(page.locator('.admin-member')).toHaveCount(2)
  await page.getByRole('button', { name: 'Impostazioni', exact: true }).click()
  await page.getByLabel('Dove ci troviamo').fill('Da Marta, sala pranzo')
  await page
    .getByLabel('Un messaggio per tutti')
    .fill('Portate il regalo. Il resto lo discutiamo a tavola.')
  await page.getByRole('button', { name: 'Salva impostazioni' }).click()
  await page.getByRole('button', { name: 'Il villaggio', exact: true }).click()
  await expect(page.locator('.countdown-bottom')).toContainText('Da Marta, sala pranzo')
  await page.reload()
  await expect(page.locator('.countdown-bottom')).toContainText('Da Marta, sala pranzo')
})
test('basic accessibility on all five pages', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const path of ['village', 'elves', 'gift', 'profile', 'admin']) {
    await page.goto(`/#/${path}`)
    await expect(page.locator('.page-heading h1')).toBeVisible()
    const report = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze()
    if (path === 'admin')
      await page.screenshot({
        path: 'docs/screenshots/laboratorio-desktop.png',
        fullPage: true,
        animations: 'disabled',
      })
    expect(
      report.violations.map((v) => ({
        id: v.id,
        help: v.help,
        nodes: v.nodes.map((n) => ({ target: n.target, summary: n.failureSummary })),
      })),
    ).toEqual([])
  }
})
