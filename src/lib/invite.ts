const key = 'elfi-pending-invite'
export function pendingInvite() {
  const token = location.hash.startsWith('#invite=')
    ? new URLSearchParams(location.hash.slice(1)).get('invite')
    : null
  if (token) {
    rememberInvite(token)
    return token
  }
  try {
    return sessionStorage.getItem(key)
  } catch {
    return null
  }
}
export function rememberInvite(token: string | null) {
  try {
    if (token) sessionStorage.setItem(key, token)
    else sessionStorage.removeItem(key)
  } catch {
    /* URL remains usable */
  }
}
