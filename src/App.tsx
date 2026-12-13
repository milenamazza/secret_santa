import { useCallback, useEffect, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import {
  CheckCircle2,
  ChevronDown,
  FlaskConical,
  Gift,
  Home,
  KeyRound,
  LogOut,
  Plus,
  Settings2,
  ShieldCheck,
  TreePine,
  UserRound,
  X,
} from 'lucide-react'
import { AppContext } from './context'
import { emptySnapshot, type Action, type Page, type Snapshot } from './types'
import { backendAction, backendConfigured, fetchSnapshot, supabase } from './lib/backend'
import { demoAction, demoSnapshot, demoView, resetDemo } from './lib/demo'
import { pendingInvite, rememberInvite } from './lib/invite'
import { ElfAvatar } from './components/Artwork'
import { Music } from './components/Music'
import { Modal } from './components/Modal'
import { AuthPanel, PasswordForm } from './components/Auth'
import { JoinEventForm } from './components/JoinEvent'
import { Village } from './pages/Village'
import { Gift as GiftPage } from './pages/Gift'
import { Profile } from './pages/Profile'
import { Admin, EventForm } from './pages/Admin'

const navigation = [
  { id: 'village', label: 'Natale', icon: Home },
  { id: 'gift', label: 'Il mio regalo', icon: Gift },
  { id: 'profile', label: 'Profilo', icon: UserRound },
] as const
function initialPage(): Page {
  const value = location.hash.replace('#/', '')
  return ['gift', 'profile', 'admin'].includes(value) ? (value as Page) : 'village'
}
function recoveryPending() {
  try {
    return (
      new URLSearchParams(location.hash.slice(1)).get('type') === 'recovery' ||
      sessionStorage.getItem('elfi-recovery') === '1'
    )
  } catch {
    return false
  }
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
  const [demoOpen, setDemoOpen] = useState(false)
  const [demoRole, setDemoRole] = useState(snapshot.isOrganizer)
  const [previewLogin, setPreviewLogin] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [joinOpen, setJoinOpen] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [recovery, setRecovery] = useState(recoveryPending)
  const [toast, setToast] = useState<{ message: string; error: boolean } | null>(null)
  const [inviteToken, setInviteToken] = useState<string | null>(pendingInvite)
  const eventId = useRef<string | undefined>(snapshot.event?.id)
  const snapshotVersion = useRef(0)
  const validSession = session && !session.user.is_anonymous
  const notify = useCallback((message: string, error = false) => setToast({ message, error }), [])
  const navigate = useCallback((target: Page) => {
    location.hash = '/' + target
    setPage(target)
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
      if (location.hash.startsWith('#invite=')) setInviteToken(pendingInvite())
      else setPage(initialPage())
    }
    window.addEventListener('hashchange', changed)
    if (location.hash === '#/elves') history.replaceState(null, '', location.pathname + '#/village')
    return () => window.removeEventListener('hashchange', changed)
  }, [])
  useEffect(() => {
    if (!supabase) return
    let active = true
    void supabase.auth.getSession().then(({ data, error }) => {
      if (active) {
        setSession(data.session)
        setLoading(false)
        if (error) notify('Accesso non disponibile. Riprova.', true)
      }
    })
    const { data } = supabase.auth.onAuthStateChange((event, current) => {
      setSession(current)
      setLoading(false)
      if (event === 'PASSWORD_RECOVERY') {
        setRecovery(true)
        try {
          sessionStorage.setItem('elfi-recovery', '1')
        } catch {
          /* optional marker */
        }
      }
      if (event === 'SIGNED_OUT') {
        snapshotVersion.current++
        setSnapshot(emptySnapshot())
        eventId.current = undefined
      }
    })
    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [notify])
  useEffect(() => {
    if (demo || !validSession) return
    let active = true
    const version = ++snapshotVersion.current
    setLoading(true)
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
    const timer = setTimeout(() => setToast(null), 5000)
    return () => clearTimeout(timer)
  }, [toast])
  useEffect(() => {
    if (demo || !validSession || !snapshot.event) return
    const update = () => {
      if (!document.hidden && !busyRef.current) void refresh().catch(() => {})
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
        if (action === 'delete_event') {
          snapshotVersion.current++
          eventId.current = undefined
          setSnapshot(emptySnapshot())
          navigate('village')
        }
        await refresh(result.eventId)
      }
      if (demo && action === 'delete_event') navigate('village')
      if (success) notify(success)
      return result
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Operazione non riuscita.', true)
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
      if (demo) throw new Error('Gli inviti reali richiedono il database.')
      if (!validSession) throw new Error('Accedi prima di accettare l’invito.')
      if (!/^[0-9a-f]{64}$/.test(inviteToken))
        throw new Error('Link non valido. Richiedi un nuovo invito.')
      const result = await backendAction('redeem_invite', { token: inviteToken })
      await refresh(result.eventId)
      rememberInvite(null)
      setInviteToken(null)
      navigate('village')
      notify('Partecipazione aggiunta.')
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Invito non valido.', true)
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }
  function finishRecovery() {
    setRecovery(false)
    setPasswordOpen(false)
    try {
      sessionStorage.removeItem('elfi-recovery')
    } catch {
      /* optional marker */
    }
    if (!inviteToken) navigate('profile')
  }
  async function signOut() {
    if (demo) {
      setPreviewLogin(true)
      return
    }
    const { error } = await supabase!.auth.signOut()
    if (error) {
      notify('Uscita non riuscita. Riprova.', true)
      return
    }
    setSession(null)
    snapshotVersion.current++
    setSnapshot(emptySnapshot())
    eventId.current = undefined
    setRecovery(false)
    try {
      sessionStorage.removeItem('elfi-recovery')
    } catch {
      /* optional marker */
    }
  }
  const canCreate = demo ? snapshot.isOrganizer : Boolean(validSession)
  const showAuth = previewLogin || (!demo && !validSession && !loading)
  const navItems = snapshot.isOrganizer
    ? [...navigation, { id: 'admin' as const, label: 'Organizza', icon: Settings2 }]
    : [...navigation]
  const currentKey = (snapshot.event?.id || '') + '-' + (snapshot.me?.id || '')
  const context = { snapshot, demo, busy, act, navigate, refresh, notify }
  const brand = (
    <span className="simple-brand">
      <TreePine size={26} />
      <span>
        casa degli <em>elfi</em>
      </span>
    </span>
  )
  const tabs = (mobile = false) => (
    <nav
      className={mobile ? 'bottom-navigation' : 'desktop-navigation'}
      aria-label="Menu principale"
    >
      {navItems.map((item) => (
        <button
          key={item.id}
          className={'nav-item ' + (page === item.id ? 'active' : '')}
          aria-current={page === item.id ? 'page' : undefined}
          onClick={() => navigate(item.id)}
        >
          <item.icon size={20} strokeWidth={1.7} />
          <span>{item.label}</span>
          {item.id === 'gift' && snapshot.recipient && <span className="nav-dot" />}
        </button>
      ))}
    </nav>
  )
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
      {showAuth ? (
        <main id="main" className="auth-landing" tabIndex={-1}>
          {brand}
          <AuthPanel
            demo={demo}
            invited={Boolean(inviteToken)}
            onExplore={() => {
              setPreviewLogin(false)
              if (demo) {
                rememberInvite(null)
                setInviteToken(null)
                navigate('village')
              }
            }}
            notify={notify}
          />
        </main>
      ) : recovery && validSession ? (
        <main id="main" className="auth-landing" tabIndex={-1}>
          {brand}
          <section className="auth-card">
            <h1>Nuova password</h1>
            <PasswordForm notify={notify} onDone={finishRecovery} />
          </section>
        </main>
      ) : inviteToken ? (
        <main id="main" className="auth-landing" tabIndex={-1}>
          {brand}
          <section className="auth-card invite-card">
            <Gift size={36} />
            <h1>Invito al Secret Santa</h1>
            <p>
              {demo
                ? 'Gli inviti saranno disponibili dopo aver collegato il database.'
                : 'Accesso come ' + session?.user.email}
            </p>
            {!demo && (
              <button className="button primary full" disabled={busy} onClick={acceptInvite}>
                {busy ? 'Attendi…' : 'Accetta invito'}
              </button>
            )}
            <button
              className="text-button full"
              onClick={() => {
                rememberInvite(null)
                setInviteToken(null)
                navigate('village')
              }}
            >
              {demo ? 'Esplora la demo' : 'Annulla'}
            </button>
            {!demo && (
              <button className="text-button full" onClick={signOut}>
                Cambia account
              </button>
            )}
          </section>
        </main>
      ) : (
        <>
          <aside className="sidebar streamlined-sidebar">
            {brand}
            {tabs()}
            {canCreate && (
              <button
                className="button secondary full new-santa"
                onClick={() => setCreateOpen(true)}
              >
                <Plus size={16} />
                Nuovo Secret Santa
              </button>
            )}
            <button className="button secondary full join-santa" onClick={() => setJoinOpen(true)}>
              <KeyRound size={16} />
              Ho un codice
            </button>
            <div className="sidebar-bottom">
              <span className="quiet-year">
                Natale {snapshot.event?.year || new Date().getFullYear()}
              </span>
            </div>
          </aside>
          <div className="app-content">
            <header className="topbar simple-topbar">
              <div className="campaign-picker">
                <TreePine size={18} />
                {snapshot.events.length > 1 ? (
                  <>
                    <select
                      aria-label="Scegli Secret Santa"
                      value={snapshot.event?.id || ''}
                      disabled={busy}
                      onChange={async (e) => {
                        try {
                          await refresh(e.target.value)
                          navigate('village')
                        } catch {
                          notify('Evento non disponibile.', true)
                        }
                      }}
                    >
                      {snapshot.events.map((event) => (
                        <option key={event.id} value={event.id}>
                          {event.title} · {event.year}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={14} />
                  </>
                ) : (
                  <strong>{snapshot.event?.title || 'Casa degli Elfi'}</strong>
                )}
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
                    Demo
                  </button>
                )}
                {canCreate && (
                  <button
                    className="icon-button mobile-create"
                    aria-label="Nuovo Secret Santa"
                    onClick={() => setCreateOpen(true)}
                  >
                    <Plus size={20} />
                  </button>
                )}
                <Music compact />
                <button
                  className="icon-button mobile-create"
                  aria-label="Ho un codice"
                  onClick={() => setJoinOpen(true)}
                >
                  <KeyRound size={20} />
                </button>
                <ElfAvatar variant={snapshot.me?.avatar || 0} size={32} />
                <button
                  className={demo ? 'button secondary compact-account' : 'icon-button'}
                  aria-label={demo ? 'Accedi' : 'Esci'}
                  onClick={signOut}
                >
                  {demo ? 'Accedi' : <LogOut size={18} />}
                </button>
              </div>
            </header>
            <main id="main" className="main-content streamlined-main" tabIndex={-1}>
              {loading ? (
                <div className="empty-state" role="status">
                  <TreePine size={35} />
                  <h1>Caricamento…</h1>
                </div>
              ) : loadError ? (
                <div className="empty-state">
                  <h1>Evento non disponibile</h1>
                  <p>{loadError}</p>
                  <button
                    className="button primary"
                    onClick={() => refresh().catch((e) => setLoadError(e.message))}
                  >
                    Riprova
                  </button>
                </div>
              ) : !snapshot.event && page !== 'profile' ? (
                <div className="empty-state">
                  <TreePine size={40} />
                  <h1>Il tuo Secret Santa</h1>
                  <p>Inserisci il codice ricevuto per partecipare.</p>
                  <JoinEventForm />
                  {canCreate && (
                    <button className="button primary" onClick={() => setCreateOpen(true)}>
                      <Plus size={17} />
                      Nuovo Secret Santa
                    </button>
                  )}
                </div>
              ) : page === 'village' ? (
                <Village />
              ) : page === 'gift' ? (
                <GiftPage key={currentKey} />
              ) : page === 'profile' ? (
                <Profile
                  key={currentKey}
                  email={session?.user.email}
                  onPassword={() => (demo ? setPreviewLogin(true) : setPasswordOpen(true))}
                />
              ) : snapshot.isOrganizer ? (
                <Admin
                  key={snapshot.event?.id}
                  canCreate={canCreate}
                  onCreate={() => setCreateOpen(true)}
                />
              ) : (
                <div className="empty-state">
                  <ShieldCheck size={36} />
                  <h1>Solo per il creatore</h1>
                  <button className="button primary" onClick={() => navigate('village')}>
                    Torna a Natale
                  </button>
                </div>
              )}
            </main>
          </div>
          {tabs(true)}
        </>
      )}
      {demoOpen && (
        <Modal title="Demo" onClose={() => setDemoOpen(false)}>
          <p>Dati di esempio, salvati solo in questo browser.</p>
          <label>
            Prova come
            <select
              aria-label="Scegli elfo demo"
              value={snapshot.me?.id || ''}
              onChange={(e) => {
                demoView(e.target.value, demoRole)
                void refresh()
              }}
            >
              {!snapshot.me && <option value="">Nessun partecipante</option>}
              {snapshot.members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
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
                if (!e.target.checked && page === 'admin') navigate('village')
              }}
            />
            Prova come creatore
          </label>
          <div className="modal-actions">
            <button
              className="button secondary"
              onClick={() => {
                resetDemo()
                eventId.current = undefined
                setDemoRole(true)
                void refresh()
                navigate('village')
                setDemoOpen(false)
              }}
            >
              Ripristina demo
            </button>
            <button className="button primary" onClick={() => setDemoOpen(false)}>
              Chiudi
            </button>
          </div>
        </Modal>
      )}
      {createOpen && (
        <Modal title="Nuovo Secret Santa" onClose={() => setCreateOpen(false)}>
          <EventForm
            onDone={() => {
              setCreateOpen(false)
              navigate('admin')
            }}
          />
        </Modal>
      )}
      {joinOpen && (
        <Modal title="Entra con un codice" onClose={() => setJoinOpen(false)}>
          <JoinEventForm onDone={() => setJoinOpen(false)} />
        </Modal>
      )}
      {passwordOpen && (
        <Modal title="Cambia password" onClose={() => setPasswordOpen(false)}>
          <PasswordForm notify={notify} onDone={() => setPasswordOpen(false)} />
        </Modal>
      )}
      {toast && (
        <div
          className={'toast ' + (toast.error ? 'error' : '')}
          role={toast.error ? 'alert' : 'status'}
        >
          {toast.error ? <ShieldCheck size={18} /> : <CheckCircle2 size={18} />}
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
