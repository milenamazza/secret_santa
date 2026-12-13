# Secret Santa tra cugini — Piano di realizzazione

Stato: **proposta approvata; implementazione locale realizzata**. Ultimo aggiornamento: 13 dicembre 2026.

L'utente ha autorizzato esplicitamente l'avanzamento autonomo, comprese le revisioni fra le fasi, e ha richiesto una canzoncina natalizia di sottofondo. Le approvazioni intermedie previste nella proposta originale sono quindi sostituite dai controlli autonomi documentati in questa sessione. Il sito verrà rivisto dall'utente al suo ritorno.

Situazione attuale: interfaccia e demo complete, migrazione e funzioni Supabase implementate e verificate localmente, istruzioni e workflow GitHub pronti. Restano da collegare gli account del proprietario e da verificare i flussi sul backend reale prima della pubblicazione. Vedere [docs/CONSEGNA.md](docs/CONSEGNA.md).

## 1. Obiettivo

Realizzare una piccola web app privata di famiglia per organizzare il Secret Santa, comoda soprattutto da telefono e riutilizzabile ogni Natale.

Il codice sarà conservato su GitHub. I dati dei partecipanti e gli abbinamenti resteranno nel backend, separati dal repository.

Lavoriamo per fasi verificabili. Per l'attuale sessione, su autorizzazione dell'utente, le revisioni sono autonome; al suo ritorno saranno disponibili interfaccia, anteprime e risultati dei controlli. Questo documento viene aggiornato con decisioni e avanzamento.

## 2. Esperienza proposta

Scelgo come base la modalità **partecipativa con inviti personali**.

1. Tu accedi come organizzatore e crei l'evento: titolo, anno, budget, data dello scambio ed eventuali indicazioni.
2. Inserisci i cugini, compreso te stesso se partecipi, e generi un invito per ciascuno.
3. Condividi manualmente ogni link su WhatsApp.
4. Ogni cugino apre il proprio invito, conferma la partecipazione e completa profilo e wishlist.
5. Tu controlli le adesioni, imposti le esclusioni e avvii l'estrazione.
6. Ogni partecipante apre un regalo virtuale e scopre esclusivamente a chi deve fare il regalo, con la relativa wishlist.
7. L'evento rimane consultabile fino allo scambio. Un nuovo anno crea un nuovo evento, senza sovrascrivere quello precedente.

Proposta di regole iniziali: almeno tre partecipanti confermati, nessuna autoassegnazione, un regalo fatto e uno ricevuto a testa. La data dell'estrazione è gestita dall'organizzatore; non prevediamo un avvio automatico nella prima versione.

## 3. Pagine e contenuti

| Pagina               | Contenuto principale                                                                                      |
| -------------------- | --------------------------------------------------------------------------------------------------------- |
| Benvenuto e invito   | Presentazione dell'evento, conferma della propria identità, accettazione o errore di invito scaduto/usato |
| Il villaggio         | Countdown, budget, data dello scambio, indicazioni e avanzamento delle adesioni                           |
| Gli elfi di famiglia | Nomi, avatar e stato di partecipazione dei cugini dello stesso evento                                     |
| Il mio profilo       | Soprannome, avatar, conferma della partecipazione e wishlist modificabile                                 |
| Il mio regalo        | Rivelazione del destinatario, wishlist e preferenze della persona estratta                                |
| Organizzazione       | Impostazioni, partecipanti, inviti, esclusioni, riepilogo di preparazione ed estrazione                   |

Navigazione semplice da telefono: Villaggio, Elfi, Regalo e Profilo. L'organizzatore avrà anche l'accesso alla gestione. Testi e messaggi saranno in italiano.

## 4. Direzione grafica proposta

Tema: **il villaggio degli elfi di famiglia**.

- Verde abete, rosso caldo e avorio, con piccoli dettagli dorati.
- Schede dei cugini, illustrazioni natalizie e un pacco regalo da aprire.
- Atmosfera simpatica e familiare; testi leggibili e pulsanti comodi da telefono.
- Animazioni brevi, con rispetto della preferenza di movimento ridotto.
- Avatar dimostrativi nella prima fase. Foto e trasformazioni in elfi si definiscono dopo aver approvato lo stile.

La prima proposta visiva userà nomi e contenuti fittizi, chiaramente riconoscibili come demo. Nome definitivo del sito, persone reali, budget e date saranno configurabili, senza inventare dati di famiglia.

## 5. Prima versione e sviluppi successivi

### Inclusi nella prima versione

