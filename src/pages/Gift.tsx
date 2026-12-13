import { ArrowRight, Heart, LockKeyhole, ShieldCheck, Sparkles } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useSanta } from '../context'
import { ElfAvatar, GiftArtwork } from '../components/Artwork'
import { WishList } from '../components/WishList'
import { money } from '../lib/utils'
export function Gift() {
  const { snapshot: s, navigate } = useSanta()
  const [opening, setOpening] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  const event = s.event!
  function reveal() {
    setOpening(true)
    timer.current = setTimeout(() => {
      setRevealed(true)
      setOpening(false)
    }, 800)
  }
  return (
    <div className="page-enter">
      <div className="page-heading">
        <div>
          <p className="eyebrow">UN NOME SOLO TUO</p>
          <h1>Il mio Secret Santa</h1>
          <p>Il segreto più bello è quello che diventa un sorriso.</p>
        </div>
        <span className="privacy-tag">
          <ShieldCheck size={15} />
          Solo per i tuoi occhi
        </span>
      </div>
      {!s.recipient ? (
        <section className="gift-stage locked">
          <div className="gift-halo">
            <GiftArtwork />
          </div>
          <span className="small-badge">
            <LockKeyhole size={12} />
            {event.status === 'preparation' ? 'Un pizzico di pazienza' : 'Nessun abbinamento'}
          </span>
          <h2>
            {event.status === 'preparation'
              ? 'La magia si sta preparando.'
              : 'Questa volta fai il tifo per gli elfi.'}
          </h2>
          <p>
            {!s.me
              ? 'Non sei tra i partecipanti di questo evento.'
              : !s.me.confirmed
                ? 'Conferma la tua partecipazione prima dell’estrazione per ricevere un destinatario.'
                : event.status === 'preparation'
                  ? 'Appena l’organizzatore avrà estratto i nomi, qui troverai la persona a cui fare il regalo. Nel frattempo, lascia qualche indizio nella wishlist.'
                  : 'Non risultavi confermato al momento dell’estrazione. Contatta l’organizzatore se hai dubbi.'}
          </p>
          <button className="button primary" onClick={() => navigate('profile')}>
            Vai al mio profilo
            <ArrowRight size={16} />
          </button>
        </section>
      ) : !revealed ? (
        <section className="gift-stage">
          <span className="eyebrow">C’È UN REGALO CHE ASPETTA TE</span>
          <button
            className={`gift-open-button ${opening ? 'opening' : ''}`}
            aria-label="Scarta il regalo e scopri il destinatario"
            onClick={reveal}
            disabled={opening}
          >
            <GiftArtwork open={opening} />
          </button>
          <h2>Pronto a custodire un segreto?</h2>
          <p>
            L’estrazione è fatta. Dentro questo pacchetto c’è la persona a cui regalerai un pezzetto
            di Natale.
          </p>
          <button className="button primary" onClick={reveal} disabled={opening}>
            {opening ? 'Un attimo di magia…' : 'Scarta il tuo segreto'}
            <Sparkles size={17} />
          </button>
          <small>Nessun altro partecipante può vedere questo nome.</small>
        </section>
      ) : (
        <section className="reveal-grid">
          <div className="recipient-card">
            <div className="confetti" aria-hidden="true">
              {Array.from({ length: 18 }, (_, i) => (
                <i key={i} style={{ '--i': i } as React.CSSProperties} />
              ))}
            </div>
            <span className="eyebrow">QUEST’ANNO SARAI IL SECRET SANTA DI</span>
            <ElfAvatar variant={s.recipient.avatar} size={150} />
            <h2>{s.recipient.name}</h2>
            <p className="handwritten">{s.recipient.nickname || 'Un elfo davvero fortunato'}</p>
            <span className="status-tag confirmed">
              <Heart size={14} />
              Un regalo, un sorriso.
            </span>
            <div className="recipient-budget">
              <span>Il budget per il tuo pensiero</span>
              <strong>{money(event.budget)}</strong>
            </div>
            <small>Il destinatario resta lo stesso a ogni accesso.</small>
          </div>
          <div className="panel recipient-wishes">
            <div className="section-heading">
              <h2>Qualche piccolo indizio</h2>
              <Sparkles size={20} />
            </div>
            <p>Ecco cosa piacerebbe a {s.recipient.name}.</p>
            <WishList wishlist={s.recipientWishlist!} />
          </div>
        </section>
      )}
      <aside className="gentle-note">
        <Heart size={16} /> Non serve il regalo perfetto. Basta quello pensato proprio per quella
        persona.
      </aside>
    </div>
  )
}
