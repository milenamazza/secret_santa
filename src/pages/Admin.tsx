import {
  CalendarCheck,
  Check,
  Copy,
  Gift,
  Link2,
  LockKeyhole,
  Plus,
  Settings2,
  ShieldCheck,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useSanta } from '../context'
import { ElfAvatar } from '../components/Artwork'
import { Modal } from '../components/Modal'
import type { SantaEvent } from '../types'

function localDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const offset = date.getTimezoneOffset() * 60000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}
export function EventForm({ event, onDone }: { event?: SantaEvent; onDone?: () => void }) {
  const { act, busy } = useSanta()
  const [join, setJoin] = useState(true)
  const year = new Date().getFullYear()
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const payload = Object.fromEntries(form.entries())
    const result = await act(
      event ? 'update_event' : 'create_event',
      {
        ...payload,
        budget: Number(payload.budget),
        year: Number(payload.year || year),
        date: new Date(String(payload.date)).toISOString(),
        join: form.has('join'),
      },
      event ? 'Le impostazioni sono salvate.' : 'Evento creato. Ora tocca inseguire le conferme.',
    )
    if (result) onDone?.()
  }
  return (
    <form className="event-form" onSubmit={submit}>
      <label>
        Nome dell’evento
        <input
          name="title"
          required
          minLength={3}
          maxLength={100}
          defaultValue={event?.title || 'Il Natale dei cugini'}
        />
      </label>
      {!event && (
        <label>
          Edizione
          <input name="year" type="number" min="2020" max="2100" required defaultValue={year} />
        </label>
      )}
      <div className="form-two">
        <label>
          Budget a regalo (€)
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
          Data e ora dello scambio
          <input
            name="date"
            type="datetime-local"
            required
            defaultValue={event ? localDate(event.date) : `${year}-12-25T13:00`}
          />
        </label>
      </div>
      <label>
        Dove ci troviamo
        <input
          name="location"
          maxLength={150}
          defaultValue={event?.location || ''}
          placeholder="Es. A casa dei nonni"
        />
      </label>
      <label>
        Un messaggio per tutti
        <textarea
          name="note"
          rows={3}
          maxLength={2000}
          defaultValue={event?.note || ''}
          placeholder="Orario, indirizzo e istruzioni per chi arriva sempre in ritardo."
        />
      </label>
      {!event && (
        <>
          <label className="checkbox-label">
            <input
              type="checkbox"
              name="join"
              checked={join}
              onChange={(e) => setJoin(e.target.checked)}
            />
            Partecipo anch’io al Secret Santa
          </label>
          {join && (
            <label>
              Il tuo nome da partecipante
              <input
                name="name"
                minLength={2}
                maxLength={60}
                defaultValue=""
                placeholder="Come ti chiamano i cugini?"
                required
              />
            </label>
          )}
        </>
      )}
      <button className="button primary" disabled={busy}>
        <Check size={16} />
        {event ? 'Salva impostazioni' : 'Crea il villaggio'}
      </button>
    </form>
  )
}

