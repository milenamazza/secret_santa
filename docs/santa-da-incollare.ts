// Generato dai sorgenti testati: non modificare direttamente.
// Dashboard: nome funzione quick-function; Verify JWT with legacy secret disattivato.
// Il bearer token viene comunque verificato con auth.getUser a ogni operazione.
import { createClient } from 'npm:@supabase/supabase-js@2.120.0'

export interface DrawMember {
  id: string
}
export interface DrawExclusion {
  giverId: string
  receiverId: string
}
export interface Assignment {
  giverId: string
  receiverId: string
}

/** Unbiased bounded integer using rejection sampling, backed by Web Crypto. */
function randomIndex(bound: number): number {
  const limit = Math.floor(0x100000000 / bound) * bound
  const buffer = new Uint32Array(1)
  do {
    crypto.getRandomValues(buffer)
  } while (buffer[0] >= limit)
  return buffer[0] % bound
}
function shuffled<T>(values: T[]): T[] {
  const result = [...values]
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1)
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

/** Randomized bipartite matching. Finds a perfect matching whenever one exists.
 * Valid matchings are randomized, not claimed to be uniformly distributed.
 * This module runs on the server; its demo use contains only fictional people.
 */
export function drawAssignments(members: DrawMember[], exclusions: DrawExclusion[]): Assignment[] {
  if (members.length < 3) throw new Error('Servono almeno 3 partecipanti confermati.')
  if (members.length > 80) throw new Error('Sono supportati al massimo 80 partecipanti.')
  const ids = members.map((m) => m.id)
  if (new Set(ids).size !== ids.length) throw new Error('Elenco dei partecipanti non valido.')
  const forbidden = new Set(exclusions.map((e) => `${e.giverId}:${e.receiverId}`))
  const edges = new Map(
    ids.map((id) => [
      id,
      shuffled(ids.filter((other) => other !== id && !forbidden.has(`${id}:${other}`))),
    ]),
  )
  const receiverToGiver = new Map<string, string>()
  function match(giver: string, visited: Set<string>): boolean {
    for (const receiver of edges.get(giver) ?? []) {
      if (visited.has(receiver)) continue
      visited.add(receiver)
      const current = receiverToGiver.get(receiver)
      if (!current || match(current, visited)) {
        receiverToGiver.set(receiver, giver)
        return true
      }
    }
    return false
  }
  for (const giver of shuffled(ids)) {
    if (!match(giver, new Set())) {
      throw new Error(
        'Queste esclusioni non permettono un’estrazione. Modifica le regole e riprova.',
      )
    }
  }
  return [...receiverToGiver].map(([receiverId, giverId]) => ({ giverId, receiverId }))
}




