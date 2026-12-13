# Collegare Supabase

Questa guida descrive la configurazione completa. Lo stato del progetto è in [STATO_CONFIGURAZIONE.md](STATO_CONFIGURAZIONE.md).

## Cosa serve da parte tua

1. Crea un progetto Supabase nel tuo account, nella regione che preferisci.
2. Recupera **URL del progetto** e **chiave pubblicabile** dalle impostazioni API.
3. Conserva nel tuo account password del database e chiavi segrete. Non occorre comunicarle in chat.

Non devi progettare tabelle: sono già descritte dalle migrazioni.

## 1. Applica le migrazioni

Su un progetto nuovo, esegui nell'SQL Editor i file seguenti, in quest'ordine:

1. supabase/migrations/202612130001_initial.sql
2. supabase/migrations/202612130002_password_accounts.sql
3. supabase/migrations/202612130003_lock_claimed_invitations.sql
4. supabase/migrations/202612130004_event_codes.sql
5. supabase/migrations/202612130005_delete_event.sql

Eseguili una sola volta. Su un progetto che ha già le prime due migrazioni puoi applicare direttamente la quarta: include anche la protezione degli account prevista dalla terza. Se hai già applicato la terza, esegui soltanto la quarta. Segui [l'aggiornamento al codice condiviso](AGGIORNAMENTO_CODICE_CONDIVISO.md).

Aggiungi poi la quinta migrazione per abilitare l'eliminazione riservata al creatore. Non elimina eventi durante l'installazione: aggiunge soltanto l'operazione che viene eseguita dopo la conferma nell'interfaccia.

Con una CLI Supabase collegata, puoi invece gestire lo storico ed esaminare le modifiche remote prima di applicarle:

```text
supabase login
supabase link --project-ref IL_TUO_PROJECT_REF
supabase db push --remote --dry-run
supabase db push --remote
```

Verifica la destinazione stampata dal comando. Se hai applicato SQL a mano, allinea lo storico prima di passare alle migrazioni CLI: non eseguire di nuovo gli stessi file. Riferimento: [progetti locali e remoti](https://supabase.com/docs/guides/local-development/local-and-hosted-projects).

La seconda migrazione mantiene schema e permessi già presenti, richiede account email verificati, rende atomica la rimozione delle coppie nei due versi e conferma la partecipazione quando si accetta un invito prima dell'estrazione.

## 2. Attiva email e password

In Supabase Auth:

- Abilita il provider **Email**, con registrazione e password.
- Disabilita gli accessi anonimi e lascia disabilitati i provider social.
- Mantieni la conferma dell'email e imposta una lunghezza minima della password di **8 caratteri**.
- Imposta Site URL e redirect consentiti per il sito. Per la prova locale usa http://127.0.0.1:5173/.
- Nei template **Confirm signup** e **Reset password** usa i normali link di conferma forniti da Supabase. La precedente configurazione con codice OTP non serve al nuovo flusso.

Il sito implementa registrazione, accesso con password, recupero via email e scelta della nuova password dopo il recupero. Vedi la [guida Supabase all'accesso con password](https://supabase.com/docs/guides/auth/passwords).

### Email per i cugini

Per inviare conferme e recuperi a indirizzi esterni al team Supabase devi configurare un servizio **SMTP** nel progetto. Il servizio email predefinito è limitato ai membri del team e non è sufficiente per invitare la famiglia. Le credenziali SMTP restano nelle impostazioni di Supabase. [Documentazione SMTP](https://supabase.com/docs/guides/auth/auth-smtp).

I link di partecipazione vengono condivisi manualmente dal creatore, per esempio su WhatsApp. Le email di conferma e recupero account sono inviate da Supabase.

### Verifica anti-bot

Prima verifica anche l'invio email: il servizio incluso di Supabase è limitato attualmente a due messaggi l'ora e agli indirizzi dei membri del team, su ogni piano. Configura SMTP per le registrazioni dei familiari. [Limiti ufficiali](https://supabase.com/docs/guides/auth/rate-limits).

Se compare `over_email_send_rate_limit`, è stato raggiunto un limite di invio email; `over_request_rate_limit` indica invece troppi tentativi ravvicinati. Il sito distingue questi casi senza promettere che basti un minuto. L'accesso di un account già creato non verifica che l'invio delle email di nuova registrazione funzioni. Apri **Authentication → Emails → SMTP Settings** (percorso diretto `/auth/smtp`) per controllare se l'invio personalizzato è configurato.

Il sito supporta Turnstile sulle schermate di accesso. Se lo abiliti in Supabase Auth, configura lì la chiave segreta e imposta nel frontend solo VITE_TURNSTILE_SITE_KEY. Registra gli hostname usati dal sito nel widget Cloudflare.

CAPTCHA e relativa site key vanno abilitati insieme; non mettere la chiave segreta nel frontend. [Widget Turnstile](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/).

## 3. Distribuisci la funzione server

La funzione pubblicata nel progetto si chiama quick-function. Da questa cartella, con CLI collegata al progetto:

```text
supabase secrets set SITE_URL=http://127.0.0.1:5173/
supabase functions deploy quick-function
```

Le variabili SUPABASE_URL, SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY sono disponibili nel runtime hosted di Supabase. Non vanno copiate nelle variabili VITE.

La configurazione verify_jwt=false è intenzionale: la funzione verifica il token con auth.getUser a ogni richiesta, rifiuta gli utenti anonimi e invoca RPC che controllano nuovamente account e permessi.

## 4. Collega l'interfaccia

Copia .env.example in .env.local e compila:

```dotenv
VITE_SUPABASE_URL=https://IL_TUO_PROGETTO.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=LA_TUA_CHIAVE_PUBBLICABILE
VITE_BASE_PATH=/
VITE_TURNSTILE_SITE_KEY=
```

Riavvia il server locale. La demo scompare e il sito mostra l'accesso reale. Registrati, conferma l'email e crea il primo Secret Santa.

Il creatore vede **Organizza**: copia il codice condiviso, gestisce gli elfi e imposta le coppie escluse. Gli invitati accedono con il proprio account e inseriscono codice e nome una volta; per tornare usano email e password, anche da altri dispositivi. I vecchi link personali restano compatibili.

## 5. Verifica prima dell'uso reale

Prova con un evento e tre account fittizi:

- Registrazione, conferma email, login e recupero password.
- Accettazione dell'invito e ingresso dallo stesso account in un altro browser.
- Creatore che aggiunge e rimuove una coppia esclusa; partecipante che non può accedere a tali controlli.
- Estrazione con esclusioni, destinatari riservati e risultato stabile dopo il ricaricamento.

I test locali verificano codice SQL e flussi del client con servizi simulati. Email, Auth ed Edge Functions hosted devono ancora essere provati sul tuo progetto reale.

## Se avevi già usato la versione precedente

Un account email già esistente può impostare la password tramite **Password dimenticata?**. Dopo l'accettazione dell'invito, il partecipante resta associato al suo account: il creatore non può trasferirlo a un altro account rigenerando il link.

La seconda migrazione non permette più agli utenti anonimi di leggere o modificare dati. Il creatore può rigenerare l'invito per i vecchi posti che non hanno ancora un account verificato.

## Pubblicazione

La procedura è in [ONLINE_E_SALVATAGGIO.md](ONLINE_E_SALVATAGGIO.md). Quando scegli l'URL pubblico, aggiorna Site URL e redirect di Auth, SITE_URL della funzione e hostname Turnstile. Per sviluppo e produzione contemporanei usa progetti separati.