- Un organizzatore per evento, che può anche partecipare al gioco.
- Creazione dell'evento e gestione dei partecipanti.
- Inviti personali, conferma e recupero dell'accesso.
- Profilo, avatar di base e wishlist testuale con eventuali link.
- Esclusioni impostabili prima dell'estrazione.
- Estrazione segreta sul backend, protetta dai doppi avvii.
- Visualizzazione del proprio destinatario e della sua wishlist.
- Interfaccia per telefono e computer, gestione degli errori e pubblicazione.
- Dati organizzati per evento, per supportare le edizioni future.

### Da aggiungere dopo

- Messaggi anonimi, giochi e notifiche.
- Stato del regalo acquistato/impacchettato.
- Album di famiglia e rivelazione pubblica a fine evento.
- Evitare automaticamente gli abbinamenti dell'anno precedente.
- Generazione automatica delle foto in versione elfo.
- Pannello per duplicare un'edizione e importare i partecipanti dell'anno passato.

Caricare un avatar già pronto e generare una trasformazione con AI sono funzionalità diverse: la generazione delle immagini non è una dipendenza del primo rilascio.

## 6. Architettura proposta

| Componente          | Scelta                                        | Ruolo                                                      |
| ------------------- | --------------------------------------------- | ---------------------------------------------------------- |
| Interfaccia         | React + TypeScript + Vite                     | Pagine, interazioni e struttura dell'app                   |
| Stile               | Tailwind CSS e componenti mirati              | Grafica coerente e adattamento agli schermi                |
| Repository          | GitHub                                        | Codice, documentazione e cronologia delle modifiche        |
| Hosting interfaccia | GitHub Pages                                  | Pubblicazione dei file del sito tramite GitHub Actions     |
| Backend             | Supabase                                      | Database PostgreSQL, autenticazione e funzioni lato server |
| Immagini            | Supabase Storage, se attiviamo il caricamento | Avatar con accessi limitati ai membri dell'evento          |

Flusso: **telefono → sito su GitHub Pages → API e autenticazione Supabase → database e immagini**.

