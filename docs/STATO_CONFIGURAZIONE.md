# Collegamento del progetto

Aggiornamento del 14 dicembre: segnalata schermata bianca. Le richieste dirette hanno trovato HTML pubblico di 0 byte (HTTP 200, cache 600 secondi), nonostante il sorgente e la build locale fossero validi. Sono stati aggiunti recupero dell'avvio e verifiche dell'HTML prima e dopo la pubblicazione. Dettagli in CACHE_E_AVVIO.md. La conferma della nuova pubblicazione va verificata sul sito pubblico dopo il push.

Progetto Supabase: xwszbumyiiqvscdlyfbb.

- Codice caricato dall'utente su GitHub: milenamazza/secret_santa.
- Entrambe le migrazioni SQL eseguite dall'utente.
- Email e password configurati; verifica della conferma email attiva.
- Site URL e Redirect URL impostati dall'utente all'indirizzo pubblico previsto.
- URL e chiave pubblicabile salvati in .env.local, escluso da Git.
- Verifica diretta effettuata: Auth risponde correttamente, registrazione abilitata e conferma email richiesta.
- La lettura dello snapshot senza login è respinta dal database.
- La funzione è pubblicata come quick-function. L'endpoint risponde ed è stato verificato in sola lettura; il frontend usa ora questo nome.

Le due variabili GitHub Actions sono state aggiunte dall'utente. GitHub Actions è la sorgente di Pages e la pubblicazione è stata verificata direttamente sul sito pubblico.

Verifica diretta del sito: risponde 200, ma contiene ancora il bundle precedente ai codici condivisi e all'eliminazione. L'ultima pubblicazione riuscita è del commit 9a11cb1 (run 49148002840). La pubblicazione era solo manuale: il workflow è stato aggiornato per pubblicare automaticamente i nuovi commit su main dopo il superamento dei test. Resta disponibile anche Run workflow. Il controllo si può ripetere con `node scripts/check-publication.mjs`.

Problema risolto: il primo tentativo aggiornato era bloccato da una vecchia pubblicazione Pages ancora indicata come in corso. È stata annullata tramite l'API ufficiale nel workflow, usando il solo token di GitHub Actions; il passaggio temporaneo di recupero è stato poi rimosso. Il run 49152303758 del commit 5cbe9e9 è riuscito. Il sito pubblico risponde 200 con il bundle index-u_bJMqBp.js, che contiene sia il codice condiviso sia l'eliminazione ed è collegato al Supabase corretto. Per attendere una pubblicazione si può usare `node scripts/check-publication.mjs --watch`.

L'utente ha già registrato due account. Il nuovo codice condiviso li conserva, insieme a partecipanti, wishlist ed estrazioni. Per attivarlo resta da eseguire SOLO 202612130004_event_codes.sql nell'SQL Editor, aggiornare il codice di quick-function e avviare la pubblicazione del sito. La 004 include la protezione degli account della 003, la cui esecuzione remota non è stata confermata: non occorre eseguirla separatamente. I passaggi sono in AGGIORNAMENTO_CODICE_CONDIVISO.md.

È pronta anche l'eliminazione delle campagne, riservata al creatore, con conferma del nome. Dopo 004 va eseguita 202612130005_delete_event.sql. Nessuno di questi file elimina eventi durante l'installazione. Non è confermata l'esecuzione remota di 004 o 005; aggiornamento della funzione Edge e pubblicazione possono essere effettuati una volta sola per entrambe le modifiche.

Per aggiornare in seguito quick-function, il file unico per l'editor è docs/santa-da-incollare.ts, generato dai sorgenti con:

```text
node scripts/prepare-dashboard.mjs https://milenamazza.github.io/secret_santa/
```

Il file contiene già l'indirizzo pubblico come valore predefinito. Il segreto SITE_URL, se presente sul progetto, ha precedenza su quel valore.

Nel pannello della funzione disattivare Verify JWT with legacy secret: la funzione verifica autonomamente il bearer token con auth.getUser e controlla i permessi nel database.

Resta da verificare l'invio delle email agli account di famiglia. L'esecuzione delle migrazioni recenti e l'aggiornamento della funzione Edge non sono stati confermati esplicitamente dall'utente; la verifica della versione pubblicata riguarda il frontend.

Nuovo problema segnalato: durante la registrazione altri utenti vedono il messaggio di attesa. Il vecchio frontend mostrava lo stesso "un minuto" sia per il limite di invio email sia per il limite di richieste. I messaggi sono stati distinti e verificati con tre prove browser simulate (quota email, quota richieste, indirizzo non autorizzato), senza inviare email o creare account reali. Lo stato SMTP non è ancora noto: l'utente ha confermato soltanto di avere effettuato l'accesso prima delle modifiche, cosa che non verifica la consegna delle email di registrazione. Il prossimo passaggio è controllare `/auth/smtp` nel pannello del progetto.
