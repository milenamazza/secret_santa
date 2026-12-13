import { PGlite } from '@electric-sql/pglite'
import { beforeAll, afterAll, beforeEach, describe, expect, it } from 'vitest'
import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { drawAssignments } from '../supabase/functions/_shared/draw'

let db: PGlite
const owner = randomUUID(),
  guest = randomUUID(),
  third = randomUUID(),
  outsider = randomUUID(),
  anonymous = randomUUID(),
  unverified = randomUUID()
async function asUser(user: string | null, role = 'authenticated') {
  await db.exec('reset role')
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [user ?? ''])
  await db.exec(`set role ${role}`)
}
async function action(operation: string, payload: Record<string, unknown> = {}) {
  const result = await db.query<{ data: any }>('select public.santa_action($1,$2::jsonb) as data', [
    operation,
    JSON.stringify(payload),
  ])
  return result.rows[0].data
}
async function snapshot(eid?: string) {
  const result = await db.query<{ data: any }>('select public.santa_snapshot($1::uuid) as data', [
    eid ?? null,
  ])
  return result.rows[0].data
}
async function fixture() {
  await asUser(owner)
  const { eventId } = await action('create_event', {
    title: 'Natale test',
    year: 2026,
    budget: 25,
    date: '2026-12-25T13:00:00+01:00',
    join: true,
    name: 'Organizzatore',
  })
  await action('add_member', { eventId, name: 'Secondo' })
  await action('add_member', { eventId, name: 'Terzo' })
  const s = await snapshot(eventId)
  const second = s.members.find((m: any) => m.name === 'Secondo').id
  const last = s.members.find((m: any) => m.name === 'Terzo').id
  for (const [memberId, user, char] of [
    [second, guest, 'a'],
    [last, third, 'b'],
  ]) {
    await asUser(owner)
    await action('mint_invite', { eventId, memberId, tokenHash: char.repeat(64) })
    await asUser(user)
    await action('redeem_invite', { tokenHash: char.repeat(64) })
    expect((await snapshot(eventId)).me.confirmed).toBe(true)
  }
  await asUser(owner)
  return { eventId, second, last, me: s.me.id }
}
async function draw(eventId: string, pairsOverride?: unknown, revisionOverride?: number) {
  await asUser(owner)
  const input = await action('draw_input', { eventId })
  const pairs = pairsOverride ?? drawAssignments(input.members, input.exclusions)
  await asUser(owner, 'service_role')
  const result = await db.query<{ data: any }>(
    'select public.santa_commit_draw($1,$2,$3,$4::jsonb) as data',
    [eventId, owner, revisionOverride ?? input.revision, JSON.stringify(pairs)],
  )
  return { data: result.rows[0].data, pairs: pairs as { giverId: string; receiverId: string }[] }
}
async function unclaimedMember(eventId: string) {
  await asUser(owner)
  await action('add_member', { eventId, name: 'Nuovo elfo' })
  return (await snapshot(eventId)).members.find((m: any) => m.name === 'Nuovo elfo').id as string
}
beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    grant usage on schema public to anon,authenticated,service_role;
    create schema auth;
    create table auth.users(id uuid primary key,is_anonymous boolean default false,email_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to authenticated,anon,service_role;
    grant execute on function auth.uid() to authenticated,anon,service_role;
  `)
  await db.exec(
    await readFile(
      new URL('../supabase/migrations/202612130001_initial.sql', import.meta.url),
      'utf8',
    ),
  )
  await db.exec(
    await readFile(
      new URL('../supabase/migrations/202612130002_password_accounts.sql', import.meta.url),
      'utf8',
    ),
  )
  await db.exec(
    await readFile(
      new URL('../supabase/migrations/202612130003_lock_claimed_invitations.sql', import.meta.url),
      'utf8',
    ),
  )
  await db.query(
    'insert into auth.users(id,is_anonymous,email_confirmed_at) values ($1,false,now()),($2,false,now()),($3,false,now()),($4,false,now())',
    [owner, guest, third, outsider],
  )
  await db.query(
    'insert into auth.users(id,is_anonymous,email_confirmed_at) values ($1,true,null),($2,false,null)',
    [anonymous, unverified],
  )
  // Upgrade a populated event, including its completed draw, rather than only an empty schema.
  const legacy = await fixture()
  await asUser(guest)
  await action('save_wishlist', {
    eventId: legacy.eventId,
    wishlist: { likes: 'Existing wishes', avoid: '', items: [] },
  })
  await draw(legacy.eventId)
  await asUser(guest)
  const beforeUpgrade = await snapshot(legacy.eventId)
  await db.exec('reset role')
  await db.exec(
    await readFile(
      new URL('../supabase/migrations/202612130004_event_codes.sql', import.meta.url),
      'utf8',
    ),
  )
  await asUser(guest)
  expect(await snapshot(legacy.eventId)).toEqual(beforeUpgrade)
  await asUser(owner)
  expect((await snapshot(legacy.eventId)).inviteCode).toMatch(/^[0-9A-F]{20}$/)
  await db.exec('reset role')
  await db.exec(
    await readFile(
      new URL('../supabase/migrations/202612130005_delete_event.sql', import.meta.url),
      'utf8',
    ),
  )
}, 60000)
afterAll(async () => {
  await db?.close()
})
beforeEach(async () => {
  await db.exec('reset role; truncate public.events, private.join_attempts cascade;')
})

describe('database authorization and invitations', () => {
  it('blocks unauthenticated access and direct access to every family table', async () => {
    await asUser(null, 'anon')
    await expect(snapshot()).rejects.toThrow('permission denied')
    await asUser(guest)
    for (const table of [
      'public.events',
      'public.participants',
      'public.wishlists',
      'public.exclusions',
      'private.assignments',
      'private.invitations',
      'private.event_codes',
      'private.join_attempts',
    ]) {
      await expect(db.query(`select * from ${table}`)).rejects.toThrow('permission denied')
    }
    expect((await snapshot()).events).toEqual([])
  })
  it('requires a verified email account to create an event', async () => {
    await asUser(anonymous)
    await expect(
      action('create_event', { title: 'Fake', year: 2026, budget: 20, date: '2026-12-25' }),
    ).rejects.toThrow('email verificata')
  })
  it('rejects anonymous and unverified identities on all public data operations', async () => {
    for (const id of [anonymous, unverified]) {
      await asUser(id)
      await expect(snapshot()).rejects.toThrow('email verificata')
      await expect(action('redeem_invite', { tokenHash: 'a'.repeat(64) })).rejects.toThrow(
        'email verificata',
      )
      await expect(
        db.query("select private.santa_action('create_event','{}'::jsonb)"),
      ).rejects.toThrow('permission denied')
    }
  })
  it('only lets the creator add and remove symmetric exclusion pairs', async () => {
    const { eventId, me, second } = await fixture()
    await asUser(guest)
    await expect(
      action('add_exclusion', { eventId, giverId: me, receiverId: second, both: true }),
    ).rejects.toThrow('Solo l’organizzatore')
    await asUser(owner)
    await action('add_exclusion', { eventId, giverId: me, receiverId: second, both: true })
    expect((await snapshot(eventId)).exclusions).toHaveLength(2)
    await asUser(guest)
    await expect(
      action('remove_exclusion', { eventId, giverId: me, receiverId: second, both: true }),
    ).rejects.toThrow('Solo l’organizzatore')
    await asUser(owner)
    expect((await snapshot(eventId)).exclusions).toHaveLength(2)
    await action('remove_exclusion', { eventId, giverId: me, receiverId: second, both: true })
    expect((await snapshot(eventId)).exclusions).toHaveLength(0)
  })
  it('keeps events isolated and forbids organizer actions by guests', async () => {
    const { eventId } = await fixture()
    await asUser(outsider)
    expect((await snapshot()).events).toEqual([])
    await expect(snapshot(eventId)).rejects.toThrow('non disponibile')
    await expect(action('add_member', { eventId, name: 'Impostore' })).rejects.toThrow(
      'Solo l’organizzatore',
    )
    await asUser(guest)
    await expect(action('draw_input', { eventId })).rejects.toThrow('Solo l’organizzatore')
    await expect(action('remove_member', { eventId, memberId: owner })).rejects.toThrow(
      'Solo l’organizzatore',
    )
  })
  it('redeems once, protects identities, and does not expose auth IDs', async () => {
    const { eventId } = await fixture()
    await asUser(guest)
    await expect(action('redeem_invite', { tokenHash: 'a'.repeat(64) })).rejects.toThrow(
      'già utilizzato',
    )
    const old = (await snapshot(eventId)).me.id
    await action('update_profile', {
      eventId,
      name: 'Il mio nome',
      nickname: 'Elfo',
      avatar: 3,
      user_id: owner,
      isOrganizer: true,
    })
    const s = await snapshot(eventId)
    expect(s.me.id).toBe(old)
    expect(s.isOrganizer).toBe(false)
    expect(JSON.stringify(s)).not.toContain('user_id')
    expect(JSON.stringify(s)).not.toContain(owner)
    expect(s.me.name).toBe('Il mio nome')
  })
  it('replaces only unused invitations and keeps the participant identity', async () => {
    const { eventId } = await fixture()
    const second = await unclaimedMember(eventId)
    await asUser(owner)
    await action('mint_invite', { eventId, memberId: second, tokenHash: 'f'.repeat(64) })
    await action('mint_invite', { eventId, memberId: second, tokenHash: 'c'.repeat(64) })
    await asUser(outsider)
    await expect(action('redeem_invite', { tokenHash: 'f'.repeat(64) })).rejects.toThrow(
      'non valido',
    )
    await expect(snapshot(eventId)).rejects.toThrow('non disponibile')
    await action('redeem_invite', { tokenHash: 'c'.repeat(64) })
    expect((await snapshot(eventId)).me.id).toBe(second)
    expect((await snapshot(eventId)).me.confirmed).toBe(true)
  })
  it('rejects expired invitations without associating an identity', async () => {
    const { eventId } = await fixture()
    const second = await unclaimedMember(eventId)
    await asUser(owner)
    await action('mint_invite', { eventId, memberId: second, tokenHash: 'd'.repeat(64) })
    await db.exec('reset role')
    await db.exec(
      "update private.invitations set expires_at=now()-interval '1 minute' where token_hash=repeat('d',64)",
    )
    await asUser(outsider)
    await expect(action('redeem_invite', { tokenHash: 'd'.repeat(64) })).rejects.toThrow('scaduto')
    await expect(snapshot(eventId)).rejects.toThrow('non disponibile')
  })
  it('does not let a user take two identities in the same event', async () => {
    const { eventId } = await fixture()
    const last = await unclaimedMember(eventId)
    await asUser(owner)
    await action('mint_invite', { eventId, memberId: last, tokenHash: 'e'.repeat(64) })
    await asUser(guest)
    await expect(action('redeem_invite', { tokenHash: 'e'.repeat(64) })).rejects.toThrow(
      'già associato',
    )
  })
})
describe('creator-only event deletion', () => {
  async function remove(eventId: string, confirmation: string) {
    return db.query('select public.santa_delete_event($1,$2)', [eventId, confirmation])
  }
  it('rejects participants, outsiders, anonymous accounts and wrong confirmations', async () => {
    const { eventId } = await fixture()
    for (const id of [guest, outsider, anonymous, unverified]) {
      await asUser(id)
      await expect(remove(eventId, 'Natale test')).rejects.toThrow()
    }
    await asUser(null, 'anon')
    await expect(remove(eventId, 'Natale test')).rejects.toThrow('permission denied')
    await asUser(owner)
    await expect(remove(eventId, '')).rejects.toThrow('nome esatto')
    await expect(remove(eventId, 'Wrong name')).rejects.toThrow('nome esatto')
    expect((await snapshot(eventId)).members).toHaveLength(3)
  })
  it('deletes only the selected event and retains accounts and another event', async () => {
    const { eventId } = await fixture()
    await action('save_wishlist', {
      eventId,
      wishlist: { likes: 'Delete this wish', avoid: '', items: [] },
    })
    const another = await action('create_event', {
      title: 'Altro Natale',
      year: 2027,
      budget: 20,
      date: '2027-12-25',
      join: true,
      name: 'Owner',
    })
    await remove(eventId, 'Natale test')
    await expect(snapshot(eventId)).rejects.toThrow('non disponibile')
    expect((await snapshot()).event.id).toBe(another.eventId)
    expect((await snapshot(another.eventId)).members).toHaveLength(1)
    await db.exec('reset role')
    expect(
      (await db.query<{ n: number }>('select count(*)::integer n from auth.users')).rows[0].n,
    ).toBe(6)
    expect(
      (await db.query<{ n: number }>('select count(*)::integer n from public.wishlists')).rows[0].n,
    ).toBe(0)
    await asUser(guest)
    expect((await snapshot()).events).toEqual([])
  })
  it('also deletes drawn and closed events with all related data', async () => {
    for (const close of [false, true]) {
      const { eventId, me, second } = await fixture()
      const code = (await snapshot(eventId)).inviteCode
      await action('add_exclusion', { eventId, giverId: me, receiverId: second })
      await draw(eventId)
      await asUser(owner)
      if (close) await action('close_event', { eventId })
      await remove(eventId, 'Natale test')
      expect((await snapshot()).events).toEqual([])
      await db.exec('reset role')
      for (const table of [
        'public.participants',
        'public.exclusions',
        'public.wishlists',
        'private.assignments',
        'private.invitations',
        'private.event_codes',
      ]) {
        expect(
          (await db.query<{ n: number }>(`select count(*)::integer n from ${table}`)).rows[0].n,
        ).toBe(0)
      }
      await asUser(outsider)
      expect(await action('join_event', { code, name: 'Too late' })).toHaveProperty('error')
    }
  })
})
describe('shared event codes', () => {
  it('lets an existing verified account join without recreating the account', async () => {
    const { eventId } = await fixture()
    const code = (await snapshot(eventId)).inviteCode as string
    expect(code).toMatch(/^[0-9A-F]{20}$/)
    await asUser(outsider)
    const result = await action('join_event', {
      code: code.toLowerCase().match(/.{4}/g)!.join('-'),
      name: 'Nuovo partecipante',
    })
    expect(result.eventId).toBe(eventId)
    const joined = await snapshot(eventId)
    expect(joined.me.name).toBe('Nuovo partecipante')
    expect(joined.me.confirmed).toBe(true)
    expect(joined.members).toHaveLength(4)
    expect(joined).not.toHaveProperty('inviteCode')
    const again = await action('join_event', { code, name: 'Different name' })
    expect(again.eventId).toBe(eventId)
    expect((await snapshot(eventId)).me.id).toBe(joined.me.id)
    expect((await snapshot(eventId)).members).toHaveLength(4)
  })
  it('preserves the place and wishlist of accounts already in the group', async () => {
    const { eventId, second } = await fixture()
    const code = (await snapshot(eventId)).inviteCode
    await asUser(guest)
    await action('save_wishlist', {
      eventId,
      wishlist: { likes: 'Keep my wishes', avoid: '', items: [] },
    })
    await action('join_event', { code, name: 'Changed by joining' })
    const current = await snapshot(eventId)
    expect(current.me.id).toBe(second)
    expect(current.me.name).toBe('Secondo')
    expect(current.wishlist.likes).toBe('Keep my wishes')
    expect(current.members).toHaveLength(3)
  })
  it('rejects invalid codes, unverified accounts, and attempts to take an existing name', async () => {
    const { eventId } = await fixture()
    const code = (await snapshot(eventId)).inviteCode
    await unclaimedMember(eventId)
    await asUser(outsider)
    expect(await action('join_event', { code: '0'.repeat(20), name: 'New elf' })).toHaveProperty(
      'error',
    )
    expect(await action('join_event', { code, name: ' nuovo elfo ' })).toHaveProperty('error')
    await expect(snapshot(eventId)).rejects.toThrow('non disponibile')
    for (const id of [anonymous, unverified]) {
      await asUser(id)
      await expect(action('join_event', { code, name: 'New elf' })).rejects.toThrow(
        'email verificata',
      )
    }
  })
  it('only lets the owner rotate the code without removing existing members', async () => {
    const { eventId, second } = await fixture()
    const old = (await snapshot(eventId)).inviteCode
    await asUser(guest)
    await expect(action('rotate_code', { eventId })).rejects.toThrow('creatore')
    await expect(db.query('select * from private.event_codes')).rejects.toThrow('permission denied')
    await asUser(owner)
    await action('rotate_code', { eventId })
    const code = (await snapshot(eventId)).inviteCode
    expect(code).not.toBe(old)
    await asUser(outsider)
    expect(await action('join_event', { code: old, name: 'New elf' })).toHaveProperty('error')
    expect((await action('join_event', { code, name: 'New elf' })).eventId).toBe(eventId)
    await asUser(guest)
    expect((await snapshot(eventId)).me.id).toBe(second)
  })
  it('closes enrollment after drawing while already joined accounts keep access', async () => {
    const { eventId, second } = await fixture()
    const code = (await snapshot(eventId)).inviteCode
    await draw(eventId)
    await asUser(outsider)
    expect(await action('join_event', { code, name: 'New elf' })).toHaveProperty('error')
    await expect(snapshot(eventId)).rejects.toThrow('non disponibile')
    await asUser(guest)
    expect((await action('join_event', { code, name: '' })).eventId).toBe(eventId)
    expect((await snapshot(eventId)).me.id).toBe(second)
    await asUser(owner)
    await expect(action('rotate_code', { eventId })).rejects.toThrow('chiuse')
  })
  it('persists failed attempts and limits code guesses for verified accounts', async () => {
    const { eventId } = await fixture()
    const code = (await snapshot(eventId)).inviteCode
    await asUser(outsider)
    for (let i = 0; i < 20; i++)
      expect(await action('join_event', { code: 'bad', name: 'New elf' })).toHaveProperty('error')
    expect((await action('join_event', { code, name: 'New elf' })).error).toContain('15 minuti')
    await db.exec('reset role')
    await db.query(
      "update private.join_attempts set started_at=now()-interval '16 minutes' where user_id=$1",
      [outsider],
    )
    await asUser(outsider)
    expect((await action('join_event', { code, name: 'New elf' })).eventId).toBe(eventId)
  })
  it('rejects a draw planned before a new account joins the group', async () => {
    const { eventId } = await fixture()
    const code = (await snapshot(eventId)).inviteCode
    const input = await action('draw_input', { eventId })
    await asUser(outsider)
    await action('join_event', { code, name: 'New elf' })
    await expect(
      draw(eventId, drawAssignments(input.members, input.exclusions), input.revision),
    ).rejects.toThrow('cambiato')
  })
  it('does not exceed the participant limit when people enroll by code', async () => {
    const { eventId } = await fixture()
    const code = (await snapshot(eventId)).inviteCode
    await db.exec('reset role')
    await db.query(
      "insert into public.participants(event_id,name) select $1,'Spare ' || n from generate_series(1,77) n",
      [eventId],
    )
    await asUser(outsider)
    expect((await action('join_event', { code, name: 'New elf' })).error).toContain('80 elfi')
    await expect(snapshot(eventId)).rejects.toThrow('non disponibile')
  })
})
describe('secret draw and wishlist privacy', () => {
  it('cannot replace an accepted account through invitations before or after the draw', async () => {
    const { eventId, second } = await fixture()
    await asUser(guest)
    await action('save_wishlist', {
      eventId,
      wishlist: { likes: 'Private guest wishes', avoid: '', items: [] },
    })
    for (const drawn of [false, true]) {
      if (drawn) await draw(eventId)
      await asUser(owner)
      await expect(
        action('mint_invite', { eventId, memberId: second, tokenHash: 'c'.repeat(64) }),
      ).rejects.toThrow('account')
      await asUser(outsider)
      await expect(action('redeem_invite', { tokenHash: 'c'.repeat(64) })).rejects.toThrow(
        'non valido',
      )
      await expect(snapshot(eventId)).rejects.toThrow('non disponibile')
      await asUser(guest)
      const current = await snapshot(eventId)
      expect(current.me.id).toBe(second)
      expect(current.wishlist.likes).toBe('Private guest wishes')
      expect(Boolean(current.recipient)).toBe(drawn)
    }
  })
  it('only exposes own wishlist and assigned recipient wishlist, even to organizer', async () => {
    const { eventId } = await fixture()
    for (const [user, secret] of [
      [owner, 'private-owner'],
      [guest, 'private-guest'],
      [third, 'private-third'],
    ]) {
      await asUser(user)
      await action('save_wishlist', { eventId, wishlist: { likes: secret, avoid: '', items: [] } })
    }
    await draw(eventId)
    for (const [user, own] of [
      [owner, 'private-owner'],
      [guest, 'private-guest'],
      [third, 'private-third'],
    ]) {
      await asUser(user)
      const s = await snapshot(eventId)
      expect(s.wishlist.likes).toBe(own)
      expect(s.recipient.id).not.toBe(s.me.id)
      const raw = JSON.stringify(s)
      const all = ['private-owner', 'private-guest', 'private-third']
      expect(all.filter((secret) => raw.includes(secret))).toHaveLength(2)
      expect(s).not.toHaveProperty('assignments')
    }
  })
  it('locks roster, participation, and exclusions after drawing, and never redraws', async () => {
    const { eventId, second } = await fixture()
    await draw(eventId)
    await asUser(owner)
    const mutations: [string, Record<string, unknown>][] = [
      ['add_member', { name: 'Quarto' }],
      ['remove_member', { memberId: second }],
      ['confirm', { confirmed: false }],
      ['add_exclusion', { giverId: second, receiverId: second }],
      ['draw_input', {}],
    ]
    for (const [op, payload] of mutations) {
      await expect(action(op, { eventId, ...payload })).rejects.toThrow('già stata effettuata')
    }
    await action('save_wishlist', {
      eventId,
      wishlist: { likes: 'Si può aggiornare', avoid: '', items: [] },
    })
    await action('close_event', { eventId })
    expect((await snapshot(eventId)).event.status).toBe('closed')
    expect((await snapshot(eventId)).recipient).not.toBeNull()
  })
  it('denies draw commit to browser roles and checks the owner on server commit', async () => {
    const { eventId } = await fixture()
    await asUser(owner)
    await expect(
      db.query('select public.santa_commit_draw($1,$2,0,$3::jsonb)', [eventId, owner, '[]']),
    ).rejects.toThrow('permission denied')
    await asUser(owner, 'service_role')
    await expect(
      db.query('select public.santa_commit_draw($1,$2,0,$3::jsonb)', [eventId, outsider, '[]']),
    ).rejects.toThrow('non autorizzata')
  })
  it('rolls back invalid or duplicate assignment sets without partial writes', async () => {
    const { eventId, me, second, last } = await fixture()
    await expect(
      draw(eventId, [
        { giverId: me, receiverId: second },
        { giverId: second, receiverId: me },
        { giverId: last, receiverId: me },
      ]),
    ).rejects.toThrow('unique')
    await db.exec('reset role')
    expect(
      (await db.query<{ n: number }>('select count(*)::integer n from private.assignments')).rows[0]
        .n,
    ).toBe(0)
    await asUser(owner)
    expect((await snapshot(eventId)).event.status).toBe('preparation')
    await expect(
      draw(eventId, [
        { giverId: me, receiverId: me },
        { giverId: second, receiverId: last },
        { giverId: last, receiverId: second },
      ]),
    ).rejects.toThrow('non rispettano')
  })
  it('rejects stale input when event changes between planning and commit', async () => {
    const { eventId } = await fixture()
    const input = await action('draw_input', { eventId })
    await action('update_profile', { eventId, name: 'Nuovo nome', nickname: '', avatar: 0 })
    await expect(draw(eventId, undefined, input.revision)).rejects.toThrow('cambiato')
    await asUser(owner)
    expect((await snapshot(eventId)).event.status).toBe('preparation')
  })
  it('enforces exclusions on the database as well as in the algorithm', async () => {
    const { eventId, me, second, last } = await fixture()
    await action('add_exclusion', { eventId, giverId: me, receiverId: second, both: false })
    await expect(
      draw(eventId, [
        { giverId: me, receiverId: second },
        { giverId: second, receiverId: last },
        { giverId: last, receiverId: me },
      ]),
    ).rejects.toThrow('esclusioni')
    await draw(eventId)
    await asUser(owner)
    expect((await snapshot(eventId)).recipient.id).toBe(last)
  })
  it('validates wishlist input and never accepts script URLs', async () => {
    const { eventId } = await fixture()
    await expect(
      action('save_wishlist', {
        eventId,
        wishlist: {
          likes: '',
          avoid: '',
          items: [{ title: 'Bad link', url: 'javascript:alert(1)' }],
        },
      }),
    ).rejects.toThrow('link')
    await expect(
      action('save_wishlist', {
        eventId,
        wishlist: { likes: 'x'.repeat(1501), avoid: '', items: [] },
      }),
    ).rejects.toThrow('check constraint')
    expect((await snapshot(eventId)).wishlist.likes).toBe('')
  })
})
