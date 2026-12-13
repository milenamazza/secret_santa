import { Gift as GiftIcon, ShieldCheck } from 'lucide-react'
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
  function reveal() {
    if (opening) return
    setOpening(true)
    timer.current = setTimeout(() => {
      setRevealed(true)
      setOpening(false)
    }, 650)
  }
  return (
    <div className="page-enter">
      <div className="page-heading">
        <h1>Il mio regalo</h1>
        <span className="privacy-tag">
          <ShieldCheck size={15} />
          Solo tu
        </span>
      </div>
      {!s.recipient ? (
        <section className="gift-stage simple-gift">
          <GiftArtwork />
          <h2>
            {s.event?.status === 'preparation'
              ? 'In attesa dell’estrazione'
              : 'Non hai un abbinamento'}
          </h2>
          <p>
            {!s.me
              ? 'Non partecipi a questo scambio.'
              : !s.me.confirmed
                ? 'Conferma la partecipazione dalla pagina Natale.'
                : s.event?.status === 'preparation'
                  ? 'Il destinatario comparirà qui dopo il sorteggio.'
                  : 'Non risultavi confermato al momento dell’estrazione.'}
          </p>
          {s.me && (
            <button
              className="button secondary"
              onClick={() => navigate(s.me!.confirmed ? 'profile' : 'village')}
            >
              {s.me.confirmed ? 'La mia wishlist' : 'Vai a Natale'}
            </button>
          )}
        </section>
      ) : !revealed ? (
        <section className="gift-stage simple-gift">
          <button
            className={'gift-open-button ' + (opening ? 'opening' : '')}
            aria-label="Apri il pacchetto"
            disabled={opening}
            onClick={reveal}
          >
            <GiftArtwork open={opening} />
          </button>
          <h2>Il tuo destinatario è pronto</h2>
          <button className="button primary" onClick={reveal} disabled={opening}>
            {opening ? 'Apertura…' : 'Scopri il nome'}
            <GiftIcon size={16} />
          </button>
        </section>
      ) : (
        <section className="reveal-grid">
          <div className="recipient-card simple-recipient">
            <span className="eyebrow">IL TUO REGALO VA A</span>
            <ElfAvatar variant={s.recipient.avatar} size={125} />
            <h2>{s.recipient.name}</h2>
            {s.recipient.nickname && <p className="muted">{s.recipient.nickname}</p>}
            <div className="recipient-budget">
              <span>Budget</span>
              <strong>{money(s.event!.budget)}</strong>
            </div>
          </div>
          <div className="panel recipient-wishes">
            <h2>La sua wishlist</h2>
            <WishList wishlist={s.recipientWishlist!} />
          </div>
        </section>
      )}
    </div>
  )
}
