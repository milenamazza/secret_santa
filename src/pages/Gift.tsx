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
          <p className="eyebrow">VEDIAMO CHI TI TOCCA</p>
          <h1>Il mio Secret Santa</h1>
          <p>Un nome solo. Abbiamo già abbastanza spese.</p>
        </div>
        <span className="privacy-tag">
          <ShieldCheck size={15} />
          Visibile solo a te
        </span>
      </div>
      {!s.recipient ? (
        <section className="gift-stage locked">
          <div className="gift-halo">
            <GiftArtwork />
          </div>
          <span className="small-badge">
            <LockKeyhole size={12} />
            {event.status === 'preparation' ? 'Estrazione in attesa' : 'Nessun abbinamento'}
          </span>
          <h2>
            {event.status === 'preparation'
              ? 'Prima i nomi, poi gli acquisti.'
              : 'Quest’anno salti il turno.'}
          </h2>
          <p>
            {!s.me
              ? 'Non sei tra i partecipanti di questo evento.'
              : !s.me.confirmed
                ? 'Conferma la tua partecipazione prima dell’estrazione per ricevere un destinatario.'
                : event.status === 'preparation'
                  ? 'I nomi non sono ancora stati estratti. Puoi usare l’attesa per compilare la wishlist. O per rimandare anche quello.'
                  : 'Non risultavi confermato al momento dell’estrazione. Contatta l’organizzatore se hai dubbi.'}
          </p>
          <button className="button primary" onClick={() => navigate('profile')}>
            Vai al mio profilo
            <ArrowRight size={16} />
          </button>
        </section>
      ) : !revealed ? (
        <section className="gift-stage">
          <span className="eyebrow">IL DESTINATARIO È QUI DENTRO</span>
          <button
            className={`gift-open-button ${opening ? 'opening' : ''}`}
            aria-label="Scarta il regalo e scopri il destinatario"
            onClick={reveal}
            disabled={opening}
          >
            <GiftArtwork open={opening} />
          </button>
          <h2>Vediamo chi ti tocca.</h2>
          <p>
            Il sorteggio ha deciso. Ora manca solo il dettaglio trascurabile di trovare il regalo.
          </p>
          <button className="button primary" onClick={reveal} disabled={opening}>
            {opening ? 'Un secondo. Non sbirciare.' : 'Apri il pacchetto'}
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
            <span className="eyebrow">QUEST’ANNO COMPRI UN REGALO A</span>
            <ElfAvatar variant={s.recipient.avatar} size={150} />
            <h2>{s.recipient.name}</h2>
            <p className="handwritten">
              {s.recipient.nickname || 'Speriamo abbia lasciato una wishlist'}
            </p>
            <span className="status-tag confirmed">
              <Heart size={14} />
              Ora niente spoiler.
            </span>
            <div className="recipient-budget">
              <span>Quanto puoi spendere</span>
              <strong>{money(event.budget)}</strong>
            </div>
            <small>Ricaricare non cambia il nome. Ci abbiamo pensato.</small>
          </div>
          <div className="panel recipient-wishes">
            <div className="section-heading">
              <h2>Indizi, più o meno sottili</h2>
              <Sparkles size={20} />
            </div>
            <p>Ecco cosa piacerebbe a {s.recipient.name}.</p>
            <WishList wishlist={s.recipientWishlist!} />
          </div>
        </section>
      )}
      <aside className="gentle-note">
        <Heart size={16} /> Lo scontrino regalo è un gesto di grande maturità.
      </aside>
    </div>
  )
}
