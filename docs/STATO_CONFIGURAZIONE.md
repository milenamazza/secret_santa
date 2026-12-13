# Collegamento del progetto

Progetto Supabase: xwszbumyiiqvscdlyfbb.

- Codice caricato dall'utente su GitHub: milenamazza/secret_santa.
- Entrambe le migrazioni SQL eseguite dall'utente.
- Email e password configurati; verifica della conferma email attiva.
- Site URL e Redirect URL impostati dall'utente all'indirizzo pubblico previsto.
- URL e chiave pubblicabile salvati in .env.local, escluso da Git.
- Verifica diretta effettuata: Auth risponde correttamente, registrazione abilitata e conferma email richiesta.
- La lettura dello snapshot senza login è respinta dal database.
- La funzione santa non è ancora distribuita: l'endpoint restituisce NOT_FOUND.

Il prossimo passaggio è distribuire santa dall'editor di Supabase. Il file unico per l'editor è docs/santa-da-incollare.ts, generato dai sorgenti con:

```text
node scripts/prepare-dashboard.mjs https://milenamazza.github.io/secret_santa/
```

Il file contiene già l'indirizzo pubblico come valore predefinito. Il segreto SITE_URL, se presente sul progetto, ha precedenza su quel valore.

Nel pannello della funzione disattivare Verify JWT with legacy secret: la funzione verifica autonomamente il bearer token con auth.getUser e controlla i permessi nel database.

Restano inoltre da configurare le variabili GitHub Actions, pubblicare Pages e verificare l'invio delle email agli account di famiglia.
