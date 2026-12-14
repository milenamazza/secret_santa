# Casa degli Elfi

Secret Santa tra cugini, con account email e password.

## Avvio locale

Richiede Node.js 24. Apri **AVVIA_SITO.cmd** su Windows oppure esegui:

```powershell
npm.cmd ci
npm.cmd run dev
```

Apri **http://127.0.0.1:5173/**. Senza configurazione parte la demo con persone fittizie, salvata nel browser. **Accedi** mostra le schermate account; per gli account reali serve Supabase. Non viene simulata una protezione tramite password nel browser.

## Navigazione

- **Natale**: data, budget, luogo, partecipazione ed elenco degli elfi.
- **Il mio regalo**: destinatario segreto e sua wishlist.
- **Profilo**: avatar, nome, wishlist e account.
- **Organizza**, visibile solo al creatore dell'evento: elfi, inviti, coppie escluse, impostazioni ed estrazione.

Gli elfi non hanno più una pagina separata. Il menu è sempre visibile, anche su telefono. La musica natalizia si controlla dall'icona nell'intestazione; il volume compare al passaggio del mouse o al focus. Si ferma quando la scheda è nascosta.

## Accessi e inviti

Tutti usano **email e password**, senza Google. L'account permette di rientrare da un altro browser o dispositivo e dispone di recupero password.

Il creatore trova un **codice condiviso** in Organizza e invia a tutti lo stesso codice e il link del sito. Chi entra accede o si registra, inserisce il codice e il proprio nome: viene aggiunto al gruppo e confermato. Per gli ingressi successivi bastano le credenziali. Il creatore può cambiare il codice; chi è già nel gruppo conserva il proprio posto. Le nuove iscrizioni si chiudono con l'estrazione.

I vecchi inviti personali restano compatibili. Il codice non permette di prendere il posto di una persona già presente. I nomi preparati a mano senza account si possono rimuovere prima dell'estrazione per consentire l'iscrizione autonoma. La password dimenticata si recupera dalla schermata di accesso; non occorre un nuovo codice.

## Coppie escluse

Solo il creatore può scegliere, per esempio, **Sofia ↔ Luca**. Il divieto vale in entrambi i versi. La riga compare una sola volta e la rimozione elimina entrambi i divieti in un'unica transazione.

Il backend verifica il ruolo del creatore, non soltanto l'interfaccia. Dopo l'estrazione partecipanti ed esclusioni sono bloccati. Se le regole rendono impossibile il sorteggio, non viene salvato alcun abbinamento.

## Eliminare un Secret Santa

Solo il creatore può usare **Organizza → Impostazioni → Elimina Secret Santa**, confermando il nome esatto dell'evento. L'eliminazione definitiva rimuove partecipanti, wishlist, inviti, codice, esclusioni e abbinamenti di quell'evento, anche dopo l'estrazione. Gli account e gli altri eventi restano validi. Richiede la migrazione 005 e la funzione Edge aggiornata.

## Database e pubblicazione

La guida aggiornata è [CONFIGURAZIONE.md](docs/CONFIGURAZIONE.md). Su un progetto nuovo si applicano le migrazioni nell'ordine dei nomi. Per il progetto già configurato segui [l'aggiornamento al codice condiviso](docs/AGGIORNAMENTO_CODICE_CONDIVISO.md).

Il frontend usa soltanto URL e chiave pubblicabile. La chiave server non va mai nelle variabili VITE o nel repository. La migrazione aggiuntiva sostituisce gli accessi anonimi con account verificati e conserva i precedenti controlli sui dati.

Il progetto è predisposto per GitHub Pages. I workflow non pubblicano il database: migrazioni, Auth, email e funzione server devono essere configurati separatamente.

## Verifiche

L'avvio recupera automaticamente una volta gli asset iniziali mancanti dopo un aggiornamento. La pubblicazione controlla anche che il sito pubblico serva HTML completo e la versione prevista. Dettagli e limiti in [CACHE_E_AVVIO.md](docs/CACHE_E_AVVIO.md).

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run test:browser
npm.cmd run build
```

I test SQL applicano le migrazioni a PostgreSQL incorporato PGlite e verificano permessi, isolamento degli eventi, codici condivisi, inviti, esclusioni e transazioni. L'aggiornamento viene provato anche su un evento popolato con wishlist e abbinamenti già estratti. Non richiedono Docker.

I test browser verificano la demo e il client di autenticazione reale contro API di test simulate. Usano due server locali: 5173 per la demo e 5175 per il client con backend di test. Non creano account esterni né inviano email. Su Windows si usa Edge; in CI Chromium.

Playwright avvia i due server. Se li gestisci esternamente, imposta ELFI_EXTERNAL_SERVER=1 e avviali entrambi con i parametri descritti in playwright.config.ts. Il secondo processo Vite usa il flag applicativo --bypass-lock per permettere due anteprime dello stesso progetto. Le sue credenziali di test sono fittizie.

Prima dell'uso in famiglia rimane necessaria la prova integrata su Supabase hosted.

## Privacy

Le tabelle non sono accessibili direttamente dal client. Le funzioni SQL controllano account verificato, appartenenza e ruolo. Ogni partecipante riceve solo il proprio destinatario e le wishlist autorizzate; neppure il creatore riceve tutti gli abbinamenti dall'app.

Il matching è randomizzato con Web Crypto, senza promettere equiprobabilità fra tutte le soluzioni valide. Il salvataggio è atomico e protetto da lock e revisione. Il proprietario tecnico del database conserva i propri accessi privilegiati.

Gli avatar sono illustrazioni locali. Foto personali e generazione AI non sono incluse nella versione attuale.

## Documenti

- [Collegamento del database](docs/CONFIGURAZIONE.md)
- [Salvataggio e pubblicazione](docs/ONLINE_E_SALVATAGGIO.md)
- [Piano aggiornato](PIANO.md)
- [Consegna e verifiche](docs/CONSEGNA.md)
- [Testi e navigazione](docs/TESTI_DA_RIVEDERE.md)
- [Anteprima desktop](docs/screenshots/village-desktop.png)
- [Anteprima telefono](docs/screenshots/village-mobile.png)
- [Accesso](docs/screenshots/accesso.png)
