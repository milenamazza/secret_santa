import { expect, test, type Page } from '@playwright/test'

const site = process.env.ELFI_STARTUP_URL || '/'
async function breakEntry(page: Page, failures: number) {
  let entries = 0
  const documents: string[] = []
  page.on('request', (request) => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame())
      documents.push(request.url())
  })
  await page.route('**/*', (route) => {
    const path = new URL(route.request().url()).pathname
    if (
      route.request().resourceType() === 'script' &&
      (path === '/src/main.tsx' || /\/assets\/index-[^/]+\.js$/.test(path))
    ) {
      entries++
      if (entries <= failures)
        return route.fulfill({
          status: 404,
          contentType: 'text/plain',
          body: 'Old asset removed by deployment',
        })
    }
    return route.continue()
  })
  return documents
}

test('recovers a missing entry without losing the invite or browser storage', async ({ page }) => {
  const token = 'a'.repeat(64)
  await page.addInitScript(() => {
    localStorage.setItem('test-account-state', 'keep-local')
    sessionStorage.setItem('test-account-state', 'keep-session')
  })
  const documents = await breakEntry(page, 1)
  await page.goto(site + '?keep=yes#invite=' + token, { waitUntil: 'commit' })
  await expect(page.locator('#startup-message')).toHaveCount(0)
  await expect(page.locator('.simple-brand')).toBeVisible()
  expect(documents).toHaveLength(2)
  expect(new URL(documents[1]).searchParams.has('_elfi_reload')).toBe(true)
  const current = new URL(page.url())
  expect(current.searchParams.get('keep')).toBe('yes')
  expect(current.searchParams.has('_elfi_reload')).toBe(false)
  expect(current.hash).toBe('#invite=' + token)
  expect(
    await page.evaluate(() => [
      localStorage.getItem('test-account-state'),
      sessionStorage.getItem('test-account-state'),
      sessionStorage.getItem('elfi-pending-invite'),
    ]),
  ).toEqual(['keep-local', 'keep-session', token])
})

test('stops after one automatic retry even when session storage is disabled', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'sessionStorage', {
      get() {
        throw new Error('Storage disabled')
      },
    }),
  )
  const documents = await breakEntry(page, Number.POSITIVE_INFINITY)
  await page.goto(site, { waitUntil: 'commit' })
  await expect(page.getByRole('button', { name: 'Aggiorna pagina', exact: true })).toBeVisible()
  await expect(page.locator('#startup-message')).toContainText('Caricamento non riuscito')
  expect(documents).toHaveLength(2)
})

test('offline failure stays readable and lets the user retry explicitly', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'onLine', { get: () => false }))
  const documents = await breakEntry(page, 1)
  await page.goto(site, { waitUntil: 'commit' })
  await expect(page.locator('#startup-message')).toContainText('Connessione assente')
  expect(documents).toHaveLength(1)
  await page.getByRole('button', { name: 'Aggiorna pagina', exact: true }).click()
  await expect(page.locator('#startup-message')).toHaveCount(0)
  await expect(page.locator('.simple-brand')).toBeVisible()
  expect(documents).toHaveLength(2)
})
