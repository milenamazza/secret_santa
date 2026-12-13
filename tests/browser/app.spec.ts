import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('three main destinations and persistent wishlist', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /^Natale / })).toBeVisible()
  const nav = page.getByRole('navigation', { name: 'Menu principale' })
  await expect(nav.getByRole('button')).toHaveCount(4)
  await expect(nav.getByRole('button', { name: 'Gli elfi di famiglia', exact: true })).toHaveCount(
    0,
  )
  await page.getByRole('button', { name: 'Disattiva musica' }).click()
  await page.screenshot({
    path: 'docs/screenshots/village-desktop.png',
    fullPage: true,
    animations: 'disabled',
  })
  await nav.getByRole('button', { name: 'Profilo', exact: true }).click()
  await page.getByLabel('Soprannome').fill('Compra tutto il 24')
  await page.getByRole('button', { name: 'Salva profilo', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Profilo salvato')
  await page.getByLabel('Cosa mi piace').fill('Libri e tè caldo')
  await page.getByRole('button', { name: 'Aggiungi un desiderio' }).click()
  await page.getByLabel('Nome desiderio 2').fill('Un puzzle di Natale')
  await page.getByLabel('Link desiderio 2').fill('https://example.com/puzzle')
  await page.getByRole('button', { name: 'Salva wishlist' }).click()
  await expect(page.getByRole('status')).toContainText('Wishlist salvata')
  await page.reload()
  await expect(page.getByLabel('Nome desiderio 2')).toHaveValue('Un puzzle di Natale')
  expect(errors).toEqual([])
})

test('creator controls symmetric pairs and a stable secret draw', async ({ page }) => {
  await page.goto('/#/admin')
  await page.getByLabel('Primo elfo').selectOption({ label: 'Sofia' })
  await page.getByLabel('Secondo elfo').selectOption({ label: 'Luca' })
  await page.getByRole('button', { name: 'Escludi coppia', exact: true }).click()
  await expect(page.locator('.exclusions-list>div')).toHaveCount(1)
  await page.getByRole('button', { name: 'Rimuovi coppia Sofia e Luca' }).click()
  await expect(page.locator('.exclusions-list>div')).toHaveCount(0)
  await page.getByLabel('Primo elfo').selectOption({ label: 'Sofia' })
  await page.getByLabel('Secondo elfo').selectOption({ label: 'Luca' })
  await page.getByRole('button', { name: 'Escludi coppia', exact: true }).click()
  await page.screenshot({
    path: 'docs/screenshots/laboratorio-desktop.png',
    fullPage: true,
    animations: 'disabled',
  })
  await page.getByRole('button', { name: 'Estrai i nomi', exact: true }).click()
  await expect(page.getByRole('dialog')).toContainText('6 elfi confermati')
  await page.getByRole('button', { name: 'Sì, estrai', exact: true }).click()
  await expect(page.locator('.compact-summary')).toContainText('Nomi estratti')
  await expect(page.getByRole('button', { name: 'Escludi coppia', exact: true })).toHaveCount(0)
  await page
    .getByRole('navigation')
    .getByRole('button', { name: 'Il mio regalo', exact: true })
    .click()
  await page.getByRole('button', { name: 'Scopri il nome', exact: true }).click()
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
  await page.getByRole('button', { name: 'Scopri il nome', exact: true }).click()
  await expect(recipient).toHaveText(name!)
  await page.getByRole('button', { name: 'Demo', exact: true }).click()
  await page.getByLabel('Prova come creatore').uncheck()
  await page.getByRole('button', { name: 'Chiudi', exact: true }).click()
  await expect(page.getByRole('navigation').getByRole('button')).toHaveCount(3)
  await expect(page.getByRole('button', { name: 'Organizza', exact: true })).toHaveCount(0)
  await page.goto('/#/admin')
  await expect(page.getByRole('heading', { name: 'Solo per il creatore' })).toBeVisible()
  await expect(page.getByLabel('Primo elfo')).toHaveCount(0)
})

