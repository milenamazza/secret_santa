import { readFile } from 'node:fs/promises'

const source = await readFile(new URL('../.env.local', import.meta.url), 'utf8')
const env = Object.fromEntries(
  source
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => {
      const index = line.indexOf('=')
      return [line.slice(0, index).trim(), line.slice(index + 1).trim()]
    }),
)
const url = env.VITE_SUPABASE_URL
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY
if (!url || !key) throw new Error('Configura URL e chiave pubblicabile in .env.local.')

// Only reads: public Auth settings, the read-only snapshot RPC without a login,
// and GET on the server function. No accounts or event data are created.
for (const [label, path, options] of [
  ['auth', '/auth/v1/settings', {}],
  [
    'snapshot',
    '/rest/v1/rpc/santa_snapshot',
    { method: 'POST', body: JSON.stringify({ requested_event: null }) },
  ],
  ['function', '/functions/v1/quick-function', {}],
  ...['events', 'participants', 'wishlists', 'exclusions'].map((table) => [
    `table:${table}`,
    `/rest/v1/${table}?select=*&limit=0`,
    {},
  ]),
]) {
  try {
    const response = await fetch(url + path, {
      ...options,
      headers: { apikey: key, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(15000),
    })
    const data = await response.json().catch(() => ({}))
    console.log(
      JSON.stringify({
        endpoint: label,
        status: response.status,
        code: data.code,
        ...(label === 'auth'
          ? {
              email: data.external?.email,
              signupDisabled: data.disable_signup,
              autoConfirm: data.mailer_autoconfirm,
            }
          : {}),
      }),
    )
  } catch (error) {
    console.error(
      JSON.stringify({ endpoint: label, networkError: error.cause?.code || error.name }),
    )
    process.exitCode = 1
  }
}
