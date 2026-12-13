import { Check, CheckCircle2, Heart, Plus, Save, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useSanta } from '../context'
import { ElfAvatar } from '../components/Artwork'
import { safeUrl } from '../lib/utils'
import type { WishItem } from '../types'
export function Profile() {
  const { snapshot: s, act, busy, notify } = useSanta()
  const [name, setName] = useState(s.me?.name || '')
  const [nickname, setNickname] = useState(s.me?.nickname || '')
  const [avatar, setAvatar] = useState(s.me?.avatar || 0)
  const [likes, setLikes] = useState(s.wishlist.likes)
  const [avoid, setAvoid] = useState(s.wishlist.avoid)
  const [items, setItems] = useState<WishItem[]>(s.wishlist.items)
  if (!s.me)
    return (
      <div className="empty-state">
        <Heart size={38} />
        <h1>Ti manca un posto in lista.</h1>
        <p>
          Per avere un profilo devi essere tra i partecipanti dell’evento. Se organizzi, aggiungiti
          dal pannello Organizzazione con la tua identità.
        </p>
      </div>
    )
  async function saveProfile(e: FormEvent) {
    e.preventDefault()
    await act(
      'update_profile',
      { name: name.trim(), nickname: nickname.trim(), avatar },
      'Profilo salvato. Ora sembri una persona organizzata.',
    )
  }
  async function saveWishlist(e: FormEvent) {
    e.preventDefault()
    const nonempty = items.filter((item) => item.title.trim())
    if (items.some((item) => !item.title.trim() && item.url.trim()))
      return notify('Aggiungi un nome all’idea regalo oppure rimuovi il link.', true)
    if (nonempty.some((item) => item.url.trim() && !safeUrl(item.url.trim())))
      return notify('Usa un link completo che inizi con https:// o http://.', true)
    await act(
      'save_wishlist',
      {
        wishlist: {
          likes: likes.trim(),
          avoid: avoid.trim(),
          items: nonempty.map((i) => ({ ...i, title: i.title.trim(), url: i.url.trim() })),
        },
      },
      'Wishlist salvata. L’alibi «non sapevo cosa prendere» non regge più.',
    )
  }
  function changeItem(id: string, field: 'title' | 'url', value: string) {
    setItems(items.map((i) => (i.id === id ? { ...i, [field]: value } : i)))
  }
  return (
    <div className="page-enter">
      <div className="page-heading">
        <div>
          <p className="eyebrow">L’UFFICIO ACQUISTI VUOLE SAPERE</p>
          <h1>Il mio profilo</h1>
          <p>Qualche indizio, prima che qualcuno improvvisi.</p>
        </div>
      </div>
      <div className="profile-columns">
        <div>
          <section className="panel participation-panel">
            <CheckCircle2 size={26} />
            <h2>{s.me.confirmed ? 'Confermato. Ci contiamo.' : 'Ti mettiamo in lista?'}</h2>
            <p>
              {s.me.confirmed
                ? 'Hai detto sì. La wishlist non si compila da sola.'
                : 'Conferma per essere incluso nell’estrazione.'}
            </p>
            {s.event?.status === 'preparation' ? (
              <button
                className={`button ${s.me.confirmed ? 'secondary' : 'primary'}`}
                disabled={busy}
                onClick={() =>
                  act(
                    'confirm',
                    { confirmed: !s.me!.confirmed },
                    s.me!.confirmed
                      ? 'Partecipazione ritirata.'
                      : 'Confermato. Sei ufficialmente nel giro.',
                  )
                }
              >
                {s.me.confirmed ? 'Ritira partecipazione' : 'Sì, ci sono!'}
                {!s.me.confirmed && <Check size={17} />}
              </button>
            ) : (
              <span className="small-badge">L’estrazione è già conclusa</span>
            )}
          </section>
          <form className="panel profile-form" onSubmit={saveProfile}>
            <div className="profile-avatar">
              <ElfAvatar variant={avatar} size={108} />
            </div>
            <h2>Scegli una faccia credibile.</h2>
            <div className="avatar-options" aria-label="Scegli il tuo avatar">
              {Array.from({ length: 8 }, (_, i) => (
                <button
                  type="button"
                  className={`avatar-option ${avatar === i ? 'selected' : ''}`}
                  key={i}
                  aria-label={`Avatar elfo ${i + 1}`}
                  aria-pressed={avatar === i}
                  onClick={() => setAvatar(i)}
                >
                  <ElfAvatar variant={i} size={42} />
                </button>
              ))}
            </div>
            <label>
              Il tuo nome
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                minLength={2}
                maxLength={60}
                required
              />
            </label>
            <label>
              Soprannome<span className="optional">facoltativo</span>
              <input
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                maxLength={80}
                placeholder="Es. Compro tutto il 24"
              />
            </label>
            <button className="button secondary full" disabled={busy}>
              <Save size={16} />
              Salva profilo
            </button>
          </form>
        </div>
        <form className="panel wishlist-form" onSubmit={saveWishlist}>
          <div className="section-heading">
            <h2>La mia wishlist</h2>
            <Heart size={20} />
          </div>
          <p>Scrivi cosa ti piace. «Fate voi» è una scelta rischiosa.</p>
          <label>
            Cosa mi piace
            <textarea
              value={likes}
              onChange={(e) => setLikes(e.target.value)}
              maxLength={1500}
              rows={3}
              placeholder="Interessi, passioni, colori preferiti…"
            />
          </label>
          <label>
            Meglio evitare
            <textarea
              value={avoid}
              onChange={(e) => setAvoid(e.target.value)}
              maxLength={1500}
              rows={2}
              placeholder="Taglie, allergie o cose che hai già…"
            />
          </label>
          <div className="section-heading ideas-heading">
            <h3>Per chi vuole andare sul sicuro</h3>
            <span>{items.length}/10</span>
          </div>
          {items.map((item, i) => (
            <div className="wish-editor" key={item.id}>
              <div className="wish-editor-heading">
                <span>DESIDERIO {i + 1}</span>
                <button
                  type="button"
                  className="icon-button danger-text"
                  aria-label={`Rimuovi desiderio ${i + 1}`}
                  onClick={() => setItems(items.filter((v) => v.id !== item.id))}
                >
                  <Trash2 size={15} />
                </button>
              </div>
              <label>
                <span className="sr-only">Nome desiderio {i + 1}</span>
                <input
                  placeholder="Mi piacerebbe…"
                  value={item.title}
                  maxLength={150}
                  onChange={(e) => changeItem(item.id, 'title', e.target.value)}
                />
              </label>
              <label>
                <span className="sr-only">Link desiderio {i + 1}</span>
                <input
                  placeholder="Link facoltativo (https://…)"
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
              onClick={() => setItems([...items, { id: crypto.randomUUID(), title: '', url: '' }])}
            >
              <Plus size={17} />
              Aggiungi un desiderio
            </button>
          )}
          <div className="wishlist-save">
            <p>La leggono solo tu e chi ti fa il regalo.</p>
            <button className="button primary" disabled={busy}>
              <Save size={16} />
              Salva wishlist
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
