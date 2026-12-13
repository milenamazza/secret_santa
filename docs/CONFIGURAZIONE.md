# Collegare il villaggio ai tuoi account

## Cosa serve da parte tua

1. Un progetto Supabase nel tuo account, preferibilmente nella regione europea che scegli.
2. L'URL del progetto e la chiave pubblicabile, disponibili nelle impostazioni API del progetto.
3. La tua email per accedere come organizzatore.
4. Per mettere il sito online, un repository GitHub e GitHub Pages disponibili per il tuo account/piano.

Non creare le tabelle manualmente. Il file `supabase/migrations/202612130001_initial.sql` prepara schema, permessi, vincoli e funzioni in un database nuovo.

Non inviare in chat la password del database, il token personale Supabase o la chiave `service_role`. Le operazioni privilegiate si effettuano tramite la tua sessione CLI o le impostazioni del progetto.

## 1. Configurazione Supabase

### Database

Su un progetto nuovo puoi eseguire l'intero file della migrazione nell'SQL Editor del progetto. Eseguilo una sola volta e controlla che non vi siano errori.

In alternativa usa la CLI, dopo averla installata secondo la [guida ufficiale](https://supabase.com/docs/guides/local-development). Le versioni attuali distinguono esplicitamente le modifiche remote; verifica sempre la destinazione stampata dal comando. La sintassi seguente segue la [documentazione dei progetti locali e remoti](https://supabase.com/docs/guides/local-development/local-and-hosted-projects):

```text
supabase login
supabase link --project-ref IL_TUO_PROJECT_REF
supabase db push --remote --dry-run
supabase db push --remote
```

Leggi la proposta di modifica prima di confermare. Non applicare questa migrazione a un database che contiene già tabelle con gli stessi nomi senza prima adattarla. Non eseguire di nuovo tramite CLI la stessa migrazione se l'hai già applicata a mano: va prima allineato lo storico delle migrazioni.

### Autenticazione

- Abilita l'accesso via email e le sessioni anonime.
- Mantieni la conferma dell'email per gli utenti permanenti.
- Imposta il Site URL e i redirect consentiti per il tuo sito. Per la prova locale usa `http://127.0.0.1:5173/`; per la pubblicazione aggiungi l'URL GitHub Pages completo del percorso del repository.
- Per l'organizzatore, modifica il template **Magic link / OTP** affinché contenga il codice `{{ .Token }}`. Ad esempio:

```html
<h2>Il tuo accesso a Casa degli Elfi</h2>
<p>Inserisci questo codice nel sito:</p>
<p><strong>{{ .Token }}</strong></p>
```

Il template determina se l'email contiene un codice o un link; entrambi sono supportati da Supabase. Per questa interfaccia è preferibile il codice, seguendo la [guida agli accessi email senza password](https://supabase.com/docs/guides/auth/auth-email-passwordless).

Controlla i limiti e i destinatari consentiti dal servizio email del tuo progetto. Per inviare a indirizzi non consentiti dal servizio predefinito può essere necessario configurare un provider SMTP. I cugini accedono tramite invito e non ricevono email dal sito.

### Protezione degli accessi

Controlla i limiti dell'Auth del progetto. Per pubblicare un endpoint con sessioni anonime è raccomandato configurare un CAPTCHA, come indicato nella [documentazione Supabase](https://supabase.com/docs/guides/auth/auth-anonymous).

Il sito supporta Cloudflare Turnstile:

1. Crea un widget Turnstile nel tuo account Cloudflare e registra gli hostname usati dal sito.
2. Configura Turnstile e la sua chiave segreta nel pannello CAPTCHA di Supabase Auth.
3. Metti solo la **site key pubblica** nella variabile `VITE_TURNSTILE_SITE_KEY` del frontend.

Il token del widget viene inviato a Supabase Auth per la verifica; la chiave segreta non va nel progetto frontend. Se abiliti il CAPTCHA sul server devi configurare anche la site key nel sito, altrimenti gli accessi saranno rifiutati. Il widget viene caricato solo se la site key è presente. Riferimento: [integrazione del widget Turnstile](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/).

## 2. Funzione server

La funzione si chiama `santa`. Da questa cartella, con CLI collegata al progetto:

```text
supabase secrets set SITE_URL=http://127.0.0.1:5173/
supabase functions deploy santa
```

In produzione sostituisci `SITE_URL` con l'indirizzo completo del sito, per esempio `https://TUO_UTENTE.github.io/casa-degli-elfi/`. Questo valore determina anche l'origine CORS consentita e la base dei link di invito. Evita di alternare sviluppo e produzione sullo stesso backend: usa progetti separati quando entrambi sono in uso.

Le variabili standard `SUPABASE_URL`, `SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY` sono disponibili nel runtime hosted di Supabase. Non copiarle nel frontend.

La configurazione `verify_jwt = false` è intenzionale: la funzione verifica esplicitamente il bearer token con `auth.getUser()` a ogni richiesta, prima di qualsiasi operazione. Questo consente l'uso delle chiavi di firma moderne senza delegare l'identità ai dati della richiesta. Non eliminare quel controllo.

## 3. Collegare il frontend

Copia `.env.example` in `.env.local` e compila:

```dotenv
VITE_SUPABASE_URL=https://IL_TUO_PROGETTO.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=LA_TUA_CHIAVE_PUBBLICABILE
VITE_BASE_PATH=/
VITE_TURNSTILE_SITE_KEY=
```

Riavvia `npm.cmd run dev`. Il pulsante della demo scomparirà e vedrai l'accesso reale. Accedi con email e codice, poi crea l'evento.

Il primo account email verificato non diventa amministratore di tutti i dati: ciascun organizzatore può gestire solo gli eventi che ha creato. Un partecipante anonimo non può creare eventi.

## 4. Pubblicazione su GitHub Pages

1. Crea il repository e carica il contenuto di `secret_santa/`, mantenendo `.gitignore`.
2. Scegli la visibilità del codice e verifica le condizioni del tuo piano GitHub per Pages. Non includere dati di famiglia, inviti o file `.env`.
3. Nelle impostazioni Pages scegli **GitHub Actions** come fonte.
4. Nelle variabili di repository Actions configura `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`. Se usi Turnstile, aggiungi `VITE_TURNSTILE_SITE_KEY`.
5. Se usi un dominio personalizzato, imposta `VITE_BASE_PATH=/`. Per il normale indirizzo con percorso repository, il workflow calcola il percorso automaticamente.
6. Aggiorna Site URL e redirect di Supabase Auth, hostname Turnstile e il segreto `SITE_URL` della funzione.
7. Esegui il workflow **Pubblica Casa degli Elfi**. La pubblicazione è manuale; i controlli del codice si eseguono a ogni push.

Il workflow rifiuta la pubblicazione se mancano URL o chiave del backend, per evitare di scambiare la demo per un evento reale. Non distribuisce automaticamente la migrazione o la funzione Supabase: queste vanno preparate prima.

## 5. Prova prima degli inviti reali

Crea un evento con tre identità fittizie in browser separati. Esegui queste prove sul progetto reale:

- Login via email dell'organizzatore e creazione evento.
- Apertura e accettazione di due inviti, conferma e wishlist.
- Invito già usato e rigenerazione dell'accesso, controllando che la vecchia sessione perda i permessi.
- Estrazione e verifica che ogni partecipante riceva il proprio nome e la sola wishlist consentita.
- Ricaricamento e ritorno al sito senza cambiare il destinatario.
- Apertura da telefono e dal link condiviso su WhatsApp.

Questa verifica hosted rimane necessaria: email, servizio Auth ed Edge Functions non sono stati provati su un account Supabase reale in questa sessione.

## Gestione successiva

- Conserva un backup del database prima di modificare schema o permessi. Verifica le opzioni effettive del tuo piano Supabase.
- Un nuovo anno si crea con **Nuova edizione**: l'evento precedente rimane separato.
- Dopo l'estrazione non si possono cambiare partecipanti o esclusioni. Le wishlist e le indicazioni dell'evento restano aggiornabili.
- Se qualcuno cambia browser, rigenera il suo invito: il suo posto e l'eventuale abbinamento rimangono gli stessi.
- Mantieni gli account anonimi associati a partecipanti attivi. Supabase non li elimina automaticamente; qualunque pulizia va limitata agli utenti realmente inutilizzati.
- Non usare dati della demo per gli inviti di famiglia. Il database reale parte vuoto.
