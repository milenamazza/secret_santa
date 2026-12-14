// Inlined before the entry module, so it still runs when an old cached HTML
// document references JavaScript that a newer deployment has removed.
;(() => {
  const marker = '_elfi_reload'
  const storageKey = 'elfi-startup-recovery:' + location.pathname
  let recovering = false

  function showFailure() {
    const show = () => {
      const message = document.getElementById('startup-message')
      const button = document.getElementById('startup-reload')
      if (message)
        message.textContent = navigator.onLine
          ? 'Caricamento non riuscito. Aggiorna la pagina per riprovare.'
          : 'Connessione assente. Quando torna disponibile, aggiorna la pagina.'
      if (button) button.hidden = false
    }
    show()
    if (document.readyState === 'loading')
      document.addEventListener('DOMContentLoaded', show, { once: true })
  }

  function refresh() {
    const url = new URL(location.href)
    url.searchParams.set(marker, String(Date.now()))
    try {
      sessionStorage.setItem(storageKey, String(Date.now()))
    } catch {
      /* URL marker also prevents loops. */
    }
    location.replace(url.href)
  }

  function onAssetError(event) {
    if (
      !(event.target instanceof HTMLScriptElement) ||
      event.target.type !== 'module' ||
      recovering
    )
      return
    recovering = true
    let recentAttempt = new URL(location.href).searchParams.has(marker)
    try {
      const last = Number(sessionStorage.getItem(storageKey))
      recentAttempt ||= last > 0 && Date.now() - last < 60000
    } catch {
      /* Storage may be disabled. */
    }
    if (!recentAttempt && navigator.onLine) refresh()
    else showFailure()
  }

  window.addEventListener('error', onAssetError, true)
  document.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.id === 'startup-reload') refresh()
  })
  window.addEventListener(
    'elfi:ready',
    () => {
      window.removeEventListener('error', onAssetError, true)
      try {
        sessionStorage.removeItem(storageKey)
      } catch {
        /* Optional recovery marker only. */
      }
      const url = new URL(location.href)
      if (url.searchParams.has(marker)) {
        url.searchParams.delete(marker)
        history.replaceState(history.state, '', url.href)
      }
    },
    { once: true },
  )
})()