const siteUrl = Deno.env.get('SITE_URL') ?? "https://milenamazza.github.io/secret_santa/"
const allowedOrigin = siteUrl ? new URL(siteUrl).origin : ''
const cors = {
  'Access-Control-Allow-Origin': allowedOrigin,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  Vary: 'Origin',
}
const reply = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })
async function hash(token: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return [...new Uint8Array(bytes)].map((v) => v.toString(16).padStart(2, '0')).join('')
}
const allowed = new Set([
  'create_event',
  'update_event',
  'add_member',
  'remove_member',
  'update_profile',
  'confirm',
  'save_wishlist',
  'add_exclusion',
  'remove_exclusion',
  'draw',
  'close_event',
  'mint_invite',
  'redeem_invite',
  'join_event',
  'rotate_code',
  'delete_event',
])
Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
  if (request.method !== 'POST') return reply({ error: 'Metodo non supportato.' }, 405)
  if (!siteUrl)
    return reply({ error: 'Il sito non è ancora configurato. Manca SITE_URL sul backend.' }, 503)
  const origin = request.headers.get('Origin')
  if (origin && origin !== allowedOrigin) return reply({ error: 'Origine non consentita.' }, 403)
  const authorization = request.headers.get('Authorization')
  if (!authorization?.startsWith('Bearer '))
    return reply({ error: 'Accedi prima di continuare.' }, 401)
  try {
    // Limit actual streamed bytes too; Content-Length alone is untrusted.
    const reader = request.body?.getReader()
    if (!reader) return reply({ error: 'Richiesta vuota.' }, 400)
    let length = 0
    const chunks: Uint8Array[] = []
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      length += value.length
      if (length > 32768) {
        await reader.cancel()
        return reply({ error: 'Richiesta troppo grande.' }, 413)
      }
      chunks.push(value)
    }
    const bytes = new Uint8Array(length)
    let offset = 0
    for (const chunk of chunks) {
      bytes.set(chunk, offset)
      offset += chunk.length
    }
    const { action, payload = {} } = JSON.parse(new TextDecoder().decode(bytes))
    if (!allowed.has(action) || !payload || typeof payload !== 'object' || Array.isArray(payload))
      return reply({ error: 'Richiesta non valida.' }, 400)
    const url = Deno.env.get('SUPABASE_URL')!
    const userClient = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false },
    })
    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser(authorization.slice(7))
    if (authError || !user || user.is_anonymous)
      return reply({ error: 'Accedi con email e password.' }, 401)
    if (action === 'delete_event') {
      const { data, error } = await userClient.rpc('santa_delete_event', {
        requested_event: payload.eventId,
        confirmation: payload.confirmation,
      })
      if (error) throw error
      return reply(data)
    }
    if (action === 'draw') {
      const { data: input, error } = await userClient.rpc('santa_action', {
        operation: 'draw_input',
        payload: { eventId: payload.eventId },
      })
      if (error) throw error
      const pairs = drawAssignments(input.members, input.exclusions)
      const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
        auth: { persistSession: false },
      })
      const { data, error: commitError } = await admin.rpc('santa_commit_draw', {
        requested_event: payload.eventId,
        actor: user.id,
        expected_revision: input.revision,
        pairs,
      })
      if (commitError) throw commitError
      return reply(data)
    }
    if (action === 'mint_invite') {
      const token = Array.from(crypto.getRandomValues(new Uint8Array(32)), (v) =>
        v.toString(16).padStart(2, '0'),
      ).join('')
      const { data, error } = await userClient.rpc('santa_action', {
        operation: action,
        payload: {
          eventId: payload.eventId,
          memberId: payload.memberId,
          tokenHash: await hash(token),
        },
      })
      if (error) throw error
      const invite = new URL(siteUrl)
      invite.hash = `invite=${token}`
      return reply({ ...data, inviteUrl: invite.toString() })
    }
    if (action === 'redeem_invite') {
      if (typeof payload.token !== 'string' || !/^[0-9a-f]{64}$/.test(payload.token))
        return reply({ error: 'Link di invito non valido.' }, 400)
      const { data, error } = await userClient.rpc('santa_action', {
        operation: action,
        payload: { tokenHash: await hash(payload.token) },
      })
      if (error) throw error
      return reply(data)
    }
    const { data, error } = await userClient.rpc('santa_action', { operation: action, payload })
    if (error) throw error
    return reply(data)
  } catch (error) {
    // Never log tokens, profiles, or assignment graphs.
    const err = error as { code?: string; message?: string }
    const message =
      err.code === '23505'
        ? 'Un dato è già presente o l’operazione è già stata completata.'
        : err.code === '23514' ||
            err.code === '22P02' ||
            err.code === '22007' ||
            err.code === '23502'
          ? 'Controlla i dati inseriti: un valore non è valido.'
          : err.code === '23503'
            ? 'Un partecipante non appartiene a questo evento.'
            : error instanceof SyntaxError
              ? 'Richiesta non valida.'
              : err.code === 'P0001' || (error instanceof Error && !err.code)
                ? err.message
                : 'Operazione non riuscita. Riprova tra un momento.'
    return reply({ error: message }, 400)
  }
})
