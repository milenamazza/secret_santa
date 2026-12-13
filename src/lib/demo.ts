import { drawAssignments, type Assignment } from '../../supabase/functions/_shared/draw'
import {
  emptyWishlist,
  type Action,
  type Exclusion,
  type Member,
  type SantaEvent,
  type Snapshot,
  type Wishlist,
} from '../types'

const KEY = 'casa-elfi-demo-v1'
const defaultNote = ''
const previousNote = 'Un regalo entro il budget. Il pranzo e i commenti dei parenti sono inclusi.'
const legacyNote =
  'Un regalo pensato con il cuore, una tavolata lunghissima e la nostra solita voglia di stare insieme. Ci vediamo sotto l’albero!'
const nicknames = [
  'Compra tutto il 24',
  'Sparisce quando si sparecchia',
  'Ha già la lista pronta',
  'Chiede lo scontrino regalo',
  'Qui per il panettone',
  'Esperto di consegne urgenti',
  'Giudica la confezione',
  'Risponde «per me uguale»',
]
const legacyNicknames = [
  'La custode del Natale',
  'Mastro biscotto',
  'Scintilla',
  'Capitan torrone',
  'Fiocco di neve',
  'Il re dei pacchetti',
  'Stella di cannella',
  'Elfo espresso',
]
interface DemoStore {
  inviteCodes?: Record<string, string>
  events: SantaEvent[]
  members: Member[]
  wishlists: Record<string, Wishlist>
  exclusions: Record<string, Exclusion[]>
  assignments: Record<string, Assignment[]>
  currentEventId: string
  viewerId: string
  organizer: boolean
}
const clone = <T>(value: T): T => structuredClone(value)
function initial(): DemoStore {
  const year = new Date().getFullYear()
  const event: SantaEvent = {
    id: 'demo-christmas',
    title: 'Il Natale dei cugini',
    year,
    budget: 25,
    date: `${year}-12-25T13:00`,
    location: 'A casa dei nonni',
    note: defaultNote,
    status: 'preparation',
  }
  const names = ['Sofia', 'Luca', 'Giulia', 'Marco', 'Emma', 'Matteo', 'Alice', 'Andrea']
  const members = names.map((name, i) => ({
    id: `elf-${i}`,
    eventId: event.id,
    name,
    nickname: nicknames[i],
    avatar: i,
    confirmed: i < 6,
    hasAccount: i < 6,
  }))
  const wishlists: Record<string, Wishlist> = {}
  for (const member of members)
    wishlists[member.id] = {
      likes: 'Libri, cose fatte a mano e piccoli momenti di relax.',
      avoid: 'Niente profumi, grazie!',
      items: [
        { id: `${member.id}-wish`, title: 'Un bel libro da leggere sotto le coperte', url: '' },
      ],
    }
  return {
    events: [event],
    members,
    wishlists,
    exclusions: {},
    assignments: {},
    currentEventId: event.id,
    viewerId: members[0].id,
    organizer: true,
  }
}
function read(): DemoStore {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved) {
      const parsed = JSON.parse(saved) as DemoStore
      if (
        Array.isArray(parsed.events) &&
        Array.isArray(parsed.members) &&
        parsed.wishlists &&
        parsed.exclusions &&
        parsed.assignments &&
        typeof parsed.viewerId === 'string'
      ) {
        // Update only the old demo defaults; retain edits and all game data.
        for (const event of parsed.events) {
          if (
            event.id === 'demo-christmas' &&
            (event.note === legacyNote || event.note === previousNote)
          )
            event.note = defaultNote
        }
        for (let i = 0; i < legacyNicknames.length; i++) {
          const member = parsed.members.find(
            (m) => m.id === `elf-${i}` && m.eventId === 'demo-christmas',
          )
          if (member?.nickname === legacyNicknames[i]) member.nickname = nicknames[i]
          if (member && member.hasAccount === undefined) member.hasAccount = member.confirmed
        }
        return parsed
      }
    }
  } catch {
    /* start fresh if storage unavailable or corrupted */
  }
  return initial()
}
let store = read()
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(store))
  } catch {
    /* usable without persistence */
  }
}
export function resetDemo() {
  store = initial()
  save()
}
export function demoView(viewerId: string, organizer: boolean) {
  store.viewerId = viewerId
  store.organizer = organizer
  save()
}
export function demoSnapshot(eventId?: string): Snapshot {
  if (eventId) store.currentEventId = eventId
  const event = store.events.find((e) => e.id === store.currentEventId) ?? null
  const members = store.members.filter((m) => m.eventId === event?.id)
  const me = members.find((m) => m.id === store.viewerId) ?? null
  const assignment = (store.assignments[event?.id ?? ''] ?? []).find((a) => a.giverId === me?.id)
  const recipient = members.find((m) => m.id === assignment?.receiverId) ?? null
  if (event) (store.inviteCodes ??= {})[event.id] ??= 'D3F0123456789ABCDEF0'
  return clone({
    inviteCode: store.organizer && event ? store.inviteCodes?.[event.id] : undefined,
    events: store.events,
    event,
    members,
    me,
    wishlist: store.wishlists[me?.id ?? ''] ?? emptyWishlist(),
    recipient,
    recipientWishlist: recipient ? (store.wishlists[recipient.id] ?? emptyWishlist()) : null,
    isOrganizer: store.organizer,
    exclusions: store.organizer ? (store.exclusions[event?.id ?? ''] ?? []) : [],
  })
}
export function demoAction(action: Action, payload: Record<string, unknown> = {}) {
  if (action === 'join_event')
    throw new Error('Nella demo i codici non sono reali. Collega il backend per partecipare.')
  const snapshot = demoSnapshot()
  const event = store.events.find((e) => e.id === store.currentEventId)
  const adminActions = [
    'create_event',
    'update_event',
    'add_member',
    'remove_member',
    'add_exclusion',
    'remove_exclusion',
    'draw',
    'close_event',
    'mint_invite',
    'rotate_code',
    'delete_event',
  ]
  if (adminActions.includes(action) && !store.organizer)
    throw new Error('Solo l’organizzatore può farlo.')
  if (action === 'create_event') {
    const id = crypto.randomUUID()
    const created = {
      id,
      title: String(payload.title || 'Il Natale dei cugini'),
      year: Number(payload.year),
      budget: Number(payload.budget),
      date: String(payload.date),
      location: String(payload.location || ''),
      note: String(payload.note || ''),
      status: 'preparation' as const,
    }
    store.events.unshift(created)
    store.currentEventId = id
    if (payload.join) {
      const member = {
        id: crypto.randomUUID(),
        eventId: id,
        name: String(payload.name || 'Io'),
        nickname: '',
        avatar: 0,
        confirmed: true,
        hasAccount: true,
      }
      store.members.push(member)
      store.viewerId = member.id
    }
  } else {
    if (!event) throw new Error('Crea prima un evento.')
    if (action === 'delete_event') {
      if (payload.confirmation !== event.title)
        throw new Error('Scrivi il nome esatto del Secret Santa per confermare.')
      for (const member of store.members.filter((m) => m.eventId === event.id))
        delete store.wishlists[member.id]
      store.members = store.members.filter((m) => m.eventId !== event.id)
      store.events = store.events.filter((e) => e.id !== event.id)
      delete store.exclusions[event.id]
      delete store.assignments[event.id]
      if (store.inviteCodes) delete store.inviteCodes[event.id]
      store.currentEventId = store.events[0]?.id ?? ''
      const next = store.members.find((m) => m.eventId === store.currentEventId)
      store.viewerId = next?.id ?? ''
      save()
      return demoSnapshot()
    }
    if (action === 'rotate_code') {
      if (event.status !== 'preparation') throw new Error('Le iscrizioni sono chiuse.')
      ;(store.inviteCodes ??= {})[event.id] = crypto
        .randomUUID()
        .replaceAll('-', '')
        .slice(0, 20)
        .toUpperCase()
    }
    if (
      ['add_member', 'remove_member', 'add_exclusion', 'remove_exclusion', 'confirm'].includes(
        action,
      ) &&
      event.status !== 'preparation'
    )
      throw new Error('La partecipazione è bloccata dopo l’estrazione.')
    if (action === 'update_event')
      Object.assign(event, {
        title: String(payload.title),
        budget: Number(payload.budget),
        date: String(payload.date),
        location: String(payload.location),
        note: String(payload.note),
      })
    if (action === 'add_member') {
      const id = crypto.randomUUID()
      store.members.push({
        id,
        eventId: event.id,
        name: String(payload.name),
        nickname: '',
        avatar: store.members.length % 8,
        confirmed: Boolean(payload.self),
        hasAccount: Boolean(payload.self),
      })
      if (payload.self) store.viewerId = id
    }
    if (action === 'remove_member') {
      store.members = store.members.filter(
        (m) => !(m.id === payload.memberId && m.eventId === event.id),
      )
      store.exclusions[event.id] = (store.exclusions[event.id] ?? []).filter(
        (e) => e.giverId !== payload.memberId && e.receiverId !== payload.memberId,
      )
    }
    if (action === 'update_profile' && snapshot.me) {
      const me = store.members.find((m) => m.id === snapshot.me!.id)!
      Object.assign(me, {
        name: String(payload.name),
        nickname: String(payload.nickname),
        avatar: Number(payload.avatar),
      })
    }
    if (action === 'confirm' && snapshot.me)
      store.members.find((m) => m.id === snapshot.me!.id)!.confirmed = Boolean(payload.confirmed)
    if (action === 'save_wishlist' && snapshot.me)
      store.wishlists[snapshot.me.id] = clone(payload.wishlist as Wishlist)
    if (action === 'add_exclusion') {
      const list = (store.exclusions[event.id] ??= [])
      const add = (giverId: string, receiverId: string) => {
        if (giverId === receiverId)
          throw new Error('Una persona non può estrarre se stessa, già per regola.')
        if (!list.some((e) => e.giverId === giverId && e.receiverId === receiverId))
          list.push({ giverId, receiverId })
      }
      add(String(payload.giverId), String(payload.receiverId))
      if (payload.both) add(String(payload.receiverId), String(payload.giverId))
    }
    if (action === 'remove_exclusion')
      store.exclusions[event.id] = (store.exclusions[event.id] ?? []).filter(
        (e) =>
          !(e.giverId === payload.giverId && e.receiverId === payload.receiverId) &&
          !(payload.both && e.giverId === payload.receiverId && e.receiverId === payload.giverId),
      )
    if (action === 'draw') {
      if (event.status !== 'preparation') throw new Error('L’estrazione è già stata effettuata.')
      const assignments = drawAssignments(
        snapshot.members.filter((m) => m.confirmed),
        snapshot.exclusions,
      )
      store.assignments[event.id] = assignments
      event.status = 'drawn'
      event.drawnAt = new Date().toISOString()
    }
    if (action === 'close_event') {
      if (event.status !== 'drawn') throw new Error('Effettua prima l’estrazione.')
      event.status = 'closed'
    }
    if (action === 'mint_invite')
      throw new Error('Nella demo gli inviti non sono reali. Collega il backend per crearli.')
  }
  save()
  return demoSnapshot()
}
