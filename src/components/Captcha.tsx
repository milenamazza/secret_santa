import { useEffect, useRef, useState } from 'react'

export const captchaEnabled = Boolean(import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim())
interface Turnstile {
  render(container: HTMLElement, options: Record<string, unknown>): string
  remove(id: string): void
}
declare global {
  interface Window {
    turnstile?: Turnstile
  }
}
let scriptPromise: Promise<void> | null = null
function load() {
  if (window.turnstile) return Promise.resolve()
  if (!scriptPromise)
    scriptPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
      script.async = true
      script.onload = () => resolve()
      script.onerror = () => {
        scriptPromise = null
        script.remove()
        reject(new Error('Verifica non disponibile.'))
      }
      document.head.appendChild(script)
    })
  return scriptPromise
}
export function Captcha({ onToken }: { onToken: (token: string) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const callback = useRef(onToken)
  callback.current = onToken
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!captchaEnabled) return
    let active = true,
      widget: string | undefined
    callback.current('')
    void load()
      .then(() => {
        if (!active || !ref.current || !window.turnstile) return
        widget = window.turnstile.render(ref.current, {
          sitekey: import.meta.env.VITE_TURNSTILE_SITE_KEY,
          theme: 'light',
          size: 'flexible',
          callback: (token: string) => {
            if (active) {
              setFailed(false)
              callback.current(token)
            }
          },
          'expired-callback': () => {
            if (active) callback.current('')
          },
          'error-callback': () => {
            if (active) {
              setFailed(true)
              callback.current('')
            }
          },
        })
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
      if (widget) window.turnstile?.remove(widget)
    }
  }, [])
  if (!captchaEnabled) return null
  return (
    <div className="captcha-block">
      <div ref={ref} />
      {failed && (
        <p role="alert" className="field-help">
          La verifica non è disponibile. Controlla la connessione e ricarica la pagina.
        </p>
      )}
    </div>
  )
}
