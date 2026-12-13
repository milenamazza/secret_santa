# Consegna — revisione di navigazione e accessi

Data: 13 dicembre 2026.

## Modifiche

- Tre destinazioni principali: Natale, Il mio regalo, Profilo.
- Elfi integrati nella pagina Natale e menu mobile sempre visibile.
- Testi ridotti a etichette funzionali e una sola battuta principale.
- Musica e volume nell'intestazione, senza un riquadro di testo aggiuntivo.
- Accesso e registrazione con email e password; conferma email e recupero password.
- Invito accettato una volta e associato all'account, utilizzabile poi da altri browser.
- Accettazione dell'invito che conferma la partecipazione prima dell'estrazione.
- Sezione Organizza visibile esclusivamente al creatore dell'evento corrente.
- Coppie escluse nei due versi, mostrate e rimosse come una sola coppia.
- Migrazione aggiuntiva per rifiutare i vecchi accessi anonimi, mantenendo dati e controlli preesistenti.

## Verifiche locali

- TypeScript su frontend, funzioni server e strumenti.
- Build di produzione.
- **30 test** su algoritmo, SQL, permessi, inviti, transazioni e funzione server.
- **9 prove browser**: navigazione, mobile, wishlist, estrazione, impostazioni, schermate account e accessibilità.
- Tre prove browser usano il client Supabase effettivo contro API simulate: login/logout/rientro, registrazione e recupero, invito e ingresso da un secondo contesto browser.
- Password non salvate dal codice applicativo nei dati della demo o nello storage.
- Controlli di accessibilità automatici sulle quattro destinazioni e sull'accesso.

I controlli automatici non equivalgono a una certificazione di accessibilità. Le prove con API simulate non sostituiscono la verifica di Auth, email ed Edge Functions sul progetto Supabase hosted.

## Prova il sito

Apri http://127.0.0.1:5173/ oppure avvia AVVIA_SITO.cmd.

Senza database trovi la demo. Il pulsante **Accedi** mostra le nuove schermate; gli account reali si attivano dopo aver collegato Supabase. Il comando Demo consente di provare il ruolo creatore o partecipante.

Anteprime:

- [Natale su computer](screenshots/village-desktop.png)
- [Natale su telefono](screenshots/village-mobile.png)
- [Profilo](screenshots/profilo-mobile.png)
- [Accesso](screenshots/accesso.png)
- [Organizza](screenshots/laboratorio-desktop.png)

## Da completare negli account del proprietario

Il progetto remoto non è collegato. Occorrono un progetto Supabase, URL e chiave pubblicabile; poi si applicano le due migrazioni, si configura Auth/email e si distribuisce la funzione server.

I passaggi sono in [CONFIGURAZIONE.md](CONFIGURAZIONE.md). Per ora non è stata effettuata alcuna pubblicazione esterna.
