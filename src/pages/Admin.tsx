import { Check, Copy, Gift, Link2, LockKeyhole, Plus, Settings2, Trash2, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useSanta } from '../context'
import { ElfAvatar } from '../components/Artwork'
import { Modal } from '../components/Modal'
import type { SantaEvent } from '../types'

function localDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
export function EventForm({ event, onDone }: { event?: SantaEvent; onDone?: () => void }) {
  const { act, busy } = useSanta()
  const [join, setJoin] = useState(true)
  const year = new Date().getFullYear()
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const payload = Object.fromEntries(form.entries())
    const date = new Date(String(payload.date))
    const result = await act(
      event ? 'update_event' : 'create_event',
      {
        ...payload,
        budget: Number(payload.budget),
        year: date.getFullYear(),
        date: date.toISOString(),
        join: form.has('join'),
      },
      event ? 'Impostazioni salvate.' : 'Secret Santa creato.',
    )
    if (result) onDone?.()
  }
  return (
    <form className="event-form" onSubmit={submit}>
      <label>
        Nome del Secret Santa
        <input
          name="title"
          required
          minLength={3}
          maxLength={100}
          defaultValue={event?.title || 'Natale tra cugini'}
        />
      </label>
      <div className="form-two">
        <label>
          Budget (€)
          <input
            name="budget"
            type="number"
            min="1"
            max="5000"
            step="1"
            required
            defaultValue={event?.budget || 25}
          />
        </label>
        <label>
          Data e ora
          <input
            name="date"
            type="datetime-local"
            required
            defaultValue={event ? localDate(event.date) : year + '-12-25T13:00'}
          />
        </label>
      </div>
      <label>
        Dove ci troviamo
        <input
          name="location"
          maxLength={150}
          defaultValue={event?.location || ''}
          placeholder="Luogo o indirizzo"
        />
      </label>
      <details className="optional-note" open={Boolean(event?.note)}>
        <summary>Messaggio per gli elfi · facoltativo</summary>
        <label>
          <span className="sr-only">Un messaggio per tutti</span>
          <textarea name="note" rows={2} maxLength={2000} defaultValue={event?.note || ''} />
        </label>
      </details>
      {!event && (
        <>
          <label className="checkbox-label">
            <input
              type="checkbox"
              name="join"
              checked={join}
              onChange={(e) => setJoin(e.target.checked)}
            />
            Partecipo anch’io
          </label>
          {join && (
            <label>
              Il mio nome
              <input name="name" minLength={2} maxLength={60} required />
            </label>
          )}
        </>
      )}
      <button className="button primary full" disabled={busy}>
        <Check size={16} />
        {event ? 'Salva impostazioni' : 'Crea Secret Santa'}
      </button>
    </form>
  )
}

