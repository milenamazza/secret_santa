# Casa degli Elfi

Il Secret Santa tra cugini: un villaggio natalizio privato, inviti personali, wishlist e un destinatario segreto per ciascuno.

## Provalo subito

Richiede Node.js 24 e npm. Da questa cartella:

```powershell
npm.cmd install
npm.cmd run dev
```

Apri **http://127.0.0.1:5173/**. Su altri sistemi puoi usare `npm` al posto di `npm.cmd`.

Su Windows puoi anche fare doppio clic su **AVVIA_SITO.cmd**, lasciando aperta la finestra mentre esplori il sito.

Senza configurazione Supabase parte una **demo interattiva**, con persone fittizie e dati salvati solo nel browser. Puoi provare profilo, wishlist, esclusioni, estrazione e rivelazione. Dal pulsante **Demo interattiva** puoi cambiare elfo, provare il ruolo partecipante o ripristinare tutto.

La demo non genera inviti reali e non sincronizza dati fra dispositivi. I link personali reali richiedono il backend.

## Cosa trovi

- Villaggio con countdown, budget, luogo dello scambio e avanzamento delle adesioni.
- Elenco degli elfi con ricerca e avatar personalizzabili.
- Profilo con partecipazione, soprannome e wishlist fino a dieci idee.
- Regalo da scartare per scoprire destinatario e wishlist autorizzata.
- Laboratorio dell'organizzatore: evento, partecipanti, inviti, esclusioni ed estrazione.
- Musica di Natale discreta, con interruttore e volume. La melodia di Jingle Bells è sintetizzata nel browser; non vengono scaricate registrazioni. L'audio parte al primo gesto consentito dal browser, si ferma quando la scheda è nascosta e rispetta la scelta di disattivarlo.
- Layout adattabile, navigazione da tastiera e rispetto del movimento ridotto.

Gli avatar sono illustrazioni originali generate dal codice. Il caricamento di foto e la trasformazione AI in elfi rimangono sviluppi futuri.

## Collegare i dati reali

Segui [CONFIGURAZIONE.md](docs/CONFIGURAZIONE.md). Occorre un progetto Supabase e, per la pubblicazione, un repository GitHub del proprietario.

Nella configurazione locale bastano URL del progetto e chiave **pubblicabile**. La chiave `service_role` non deve mai essere messa in una variabile `VITE_*`, nel frontend o nel repository.

Il frontend passa automaticamente dalla demo alla modalità reale quando sono presenti entrambe le variabili Supabase. Se il backend risponde con un errore, il sito mostra l'errore: non sostituisce i dati reali con quelli dimostrativi.

## Comandi di verifica

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run test:browser
npm.cmd run build
```

I test browser usano Microsoft Edge installato su Windows; in CI usano Chromium. Per un altro sistema operativo imposta `CI=1` e installa prima Chromium con `npx playwright install chromium`.

Se hai già avviato Vite sulla porta 5173, imposta `ELFI_EXTERNAL_SERVER=1` per eseguire i test senza far gestire il server a Playwright. I test avviano altrimenti il server automaticamente. In alcune esecuzioni protette su Windows la chiusura del processo server può richiedere l'interruzione manuale: usare il server esterno evita questa limitazione.

`npm test` usa un PostgreSQL incorporato PGlite per applicare la migrazione ed eseguire controlli effettivi su SQL, ruoli e permessi; non serve Docker. Questi test non sostituiscono la verifica finale di Auth, email ed Edge Functions su un progetto Supabase reale.

Le Edge Functions vengono anche controllate da TypeScript con dichiarazioni locali del runtime Deno. Il controllo statico non equivale a una prova del runtime Supabase distribuito.

## Architettura e privacy

React + TypeScript + Vite + Tailwind CSS, Supabase PostgreSQL/Auth/Edge Functions. Nessun sistema di analisi del traffico, nessuna libreria audio o risorsa grafica esterna. Se configuri Turnstile, viene caricato il relativo widget Cloudflare sulle sole schermate di accesso.

I dati di famiglia non sono leggibili direttamente dalle tabelle tramite il client. Le RPC controllano identità, appartenenza all'evento e ruoli, con RLS attiva e privilegi diretti revocati. La risposta di lettura comprende soltanto il proprio destinatario e le wishlist consentite. L'organizzatore non riceve l'elenco completo degli abbinamenti.

L'estrazione usa Web Crypto per randomizzare un matching bipartito, rispetta le esclusioni e trova una soluzione se esiste. Non promette probabilità identiche fra tutti gli abbinamenti validi. Salvataggio e cambio di stato avvengono insieme sotto lock; una revisione evita di usare dati cambiati durante il calcolo.

I link di invito hanno token casuali di 256 bit, hash SHA-256 nel database, scadenza di sette giorni e riscatto monouso. Generare un nuovo invito revoca il vecchio collegamento all'identità; il browser precedente perde l'accesso a quell'evento. L'accettazione richiede un clic e non è attivata dalle anteprime di WhatsApp.

La riservatezza è garantita rispetto agli altri utenti dell'app. Il proprietario del database ha poteri tecnici privilegiati e il recupero degli inviti si basa sulla fiducia nell'organizzatore. Una sessione partecipante è legata al browser: cambiando dispositivo o cancellando i dati occorre richiedere un nuovo invito.

## Documenti

- [Salvare e mettere online: percorso semplice](docs/ONLINE_E_SALVATAGGIO.md)
- [Testi ironici da rivedere, con confronto prima/dopo](docs/TESTI_DA_RIVEDERE.md)
- [Piano e avanzamento](PIANO.md)
- [Configurazione e pubblicazione](docs/CONFIGURAZIONE.md)
- [Consegna e verifiche](docs/CONSEGNA.md)
- [Anteprima desktop](docs/screenshots/village-desktop.png)
- [Anteprima telefono](docs/screenshots/village-mobile.png)

Il database reale, l'invio delle email e la pubblicazione esterna non sono configurati automaticamente: richiedono gli account del proprietario. Non occorre creare a mano singole tabelle: sono già descritte dalla migrazione SQL.
