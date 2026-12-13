import { useCallback, useEffect, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  ChevronDown,
  FlaskConical,
  Gift,
  Heart,
  Home,
  LogOut,
  Menu,
  Settings2,
  ShieldCheck,
  Snowflake,
  Sparkles,
  TreePine,
  UserRound,
  Users,
  X,
} from 'lucide-react'
import { AppContext } from './context'
import { emptySnapshot, type Action, type Page, type Snapshot } from './types'
import { backendAction, backendConfigured, fetchSnapshot, supabase } from './lib/backend'
import { demoAction, demoSnapshot, demoView, resetDemo } from './lib/demo'
import { ElfAvatar, TreeScene } from './components/Artwork'
import { Music } from './components/Music'
import { Modal } from './components/Modal'
import { Captcha, captchaEnabled } from './components/Captcha'
import { Village } from './pages/Village'
import { Elves } from './pages/Elves'
import { Gift as GiftPage } from './pages/Gift'
import { Profile } from './pages/Profile'
import { Admin, EventForm } from './pages/Admin'

const navigation = [
  { id: 'village', label: 'Il villaggio', icon: Home },
  { id: 'elves', label: 'Gli elfi di famiglia', icon: Users },
  { id: 'gift', label: 'Il mio regalo', icon: Gift },
  { id: 'profile', label: 'Il mio profilo', icon: UserRound },
] as const
function initialPage(): Page {
  const value = location.hash.replace('#/', '')
  return ['village', 'elves', 'gift', 'profile', 'admin'].includes(value)
    ? (value as Page)
    : 'village'
}
function AuthPanel({ onError }: { onError: (message: string) => void }) {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [sending, setSending] = useState(false)
  const [captcha, setCaptcha] = useState('')
  const [captchaVersion, setCaptchaVersion] = useState(0)
  async function send(e: React.FormEvent) {
    e.preventDefault()
    setSending(true)
    try {
      const { error } = sent
        ? await supabase!.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' })
        : await supabase!.auth.signInWithOtp({
            email: email.trim(),
            options: {
              emailRedirectTo: location.origin + location.pathname,
              captchaToken: captcha || undefined,
            },
          })
      if (error) throw error
      if (!sent) setSent(true)
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Accesso non riuscito.')
      setCaptcha('')
      setCaptchaVersion((v) => v + 1)
    } finally {
      setSending(false)
    }
  }
  return (
    <section className="auth-card">
      <span className="stat-icon sage">
        <TreePine size={28} />
      </span>
      <p className="eyebrow">BENVENUTO A CASA DEGLI ELFI</p>
      <h1>Il Natale comincia da qui.</h1>
      <p>
        Hai ricevuto un invito? Apri il tuo link personale.
        <br />
        Se organizzi, entra con la tua email.
      </p>
      <form onSubmit={send}>
        <label>
          La tua email
          <input
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={sent}
          />
        </label>
        {sent && (
          <label>
            Codice ricevuto via email
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6,10}"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Il codice monouso"
            />
          </label>
        )}
        {!sent && <Captcha key={captchaVersion} onToken={setCaptcha} />}
        <button
          className="button primary full"
          disabled={sending || (!sent && captchaEnabled && !captcha)}
        >
          {sending ? 'Un momento…' : sent ? 'Entra nel villaggio' : 'Ricevi il codice'}
          <ArrowRight size={17} />
        </button>
        {sent && (
          <>
            <p className="field-help">
              Controlla la posta e lo spam. Se ricevi un link anziché il codice, puoi usarlo per
              accedere.
            </p>
            <button
              className="text-button"
              type="button"
              onClick={() => {
                setSent(false)
                setCode('')
              }}
            >
              Cambia email o richiedi un altro codice
            </button>
          </>
        )}
      </form>
      <small>Nessuna password da ricordare. Solo un po’ di magia.</small>
    </section>
  )
}