export function Admin({ canCreate, onCreate }: { canCreate: boolean; onCreate: () => void }) {
  const { snapshot: s, act, busy, demo, notify } = useSanta()
  const [memberName, setMemberName] = useState('')
  const [giverId, setGiverId] = useState('')
  const [receiverId, setReceiverId] = useState('')
  const [both, setBoth] = useState(true)
  const [dialog, setDialog] = useState<'draw' | 'settings' | 'close' | null>(null)
  const [removeId, setRemoveId] = useState<string | null>(null)
  const [invite, setInvite] = useState<{ name: string; url: string } | null>(null)
  if (!s.isOrganizer || !s.event)
    return (
      <div className="empty-state">
        <ShieldCheck size={40} />
        <h1>
          {s.event
            ? 'Area organizzatore'
            : canCreate
              ? 'Apriamo le iscrizioni?'
              : 'Il tuo invito ti aspetta'}
        </h1>
        <p>
          {s.event
            ? 'Questo spazio è riservato a chi organizza l’evento.'
            : canCreate
              ? 'Crea un evento per iniziare a invitare la famiglia.'
              : 'Apri il tuo link personale per entrare nel villaggio. Se hai perso l’accesso, chiedi all’organizzatore un nuovo invito.'}
        </p>
        {canCreate && (
          <button className="button primary" onClick={onCreate}>
            <Plus size={17} />
            Crea un evento
          </button>
        )}
      </div>
    )
  const event = s.event
  const preparation = event.status === 'preparation'
  const confirmed = s.members.filter((m) => m.confirmed)
  async function addMember(e: FormEvent) {
    e.preventDefault()
    const result = await act(
      'add_member',
      { name: memberName.trim() },
      'Partecipante aggiunto. Avvisarlo resta compito tuo.',
    )
    if (result) setMemberName('')
  }
  async function mintInvite(memberId: string, name: string) {
    const result = await act('mint_invite', { memberId })
    if (result?.inviteUrl) setInvite({ name, url: result.inviteUrl })
  }
  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(invite!.url)
      notify('Link copiato. Condividilo solo con la persona invitata.')
    } catch {
      notify('Seleziona e copia il link mostrato nella finestra.', true)
    }
  }
  async function addExclusion(e: FormEvent) {
    e.preventDefault()
    const result = await act('add_exclusion', { giverId, receiverId, both }, 'Esclusione salvata.')
    if (result) {
      setGiverId('')
      setReceiverId('')
    }
  }
  return (
    <div className="page-enter">
      <div className="page-heading">
        <div>
          <p className="eyebrow">QUALCUNO DOVEVA FARLO</p>
          <h1>Il reparto organizzazione</h1>
          <p>Qui si organizza. Sul gruppo si discute.</p>
        </div>
        <button className="button secondary" onClick={() => setDialog('settings')}>
          <Settings2 size={16} />
          Impostazioni
        </button>
      </div>
      <div className="admin-summary">
        <div>
          <span className={`status-tag ${preparation ? 'pending' : 'confirmed'}`}>
            {preparation
              ? 'In preparazione'
              : event.status === 'drawn'
                ? 'Nomi estratti'
                : 'Evento concluso'}
          </span>
          <h2>{event.title}</h2>
          <p>
            {confirmed.length} confermati · {s.members.length - confirmed.length} in attesa ·{' '}
            {s.exclusions.length} esclusioni
          </p>
        </div>
        {canCreate && (
          <button className="text-button" onClick={onCreate}>
            <Plus size={16} />
            Nuova edizione
          </button>
        )}
      </div>
      <div className="admin-columns">
        <section className="panel participants-panel">
          <div className="section-heading">
            <h2>Gli invitati</h2>
            <UserPlus size={20} />
          </div>
          {preparation && (
            <form className="add-member-form" onSubmit={addMember}>
              <input
                aria-label="Nome nuovo partecipante"
                placeholder="Il nome del prossimo elfo…"
                value={memberName}
                minLength={2}
                maxLength={60}
                required
                onChange={(e) => setMemberName(e.target.value)}
              />
              <button className="button primary" disabled={busy} aria-label="Aggiungi partecipante">
                <Plus size={19} />
                <span>Aggiungi</span>
              </button>
            </form>
          )}
          <div className="admin-members">
            {s.members.map((m) => (
              <div className="admin-member" key={m.id}>
                <ElfAvatar variant={m.avatar} size={42} />
                <div className="admin-member-info">
                  <strong>
                    {m.name}
                    {m.id === s.me?.id && <small> · tu</small>}
                  </strong>
                  <span className={m.confirmed ? 'confirmed-text' : ''}>
                    {m.confirmed ? 'Partecipazione confermata' : 'In attesa di conferma'}
                  </span>
                </div>
                {m.id !== s.me?.id && (
                  <button
                    className="icon-button"
                    disabled={busy}
                    title={
                      demo ? 'Gli inviti reali richiedono il backend' : 'Genera o rigenera invito'
                    }
                    aria-label={`Genera invito per ${m.name}`}
                    onClick={() => mintInvite(m.id, m.name)}
                  >
                    <Link2 size={17} />
                  </button>
                )}
                {preparation && (
                  <button
                    className="icon-button danger-text"
                    aria-label={`Rimuovi ${m.name}`}
                    onClick={() => setRemoveId(m.id)}
                    disabled={busy}
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            ))}
          </div>
          {!s.members.length && <p className="muted">Aggiungi il primo cugino per cominciare.</p>}
          {!s.me && preparation && (
            <button
              className="button secondary full"
              disabled={busy}
              onClick={() =>
                act(
                  'add_member',
                  { name: 'Organizzatore', self: true },
                  'Sei anche tu tra i partecipanti. Puoi cambiare nome dal profilo.',
                )
              }
            >
              <Plus size={16} />
              Partecipo anch’io
            </button>
          )}
          <p className="field-help">
            Gli inviti sono personali. Rigenerare un link revoca quello precedente e l’accesso
            associato.
          </p>
        </section>
        <div>
          <section className="panel draw-panel">
            <span className="stat-icon peach">
              <Gift size={25} />
            </span>
            <h2>{preparation ? 'Diamo la colpa al caso' : 'Nomi estratti. Niente ricorsi.'}</h2>
            <p>
              {preparation
                ? 'L’estrazione include solo i confermati e rispetta le esclusioni. Gli abbinamenti restano riservati.'
                : 'Il sorteggio ha deciso. Gli abbinamenti sono fissi e questo pannello non mostra chi ha pescato chi.'}
            </p>
            <div className="draw-checklist">
              <span>
                <Check size={15} />
                Nessuno estrae se stesso
              </span>
              <span>
                <Check size={15} />
                Un regalo fatto e uno ricevuto
              </span>
              <span>
                <Check size={15} />
                Esclusioni rispettate
              </span>
              <span>
                <LockKeyhole size={15} />
                Abbinamenti riservati
              </span>
            </div>
            {preparation ? (
              <button
                className="button primary full"
                disabled={busy || confirmed.length < 3}
                onClick={() => setDialog('draw')}
              >
                <Gift size={17} />
                Avvia l’estrazione
              </button>
            ) : event.status === 'drawn' ? (
              <button
                className="button secondary full"
                disabled={busy}
                onClick={() => setDialog('close')}
              >
                <CalendarCheck size={17} />
                Concludi l’evento
              </button>
            ) : (
              <span className="small-badge">Anche per quest’anno è andata</span>
            )}
            {preparation && confirmed.length < 3 && (
              <small>Servono almeno 3 partecipanti confermati.</small>
            )}
          </section>
          <section className="panel exclusions-panel">
            <div className="section-heading">
              <h2>Evitiamo i casi diplomatici</h2>
              <ShieldCheck size={19} />
            </div>
            <p>Coppie, fratelli o abbinamenti da evitare. Meglio dirlo prima.</p>
            {preparation && (
              <form onSubmit={addExclusion}>
                <label>
                  Chi fa il regalo
                  <select
                    aria-label="Donatore da escludere"
                    value={giverId}
                    onChange={(e) => setGiverId(e.target.value)}
                    required
                  >
                    <option value="">Scegli un elfo</option>
                    {s.members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Non può estrarre
                  <select
                    aria-label="Destinatario da escludere"
                    value={receiverId}
                    onChange={(e) => setReceiverId(e.target.value)}
                    required
                  >
                    <option value="">Scegli un elfo</option>
                    {s.members
                      .filter((m) => m.id !== giverId)
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                  </select>
                </label>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={both}
                    onChange={(e) => setBoth(e.target.checked)}
                  />
                  Vale anche nell’altro verso
                </label>
                <button className="button secondary full" disabled={busy}>
                  <Plus size={16} />
                  Aggiungi esclusione
                </button>
              </form>
            )}
            <div className="exclusions-list">
              {s.exclusions.map((e) => (
                <div key={`${e.giverId}-${e.receiverId}`}>
                  <span>
                    {s.members.find((m) => m.id === e.giverId)?.name} <b>→</b>{' '}
                    {s.members.find((m) => m.id === e.receiverId)?.name}
                  </span>
                  {preparation && (
                    <button
                      className="icon-button"
                      aria-label="Rimuovi esclusione"
                      disabled={busy}
                      onClick={() => act('remove_exclusion', { ...e }, 'Esclusione rimossa.')}
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {!s.exclusions.length && (
              <small>Nessuna esclusione: tutti possono estrarre tutti, tranne se stessi.</small>
            )}
          </section>
        </div>
      </div>
      {dialog === 'settings' && (
        <Modal title="Impostazioni dell’evento" onClose={() => setDialog(null)}>
          <EventForm key={event.id} event={event} onDone={() => setDialog(null)} />
        </Modal>
      )}
      {dialog === 'draw' && (
        <Modal title="Ultima chiamata, poi si estrae." onClose={() => setDialog(null)}>
          <p>
            Parteciperanno <strong>{confirmed.length} elfi confermati</strong>.
            {s.members.length > confirmed.length &&
              ` Le ${s.members.length - confirmed.length} persone ancora in attesa resteranno escluse.`}
          </p>
          <p>
            Dopo l’estrazione non potrai aggiungere o rimuovere partecipanti, cambiare esclusioni o
            estrarre di nuovo. Ogni nome resterà un segreto personale.
          </p>
          <div className="confirmation-list">
            {confirmed.map((m) => (
              <span key={m.id}>
                <Check size={13} />
                {m.name}
              </span>
            ))}
          </div>
          <div className="modal-actions">
            <button className="button secondary" onClick={() => setDialog(null)}>
              Ci penso ancora
            </button>
            <button
              className="button primary"
              disabled={busy}
              onClick={async () => {
                if (await act('draw', {}, 'Nomi estratti. Ora tocca fare acquisti.'))
                  setDialog(null)
              }}
            >
              {busy ? 'Il caso sta facendo il suo lavoro…' : 'Sì, estrai i nomi'}
            </button>
          </div>
        </Modal>
      )}
      {dialog === 'close' && (
        <Modal title="Archiviare anche questo Natale?" onClose={() => setDialog(null)}>
          <p>
            Vuoi segnare l’evento come concluso? I partecipanti potranno ancora consultare il
            proprio destinatario. Gli abbinamenti resteranno riservati.
          </p>
          <div className="modal-actions">
            <button className="button secondary" onClick={() => setDialog(null)}>
              Annulla
            </button>
            <button
              className="button primary"
              disabled={busy}
              onClick={async () => {
                if (await act('close_event', {}, 'Evento concluso. Al prossimo Natale!'))
                  setDialog(null)
              }}
            >
              Concludi evento
            </button>
          </div>
        </Modal>
      )}
      {removeId && (
        <Modal title="Rimuovere questo elfo?" onClose={() => setRemoveId(null)}>
          <p>
            {s.members.find((m) => m.id === removeId)?.name} non farà più parte di questo evento. Il
            suo invito e le sue esclusioni saranno rimossi.
          </p>
          <div className="modal-actions">
            <button className="button secondary" onClick={() => setRemoveId(null)}>
              Annulla
            </button>
            <button
              className="button danger"
              disabled={busy}
              onClick={async () => {
                if (await act('remove_member', { memberId: removeId }, 'Partecipante rimosso.'))
                  setRemoveId(null)
              }}
            >
              Rimuovi partecipante
            </button>
          </div>
        </Modal>
      )}
      {invite && (
        <Modal title={`L’invito per ${invite.name}`} onClose={() => setInvite(null)}>
          <p>
            Condividi questo link soltanto con {invite.name}. Scade tra 7 giorni e può essere
            accettato una sola volta.
          </p>
          <textarea
            className="invite-link"
            readOnly
            value={invite.url}
            aria-label="Link personale di invito"
            onFocus={(e) => e.target.select()}
          />
          <p className="field-help">
            Il nuovo link sostituisce ogni invito e accesso precedente di questa persona.
          </p>
          <button className="button primary full" onClick={copyInvite}>
            <Copy size={17} />
            Copia il link
          </button>
        </Modal>
      )}
    </div>
  )
}
