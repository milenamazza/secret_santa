import { useState, type FormEvent } from 'react'
import { useSanta } from '../context'

export function JoinEventForm({ onDone }: { onDone?: () => void }) {
  const { act, busy, navigate } = useSanta()
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  async function submit(event: FormEvent) {
    event.preventDefault()
    const result = await act('join_event', { code, name: name.trim() }, 'Sei nel gruppo.')
    if (result) {
      onDone?.()
      navigate('village')
    }
  }
  return (
    <form className="join-event-form" onSubmit={submit}>
      <label>
        Codice di invito
        <input
          value={code}
          onChange={(event) => setCode(event.target.value)}
          placeholder="Incolla il codice ricevuto"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          maxLength={60}
          required
        />
      </label>
      <label>
        Il tuo nome nel gruppo
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          minLength={2}
          maxLength={60}
          autoComplete="given-name"
          required
        />
      </label>
      <button className="button primary full" disabled={busy}>
        {busy ? 'Attendi…' : 'Entra nel Secret Santa'}
      </button>
    </form>
  )
}