export function App() {
  const demo = !backendConfigured
  const [snapshot, setSnapshot] = useState<Snapshot>(() =>
    demo ? demoSnapshot() : emptySnapshot(),
  )
  const [page, setPage] = useState<Page>(initialPage)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(!demo)
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  const [loadError, setLoadError] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [demoOpen, setDemoOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [noticeOpen, setNoticeOpen] = useState(false)
  const [toast, setToast] = useState<{ message: string; error: boolean } | null>(null)
  const [inviteToken, setInviteToken] = useState<string | null>(() =>
    location.hash.startsWith('#invite=')
      ? new URLSearchParams(location.hash.slice(1)).get('invite')
      : null,
  )
  const [demoRole, setDemoRole] = useState(snapshot.isOrganizer)
  const [inviteCaptcha, setInviteCaptcha] = useState('')
  const [inviteCaptchaVersion, setInviteCaptchaVersion] = useState(0)
  const eventId = useRef<string | undefined>(snapshot.event?.id)
  const snapshotVersion = useRef(0)
  const notify = useCallback((message: string, error = false) => setToast({ message, error }), [])
  const navigate = useCallback((target: Page) => {
    location.hash = `/${target}`
    setPage(target)
    setMobileOpen(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])
  const refresh = useCallback(
    async (id?: string) => {
      if (id) eventId.current = id
      const version = ++snapshotVersion.current
      const next = demo ? demoSnapshot(eventId.current) : await fetchSnapshot(eventId.current)
      if (version === snapshotVersion.current) {
        eventId.current = next.event?.id
        setSnapshot(next)
        setLoadError('')
      }
    },
    [demo],
  )
  useEffect(() => {
    const changed = () => {
      setPage(initialPage())
      setMobileOpen(false)
    }
    window.addEventListener('hashchange', changed)
    return () => window.removeEventListener('hashchange', changed)
  }, [])
  useEffect(() => {
    if (!supabase) return
    let active = true
    void supabase.auth.getSession().then(({ data, error }) => {
      if (active) {
        setSession(data.session)
        setLoading(false)
        if (error) notify(error.message, true)
      }
    })
    const { data } = supabase.auth.onAuthStateChange((_event, current) => {
      setSession(current)
      setLoading(false)
    })
    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [notify])
  useEffect(() => {
    if (demo || !session) return
    let active = true
    setLoading(true)
    const version = ++snapshotVersion.current
    void fetchSnapshot(eventId.current)
      .then((next) => {
        if (active && version === snapshotVersion.current) {
          setSnapshot(next)
          eventId.current = next.event?.id
          setLoadError('')
        }
      })
      .catch((error) => {
        if (active && version === snapshotVersion.current) setLoadError(error.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [demo, session?.user.id, session?.access_token])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 6000)
    return () => clearTimeout(t)
  }, [toast])
  useEffect(() => {
    if (demo || !session || !snapshot.event) return
    const update = () => {
      if (!document.hidden && !busyRef.current)
        void refresh().catch(() => {
          /* keep last known data during a temporary outage */
        })
    }
    const timer = setInterval(update, 45000)
    window.addEventListener('focus', update)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', update)
      document.removeEventListener('visibilitychange', update)
    }
  }, [demo, session?.user.id, snapshot.event?.id, refresh])
  async function act(action: Action, payload: Record<string, unknown> = {}, success?: string) {
    if (busyRef.current) return null
    busyRef.current = true
    setBusy(true)
    try {
      let result: { inviteUrl?: string; eventId?: string } = {}
      if (demo) {
        const next = demoAction(action, payload)
        setSnapshot(next)
        eventId.current = next.event?.id
      } else {
        result = await backendAction(action, { ...payload, eventId: eventId.current })
        await refresh(result.eventId)
      }
      if (success) notify(success)
      return result
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Qualcosa non è andato. Riprova.', true)
      return null
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }
  async function acceptInvite() {
    if (busyRef.current || !inviteToken) return
    busyRef.current = true
    setBusy(true)
    try {
      if (demo)
        throw new Error(
          'Questo sito è ancora in modalità demo. Gli inviti reali saranno disponibili dopo aver collegato il database.',
        )
      if (!/^[0-9a-f]{64}$/.test(inviteToken))
        throw new Error(
          'Il link di invito non è valido. Chiedi all’organizzatore di inviartelo di nuovo.',
        )
      if (!session) {
        const { error } = await supabase!.auth.signInAnonymously({
          options: { captchaToken: inviteCaptcha || undefined },
        })
        if (error) throw error
      }
      const result = await backendAction('redeem_invite', { token: inviteToken })
      await refresh(result.eventId)
      setInviteToken(null)
      navigate('profile')
      notify('Benvenuto al villaggio! Il tuo invito è confermato.')
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Invito non valido.', true)
      setInviteCaptcha('')
      setInviteCaptchaVersion((v) => v + 1)
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }
  const canCreate = demo ? snapshot.isOrganizer : Boolean(session && !session.user.is_anonymous)
  const noAccount = !demo && !session
  const navLabel =
    page === 'admin' ? 'Organizzazione' : navigation.find((n) => n.id === page)?.label
  const currentKey = `${snapshot.event?.id}-${snapshot.me?.id}`
  const context = { snapshot, demo, busy, act, navigate, refresh, notify }
  return (
    <AppContext.Provider value={context}>
      <a
        className="skip-link"
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('main')?.focus()
        }}
      >
        Salta al contenuto
      </a>
      {mobileOpen && (
        <button
          className="sidebar-backdrop"
          aria-label="Chiudi navigazione"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside className={`sidebar ${mobileOpen ? 'is-open' : ''}`}>
        <a className="brand" href="#/village" onClick={() => navigate('village')}>
          <span className="brand-icon">
            <TreePine size={27} strokeWidth={1.7} />
            <span>✦</span>
          </span>
          <span>
            casa degli <em>elfi</em>
            <small>IL NATALE, TRA DI NOI.</small>
          </span>
        </a>
        <button
          className="mobile-close icon-button"
          aria-label="Chiudi menu"
          onClick={() => setMobileOpen(false)}
        >
          <X />
        </button>
        <div className="event-selector">
          <span>IL NOSTRO SECRET SANTA</span>
          <div>
            <span className="event-tree">
              <TreePine size={16} />
            </span>
            <select
              aria-label="Scegli evento"
              disabled={!snapshot.events.length || busy}
              value={snapshot.event?.id || ''}
              onChange={(e) => {
                void refresh(e.target.value).catch((err) => notify(err.message, true))
              }}
            >
              {!snapshot.events.length && <option value="">Il nostro Natale</option>}
              {snapshot.events.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.title} · {e.year}
                </option>
              ))}
            </select>
            <ChevronDown size={14} />
          </div>
        </div>
        <span className="nav-caption">IL TUO VILLAGGIO</span>
        <nav aria-label="Navigazione principale">
          {navigation.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${page === item.id ? 'active' : ''}`}
              aria-current={page === item.id ? 'page' : undefined}
              onClick={() => navigate(item.id)}
            >
              <item.icon size={19} strokeWidth={1.7} />
              <span>{item.label}</span>
              {item.id === 'gift' && snapshot.recipient && <span className="nav-dot" />}
            </button>
          ))}
        </nav>
        {(snapshot.isOrganizer || canCreate) && (
          <div className="admin-nav">
            <span className="nav-caption">PER CHI ORGANIZZA</span>
            <button
              className={`nav-item ${page === 'admin' ? 'active' : ''}`}
              onClick={() => navigate('admin')}
              aria-current={page === 'admin' ? 'page' : undefined}
            >
              <Settings2 size={19} strokeWidth={1.7} />
              Organizzazione
            </button>
          </div>
        )}
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <Snowflake size={20} />
            <p>
              Non è solo un regalo.
              <br />
              <em>È il nostro modo di esserci.</em>
            </p>
            <span>✧</span>
          </div>
          <Music />
          <div className="sidebar-signature">
            Un Natale un po’ più nostro <Heart size={11} />
          </div>
        </div>
      </aside>
      <div className="app-content">
        <header className="topbar">
          <div className="topbar-location">
            <button
              className="icon-button mobile-menu"
              aria-label="Apri menu"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={23} />
            </button>
            <span>Il nostro Natale</span>
            <span className="breadcrumb-slash">/</span>
            <strong>{navLabel}</strong>
          </div>
          <div className="topbar-actions">
            {demo && (
              <button
                className="demo-chip"
                onClick={() => {
                  setDemoRole(snapshot.isOrganizer)
                  setDemoOpen(true)
                }}
              >
                <FlaskConical size={13} />
                Demo interattiva
              </button>
            )}
            <button
              className="notification-button icon-button"
              aria-label="Informazioni evento"
              onClick={() => setNoticeOpen(true)}
            >
              <Bell size={19} />
              {snapshot.recipient && <i />}
            </button>
            <span className="topbar-divider" />
            <button
              className="user-menu"
              onClick={() => navigate('profile')}
              aria-label="Apri il mio profilo"
            >
              <ElfAvatar variant={snapshot.me?.avatar ?? 0} size={34} />
              <span>
                {snapshot.me?.name || 'Benvenuto'}
                <small>{snapshot.isOrganizer ? 'Organizzatore' : 'Un elfo di famiglia'}</small>
              </span>
              <ChevronDown size={13} />
            </button>
            {session && (
              <button
                className="icon-button"
                aria-label="Esci dall’account"
                onClick={async () => {
                  if (
                    session.user.is_anonymous &&
                    !window.confirm(
                      'Per rientrare dopo l’uscita dovrai chiedere un nuovo invito all’organizzatore. Vuoi uscire?',
                    )
                  )
                    return
                  const { error } = await supabase!.auth.signOut()
                  if (error) {
                    notify(
                      'Non siamo riusciti a completare l’uscita. Controlla la connessione e riprova.',
                      true,
                    )
                    return
                  }
                  snapshotVersion.current++
                  setSession(null)
                  setSnapshot(emptySnapshot())
                  eventId.current = undefined
                }}
              >
                <LogOut size={16} />
              </button>
            )}
          </div>
        </header>
        <main id="main" className={`main-content ${noAccount ? 'auth-main' : ''}`} tabIndex={-1}>
          {inviteToken ? (
            <section className="auth-card invite-card">
              <span className="stat-icon peach">
                <Gift size={29} />
              </span>
              <p className="eyebrow">UN POSTO AL VILLAGGIO TI ASPETTA</p>
              <h1>Sei tra gli elfi invitati!</h1>
              <p>
                Accetta il tuo invito personale e prepara il tuo angolo di Natale. Il link funziona
                una sola volta: dopo l’accesso, torna da questo browser.
              </p>
              {!session && <Captcha key={inviteCaptchaVersion} onToken={setInviteCaptcha} />}
              <button
                className="button primary full"
                disabled={busy || (!session && captchaEnabled && !inviteCaptcha)}
                onClick={acceptInvite}
              >
                {busy ? 'Prepariamo il tuo posto…' : 'Accetta invito'}
                <ArrowRight size={18} />
              </button>
              <button
                className="text-button"
                onClick={() => {
                  setInviteToken(null)
                  history.replaceState(null, '', location.pathname + '#/village')
                }}
              >
                Torna all’ingresso
              </button>
            </section>
          ) : noAccount ? (
            <>
              <div className="auth-illustration">
                <TreeScene />
              </div>
              <AuthPanel onError={(message) => notify(message, true)} />
            </>
          ) : loading ? (
            <div className="empty-state" role="status">
              <TreePine className="loading-tree" size={45} />
              <h2>Gli elfi stanno aprendo il villaggio…</h2>
            </div>
          ) : loadError ? (
            <div className="empty-state">
              <ShieldCheck size={38} />
              <h1>Non riusciamo ad aprire il villaggio</h1>
              <p>{loadError}</p>
              <button
                className="button primary"
                onClick={() => refresh().catch((e) => setLoadError(e.message))}
              >
                Riprova
              </button>
            </div>
          ) : !snapshot.event ? (
            <Admin canCreate={canCreate} onCreate={() => setCreateOpen(true)} />
          ) : page === 'village' ? (
            <Village />
          ) : page === 'elves' ? (
            <Elves />
          ) : page === 'gift' ? (
            <GiftPage key={currentKey} />
          ) : page === 'profile' ? (
            <Profile key={currentKey} />
          ) : (
            <Admin
              key={snapshot.event.id}
              canCreate={canCreate}
              onCreate={() => setCreateOpen(true)}
            />
          )}
        </main>
        <footer className="app-footer">
          <span>
            <TreePine size={13} />
            Casa degli Elfi
          </span>
          <span>
            Le cose belle si fanno insieme.
            <Heart size={12} />
          </span>
        </footer>
      </div>
      {demoOpen && (
        <Modal title="Un giro nel villaggio di prova" onClose={() => setDemoOpen(false)}>
          <p>
            Questa demo usa solo dati fittizi, salvati in questo browser. Puoi provare l’estrazione
            e cambiare elfo: non invia inviti e non condivide dati con altre persone.
          </p>
          <label>
            Guarda il villaggio come
            <select
              aria-label="Scegli elfo demo"
              value={snapshot.me?.id || ''}
              onChange={(e) => {
                demoView(e.target.value, demoRole)
                void refresh()
              }}
            >
              {!snapshot.me && <option value="">Nessun partecipante</option>}
              {snapshot.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={demoRole}
              onChange={(e) => {
                setDemoRole(e.target.checked)
                demoView(snapshot.me?.id || '', e.target.checked)
                void refresh()
              }}
            />
            Mostra gli strumenti dell’organizzatore
          </label>
          <p className="field-help">
            Nella versione collegata al database, identità e permessi saranno verificati dal server.
          </p>
          <div className="modal-actions">
            <button
              className="button secondary"
              onClick={() => {
                resetDemo()
                setDemoRole(true)
                void refresh()
                navigate('village')
                setDemoOpen(false)
                notify('Demo ripristinata. Tutto pronto per ricominciare.')
              }}
            >
              Ripristina demo
            </button>
            <button className="button primary" onClick={() => setDemoOpen(false)}>
              Esplora il villaggio
            </button>
          </div>
        </Modal>
      )}
      {createOpen && (
        <Modal title="Un nuovo Natale insieme" onClose={() => setCreateOpen(false)}>
          <EventForm
            onDone={() => {
              setCreateOpen(false)
              navigate('admin')
            }}
          />
        </Modal>
      )}
      {noticeOpen && (
        <Modal title="Notizie dal villaggio" onClose={() => setNoticeOpen(false)}>
          <div className="notice-item">
            <CheckCircle2 size={22} />
            <div>
              <strong>
                {snapshot.event?.status === 'preparation'
                  ? 'Stiamo preparando il Natale'
                  : snapshot.event
                    ? 'I nomi sono stati estratti'
                    : 'Il villaggio ti aspetta'}
              </strong>
              <p>
                {snapshot.recipient
                  ? 'Il tuo segreto è pronto. Puoi aprirlo dalla pagina Il mio regalo.'
                  : snapshot.me && !snapshot.me.confirmed
                    ? 'Conferma la partecipazione dal profilo per entrare nell’estrazione.'
                    : 'Completa la wishlist e torna a trovarci: i piccoli indizi fanno grandi regali.'}
              </p>
            </div>
          </div>
          {demo && (
            <p className="field-help">
              Stai esplorando una demo. Gli inviti reali richiedono la configurazione del backend.
            </p>
          )}
        </Modal>
      )}
      {toast && (
        <div
          className={`toast ${toast.error ? 'error' : ''}`}
          role={toast.error ? 'alert' : 'status'}
        >
          {toast.error ? <ShieldCheck size={19} /> : <CheckCircle2 size={19} />}
          <span>{toast.message}</span>
          <button
            className="icon-button"
            aria-label="Chiudi messaggio"
            onClick={() => setToast(null)}
          >
            <X size={15} />
          </button>
        </div>
      )}
    </AppContext.Provider>
  )
}
