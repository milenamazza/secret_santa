import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  userRpc: vi.fn(),
  adminRpc: vi.fn(),
  getUser: vi.fn(),
  createClient: vi.fn(),
}))
vi.mock('@supabase/supabase-js', () => ({ createClient: mocks.createClient }))

let handler: (request: Request) => Promise<Response>
const userId = 'd646908b-c93c-4bdc-9993-b17c4505b0d1'
const env: Record<string, string> = {
  SITE_URL: 'https://family.example/santa/',
  SUPABASE_URL: 'https://test.supabase.co',
  SUPABASE_ANON_KEY: 'test-public-key',
  SUPABASE_SERVICE_ROLE_KEY: 'test-server-key',
}
beforeAll(async () => {
  vi.stubGlobal('Deno', {
    env: { get: (name: string) => env[name] },
    serve: (callback: typeof handler) => {
      handler = callback
    },
  })
  await import('../supabase/functions/quick-function/index')
})
beforeEach(() => {
  vi.clearAllMocks()
  mocks.createClient.mockImplementation((_url, key) =>
    key === 'test-server-key'
      ? { rpc: mocks.adminRpc }
      : { rpc: mocks.userRpc, auth: { getUser: mocks.getUser } },
  )
  mocks.getUser.mockResolvedValue({ data: { user: { id: userId } }, error: null })
  mocks.userRpc.mockResolvedValue({ data: { eventId: 'event-test' }, error: null })
  mocks.adminRpc.mockResolvedValue({ data: { eventId: 'event-test' }, error: null })
})
function request(body: unknown, headers: Record<string, string> = {}) {
  return new Request('https://test.supabase.co/functions/v1/quick-function', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer valid-session',
      Origin: 'https://family.example',
      'Content-Type': 'application/json',
      ...headers,
    },
    body: JSON.stringify(body),
  })
}
describe('Edge Function request boundary', () => {
  it('rejects legacy anonymous sessions before any operation', async () => {
    mocks.getUser.mockResolvedValue({
      data: { user: { id: userId, is_anonymous: true } },
      error: null,
    })
    expect((await handler(request({ action: 'draw' }))).status).toBe(401)
    expect(mocks.userRpc).not.toHaveBeenCalled()
  })
  it('handles preflight and rejects wrong methods without running operations', async () => {
    const preflight = await handler(
      new Request('https://test/functions/v1/quick-function', { method: 'OPTIONS' }),
    )
    expect(preflight.status).toBe(204)
    expect(preflight.headers.get('Access-Control-Allow-Origin')).toBe('https://family.example')
    expect((await handler(new Request('https://test/functions/v1/quick-function'))).status).toBe(
      405,
    )
    expect(mocks.userRpc).not.toHaveBeenCalled()
  })
  it('requires a valid bearer session and an allowed browser origin', async () => {
    expect((await handler(request({ action: 'draw' }, { Authorization: '' }))).status).toBe(401)
    expect(
      (await handler(request({ action: 'draw' }, { Origin: 'https://untrusted.example' }))).status,
    ).toBe(403)
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: new Error('bad JWT') })
    expect((await handler(request({ action: 'draw' }))).status).toBe(401)
    expect(mocks.userRpc).not.toHaveBeenCalled()
  })
  it('rejects large, malformed, and unsupported requests', async () => {
    expect(
      (await handler(request({ action: 'draw', payload: { large: 'x'.repeat(33000) } }))).status,
    ).toBe(413)
    expect((await handler(request({ action: 'commit_draw', payload: {} }))).status).toBe(400)
    expect((await handler(request({ action: 'draw', payload: [] }))).status).toBe(400)
    expect(mocks.adminRpc).not.toHaveBeenCalled()
  })
  it('hashes invitation tokens before calling the database', async () => {
    const token = 'a'.repeat(64)
    const response = await handler(
      request({ action: 'redeem_invite', payload: { token, tokenHash: 'forged' } }),
    )
    expect(response.status).toBe(200)
    const call = mocks.userRpc.mock.calls[0]
    expect(call[1].payload.tokenHash).toMatch(/^[a-f0-9]{64}$/)
    expect(call[1].payload.tokenHash).not.toBe(token)
    expect(call[1].payload).not.toHaveProperty('token')
    expect(call[1].payload.tokenHash).not.toBe('forged')
  })
  it('routes deletion through the user-authorized RPC without server privileges', async () => {
    const response = await handler(
      request({
        action: 'delete_event',
        payload: { eventId: 'event-test', confirmation: 'Natale di prova', actor: 'forged' },
      }),
    )
    expect(response.status).toBe(200)
    expect(mocks.userRpc).toHaveBeenCalledWith('santa_delete_event', {
      requested_event: 'event-test',
      confirmation: 'Natale di prova',
    })
    expect(mocks.adminRpc).not.toHaveBeenCalled()
  })
  it('creates a personal fragment link and sends only its hash to the database', async () => {
    const response = await handler(
      request({
        action: 'mint_invite',
        payload: { eventId: 'event-test', memberId: 'member-test' },
      }),
    )
    const result = await response.json()
    const url = new URL(result.inviteUrl)
    expect(url.origin).toBe('https://family.example')
    expect(url.pathname).toBe('/santa/')
    expect(url.hash).toMatch(/^#invite=[a-f0-9]{64}$/)
    expect(JSON.stringify(mocks.userRpc.mock.calls)).not.toContain(url.hash.slice(8))
  })
  it('uses the verified actor and server-produced matching, ignoring forged fields', async () => {
    const members = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
    mocks.userRpc.mockResolvedValue({
      data: { members, exclusions: [{ giverId: 'a', receiverId: 'b' }], revision: 12 },
      error: null,
    })
    const response = await handler(
      request({
        action: 'draw',
        payload: { eventId: 'event-test', actor: 'attacker', expected_revision: 0, pairs: [] },
      }),
    )
    expect(response.status).toBe(200)
    expect(mocks.getUser).toHaveBeenCalledWith('valid-session')
    const [name, payload] = mocks.adminRpc.mock.calls[0]
    expect(name).toBe('santa_commit_draw')
    expect(payload.actor).toBe(userId)
    expect(payload.expected_revision).toBe(12)
    expect(payload.pairs).toHaveLength(3)
    expect(payload.pairs.find((p: any) => p.giverId === 'a').receiverId).toBe('c')
    expect(await response.json()).toEqual({ eventId: 'event-test' })
  })
  it('does not save anything if the exclusions make a matching impossible', async () => {
    mocks.userRpc.mockResolvedValue({
      data: {
        members: [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
        exclusions: [
          { giverId: 'a', receiverId: 'b' },
          { giverId: 'a', receiverId: 'c' },
        ],
        revision: 3,
      },
      error: null,
    })
    const response = await handler(request({ action: 'draw', payload: { eventId: 'event-test' } }))
    expect(response.status).toBe(400)
    expect((await response.json()).error).toContain('esclusioni')
    expect(mocks.adminRpc).not.toHaveBeenCalled()
  })
  it('returns controlled validation messages for database constraint failures', async () => {
    mocks.userRpc.mockResolvedValue({
      data: null,
      error: { code: '23514', message: 'internal constraint name' },
    })
    const response = await handler(
      request({ action: 'add_member', payload: { eventId: 'event-test', name: '' } }),
    )
    expect(response.status).toBe(400)
    const body = await response.json()
    expect(body.error).toContain('Controlla i dati')
    expect(body.error).not.toContain('internal constraint')
  })
})
