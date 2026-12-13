import { CalendarDays, Check, Gift, MapPin, Search, Wallet } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSanta } from '../context'
import { ElfAvatar, TreeScene } from '../components/Artwork'
import { countdown, eventDate, money } from '../lib/utils'
export function Village() {
  const { snapshot: s, navigate, act, busy, demo } = useSanta()
  const event = s.event!
  const [time, setTime] = useState(() => countdown(event.date))
  const [search, setSearch] = useState('')
  useEffect(() => {
    setTime(countdown(event.date))
    const timer = setInterval(() => setTime(countdown(event.date)), 30000)
    return () => clearInterval(timer)
  }, [event.date])
  const drawn = event.status !== 'preparation'
  const members = s.members.filter((m) =>
    m.name.toLocaleLowerCase('it').includes(search.toLocaleLowerCase('it')),
  )
  const confirmed = s.members.filter((m) => m.confirmed).length
  return (
    <div className="page-enter">
      <div className="page-heading">
        <h1>Natale {event.year}</h1>
        <span className="season-badge">
          {drawn ? (event.status === 'closed' ? 'Concluso' : 'Nomi estratti') : 'Iscrizioni aperte'}
        </span>
      </div>
      <section className="hero-card compact-hero">
        <div className="hero-copy">
          <h2>
            Un regalo a testa.
            <br />
            <em>Niente panico.</em>
          </h2>
          <button
            className="button primary"
            onClick={() => navigate(!s.me && s.isOrganizer ? 'admin' : drawn ? 'gift' : 'profile')}
          >
            {!s.me && s.isOrganizer
              ? 'Gestisci gli elfi'
              : drawn
                ? 'Il mio regalo'
                : 'La mia wishlist'}
            <Gift size={16} />
          </button>
        </div>
        <div className="hero-art">
          <TreeScene />
        </div>
        <div className="hero-stitch" />
      </section>
      <div className="stats-grid event-facts">
        <div className="stat-card">
          <span className="stat-icon peach">
            <Wallet size={20} />
          </span>
          <div>
            <span>Budget</span>
            <strong>{money(event.budget)}</strong>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon cream">
            <CalendarDays size={20} />
          </span>
          <div>
            <span>Scambio dei regali</span>
            <strong className="date-stat">{eventDate(event.date, true)}</strong>
            <small>
              {time.days > 0 ? 'Tra ' + time.days + ' giorni' : 'È il momento dei regali'}
            </small>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon sage">
            <MapPin size={20} />
          </span>
          <div>
            <span>Dove ci troviamo</span>
            <strong className="place-stat">{event.location || 'Da decidere'}</strong>
          </div>
        </div>
      </div>
      {event.note && <p className="event-note">{event.note}</p>}
      {s.me && (
        <section className="rsvp-row">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={s.me.confirmed}
              disabled={busy || drawn}
              onChange={(e) =>
                act('confirm', { confirmed: e.target.checked }, 'Partecipazione aggiornata.')
              }
            />
            Partecipo allo scambio
          </label>
          <span className={'status-tag ' + (s.me.confirmed ? 'confirmed' : 'pending')}>
            {s.me.confirmed ? 'Confermato' : 'Da confermare'}
          </span>
        </section>
      )}
      <section className="family-section" aria-labelledby="elves-title">
        <div className="list-toolbar">
          <div>
            <h2 id="elves-title">Gli elfi</h2>
            <span>
              {confirmed} confermati su {s.members.length}
            </span>
          </div>
          {s.members.length > 4 && (
            <label className="search-field">
              <Search size={16} />
              <input
                aria-label="Cerca un elfo"
                placeholder="Cerca…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
          )}
        </div>
        <div className="elves-grid compact-elves">
          {members.map((m) => (
            <article className={'elf-card ' + (m.id === s.me?.id ? 'is-you' : '')} key={m.id}>
              <ElfAvatar variant={m.avatar} size={64} />
              <h3>
                {m.name}
                {m.id === s.me?.id && <small> · tu</small>}
              </h3>
              <span className={'status-tag ' + (m.confirmed ? 'confirmed' : 'pending')}>
                {m.confirmed && <Check size={12} />}
                {m.confirmed ? 'Confermato' : 'In attesa'}
              </span>
            </article>
          ))}
        </div>
        {!members.length && (
          <p className="muted list-empty">
            {search ? 'Nessun elfo trovato.' : 'Non ci sono ancora partecipanti.'}
          </p>
        )}
      </section>
      {demo && <p className="demo-footnote">Demo con dati di esempio.</p>}
    </div>
  )
}
