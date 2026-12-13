# Verifica del 13 dicembre 2026

## Aggiornamento: eliminazione delle campagne

La migrazione 005 aggiunge `santa_delete_event`, invocabile solo da un account verificato che sia il creatore dell'evento e che confermi il titolo esatto. La funzione blocca la riga dell'evento prima dei controlli e della cancellazione; le chiavi esterne eliminano i dati associati, senza cancellare account o altre campagne. La funzione Edge usa la sessione dell'utente, non la chiave amministrativa, per questa operazione.

Sono stati verificati rifiuto di utenti estranei e partecipanti, conferma errata, eliminazione prima e dopo l'estrazione, pulizia dei dati e conservazione degli account e di un secondo evento. Le prove nel browser verificano conferma, annullamento, ritorno alla schermata iniziale e aggiornamento degli altri partecipanti alla successiva lettura. Non sono stati eliminati eventi reali.

## Aggiornamento: codice condiviso

È disponibile la migrazione `202612130004_event_codes.sql`, che include la protezione della 003 e aggiunge l'iscrizione tramite codice per evento. Chi ha già applicato 001 e 002 può eseguire direttamente 004, anche se non ha eseguito 003. I passaggi correnti sono in [AGGIORNAMENTO_CODICE_CONDIVISO.md](AGGIORNAMENTO_CODICE_CONDIVISO.md).

I codici sono casuali, conservati in una tabella privata e mostrati soltanto al creatore tramite lo snapshot autorizzato. Chi riceve il codice può iscrivere il proprio account verificato finché l'evento è in preparazione; non può acquisire il posto di una persona già presente. I tentativi sono limitati a 20 per account ogni 15 minuti, inclusi quelli falliti. Il creatore può sostituire il codice senza revocare l'accesso a chi è già iscritto.

L'aggiornamento è stato provato su un evento popolato con account, wishlist e un'estrazione già conclusa: i dati e l'accesso del partecipante restano invariati. Sono passati anche i test nel browser per ingresso con codice, accessi successivi e gestione del codice da telefono. La configurazione remota richiede ancora l'applicazione della 004 e l'aggiornamento della funzione Edge.

Il resoconto seguente descrive la revisione precedente all'aggiunta del codice condiviso; la correzione della 003 è mantenuta anche nella 004.

## Esito e correzione da applicare

Non sono state trovate chiavi segrete o password reali nei file e nelle versioni Git locali controllate. È stato invece riprodotto un problema di autorizzazione nella rigenerazione degli inviti, corretto dalla migrazione `202612130003_lock_claimed_invitations.sql`.

**La correzione è verificata localmente; il database remoto richiede ancora l'esecuzione di quel solo file nell'SQL Editor di Supabase.** I primi due file SQL non vanno eseguiti di nuovo. La funzione Edge già pubblicata non richiede modifiche per questa correzione.

Prima della correzione, il creatore dell'evento poteva chiamare direttamente `mint_invite` per un partecipante già associato, scollegarne l'account e trasferirne il posto a un account diverso tramite il nuovo invito. Questo poteva esporre wishlist e destinatario dell'estrazione di quel partecipante. L'interfaccia nascondeva il pulsante, ma non era una protezione sufficiente.

Ora il database respinge la rigenerazione se esiste già un account associato, sia prima sia dopo l'estrazione. Il controllo mantiene il blocco sull'evento mentre verifica e genera l'invito, impedendo che un'accettazione contemporanea aggiri il controllo. È ancora possibile sostituire un invito non accettato. Per un account già associato si usa il recupero password.

## Controlli effettuati

- Scansionati tutti i 5 commit e 118 contenuti di file distinti raggiungibili dai riferimenti Git locali al momento della revisione. Cercati token GitHub, JWT, chiavi Supabase segrete, chiavi private e URL di database contenenti credenziali. Nessuna corrispondenza. Le email rilevate sono indirizzi fittizi nei test. `.env.local` è escluso da Git e non compare nella cronologia controllata.
- Verificati rendering React e link delle wishlist: i testi non vengono inseriti come HTML, i link accettano solo HTTP/HTTPS e le nuove schede usano `noopener noreferrer`. Nessun caricamento di immagini o richieste server agli URL inseriti dagli utenti.
- Verificati i confini di accesso delle funzioni SQL: account verificato obbligatorio, controllo dell'appartenenza all'evento e del creatore, nessun accesso diretto alle tabelle per i browser. Inviti e abbinamenti sono nello schema privato. Ogni partecipante riceve solo la propria wishlist e quella del proprio destinatario.
- La funzione Edge verifica il bearer token con `auth.getUser`. La chiave con privilegi di amministrazione è letta solo dall'ambiente server per salvare l'estrazione; il frontend usa solo la chiave pubblicabile. I link di invito usano token casuali da 32 byte; il database conserva l'hash, con scadenza e uso singolo.
- Verifica reale senza login: `santa_snapshot` e le quattro tabelle pubbliche dell'app rispondono 401, codice 42501. Il controllo delle tabelle usa `limit=0`, senza scaricare dati. L'endpoint della funzione risponde 405 alla richiesta GET, come previsto.
- `npm audit --omit=dev`: nessuna vulnerabilità nota segnalata nelle dipendenze di produzione alla data della verifica.
- Aggiunto un test che riproduceva il problema prima della correzione; ora verifica il blocco della sostituzione dell'account e la conservazione di accesso, wishlist e destinatario. Verificati anche inviti sostituiti, scaduti e tentativi di acquisire due identità.
- Verifica finale locale: 31 test superati, controlli TypeScript e compilazione di produzione riusciti.

## Cosa diventa pubblico e limiti della verifica

Un repository pubblico espone codice, cronologia, documentazione e immagini della demo. I nomi e i desideri di esempio sono fittizi. La documentazione contiene il nome del repository, il riferimento pubblico del progetto Supabase e un percorso locale Windows con il nome dell'utente; non sono credenziali. I dati reali dell'app restano in Supabase.

La chiave `sb_publishable_...` è progettata per essere visibile nel sito: l'accesso ai dati dipende dall'account e dai controlli del database, non dalla segretezza di questa chiave. [Documentazione Supabase](https://supabase.com/docs/guides/getting-started/api-keys).

Gli altri partecipanti dello stesso evento vedono nomi, soprannomi, conferme, luogo e note dell'evento: è il comportamento previsto. Chi possiede un invito non ancora accettato può reclamarne il posto con un account verificato; i link vanno quindi inviati al destinatario corretto. Il titolare del progetto Supabase conserva accesso amministrativo al database, inclusi gli abbinamenti.

La revisione non è una garanzia assoluta di assenza di vulnerabilità. I controlli con account autenticati sono stati eseguiti sul database di test, non con account reali sul progetto remoto. Non sono stati verificati eventuali file o log presenti soltanto su GitHub, impostazioni private della dashboard, SMTP, backup o protezioni degli account GitHub/Supabase. Il registro npm segnala solo vulnerabilità note.
