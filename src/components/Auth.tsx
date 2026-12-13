import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, TreePine } from 'lucide-react'
import { supabase } from '../lib/backend'
import { Captcha, captchaEnabled } from './Captcha'

export function authMessage(error: unknown) {
  const code = (error as { code?: string })?.code
  if (code === 'invalid_credentials') return 'Email o password non corrette.'
  if (code === 'email_not_confirmed') return 'Conferma prima il tuo indirizzo email.'
  if (code === 'weak_password') return 'Scegli una password di almeno 8 caratteri.'
  if (code === 'captcha_failed') return 'Ripeti la verifica e riprova.'
  if (code === 'over_email_send_rate_limit')
    return 'Il servizio email ha raggiunto il limite di invio. Riprova più tardi o avvisa chi organizza.'
  if (code === 'over_request_rate_limit')
    return 'Troppi tentativi ravvicinati. Attendi qualche minuto prima di riprovare.'
  if (code === 'email_address_not_authorized')
    return 'Questo indirizzo non può ancora ricevere le email di conferma. Avvisa chi organizza.'
  if (code === 'same_password') return 'Scegli una password diversa dalla precedente.'
  if (code === 'session_not_found' || code === 'reauthentication_needed')
    return 'Accedi di nuovo per modificare la password.'
  return 'Operazione non riuscita. Controlla la connessione e riprova.'
}

function PasswordInput({
  label = 'Password',
  value,
  onChange,
  fresh = false,
}: {
  label?: string
  value: string
  onChange: (value: string) => void
  fresh?: boolean
}) {
  const [visible, setVisible] = useState(false)
  return (
    <label>
      {label}
      <div className="password-field">
        <input
          type={visible ? 'text' : 'password'}
          autoComplete={fresh ? 'new-password' : 'current-password'}
          required
          minLength={fresh ? 8 : 1}
          maxLength={128}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          className="icon-button"
          aria-label={visible ? 'Nascondi password' : 'Mostra password'}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
    </label>
  )
}

export function AuthPanel({
  demo,
  invited,
  onExplore,
  notify,
}: {
  demo: boolean
  invited?: boolean
  onExplore: () => void
  notify: (message: string, error?: boolean) => void
}) {
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot' | 'confirm' | 'sent'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [sending, setSending] = useState(false)
  const [captcha, setCaptcha] = useState('')
  const [captchaVersion, setCaptchaVersion] = useState(0)
  function changeMode(next: typeof mode) {
    setMode(next)
    setPassword('')
    setCaptcha('')
    setCaptchaVersion((v) => v + 1)
  }
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (sending) return
    if (!supabase) {
      notify('Collega Supabase per attivare gli account. Puoi esplorare la demo.', true)
      return
    }
    setSending(true)
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
          options: { captchaToken: captcha || undefined },
        })
        if (error) throw error
        setPassword('')
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: location.origin + location.pathname,
            captchaToken: captcha || undefined,
          },
        })
        if (error) throw error
        setPassword('')
        if (!data.session) setMode('confirm')
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: location.origin + location.pathname,
          captchaToken: captcha || undefined,
        })
        if (error) throw error
        setMode('sent')
      }
    } catch (error) {
      notify(authMessage(error), true)
    } finally {
      setSending(false)
      setCaptcha('')
      setCaptchaVersion((v) => v + 1)
    }
  }
  const done = mode === 'confirm' || mode === 'sent'
  return (
    <section className="auth-card simple-auth">
      <span className="auth-tree">
        <TreePine size={32} />
      </span>
      <h1>
        {mode === 'signup'
          ? 'Crea il tuo account'
          : mode === 'forgot'
            ? 'Recupera password'
            : done
              ? 'Controlla la tua email'
              : 'Benvenuto tra gli elfi'}
      </h1>
      {invited && !done && <p>Accedi o registrati per accettare l’invito.</p>}
      {done ? (
        <>
          <p>
            {mode === 'confirm'
              ? 'Conferma l’indirizzo dal link ricevuto, poi accedi con email e password.'
              : 'Se l’indirizzo è registrato, riceverai un link per scegliere una nuova password.'}
          </p>
          <button className="button primary full" onClick={() => changeMode('login')}>
            Torna all’accesso
          </button>
        </>
      ) : (
        <>
          <div className="auth-tabs" aria-label="Accesso account">
            <button
              className={mode === 'login' ? 'selected' : ''}
              onClick={() => changeMode('login')}
              aria-pressed={mode === 'login'}
            >
              Accedi
            </button>
            <button
              className={mode === 'signup' ? 'selected' : ''}
              onClick={() => changeMode('signup')}
              aria-pressed={mode === 'signup'}
            >
              Registrati
            </button>
          </div>
          <form onSubmit={submit}>
            <label>
              Email
              <input
                type="email"
                autoComplete="email"
                maxLength={254}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            {mode !== 'forgot' && (
              <PasswordInput value={password} onChange={setPassword} fresh={mode === 'signup'} />
            )}
            {mode === 'signup' && <p className="field-help password-hint">Almeno 8 caratteri.</p>}
            <Captcha key={captchaVersion} onToken={setCaptcha} />
            <button
              className="button primary full"
              disabled={sending || (captchaEnabled && !captcha)}
            >
              {sending
                ? 'Attendi…'
                : mode === 'signup'
                  ? 'Crea account'
                  : mode === 'forgot'
                    ? 'Invia link di recupero'
                    : 'Entra'}
            </button>
            {mode === 'login' && (
              <button
                className="text-button full"
                type="button"
                onClick={() => changeMode('forgot')}
              >
                Password dimenticata?
              </button>
            )}
          </form>
        </>
      )}
      {demo && (
        <div className="auth-demo">
          <p>Gli account reali richiedono il database.</p>
          <button className="button secondary full" onClick={onExplore}>
            Esplora la demo
          </button>
        </div>
      )}
    </section>
  )
}

export function PasswordForm({
  onDone,
  notify,
}: {
  onDone: () => void
  notify: (message: string, error?: boolean) => void
}) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (password !== confirm) {
      notify('Le due password non coincidono.', true)
      return
    }
    if (!supabase || busy) return
    setBusy(true)
    try {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error
      setPassword('')
      setConfirm('')
      notify('Password aggiornata.')
      onDone()
    } catch (error) {
      notify(authMessage(error), true)
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="password-form" onSubmit={submit}>
      <PasswordInput label="Nuova password" value={password} onChange={setPassword} fresh />
      <PasswordInput label="Ripeti la password" value={confirm} onChange={setConfirm} fresh />
      <p className="field-help">Almeno 8 caratteri.</p>
      <button className="button primary full" disabled={busy}>
        {busy ? 'Salvataggio…' : 'Salva password'}
      </button>
    </form>
  )
}
