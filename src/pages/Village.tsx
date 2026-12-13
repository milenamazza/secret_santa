import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronRight,
  Gift,
  Heart,
  MapPin,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSanta } from '../context'
import { ElfAvatar, TreeScene } from '../components/Artwork'
import { countdown, eventDate, money } from '../lib/utils'

export function Village() {
  const { snapshot: s, navigate, demo } = useSanta()
  const event = s.event!
  const [time, setTime] = useState(() => countdown(event.date))
  useEffect(() => {
    setTime(countdown(event.date))
    const timer = setInterval(() => setTime(countdown(event.date)), 30000)
    return () => clearInterval(timer)
  }, [event.date])
  const confirmed = s.members.filter((m) => m.confirmed).length
  const drawn = event.status !== 'preparation'
  return (
    <div className="page-enter">
      <div className="page-heading">
        <div>
          <p className="eyebrow">IL NOSTRO PICCOLO POSTO FELICE</p>
          <h1>
            Ciao{s.me ? `, ${s.me.name}` : ''}
            <span className="wave"> ✨</span>
          </h1>
          <p>Al villaggio c’è già aria di Natale.</p>
        </div>
        <span className="season-badge">
          <span /> Natale {event.year}
        </span>
      </div>
      <section className="hero-card">
        <div className="hero-copy">
          <span className="handwritten">Un piccolo segreto. Una grande famiglia.</span>
          <h2>
            I regali più belli
            <br />
            iniziano <em>da noi.</em>
          </h2>
          <p>
            Il nostro Secret Santa è tornato.
            <br />
            Stesse facce, nuovi segreti e un po’ di magia.
          </p>
          <button className="button primary" onClick={() => navigate(drawn ? 'gift' : 'profile')}>
            {drawn ? 'Scopri il tuo regalo' : 'Prepara la tua wishlist'}
            <ArrowRight size={17} />
          </button>
          <div className="hero-footnote">
            <Heart size={13} /> Fatto con affetto, tra cugini.
          </div>
        </div>
        <div className="hero-art">
          <TreeScene />
          <span className="art-caption">È qui che succede la magia</span>
        </div>
        <div className="hero-stitch" />
      </section>
      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-icon sage">
            <Users size={21} />
          </span>
          <div>
            <span>Gli elfi a bordo</span>
            <strong>
              {confirmed}
              <small> / {s.members.length} confermati</small>
            </strong>
          </div>
          <div className="tiny-avatars">
            {s.members.slice(0, 3).map((m) => (
              <ElfAvatar key={m.id} variant={m.avatar} size={29} />
            ))}
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon peach">
            <Wallet size={21} />
          </span>
          <div>
            <span>Il nostro budget</span>
            <strong>
              {money(event.budget)}
              <small> a regalo</small>
            </strong>
          </div>
          <span className="stat-decoration">♡</span>
        </div>
        <div className="stat-card">
          <span className="stat-icon cream">
            <CalendarDays size={21} />
          </span>
          <div>
            <span>Ci vediamo il</span>
            <strong className="date-stat">{eventDate(event.date, true)}</strong>
            <small>{event.location || 'Luogo da decidere'}</small>
          </div>
        </div>
      </div>
      <div className="home-columns">
        <section className="panel countdown-panel">
          <div className="section-heading">
            <h2>Il conto alla meraviglia</h2>
            <Sparkles size={18} />
          </div>
          <p>Al nostro scambio di regali mancano…</p>
          <div className="countdown">
            <div>
              <strong>{String(time.days).padStart(2, '0')}</strong>
              <span>giorni</span>
            </div>
            <b>:</b>
            <div>
              <strong>{String(time.hours).padStart(2, '0')}</strong>
              <span>ore</span>
            </div>
            <b>:</b>
            <div>
              <strong>{String(time.minutes).padStart(2, '0')}</strong>
              <span>minuti</span>
            </div>
          </div>
          <div className="countdown-bottom">
            <MapPin size={14} />
            {event.location || 'Il ritrovo lo decidiamo insieme'}
          </div>
        </section>
        <section className="panel steps-panel">
          <div className="section-heading">
            <h2>La magia, un passo alla volta</h2>
            <span className="small-badge">{drawn ? 'Ci siamo!' : 'Si comincia'}</span>
          </div>
          <div className="step">
            <span className={`step-number ${s.me?.confirmed ? 'done' : ''}`}>
              {s.me?.confirmed ? <Check size={14} /> : '1'}
            </span>
            <div>
              <strong>Un posto tra gli elfi</strong>
              <span>
                {s.me?.confirmed
                  ? 'Ci sei anche tu. Il Natale può iniziare.'
                  : 'Conferma la partecipazione e prepara il profilo.'}
              </span>
            </div>
            <button
              className="icon-button"
              aria-label="Vai al profilo"
              onClick={() => navigate('profile')}
            >
              <ChevronRight size={18} />
            </button>
          </div>
          <div className="step">
            <span className={`step-number ${s.wishlist.items.length ? 'done' : ''}`}>
              {s.wishlist.items.length ? <Check size={14} /> : '2'}
            </span>
            <div>
              <strong>Lascia qualche indizio</strong>
              <span>Una wishlist aiuta anche gli elfi più indecisi.</span>
            </div>
            <button
              className="icon-button"
              aria-label="Modifica wishlist"
              onClick={() => navigate('profile')}
            >
              <ChevronRight size={18} />
            </button>
          </div>
          <div className="step">
            <span className={`step-number ${drawn ? 'done' : ''}`}>
              {drawn ? <Check size={14} /> : '3'}
            </span>
            <div>
              <strong>
                {drawn ? 'Il segreto ti aspetta' : 'Aspetta la piccola grande estrazione'}
              </strong>
              <span>
                {drawn
                  ? 'Il tuo destinatario è pronto da scoprire.'
                  : 'Ognuno un nome. Nessuno spoiler, promesso.'}
              </span>
            </div>
            <button
              className="icon-button"
              aria-label="Vai al regalo"
              onClick={() => navigate('gift')}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </section>
      </div>
      <section className="family-strip">
        <div>
          <span className="eyebrow">LE NOSTRE TRADIZIONI, IN VERSIONE ELFO</span>
          <h2>Il bello è esserci tutti.</h2>
          <p>{event.note || 'Un pensiero scelto con cura, da scartare insieme.'}</p>
        </div>
        <button className="button secondary" onClick={() => navigate('elves')}>
          Conosci la squadra
          <ArrowRight size={16} />
        </button>
        <Gift className="strip-gift" size={80} strokeWidth={0.9} />
      </section>
      {demo && (
        <p className="demo-footnote">
          Questa è una famiglia dimostrativa: nomi, adesioni e regali sono di esempio.
        </p>
      )}
    </div>
  )
}
