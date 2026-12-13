# Consegna — Casa degli Elfi

Data: 13 dicembre 2026. Sviluppo svolto autonomamente su autorizzazione dell'utente.

Revisione successiva: applicata una prima proposta di testi ironici, con confronto numerato in [TESTI_DA_RIVEDERE.md](TESTI_DA_RIVEDERE.md). Verificata anche la personalizzazione di luogo e messaggio con persistenza dopo il ricaricamento. Codice salvato in Git prima e dopo la revisione; guida semplice a pubblicazione e copie del progetto in [ONLINE_E_SALVATAGGIO.md](ONLINE_E_SALVATAGGIO.md).

## Cosa puoi guardare

L'anteprima locale è disponibile avviando `npm.cmd run dev` dalla cartella del progetto e aprendo **http://127.0.0.1:5173/**.

Sono pronte le cinque sezioni principali: Villaggio, Elfi, Regalo, Profilo e Organizzazione. La demo conserva le modifiche in questo browser e consente di provare l'intero gioco con partecipanti fittizi. Il comando **Demo interattiva** permette di cambiare persona e ripristinare lo stato iniziale.

Anteprime salvate:

- [Villaggio su computer](screenshots/village-desktop.png)
- [Villaggio su telefono](screenshots/village-mobile.png)
- [Rivelazione del destinatario](screenshots/regalo-desktop.png)

La musica è una versione strumentale di Jingle Bells sintetizzata nel browser. Parte al primo gesto consentito dal browser, continua durante la navigazione fra le pagine e offre interruttore e volume. Se disattivata, la preferenza viene ricordata. La scheda nascosta sospende l'audio.

## Implementazione consegnata

- Frontend React, TypeScript, Vite e Tailwind, con grafica e avatar originali.
- Demo locale completa e separata dal backend reale.
- Accesso email dell'organizzatore, inviti personali per i partecipanti e recupero tramite rigenerazione.
- Creazione e gestione degli eventi, partecipazione, profili, wishlist ed esclusioni.
- Matching sul server con casualità Web Crypto, salvataggio atomico, controllo della revisione e blocco delle estrazioni successive.
- Database con dati privati, ruoli e autorizzazioni verificate dalle funzioni di lettura e scrittura.
- Supporto opzionale a Turnstile per gli accessi, da abilitare negli account prima dell'uso online.
- Repository Git locale sul ramo `main`, file di configurazione di esempio, istruzioni, controlli automatici e workflow di pubblicazione GitHub Pages.

## Verifiche

| Controllo                                                                            | Esito       |
| ------------------------------------------------------------------------------------ | ----------- |
| TypeScript frontend, funzioni server e strumenti/test                                | Superato    |
| Migrazione SQL applicata a un PostgreSQL incorporato PGlite                          | Superata    |
| Test algoritmo, limiti, esclusioni e link wishlist                                   | 5 superati  |
| Test database su ruoli, inviti, riservatezza, transazioni e revisioni                | 14 superati |
| Test handler server su autenticazione, origine, input, hash e autore dell'estrazione | 8 superati  |
| Test browser del flusso completo e della persistenza                                 | Superato    |
| Test browser mobile, preferenza audio e finestre accessibili                         | Superato    |
| Test browser di creazione evento e blocco degli inviti nella demo                    | Superato    |
| Controlli automatici di accessibilità delle cinque pagine                            | Superati    |
| Build di produzione                                                                  | Superata    |

Totale: **27 test di logica/server/database e 4 prove browser**. Le verifiche di accessibilità sono automatiche e non equivalgono a una certificazione o a una prova completa con lettori di schermo.

I test dell'handler eseguono il codice della funzione in un ambiente di test, con servizi Auth/API simulati. I test SQL applicano realmente schema e permessi a PGlite. Non è stato eseguito il runtime hosted di Supabase, né sono state inviate email reali. Docker è presente sul computer ma il relativo servizio non era avviato; non è stato modificato.

## Ciò che manca per usarlo con i cugini

Serve un progetto **Supabase nel tuo account**, con URL e chiave pubblicabile. Non devi disegnare o creare a mano le tabelle: la migrazione è già pronta.

Occorre poi configurare Auth, applicare la migrazione e distribuire la funzione server. Prima degli inviti reali va provato un evento fittizio con tre sessioni sul progetto reale. Per l'indirizzo pubblico occorre anche il repository GitHub del proprietario.

La procedura è in [CONFIGURAZIONE.md](CONFIGURAZIONE.md). I servizi esterni non sono stati creati né collegati perché in questa sessione non erano disponibili gli account e la configurazione del proprietario. La CLI GitHub non è installata; non è stato creato un repository remoto.

## Limiti intenzionali della prima versione

- Avatar illustrati selezionabili; foto personali, upload e trasformazioni AI da aggiungere in seguito.
- Nessuna chat anonima, album, notifica automatica o esclusione automatica degli abbinamenti dell'anno scorso.
- Un organizzatore per evento, massimo 80 partecipanti, almeno tre confermati per estrarre.
- Budget in euro interi. Nessun acquisto e nessun servizio a pagamento attivato.
- Il cambio di browser richiede un nuovo invito per il partecipante senza email.
- L'app nasconde gli altri abbinamenti anche all'organizzatore, ma il proprietario tecnico del database ha poteri privilegiati.
- Gli eventi demo non vengono importati nel database reale.

## Da dove riprendere

Prima rivedi lo stile e i percorsi nella demo. Possiamo quindi collegare Supabase, provare le tre identità fittizie nel backend reale e completare la pubblicazione. Le foto dei cugini potranno sostituire gli avatar quando avremo deciso insieme come prepararle.
