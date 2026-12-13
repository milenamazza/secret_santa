# Salvare il progetto e metterlo online

## Il progetto è già salvato sul computer

La cartella è `C:\Users\milen\Desktop\random\secret_santa`.

Il codice è conservato anche nella cronologia Git locale: una versione prima della revisione dei testi e una dopo. Alla consegna viene creata inoltre una copia ZIP dei sorgenti nella cartella `random`, accanto a `secret_santa`.

Lo ZIP contiene codice, immagini dimostrative, documentazione e schema del database. Le librerie si reinstallano con `npm ci`; non occorre includere `node_modules`. Per riaprire il sito su questo computer basta `AVVIA_SITO.cmd`.

La demo salva luogo, messaggio e altre modifiche nel browser, separatamente dai file del progetto. Né il commit né lo ZIP salvano quei dati del browser. Quando colleghiamo Supabase, gli eventi reali saranno nel database e avranno un backup distinto dal codice.

## Cosa serve per l'indirizzo pubblico

Servono due servizi nel tuo account:

- **GitHub** conserva il codice. **GitHub Pages** pubblica l'interfaccia.
- **Supabase** conserva eventi, partecipanti, wishlist, inviti e abbinamenti e gestisce gli accessi.

Per GitHub Pages con GitHub Free il repository deve essere pubblico; la disponibilità per repository privati dipende dal piano. Il codice pubblico non rende pubblici i dati nel database: quelli restano protetti dagli accessi del backend. Vedi le [condizioni di GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).

## Il percorso, in ordine

1. **Crea un progetto Supabase.** Scegli il tuo account, un nome come `casa-degli-elfi` e la regione che preferisci. Conserva la password del database nel tuo gestore di password.
2. **Recupera URL e chiave pubblicabile.** Sono i due valori pubblici necessari a collegare il sito. Puoi comunicarmi questi valori; password, chiave segreta e `service_role` restano nel tuo account. La [guida Supabase per React](https://supabase.com/docs/guides/getting-started/quickstarts/reactjs) descrive questi parametri.
3. **Configuriamo il backend.** Applichiamo la migrazione SQL già pronta, attiviamo gli accessi email e tramite invito, distribuiamo la funzione `santa` e configuriamo email e verifica anti-bot. Non devi progettare tabelle o scrivere SQL.
4. **Crea un repository GitHub vuoto**, per esempio `casa-degli-elfi`. Non aggiungere README o altri file dal sito: li abbiamo già nel progetto. La scelta pubblico/privato deve essere compatibile con il piano Pages che vuoi usare.
5. **Carichiamo il progetto e pubblichiamo.** Colleghiamo il repository locale a quello remoto, inviamo i commit e impostiamo Pages su GitHub Actions. Aggiungiamo URL e chiave pubblicabile Supabase alle variabili Actions ed eseguiamo il workflow `Pubblica Casa degli Elfi`, già preparato.
6. **Facciamo una prova reale con tre identità fittizie.** Verifichiamo inviti, recupero, wishlist ed estrazione sul sito online. Poi crei l'evento vero e condividi gli inviti con i cugini.

L'indirizzo sarà del tipo `https://TUO_UTENTE.github.io/casa-degli-elfi/`. Un dominio personalizzato è facoltativo.

Prima di pubblicare aggiorniamo gli indirizzi in Supabase Auth e il valore server `SITE_URL` con l'URL definitivo, così inviti e accessi rimandano al sito giusto.

I passaggi tecnici e i comandi completi sono in [CONFIGURAZIONE.md](CONFIGURAZIONE.md). I servizi esterni non sono ancora collegati.

## Personalizzare luogo e messaggio

Apri **Organizzazione → Impostazioni**:

- **Dove ci troviamo**: nome del posto e, se serve, indirizzo. Compare nella home e sotto il countdown.
- **Un messaggio per tutti**: il testo nel riquadro in fondo alla home.
- Puoi modificare anche nome dell'evento, data, ora e budget.

Premi **Salva impostazioni**. Nella demo le modifiche rimangono in questo browser; nella versione reale vengono salvate in Supabase e condivise con chi partecipa.

Le altre scritte dell'interfaccia si modificano nel codice. Ho preparato [TESTI_DA_RIVEDERE.md](TESTI_DA_RIVEDERE.md), con il confronto prima/dopo e i numeri per indicare cosa tenere o cambiare.
