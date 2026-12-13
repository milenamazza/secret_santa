# Collegamento del progetto

Progetto Supabase: xwszbumyiiqvscdlyfbb.

- Codice caricato dall'utente su GitHub: milenamazza/secret_santa.
- Entrambe le migrazioni SQL eseguite dall'utente.
- Email e password configurati; verifica della conferma email attiva.
- Site URL e Redirect URL impostati dall'utente all'indirizzo pubblico previsto.
- URL e chiave pubblicabile salvati in .env.local, escluso da Git.
- Verifica diretta effettuata: Auth risponde correttamente, registrazione abilitata e conferma email richiesta.
- La lettura dello snapshot senza login è respinta dal database.
- La funzione è pubblicata come quick-function. L'endpoint risponde ed è stato verificato in sola lettura; il frontend usa ora questo nome.

Le due variabili GitHub Actions sono state aggiunte dall'utente. L'utente ha selezionato GitHub Actions come sorgente di Pages; l'esito della pubblicazione non è ancora stato verificato.

Verifica diretta del sito: risponde 200, ma contiene ancora il bundle precedente ai codici condivisi e all'eliminazione. L'ultima pubblicazione riuscita è del commit 9a11cb1 (run 49148002840). La pubblicazione era solo manuale: il workflow è stato aggiornato per pubblicare automaticamente i nuovi commit su main dopo il superamento dei test. Resta disponibile anche Run workflow. Il controllo si può ripetere con `node scripts/check-publication.mjs`.

L'utente ha già registrato due account. Il nuovo codice condiviso li conserva, insieme a partecipanti, wishlist ed estrazioni. Per attivarlo resta da eseguire SOLO 202612130004_event_codes.sql nell'SQL Editor, aggiornare il codice di quick-function e avviare la pubblicazione del sito. La 004 include la protezione degli account della 003, la cui esecuzione remota non è stata confermata: non occorre eseguirla separatamente. I passaggi sono in AGGIORNAMENTO_CODICE_CONDIVISO.md.

È pronta anche l'eliminazione delle campagne, riservata al creatore, con conferma del nome. Dopo 004 va eseguita 202612130005_delete_event.sql. Nessuno di questi file elimina eventi durante l'installazione. Non è confermata l'esecuzione remota di 004 o 005; aggiornamento della funzione Edge e pubblicazione possono essere effettuati una volta sola per entrambe le modifiche.

Per aggiornare in seguito quick-function, il file unico per l'editor è docs/santa-da-incollare.ts, generato dai sorgenti con:

```text
node scripts/prepare-dashboard.mjs https://milenamazza.github.io/secret_santa/
```

Il file contiene già l'indirizzo pubblico come valore predefinito. Il segreto SITE_URL, se presente sul progetto, ha precedenza su quel valore.

Nel pannello della funzione disattivare Verify JWT with legacy secret: la funzione verifica autonomamente il bearer token con auth.getUser e controlla i permessi nel database.

Restano inoltre da pubblicare Pages e verificare l'invio delle email agli account di famiglia.