test('mobile bottom navigation, music and layouts', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expect(page.locator('.bottom-navigation')).toBeVisible()
  await page.screenshot({
    path: 'docs/screenshots/village-mobile.png',
    fullPage: true,
    animations: 'disabled',
  })
  const nav = page.getByRole('navigation', { name: 'Menu principale' })
  await nav.getByRole('button', { name: 'Profilo', exact: true }).click()
  await expect(page.locator('.music-copy span')).toHaveText('Jingle Bells')
  await page.getByRole('button', { name: 'Disattiva musica' }).click()
  await expect(page.getByRole('button', { name: 'Attiva musica' })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
  await page.screenshot({
    path: 'docs/screenshots/profilo-mobile.png',
    fullPage: true,
    animations: 'disabled',
  })
  for (const name of ['Natale', 'Il mio regalo', 'Profilo', 'Organizza']) {
    await nav.getByRole('button', { name, exact: true }).click()
    await expect(page.locator('.page-heading h1')).toBeVisible()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true)
  }
  await nav.getByRole('button', { name: 'Natale', exact: true }).click()
  await page.getByLabel('Cerca un elfo').fill('Giulia')
  await expect(page.locator('.elf-card')).toHaveCount(1)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Attiva musica' })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
})

test('new campaign and location settings persist', async ({ page }) => {
  await page.goto('/#/admin')
  await page.getByRole('button', { name: 'Invita Alice', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('non sono reali')
  await page.getByRole('button', { name: 'Nuovo Secret Santa', exact: true }).click()
  await page.getByLabel('Nome del Secret Santa').fill('Il prossimo Natale')
  await page.getByLabel('Il mio nome', { exact: true }).fill('Marta')
  await page.getByRole('button', { name: 'Crea Secret Santa', exact: true }).click()
  await expect(page.locator('.campaign-picker')).toContainText('Il prossimo Natale')
  await expect(page.getByRole('button', { name: 'Estrai i nomi', exact: true })).toBeDisabled()
  await page.getByLabel('Nome nuovo elfo').fill('Francesca')
  await page.getByRole('button', { name: 'Aggiungi elfo', exact: true }).click()
  await expect(page.locator('.admin-member')).toHaveCount(2)
  await page.getByRole('button', { name: 'Impostazioni', exact: true }).click()
  await page.getByLabel('Dove ci troviamo').fill('Da Marta, sala pranzo')
  await page.getByText('Messaggio per gli elfi · facoltativo', { exact: true }).click()
  await page.getByLabel('Un messaggio per tutti').fill('Portate il regalo.')
  await page.getByRole('button', { name: 'Salva impostazioni', exact: true }).click()
  await page.getByRole('navigation').getByRole('button', { name: 'Natale', exact: true }).click()
  await expect(page.locator('.place-stat')).toContainText('Da Marta, sala pranzo')
  await page.reload()
  await expect(page.locator('.place-stat')).toContainText('Da Marta, sala pranzo')
  await expect(page.locator('.event-note')).toHaveText('Portate il regalo.')
})

test('creator can delete the final demo event and the deletion persists on reload', async ({
  page,
}) => {
  await page.goto('/#/admin')
  await page.getByRole('button', { name: 'Impostazioni', exact: true }).click()
  await page.getByRole('button', { name: 'Elimina Secret Santa', exact: true }).click()
  await page.getByLabel('Nome del Secret Santa da eliminare').fill('Il Natale dei cugini')
  await page.getByRole('button', { name: 'Elimina definitivamente', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Il tuo Secret Santa', exact: true }),
  ).toBeVisible()
  await page.reload()
  await expect(
    page.getByRole('heading', { name: 'Il tuo Secret Santa', exact: true }),
  ).toBeVisible()
})

test('email password screen is previewable without storing credentials in demo', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Accedi', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Benvenuto tra gli elfi' })).toBeVisible()
  await page.screenshot({
    path: 'docs/screenshots/accesso.png',
    fullPage: true,
    animations: 'disabled',
  })
  await page.getByRole('button', { name: 'Registrati', exact: true }).click()
  await page.getByLabel('Email', { exact: true }).fill('elfo@example.test')
  await page.getByLabel('Password', { exact: true }).fill('Only-for-tests-123!')
  await page.getByRole('button', { name: 'Crea account', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Collega Supabase')
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))
  expect(stored).not.toContain('Only-for-tests-123!')
  await page.getByRole('button', { name: 'Esplora la demo', exact: true }).click()
  await expect(page.getByRole('heading', { name: /^Natale / })).toBeVisible()
})

test('accessibility on four destinations and account forms', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const path of ['village', 'gift', 'profile', 'admin']) {
    await page.goto('/#/' + path)
    await expect(page.locator('.page-heading h1')).toBeVisible()
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze()
    expect(
      result.violations.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => ({ target: n.target, summary: n.failureSummary })),
      })),
    ).toEqual([])
  }
  await page.getByRole('button', { name: 'Accedi', exact: true }).click()
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze()
  expect(
    result.violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => ({ target: n.target, summary: n.failureSummary })),
    })),
  ).toEqual([])
})