export function Admin(_props: { canCreate: boolean; onCreate: () => void }) {
  const { snapshot: s, act, busy, demo, notify } = useSanta()
  const [memberName, setMemberName] = useState('')
  const [first, setFirst] = useState('')
  const [second, setSecond] = useState('')
  const [dialog, setDialog] = useState<'draw' | 'settings' | 'close' | 'code' | 'delete' | null>(
    null,
  )
  const [deleteConfirmation, setDeleteConfirmation] = useState('')
  const [removeId, setRemoveId] = useState<string | null>(null)
  const [invite, setInvite] = useState<{ name: string; url: string } | null>(null)
  if (!s.isOrganizer || !s.event)
    return (
      <div className="empty-state">
        <LockKeyhole size={32} />
        <h1>Solo per il creatore</h1>
      </div>
    )
  const event = s.event
  const preparation = event.status === 'preparation'
  const confirmed = s.members.filter((m) => m.confirmed)
  const pairs = s.exclusions
    .filter(
      (e, i, all) =>
        all.findIndex(
          (other) =>
            [other.giverId, other.receiverId].sort().join(':') ===
            [e.giverId, e.receiverId].sort().join(':'),
        ) === i,
    )
    .map((e) => ({
      ...e,
      both: s.exclusions.some(
        (other) => other.giverId === e.receiverId && other.receiverId === e.giverId,
      ),
    }))
  const memberNameFor = (id: string) => s.members.find((m) => m.id === id)?.name || 'Elfo'
  async function addMember(e: FormEvent) {
    e.preventDefault()
    if (await act('add_member', { name: memberName.trim() }, 'Elfo aggiunto.')) setMemberName('')
  }
  async function addPair(e: FormEvent) {
    e.preventDefault()
    if (
      await act(
        'add_exclusion',
        { giverId: first, receiverId: second, both: true },
        'Coppia esclusa.',
      )
    ) {
      setFirst('')
      setSecond('')
    }
  }
  async function mintInvite(memberId: string, name: string) {
    const result = await act('mint_invite', { memberId })
    if (result?.inviteUrl) setInvite({ name, url: result.inviteUrl })
  }
  return (
    <div className="page-enter">
      <div className="page-heading">
        <h1>Organizza</h1>
        <button className="button secondary" onClick={() => setDialog('settings')}>
          <Settings2 size={16} />
          Impostazioni
        </button>
      </div>
      <div className="admin-summary compact-summary">
        <span className={'status-tag ' + (preparation ? 'pending' : 'confirmed')}>
          {preparation
            ? 'Prima dell’estrazione'
            : event.status === 'drawn'
              ? 'Nomi estratti'
              : 'Concluso'}
        </span>
        <span>{confirmed.length} elfi confermati</span>
      </div>
      <div className="admin-columns simple-admin">
        <section className="panel participants-panel">
          {preparation && (
            <div className="event-invite-code">
              <h2>Codice di invito</h2>
              <p>
                Invia a tutti lo stesso codice e il link del sito. Ognuno entra con il proprio
                account.
              </p>
              {s.inviteCode ? (
                <>
                  <output className="shared-code" aria-label="Codice del Secret Santa">
                    {s.inviteCode.match(/.{1,4}/g)?.join('-')}
                  </output>
                  <div className="code-actions">
                    <button
                      className="button primary"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(
                            s.inviteCode!.match(/.{1,4}/g)!.join('-'),
                          )
                          notify('Codice copiato.')
                        } catch {
                          notify('Seleziona e copia il codice.', true)
                        }
                      }}
                    >
                      <Copy size={16} />
                      Copia codice
                    </button>
                    <button
                      className="text-button"
                      disabled={busy}
                      onClick={() => setDialog('code')}
                    >
                      Cambia codice
                    </button>
                  </div>
                </>
              ) : (
                <p className="field-help">Aggiorna il database per attivare il codice condiviso.</p>
              )}
            </div>
          )}
          <h2>Elfi e inviti</h2>
          {preparation && (
            <form className="add-member-form" onSubmit={addMember}>
              <input
                aria-label="Nome nuovo elfo"
                placeholder="Nome dell’elfo"
                value={memberName}
                minLength={2}
                maxLength={60}
                required
                onChange={(e) => setMemberName(e.target.value)}
              />
              <button className="button primary" disabled={busy} aria-label="Aggiungi elfo">
                <Plus size={18} />
                <span>Aggiungi</span>
              </button>
            </form>
          )}
          <div className="admin-members">
            {s.members.map((m) => (
              <div className="admin-member" key={m.id}>
                <ElfAvatar variant={m.avatar} size={40} />
                <div className="admin-member-info">
                  <strong>
                    {m.name}
                    {m.id === s.me?.id && <small> · tu</small>}
                  </strong>
                  <span className={m.confirmed ? 'confirmed-text' : ''}>
                    {m.confirmed ? 'Confermato' : 'Da confermare'}
                  </span>
                </div>
                {!m.hasAccount && m.id !== s.me?.id && (
                  <button
                    className="button secondary invite-member"
                    disabled={busy}
                    aria-label={'Invita ' + m.name}
                    onClick={() => mintInvite(m.id, m.name)}
                  >
                    <Link2 size={15} />
                    Invita
                  </button>
                )}
                {preparation && (
                  <button
                    className="icon-button danger-text"
                    aria-label={'Rimuovi ' + m.name}
                    disabled={busy}
                    onClick={() => setRemoveId(m.id)}
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            ))}
          </div>
          {!s.members.length && (
            <p className="muted list-empty">Condividi il codice: gli elfi si aggiungono da soli.</p>
          )}
          {!s.me && preparation && (
            <button
              className="button secondary full"
              disabled={busy}
              onClick={() =>
                act('add_member', { name: 'Elfo', self: true }, 'Sei tra i partecipanti.')
              }
            >
              Aggiungimi agli elfi
            </button>
          )}
          {demo && <p className="field-help">Gli inviti reali richiedono il database.</p>}
        </section>
        <div>
          <section className="panel exclusions-panel pair-panel">
            <h2>Coppie escluse</h2>
            <p>Questi elfi non si faranno il regalo a vicenda.</p>
            {preparation && (
              <form onSubmit={addPair}>
                <div className="pair-selects">
                  <label>
                    Primo elfo
                    <select
                      value={first}
                      required
                      onChange={(e) => {
                        setFirst(e.target.value)
                        if (e.target.value === second) setSecond('')
                      }}
                    >
                      <option value="">Scegli</option>
                      {s.members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <span className="pair-arrow" aria-hidden="true">
                    ↔
                  </span>
                  <label>
                    Secondo elfo
                    <select value={second} required onChange={(e) => setSecond(e.target.value)}>
                      <option value="">Scegli</option>
                      {s.members
                        .filter((m) => m.id !== first)
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                    </select>
                  </label>
                </div>
                <button className="button secondary full" disabled={busy || s.members.length < 2}>
                  <Plus size={16} />
                  Escludi coppia
                </button>
              </form>
            )}
            <div className="exclusions-list">
              {pairs.map((pair) => (
                <div key={pair.giverId + ':' + pair.receiverId}>
                  <span>
                    {memberNameFor(pair.giverId)} <b>{pair.both ? '↔' : '→'}</b>{' '}
                    {memberNameFor(pair.receiverId)}
                  </span>
                  {preparation && (
                    <button
                      className="icon-button"
                      disabled={busy}
                      aria-label={
                        'Rimuovi coppia ' +
                        memberNameFor(pair.giverId) +
                        ' e ' +
                        memberNameFor(pair.receiverId)
                      }
                      onClick={() => act('remove_exclusion', pair, 'Coppia rimossa.')}
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {!pairs.length && <p className="field-help">Nessuna coppia esclusa.</p>}
            {!preparation && (
              <p className="field-help">
                <LockKeyhole size={12} />
                Regole bloccate dopo l’estrazione.
              </p>
            )}
          </section>
          <section className="panel draw-panel simple-draw">
            <h2>Estrazione</h2>
            {preparation ? (
              <>
                <p>
                  {confirmed.length} confermati su {s.members.length} elfi.
                </p>
                <button
                  className="button primary full"
                  disabled={busy || confirmed.length < 3}
                  onClick={() => setDialog('draw')}
                >
                  <Gift size={16} />
                  Estrai i nomi
                </button>
                {confirmed.length < 3 && <small>Servono almeno 3 conferme.</small>}
              </>
            ) : (
              <>
                <p>Abbinamenti salvati e riservati.</p>
                {event.status === 'drawn' && (
                  <button
                    className="button secondary full"
                    disabled={busy}
                    onClick={() => setDialog('close')}
                  >
                    Concludi il Natale
                  </button>
                )}
              </>
            )}
          </section>
        </div>
      </div>
      {dialog === 'settings' && (
        <Modal title="Impostazioni" onClose={() => setDialog(null)}>
          <EventForm key={event.id} event={event} onDone={() => setDialog(null)} />
          <div className="delete-event-section">
            <button
              className="text-button danger-text"
              disabled={busy}
              onClick={() => {
                setDeleteConfirmation('')
                setDialog('delete')
              }}
            >
              <Trash2 size={16} />
              Elimina Secret Santa
            </button>
          </div>
        </Modal>
      )}
      {dialog === 'delete' && (
        <Modal title="Eliminare questo Secret Santa?" onClose={() => setDialog(null)}>
          <p>
            Verranno eliminati definitivamente partecipanti, wishlist, inviti e abbinamenti di
            questo evento. Gli account resteranno validi.
          </p>
          <p>
            Per confermare, scrivi <strong>{event.title}</strong>.
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              if (deleteConfirmation !== event.title || busy) return
              await act(
                'delete_event',
                { confirmation: deleteConfirmation },
                'Secret Santa eliminato.',
              )
            }}
          >
            <label>
              Nome del Secret Santa da eliminare
              <input
                value={deleteConfirmation}
                onChange={(e) => setDeleteConfirmation(e.target.value)}
                autoComplete="off"
                required
                maxLength={100}
              />
            </label>
            <div className="modal-actions">
              <button
                type="button"
                className="button secondary"
                disabled={busy}
                onClick={() => setDialog(null)}
              >
                Annulla
              </button>
              <button
                className="button danger"
                disabled={busy || deleteConfirmation !== event.title}
              >
                {busy ? 'Eliminazione…' : 'Elimina definitivamente'}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {dialog === 'draw' && (
        <Modal title="Estrarre i nomi?" onClose={() => setDialog(null)}>
          <p>
            <strong>{confirmed.length} elfi confermati</strong>.
            {s.members.length > confirmed.length && ' Chi non ha confermato resta fuori.'}
          </p>
          <p>Dopo l’estrazione partecipanti e coppie escluse non saranno modificabili.</p>
          <div className="modal-actions">
            <button className="button secondary" onClick={() => setDialog(null)}>
              Annulla
            </button>
            <button
              className="button primary"
              disabled={busy}
              onClick={async () => {
                if (await act('draw', {}, 'Nomi estratti.')) setDialog(null)
              }}
            >
              {busy ? 'Estrazione…' : 'Sì, estrai'}
            </button>
          </div>
        </Modal>
      )}
      {dialog === 'close' && (
        <Modal title="Concludere il Natale?" onClose={() => setDialog(null)}>
          <p>I partecipanti potranno ancora consultare il proprio destinatario.</p>
          <div className="modal-actions">
            <button className="button secondary" onClick={() => setDialog(null)}>
              Annulla
            </button>
            <button
              className="button primary"
              disabled={busy}
              onClick={async () => {
                if (await act('close_event', {}, 'Evento concluso.')) setDialog(null)
              }}
            >
              Concludi
            </button>
          </div>
        </Modal>
      )}
      {dialog === 'code' && (
        <Modal title="Cambiare il codice?" onClose={() => setDialog(null)}>
          <p>
            Il vecchio codice smetterà di funzionare. Chi è già nel gruppo manterrà il proprio
            posto.
          </p>
          <div className="modal-actions">
            <button className="button secondary" onClick={() => setDialog(null)}>
              Annulla
            </button>
            <button
              className="button primary"
              disabled={busy}
              onClick={async () => {
                if (await act('rotate_code', {}, 'Codice aggiornato.')) setDialog(null)
              }}
            >
              Cambia codice
            </button>
          </div>
        </Modal>
      )}
      {removeId && (
        <Modal
          title={'Rimuovere ' + memberNameFor(removeId) + '?'}
          onClose={() => setRemoveId(null)}
        >
          <p>Il suo invito e le relative esclusioni saranno eliminati.</p>
          <div className="modal-actions">
            <button className="button secondary" onClick={() => setRemoveId(null)}>
              Annulla
            </button>
            <button
              className="button danger"
              disabled={busy}
              onClick={async () => {
                if (await act('remove_member', { memberId: removeId }, 'Elfo rimosso.'))
                  setRemoveId(null)
              }}
            >
              Rimuovi
            </button>
          </div>
        </Modal>
      )}
      {invite && (
        <Modal title={'Invita ' + invite.name} onClose={() => setInvite(null)}>
          <p>Link personale, valido 7 giorni. Si accetta dopo aver effettuato l’accesso.</p>
          <textarea
            className="invite-link"
            readOnly
            value={invite.url}
            aria-label="Link di invito"
            onFocus={(e) => e.target.select()}
          />
          <button
            className="button primary full"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(invite.url)
                notify('Link copiato.')
              } catch {
                notify('Seleziona e copia il link.', true)
              }
            }}
          >
            <Copy size={16} />
            Copia link
          </button>
        </Modal>
      )}
    </div>
  )
}