La documentazione di [Vite per GitHub Pages](https://vite.dev/guide/static-deploy.html) descrive la pubblicazione con Actions e la configurazione del percorso del repository. Useremo una navigazione compatibile con l'hosting statico, verificando anche l'apertura diretta dei link ricevuti su WhatsApp.

La separazione dei dati sarà applicata nel database tramite permessi e Row Level Security, oltre ai controlli nelle funzioni server. Le chiavi privilegiate restano sul server e fuori dal repository, come previsto dalle [indicazioni Supabase sui segreti](https://supabase.com/docs/guides/functions/secrets).

Non promettiamo un costo fisso di zero euro: prima della pubblicazione controlleremo piani, limiti e condizioni effettivi degli account scelti. Nessun servizio a pagamento verrà attivato senza una tua scelta esplicita.

## 7. Accessi, inviti e riservatezza

### Organizzatore

Accesso con email e codice monouso, senza password da gestire. Il ruolo organizzatore viene assegnato sul backend: non basta indicare un'email o modificare un valore nel browser per ottenerlo.

### Cugini

Per mantenere l'esperienza senza email e password, propongo un link personale monouso che associa il partecipante a una sessione autenticata nel browser.

- Inviti casuali non indovinabili, con scadenza, revoca e verifica sul server; nel database si conserva l'hash del token.
- Il semplice caricamento del link non consuma l'invito: l'accettazione richiede un'azione esplicita, anche per evitare problemi con le anteprime di WhatsApp.
- Invito riscattato e associazione al partecipante vengono registrati insieme, evitando due utilizzi contemporanei.
- Una sessione priva di invito valido non può vedere gli eventi o i dati di famiglia.
- Dopo il riscatto, il token viene rimosso dall'indirizzo e non viene inserito nei log applicativi.
- Chi riceve un invito non ancora usato può accettarlo: per questo gli inviti vanno condivisi individualmente.

Supabase supporta [sessioni anonime autenticate](https://supabase.com/docs/guides/auth/auth-anonymous), ma cancellare i dati del browser o cambiare dispositivo fa perdere quell'accesso. Prevediamo quindi un recupero: l'organizzatore verifica chi lo richiede e rigenera l'invito, invalidando l'associazione precedente. Eventuali controlli antiabuso sull'autenticazione verranno configurati prima della pubblicazione.

Alternativa disponibile prima della fase 2: usare email e codice anche per i cugini. Semplifica il recupero su altri dispositivi, ma richiede l'email di ciascuno. La proposta di base rimane il link personale.

### Chi vede cosa

| Soggetto                       | Accesso previsto                                                                            |
| ------------------------------ | ------------------------------------------------------------------------------------------- |
| Visitatore senza invito        | Nessun dato di famiglia o abbinamento                                                       |
| Partecipante                   | Informazioni dell'evento, elenco degli elfi, proprio profilo e propria wishlist             |
| Partecipante dopo l'estrazione | Anche il proprio destinatario e la sua wishlist; nessun elenco completo degli abbinamenti   |
| Organizzatore nell'app         | Gestione dell'evento e delle adesioni; per il gioco ha gli stessi limiti di un partecipante |

La promessa è di riservatezza nell'app. Chi amministra tecnicamente il database dispone di accessi privilegiati; inoltre il recupero degli inviti si basa sulla fiducia nell'organizzatore. Non presentiamo quindi il sistema come segreto assoluto rispetto al proprietario dell'infrastruttura.

## 8. Dati e regole dell'estrazione

Modello realizzato: l'organizzatore unico ? memorizzato in `events.owner_id`; inviti e abbinamenti sono nello schema privato `private`. Il budget ? espresso in euro.

| Entità       | Dati e scopo                                                                      |
| ------------ | --------------------------------------------------------------------------------- |
| events       | Titolo, anno, budget, valuta, data e stato: preparazione, estratto, concluso      |
| participants | Evento, nome, soprannome, avatar, adesione e identità autenticata associata       |
| invitations  | Partecipante, hash del token, scadenza, riscatto e revoca                         |
| wishlists    | Desideri, interessi, cose da evitare e link, separati dai dati visibili al gruppo |
| exclusions   | Coppie donatore/destinatario vietate nello stesso evento                          |
| assignments  | Donatore e destinatario, con vincoli di unicità per evento                        |

Gli identificativi di autenticazione e i dati degli inviti non saranno esposti nell'elenco degli elfi. I partecipanti potranno modificare solo i campi consentiti del proprio profilo, senza cambiare ruolo, evento o identità associata.

Prima dell'estrazione il server verifica partecipanti confermati e fattibilità delle esclusioni. L'interfaccia chiarirà se un'esclusione vale in un solo verso o in entrambi.

L'estrazione dovrà:

1. Usare casualità sicura e produrre un abbinamento valido per ogni partecipante.
2. Impedire autoassegnazioni, destinatari duplicati e coppie escluse.
3. Salvare tutti gli abbinamenti e lo stato dell'evento in un'unica transazione.
4. Gestire richieste simultanee e tentativi ripetuti senza una seconda estrazione.
5. Fallire senza modificare i dati se non esiste una soluzione o se l'elaborazione non si completa.
6. Restituire alla schermata organizzatore solo l'esito, senza inviare tutti gli abbinamenti al browser.

Dopo l'estrazione si bloccano elenco dei partecipanti ed esclusioni. Le wishlist restano modificabili. La prima versione non avrà un pulsante per rifare l'estrazione; l'animazione del regalo rivela un risultato già salvato, non effettua una nuova estrazione.

## 9. Realizzazione in cinque fasi

### Fase 1 — Prototipo navigabile e proposta grafica

**Realizzo:** progetto React/TypeScript, navigazione e schermate principali con dati demo; villaggio, elfi, profilo, regalo e pannello organizzatore. Inserisco anche gli stati prima e dopo l'estrazione.

**Ti mostro:** un sito avviabile in locale su cui provare stile e percorso utente.

**Verifico:** build, navigazione, leggibilità su telefono e computer, pulsanti e stati demo. Qualunque simulazione è indicata come tale e non viene usata con inviti o dati reali.

**Tu approvi:** stile, organizzazione delle pagine e percorso dei cugini.

### Fase 2 — Backend, inviti e organizzazione reale

**Realizzo:** schema e migrazioni del database, permessi, accesso organizzatore, creazione evento, partecipanti, adesioni, inviti e recupero. Collego le schermate ai dati persistenti.

**Ti mostro:** un evento di prova con due browser o sessioni separati e inviti realmente utilizzabili.

**Verifico:** inviti scaduti/usati/revocati, doppio riscatto, persistenza dopo il ricaricamento e impossibilità di leggere o modificare dati altrui anche chiamando direttamente le API. Le vecchie sessioni perdono i permessi dopo un recupero.

**Dipendenza:** disponibilità di un progetto Supabase di sviluppo; fino a quel momento preparo file e configurazione senza inventare credenziali.

**Tu approvi:** funzionamento degli accessi e della gestione dell'evento.

### Fase 3 — Estrazione segreta e wishlist

**Realizzo:** wishlist persistente, esclusioni, controlli di preparazione, estrazione sul server e rivelazione individuale con wishlist del destinatario.

**Ti mostro:** un Secret Santa completo con partecipanti fittizi, dall'adesione alla scoperta del destinatario.

**Verifico:** invarianti dell'estrazione su più gruppi e combinazioni di esclusioni; configurazioni impossibili; richieste ripetute e simultanee; nessun salvataggio parziale. Controllo con identità diverse che nessuno possa ottenere gli abbinamenti o le wishlist non autorizzate tramite API.

**Tu approvi:** regole del gioco, informazioni mostrate e rivelazione.

### Fase 4 — Avatar, rifiniture e prova generale

**Realizzo:** scelta di avatar natalizi, caricamento di immagini già pronte se confermato, rifiniture grafiche, animazioni, messaggi di errore e stati di caricamento/vuoto.

**Ti mostro:** una versione completa da provare come organizzatore e come cugino.

**Verifico:** intero flusso su telefono e computer, navigazione da tastiera, movimento ridotto, apertura dei link, separazione degli eventi e accessi alle immagini. Se abilitiamo gli upload, verifico formati e limiti di dimensione.

**Tu approvi:** versione candidata alla pubblicazione e contenuti di famiglia da usare.

### Fase 5 — GitHub e pubblicazione

**Preparo:** README, istruzioni di configurazione, esempio delle variabili d'ambiente senza segreti, build e workflow di pubblicazione.

**Con il tuo via alla pubblicazione:** collego il repository scelto, configuro il backend di produzione e pubblico l'interfaccia su GitHub Pages. Gli inviti reali vengono generati solo dopo la verifica della versione pubblicata e vengono condivisi da te.

**Verifico:** build finale, assenza di segreti e dati personali nel repository e nel bundle, percorsi e collegamenti da WhatsApp, permessi del backend e un intero evento fittizio in produzione.

**Ti consegno:** indirizzo del sito, repository, procedura per gestire l'evento, indicazioni per backup e manutenzione e lista delle eventuali limitazioni residue.

**Dipendenze:** account GitHub e Supabase, scelta del repository e verifica dei relativi piani. Il codice del frontend può essere pubblico mentre i dati restano protetti nel backend; la visibilità del repository si decide prima di pubblicare.

## 10. Struttura realizzata del progetto

```text
secret_santa/
  PIANO.md
  README.md
  src/
    App.tsx               # Avvio, sessione e navigazione
    context.ts            # Stato condiviso dell'app
    types.ts              # Modello dei dati
    components/           # Componenti condivisi
    pages/                # Villaggio, elfi, regalo, profilo e organizzazione
    lib/                  # Client backend e utilità
    styles.css
  public/                 # Risorse generiche, mai foto private o inviti
  supabase/
    migrations/           # Schema, vincoli e permessi
    functions/            # Operazioni sensibili sul server
  tests/                  # Estrazione, autorizzazioni e flussi critici
  docs/                   # Configurazione, consegna e anteprime
  .env.example
  .github/workflows/
```

I test si concentrano sulle parti che possono compromettere il gioco o esporre dati: accessi, inviti, estrazione e persistenza. Le scelte puramente grafiche si verificano sul prototipo.

## 11. Decisioni approvate

L'utente ha approvato:

- Versione partecipativa con inviti personali, senza email obbligatoria per i cugini.
- Tema villaggio degli elfi, con personalizzazione delle foto successiva.
- React + Vite, GitHub Pages e Supabase.
- Avanzamento autonomo oltre la fase 1, con verifiche prima della revisione dell'utente.
- Musica natalizia di sottofondo, con controllo per attivarla, silenziarla e regolarne il volume.

Nomi, budget, date e luogo usati nella demo sono fittizi e configurabili. Non sono stati creati database remoti né pubblicati inviti reali: mancano gli account del proprietario.

## 12. Avanzamento

Revisione del 13 dicembre 2026: su richiesta dell'utente, sostituiti i testi promozionali con una prima proposta più ironica, documentata in `docs/TESTI_DA_RIVEDERE.md`. Luogo e messaggio dell'evento sono già modificabili dalle impostazioni. Aggiunta una guida semplice a salvataggio e pubblicazione; conservata la versione precedente in Git.

- [x] Lettura del contesto e controllo della cartella esistente, risultata vuota.
- [x] Stesura del piano.
- [x] Approvazione della proposta e autorizzazione a procedere autonomamente.
- [x] Fase 1 — Interfaccia e demo navigabile.
- [x] Fase 2 — Accessi e organizzazione: codice e verifiche locali.
- [x] Fase 3 — Estrazione e wishlist: codice e verifiche locali.
- [x] Fase 4 — Avatar illustrati, musica e verifica dell'interfaccia.
- [x] Fase 5 — Documentazione e workflow di pubblicazione preparati; repository Git locale inizializzato.
- [ ] Configurazione del progetto Supabase e dell'autenticazione negli account del proprietario.
- [ ] Prova integrata di Auth, email, inviti ed Edge Functions sul progetto reale.
- [ ] Repository remoto GitHub e pubblicazione, con verifica finale dell'evento fittizio online.
