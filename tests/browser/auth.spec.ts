import { expect, test, type Page } from '@playwright/test'

const app = 'http://127.0.0.1:5175/'
const api = 'http://127.0.0.1:54321'
const userId = 'efaccd84-55c8-4a56-b119-01554bdf205e'
const eventId = '7d2ef40d-ebfe-45c1-bc36-9339de8d05a7'
const sharedCode = 'ABCD1234EFAB567890AB'
const user = {
  id: userId,
  email: 'elfo@example.test',
  aud: 'authenticated',
  role: 'authenticated',
  is_anonymous: false,
  app_metadata: { provider: 'email', providers: ['email'] },
  user_metadata: {},
  created_at: '2026-01-01T00:00:00Z',
  email_confirmed_at: '2026-01-01T00:00:00Z',
}
function session() {
  const now = Math.floor(Date.now() / 1000)
  const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const token =
    encode({ alg: 'HS256', typ: 'JWT' }) +
    '.' +
    encode({
      sub: userId,
      role: 'authenticated',
      aud: 'authenticated',
      iat: now,
      exp: now + 3600,
      is_anonymous: false,
    }) +
    '.test-signature'
  return {
    access_token: token,
    refresh_token: 'fake-refresh-for-browser-tests',
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: now + 3600,
    user,
  }
}
const blank = {
  events: [],
  event: null,
  members: [],
  me: null,
  wishlist: { likes: '', avoid: '', items: [] },
  recipient: null,
  recipientWishlist: null,
  isOrganizer: false,
  exclusions: [],
}
function family() {
  const event = {
    id: eventId,
    title: 'Natale di prova',
    year: 2026,
    budget: 25,
    date: '2026-12-25T13:00:00Z',
    location: 'Casa di prova',
    note: '',
    status: 'preparation',
  }
  const me = {
    id: '83c62ed2-e9ad-49f3-aeed-cf14441ff16d',
    eventId,
    name: 'Elfo di prova',
    nickname: '',
    avatar: 1,
    confirmed: true,
    hasAccount: true,
  }
  return { ...blank, events: [event], event, me, members: [me], isOrganizer: false }
}
async function backend(page: Page) {
  const state = {
    logins: 0,
    redemptions: 0,
    joined: false,
    passwordUpdated: false,
    recoverySent: false,
    signups: 0,
    signupError: null as string | null,
    codeJoins: 0,
    organizer: false,
    code: sharedCode,
    deleted: false,
    deletions: 0,
    snapshots: [] as (string | null)[],
    unexpected: [] as string[],
  }
  await page.route(api + '/**', async (route) => {
    const request = route.request(),
      url = new URL(request.url())
    const headers = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
    }
    const reply = (body: unknown, status = 200) =>
      route.fulfill({
        status,
        headers,
        contentType: 'application/json',
        body: JSON.stringify(body),
      })
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
    const body = request.postDataJSON() as Record<string, any> | null
    if (url.pathname === '/auth/v1/token') {
      expect(url.searchParams.get('grant_type')).toBe('password')
      expect(body?.email).toBe(user.email)
      if (body?.password === 'wrong-password')
        return reply(
          {
            code: 'invalid_credentials',
            error_code: 'invalid_credentials',
            msg: 'Invalid login credentials',
          },
          400,
        )
      state.logins++
      return reply(session())
    }
    if (url.pathname === '/auth/v1/signup') {
      state.signups++
      expect(body?.password).toBe('Test-password-123!')
      if (state.signupError)
        return reply(
          {
            code: state.signupError,
            error_code: state.signupError,
            msg: 'Test registration error',
          },
          state.signupError === 'email_address_not_authorized' ? 400 : 429,
        )
      return reply(user)
    }
    if (url.pathname === '/auth/v1/logout') return reply({})
    if (url.pathname === '/auth/v1/recover') {
      state.recoverySent = true
      return reply({})
    }
    if (url.pathname === '/auth/v1/user') {
      if (request.method() === 'PUT') {
        expect(body?.password).toBe('Changed-password-123!')
        state.passwordUpdated = true
      }
      return reply(user)
    }
    if (url.pathname === '/rest/v1/rpc/santa_snapshot') {
      state.snapshots.push(body?.requested_event ?? null)
      if (state.deleted)
        return body?.requested_event
          ? reply({ code: 'P0001', message: 'Evento non disponibile per questo account.' }, 400)
          : reply(blank)
      return reply(
        state.joined
          ? {
              ...family(),
              isOrganizer: state.organizer,
              ...(state.organizer ? { inviteCode: state.code } : {}),
            }
          : blank,
      )
    }
    if (url.pathname === '/functions/v1/quick-function') {
      if (body?.action === 'delete_event') {
        expect(state.organizer).toBe(true)
        expect(body.payload.confirmation).toBe('Natale di prova')
        state.deleted = true
        state.deletions++
        return reply({ deletedEventId: eventId })
      }
      if (body?.action === 'join_event') {
        if (body.payload.code.replace(/[-\s]/g, '').toUpperCase() !== state.code)
          return reply({ error: 'Codice non valido o iscrizioni chiuse.' })
        expect(body.payload.name).toBe('Elfo di prova')
        state.joined = true
        state.codeJoins++
        return reply({ eventId })
      }
      if (body?.action === 'rotate_code') {
        expect(state.organizer).toBe(true)
        state.code = '0123456789ABCDEF0123'
        return reply({ eventId })
      }
      expect(body?.action).toBe('redeem_invite')
      expect(body?.payload?.token).toBe('a'.repeat(64))
      state.joined = true
      state.redemptions++
      return reply({ eventId })
    }
    state.unexpected.push(request.method() + ' ' + url.pathname)
    return reply({ error: 'Unexpected test request' }, 500)
  })
  return state
}
async function login(page: Page, password = 'Test-password-123!') {
  await page.getByLabel('Email', { exact: true }).fill(user.email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Entra', exact: true }).click()
}

for (const [code, expected] of [
  ['over_email_send_rate_limit', 'Il servizio email ha raggiunto il limite di invio.'],
  ['over_request_rate_limit', 'Troppi tentativi ravvicinati.'],
  [
    'email_address_not_authorized',
    'Questo indirizzo non può ancora ricevere le email di conferma.',
  ],
]) {
  test(`registration limits: ${code}`, async ({ page }) => {
    const state = await backend(page)
    state.signupError = code
    await page.goto(app)
    await page.getByRole('button', { name: 'Registrati', exact: true }).click()
    await page.getByLabel('Email', { exact: true }).fill(user.email)
    await page.getByLabel('Password', { exact: true }).fill('Test-password-123!')
    await page.getByRole('button', { name: 'Crea account', exact: true }).click()
    await expect(page.getByRole('alert')).toContainText(expected)
    await expect(
      page.getByRole('heading', { name: 'Crea il tuo account', exact: true }),
    ).toBeVisible()
    expect(state.signups).toBe(1)
    expect(state.unexpected).toEqual([])
  })
}

test('real account client: password login, reload, logout and return', async ({ page }) => {
  const state = await backend(page)
  await page.goto(app)
  await login(page, 'wrong-password')
  await expect(page.getByRole('alert')).toContainText('Email o password non corrette')
  await login(page)
  await expect(
    page.getByRole('heading', { name: 'Il tuo Secret Santa', exact: true }),
  ).toBeVisible()
  await page.reload()
  await expect(
    page.getByRole('heading', { name: 'Il tuo Secret Santa', exact: true }),
  ).toBeVisible()
  expect(state.logins).toBe(1)
  await page.getByRole('button', { name: 'Esci', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Benvenuto tra gli elfi' })).toBeVisible()
  await login(page)
  await expect(
    page.getByRole('heading', { name: 'Il tuo Secret Santa', exact: true }),
  ).toBeVisible()
  expect(state.logins).toBe(2)
  expect(
    await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage })),
  ).not.toContain('Test-password-123!')
  expect(state.unexpected).toEqual([])
})

