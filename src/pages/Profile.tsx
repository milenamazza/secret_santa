import { Plus, Save, Trash2, UserRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useSanta } from '../context'
import { ElfAvatar } from '../components/Artwork'
import { safeUrl } from '../lib/utils'
import type { WishItem } from '../types'
export function Profile({ email, onPassword }: { email?: string; onPassword: () => void }) {
  const { snapshot: s, act, busy, notify, demo } = useSanta()
  const [name, setName] = useState(s.me?.name || '')
  const [nickname, setNickname] = useState(s.me?.nickname || '')
  const [avatar, setAvatar] = useState(s.me?.avatar || 0)
  const [likes, setLikes] = useState(s.wishlist.likes)
  const [avoid, setAvoid] = useState(s.wishlist.avoid)
  const [items, setItems] = useState<WishItem[]>(s.wishlist.items)
  async function saveProfile(e: FormEvent) {
    e.preventDefault()
    await act(
      'update_profile',
      { name: name.trim(), nickname: nickname.trim(), avatar },
      'Profilo salvato.',
    )
  }
  async function saveWishlist(e: FormEvent) {
    e.preventDefault()
    const nonempty = items.filter((item) => item.title.trim())
    if (items.some((item) => !item.title.trim() && item.url.trim()))
      return notify('Aggiungi il nome del desiderio.', true)
    if (nonempty.some((item) => item.url.trim() && !safeUrl(item.url.trim())))
      return notify('Inserisci un link che inizi con https:// o http://.', true)
    await act(
      'save_wishlist',
      {
        wishlist: {
          likes: likes.trim(),
          avoid: avoid.trim(),
          items: nonempty.map((item) => ({
            ...item,
            title: item.title.trim(),
            url: item.url.trim(),
          })),
        },
      },
      'Wishlist salvata.',
    )
  }
  function changeItem(id: string, field: 'title' | 'url', value: string) {
    setItems(items.map((item) => (item.id === id ? { ...item, [field]: value } : item)))
  }
  return (
    <div className="page-enter">
      <div className="page-heading">
        <h1>Profilo</h1>
      </div>
      <section className="account-row">
        <div>
          <UserRound size={18} />
          <span>{email || 'Account demo'}</span>
        </div>
        <button className="text-button" onClick={onPassword}>
          {demo ? 'Mostra accesso' : 'Cambia password'}
        </button>
      </section>
      {!s.me ? (
        <div className="empty-state">
          <h2>Non partecipi a questo scambio</h2>
          {s.isOrganizer && s.event?.status === 'preparation' && (
            <button
              className="button primary"
              disabled={busy}
              onClick={() =>
                act('add_member', { name: 'Elfo', self: true }, 'Sei tra i partecipanti.')
              }
            >
              Aggiungimi agli elfi
            </button>
          )}
        </div>
      ) : (
        <div className="profile-columns simple-profile">
          <form className="panel profile-form" onSubmit={saveProfile}>
            <div className="profile-avatar">
              <ElfAvatar variant={avatar} size={94} />
            </div>
            <h2>Il mio elfo</h2>
            <div className="avatar-options" aria-label="Scegli il tuo avatar">
              {Array.from({ length: 8 }, (_, i) => (
                <button
                  type="button"
                  className={'avatar-option ' + (avatar === i ? 'selected' : '')}
                  key={i}
                  aria-label={'Avatar elfo ' + (i + 1)}
                  aria-pressed={avatar === i}
                  onClick={() => setAvatar(i)}
                >
                  <ElfAvatar variant={i} size={40} />
                </button>
              ))}
            </div>
            <label>
              Nome
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                minLength={2}
                maxLength={60}
                required
              />
            </label>
            <label>
              Soprannome <span className="optional">facoltativo</span>
              <input
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                maxLength={80}
              />
            </label>
            <button className="button secondary full" disabled={busy}>
              <Save size={16} />
              Salva profilo
            </button>
          </form>
          <form className="panel wishlist-form" onSubmit={saveWishlist}>
            <h2>La mia wishlist</h2>
            <p className="wishlist-privacy">Visibile solo a te e a chi ti fa il regalo.</p>
            <label>
              Cosa mi piace
              <textarea
                value={likes}
                onChange={(e) => setLikes(e.target.value)}
                maxLength={1500}
                rows={2}
                placeholder="Interessi, passioni, preferenze…"
              />
            </label>
            <label>
              Da evitare
              <textarea
                value={avoid}
                onChange={(e) => setAvoid(e.target.value)}
                maxLength={1500}
                rows={2}
              />
            </label>
            <div className="section-heading ideas-heading">
              <h3>Idee regalo</h3>
              <span>{items.length}/10</span>
            </div>
            {items.map((item, i) => (
              <div className="wish-editor" key={item.id}>
                <div className="wish-editor-heading">
                  <span>DESIDERIO {i + 1}</span>
                  <button
                    type="button"
                    className="icon-button danger-text"
                    aria-label={'Rimuovi desiderio ' + (i + 1)}
                    onClick={() => setItems(items.filter((v) => v.id !== item.id))}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                <label>
                  <span className="sr-only">Nome desiderio {i + 1}</span>
                  <input
                    placeholder="Idea regalo"
                    value={item.title}
                    maxLength={150}
                    onChange={(e) => changeItem(item.id, 'title', e.target.value)}
                  />
                </label>
                <label>
                  <span className="sr-only">Link desiderio {i + 1}</span>
                  <input
                    placeholder="Link facoltativo"
                    type="url"
                    maxLength={1000}
                    value={item.url}
                    onChange={(e) => changeItem(item.id, 'url', e.target.value)}
                  />
                </label>
              </div>
            ))}
            {items.length < 10 && (
              <button
                type="button"
                className="add-wish"
                onClick={() =>
                  setItems([...items, { id: crypto.randomUUID(), title: '', url: '' }])
                }
              >
                <Plus size={17} />
                Aggiungi un desiderio
              </button>
            )}
            <div className="wishlist-save">
              <button className="button primary" disabled={busy}>
                <Save size={16} />
                Salva wishlist
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
