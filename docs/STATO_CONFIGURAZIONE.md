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

Le due variabili GitHub Actions sono state aggiunte dall'utente. Pages non è ancora attivo: il repository privato richiede un piano compatibile oppure il passaggio a pubblico.

Prima della pubblicazione resta da eseguire nell'SQL Editor SOLO 202612130003_lock_claimed_invitations.sql. La correzione impedisce al creatore di scollegare un account già associato rigenerandone l'invito; è stata verificata localmente, ma non è ancora applicata al database remoto. Resoconto: SICUREZZA.md.

Per aggiornare in seguito quick-function, il file unico per l'editor è docs/santa-da-incollare.ts, generato dai sorgenti con:

```text
node scripts/prepare-dashboard.mjs https://milenamazza.github.io/secret_santa/
```

Il file contiene già l'indirizzo pubblico come valore predefinito. Il segreto SITE_URL, se presente sul progetto, ha precedenza su quel valore.

Nel pannello della funzione disattivare Verify JWT with legacy secret: la funzione verifica autonomamente il bearer token con auth.getUser e controlla i permessi nel database.

Restano inoltre da pubblicare Pages e verificare l'invio delle email agli account di famiglia.