test('real account client: registration, recovery link and new password', async ({ page }) => {
  const state = await backend(page)
  await page.goto(app)
  await page.getByRole('button', { name: 'Registrati', exact: true }).click()
  await page.getByLabel('Email', { exact: true }).fill(user.email)
  await page.getByLabel('Password', { exact: true }).fill('Test-password-123!')
  await page.getByRole('button', { name: 'Crea account', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Controlla la tua email' })).toBeVisible()
  expect(state.signups).toBe(1)
  await page.getByRole('button', { name: 'Torna all’accesso', exact: true }).click()
  await page.getByRole('button', { name: 'Password dimenticata?', exact: true }).click()
  await page.getByLabel('Email', { exact: true }).fill(user.email)
  await page.getByRole('button', { name: 'Invia link di recupero', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Controlla la tua email' })).toBeVisible()
  expect(state.recoverySent).toBe(true)
  const s = session()
  await page.goto('about:blank')
  await page.goto(
    app +
      '#access_token=' +
      s.access_token +
      '&refresh_token=' +
      s.refresh_token +
      '&expires_in=3600&token_type=bearer&type=recovery',
  )
  await expect(page.getByRole('heading', { name: 'Nuova password', exact: true })).toBeVisible()
  // Reloading a recovery session must keep the password form visible.
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Nuova password', exact: true })).toBeVisible()
  await page.getByLabel('Nuova password', { exact: true }).fill('Changed-password-123!')
  await page.getByLabel('Ripeti la password', { exact: true }).fill('Changed-password-123!')
  await page.getByRole('button', { name: 'Salva password', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Profilo', exact: true })).toBeVisible()
  expect(state.passwordUpdated).toBe(true)
  expect(state.unexpected).toEqual([])
})

test('shared code enrolls an existing account and keeps membership on later logins', async ({
  page,
}) => {
  const state = await backend(page)
  await page.goto(app)
  await login(page)
  await page.getByLabel('Codice di invito', { exact: true }).fill('WRONG')
  await page.getByLabel('Il tuo nome nel gruppo', { exact: true }).fill('Elfo di prova')
  await page.getByRole('button', { name: 'Entra nel Secret Santa', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Codice non valido')
  await page
    .getByLabel('Codice di invito', { exact: true })
    .fill(sharedCode.match(/.{4}/g)!.join('-').toLowerCase())
  await page.getByRole('button', { name: 'Entra nel Secret Santa', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Natale 2026', exact: true })).toBeVisible()
  await expect(page.getByLabel('Codice del Secret Santa')).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Natale 2026', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Esci', exact: true }).click()
  await login(page)
  await expect(page.getByRole('heading', { name: 'Natale 2026', exact: true })).toBeVisible()
  expect(state.codeJoins).toBe(1)
  await page.getByRole('button', { name: 'Ho un codice', exact: true }).click()
  await page.getByLabel('Codice di invito', { exact: true }).fill(sharedCode)
  await page.getByLabel('Il tuo nome nel gruppo', { exact: true }).fill('Elfo di prova')
  await page.getByRole('button', { name: 'Entra nel Secret Santa', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('.elf-card')).toHaveCount(1)
  expect(state.unexpected).toEqual([])
})

test('creator sees and rotates the shared code on mobile', async ({ page }) => {
  const state = await backend(page)
  state.joined = true
  state.organizer = true
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(app)
  await login(page)
  await page.getByRole('navigation').getByRole('button', { name: 'Organizza', exact: true }).click()
  await expect(page.getByLabel('Codice del Secret Santa')).toHaveText(
    sharedCode.match(/.{4}/g)!.join('-'),
  )
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  )
  await page.getByRole('button', { name: 'Cambia codice', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Cambia codice', exact: true }).click()
  await expect(page.getByLabel('Codice del Secret Santa')).toHaveText(
    state.code.match(/.{4}/g)!.join('-'),
  )
  await page.getByRole('button', { name: 'Ho un codice', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Entra con un codice', exact: true }),
  ).toBeVisible()
  expect(state.unexpected).toEqual([])
})

test('creator confirms the event name before deleting and stays signed in', async ({ page }) => {
  const state = await backend(page)
  state.joined = true
  state.organizer = true
  await page.goto(app)
  await login(page)
  await page.getByRole('navigation').getByRole('button', { name: 'Organizza', exact: true }).click()
  await page.getByRole('button', { name: 'Impostazioni', exact: true }).click()
  await page.getByRole('button', { name: 'Elimina Secret Santa', exact: true }).click()
  await expect(
    page.getByRole('button', { name: 'Elimina definitivamente', exact: true }),
  ).toBeDisabled()
  await page.getByLabel('Nome del Secret Santa da eliminare').fill('Wrong event')
  await expect(
    page.getByRole('button', { name: 'Elimina definitivamente', exact: true }),
  ).toBeDisabled()
  await page.getByRole('button', { name: 'Annulla', exact: true }).click()
  expect(state.deletions).toBe(0)
  await page.getByRole('button', { name: 'Impostazioni', exact: true }).click()
  await page.getByRole('button', { name: 'Elimina Secret Santa', exact: true }).click()
  await expect(page.getByLabel('Nome del Secret Santa da eliminare')).toHaveValue('')
  await page.getByLabel('Nome del Secret Santa da eliminare').fill('Natale di prova')
  await page.getByRole('button', { name: 'Elimina definitivamente', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Il tuo Secret Santa', exact: true }),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Esci', exact: true })).toBeVisible()
  await expect(
    page.getByRole('navigation').getByRole('button', { name: 'Organizza', exact: true }),
  ).toHaveCount(0)
  expect(state.snapshots.at(-1)).toBeNull()
  await page.reload()
  await expect(
    page.getByRole('heading', { name: 'Il tuo Secret Santa', exact: true }),
  ).toBeVisible()
  expect(state.logins).toBe(1)
  expect(state.deletions).toBe(1)
  expect(state.unexpected).toEqual([])
})

test('participants leave the deleted event when refreshing on another device', async ({ page }) => {
  const state = await backend(page)
  state.joined = true
  await page.goto(app)
  await login(page)
  await expect(page.getByRole('heading', { name: 'Natale 2026', exact: true })).toBeVisible()
  state.deleted = true
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(
    page.getByRole('heading', { name: 'Il tuo Secret Santa', exact: true }),
  ).toBeVisible()
  expect(state.snapshots.slice(-2)).toEqual([eventId, null])
  expect(state.deletions).toBe(0)
  expect(state.unexpected).toEqual([])
})

test('real account client: invite joins an account once, then works on another browser', async ({
  page,
  browser,
}) => {
  const state = await backend(page)
  await page.goto(app + '#invite=' + 'a'.repeat(64))
  await expect(page.getByText('Accedi o registrati per accettare l’invito.')).toBeVisible()
  await login(page)
  await expect(page.getByRole('heading', { name: 'Invito al Secret Santa' })).toBeVisible()
  await page.getByRole('button', { name: 'Accetta invito', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Natale 2026', exact: true })).toBeVisible()
  await expect(page.getByRole('navigation').getByRole('button')).toHaveCount(3)
  expect(state.redemptions).toBe(1)
  const device = await browser.newContext()
  const other = await device.newPage()
  const otherState = await backend(other)
  otherState.joined = true
  await other.goto(app)
  await login(other)
  await expect(other.getByRole('heading', { name: 'Natale 2026', exact: true })).toBeVisible()
  expect(otherState.redemptions).toBe(0)
  await other.goto(app + '#/admin')
  await expect(other.getByRole('heading', { name: 'Solo per il creatore' })).toBeVisible()
  await expect(other.getByLabel('Primo elfo')).toHaveCount(0)
  await device.close()
  expect(state.unexpected).toEqual([])
})
