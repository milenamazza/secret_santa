# Casa degli Elfi — piano aggiornato

Stato: modifiche locali realizzate. Ultimo aggiornamento: 13 dicembre 2026.

La richiesta attuale sostituisce la precedente proposta con molti testi e accessi anonimi. L'utente ha autorizzato lo sviluppo autonomo; la pubblicazione e il collegamento al database remoto restano da fare nei suoi account.

## Obiettivo

Secret Santa di famiglia con poche schermate, accesso ripetibile e abbinamenti riservati. Grafica natalizia e una quantità minima di testo.

## Navigazione approvata dall'ultima richiesta

| Destinazione  | Scopo                                                                                |
| ------------- | ------------------------------------------------------------------------------------ |
| Natale        | Informazioni dell'evento, conferma della partecipazione ed elenco degli elfi         |
| Il mio regalo | Scoprire il destinatario e leggere la sua wishlist                                   |
| Profilo       | Modificare avatar, nome, wishlist e password                                         |
| Organizza     | Strumenti del creatore: impostazioni, inviti, partecipanti, esclusioni ed estrazione |

Organizza compare solo per il creatore dell'evento corrente. Un utente può creare un proprio Secret Santa senza diventare organizzatore degli eventi altrui.

## Account

- Email e password, senza Google.
- Registrazione con conferma email.
- Accesso da altri dispositivi con le stesse credenziali.
- Recupero password tramite email e schermata per scegliere la nuova password.
- Invito personale accettato una volta, poi account associato al partecipante.
- Conferma della partecipazione contestuale all'accettazione dell'invito prima dell'estrazione.
- Nessuna password reale salvata nella demo.

## Regole dell'estrazione

- Almeno tre confermati.
- Un regalo fatto e uno ricevuto a testa.
- Nessuno estrae se stesso.
- Solo il creatore può aggiungere e rimuovere coppie escluse.
- Una coppia A ↔ B impedisce entrambi gli abbinamenti.
- Il server verifica le regole e salva il risultato in un'unica transazione.
- Un evento già estratto non può essere estratto di nuovo e blocca partecipanti ed esclusioni.
- Ogni partecipante legge solo il proprio destinatario e le wishlist consentite.

## Tecnologia

React, TypeScript, Vite e Tailwind per l'interfaccia; Supabase per Auth, PostgreSQL ed Edge Functions; GitHub e GitHub Pages per codice e pubblicazione.

Le migrazioni sono:

1. 202612130001_initial.sql — schema e funzioni iniziali.
2. 202612130002_password_accounts.sql — account permanenti, inviti e gestione atomica delle coppie.
3. 202612130003_lock_claimed_invitations.sql — impedisce di scollegare gli account tramite rigenerazione degli inviti.
4. 202612130004_event_codes.sql — codice condiviso per evento, iscrizione autonoma e limite ai tentativi. Include la protezione della terza migrazione.
5. 202612130005_delete_event.sql — eliminazione della campagna riservata al creatore, con conferma del nome; conserva gli account e le altre campagne.

Le tabelle restano protette da privilegi e RLS. Le RPC controllano account verificato, appartenenza e creatore. I controlli si applicano anche alle richieste dirette alle API.

## Avanzamento

- [x] Progetto e demo iniziali.
- [x] Prima revisione dei testi, poi superata dalla richiesta di ridurli.
- [x] Navigazione ridotta e menu mobile fisso.
- [x] Schermate email/password, registrazione e recupero.
- [x] Collegamento inviti agli account e nuova migrazione.
- [x] Coppie escluse solo per il creatore.
- [x] Test locali e build.
- [ ] Progetto Supabase del proprietario, applicazione delle migrazioni e configurazione Auth/email.
- [ ] Distribuzione e prova della funzione su Supabase hosted.
- [ ] Prova integrata con tre account fittizi.
- [ ] Repository remoto GitHub e pubblicazione.

## Passo successivo

Creare un progetto Supabase e recuperare URL e chiave pubblicabile. Non occorre disegnare tabelle o scrivere SQL: i file sono già pronti.

[Guida al database](docs/CONFIGURAZIONE.md) · [Consegna e verifiche](docs/CONSEGNA.md)
