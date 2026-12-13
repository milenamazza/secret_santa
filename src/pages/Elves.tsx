import { ArrowRight, Check, Search, Users } from 'lucide-react'
import { useState } from 'react'
import { useSanta } from '../context'
import { ElfAvatar } from '../components/Artwork'
export function Elves() {
  const { snapshot: s, navigate } = useSanta()
  const [search, setSearch] = useState('')
  const members = s.members.filter((m) =>
    `${m.name} ${m.nickname}`.toLocaleLowerCase('it').includes(search.toLocaleLowerCase('it')),
  )
  return (
    <div className="page-enter">
      <div className="page-heading">
        <div>
          <p className="eyebrow">LA SQUADRA PIÙ BELLA DEL POLO NORD</p>
          <h1>Gli elfi di famiglia</h1>
          <p>Facce conosciute. Talenti natalizi tutti da scoprire.</p>
        </div>
        {s.isOrganizer && (
          <button className="button primary" onClick={() => navigate('admin')}>
            <Users size={17} />
            Gestisci inviti
          </button>
        )}
      </div>
      <div className="list-toolbar">
        <span>
          <strong>{s.members.filter((m) => m.confirmed).length}</strong> elfi pronti su{' '}
          {s.members.length}
        </span>
        <label className="search-field">
          <Search size={17} />
          <input
            aria-label="Cerca un elfo"
            placeholder="Cerca un elfo…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </div>
      <div className="elves-grid">
        {members.map((m) => (
          <article className={`elf-card ${m.id === s.me?.id ? 'is-you' : ''}`} key={m.id}>
            {m.id === s.me?.id && <span className="you-tag">Sei tu!</span>}
            <ElfAvatar variant={m.avatar} size={105} />
            <h2>{m.name}</h2>
            <p>{m.nickname || 'Un elfo pieno di sorprese'}</p>
            <span className={`status-tag ${m.confirmed ? 'confirmed' : 'pending'}`}>
              {m.confirmed ? <Check size={13} /> : <span className="status-dot" />}
              {m.confirmed ? 'Pronto per il Natale' : 'In attesa di conferma'}
            </span>
            {m.id === s.me?.id && (
              <button className="text-button" onClick={() => navigate('profile')}>
                Il mio profilo
                <ArrowRight size={14} />
              </button>
            )}
          </article>
        ))}
      </div>
      {!members.length && (
        <div className="empty-state">
          <Search size={30} />
          <h2>Nessun elfo da queste parti</h2>
          <p>Prova con un altro nome.</p>
        </div>
      )}
      <aside className="gentle-note">
        Un piccolo patto tra elfi: il destinatario resta un segreto fino al giorno dei regali.
      </aside>
    </div>
  )
}
