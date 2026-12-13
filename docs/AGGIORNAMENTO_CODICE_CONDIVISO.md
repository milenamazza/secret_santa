# Un codice per ogni Secret Santa

L'aggiornamento conserva gli account già registrati, i partecipanti già associati, le wishlist, le esclusioni e gli abbinamenti. I vecchi link personali continuano a funzionare.

## 1. Aggiorna il database

Apri `supabase/migrations/202612130004_event_codes.sql`, copia tutto e incollalo in Supabase → SQL Editor → New query. Premi Run una volta.

Il progetto deve avere già le migrazioni 001 e 002, che sono state eseguite. La 004 include la protezione della 003: funziona sia che tu l'abbia già eseguita sia che tu non l'abbia ancora applicata. Non ripetere le prime migrazioni.

Esegui poi, in una nuova query, `supabase/migrations/202612130005_delete_event.sql`. Aggiunge il comando con cui il creatore può eliminare una campagna; eseguire questo file non elimina alcuna campagna. Se hai già eseguito 004, esegui solo 005.

## 2. Aggiorna la funzione già esistente

Apri `docs/santa-da-incollare.ts` e copia tutto il contenuto aggiornato. In Supabase → Edge Functions → **quick-function**, apri il codice, sostituiscilo interamente e premi Deploy updates. Mantieni **Verify JWT with legacy secret disattivato**: il codice verifica l'utente autonomamente.

Il nome della funzione resta **quick-function**.

## 3. Aggiorna il sito

Le modifiche vengono salvate su GitHub. Vai in Actions → Pubblica Casa degli Elfi → Run workflow → main → Run workflow. Attendi la spunta verde.

## 4. Invita il gruppo

Accedi al sito come creatore e apri Organizza. Copia il codice nella sezione **Codice di invito**. Invia a tutti:

- Il sito: https://milenamazza.github.io/secret_santa/
- Lo stesso codice del Secret Santa.

Ogni persona accede o si registra, poi inserisce il codice e il proprio nome. Chi ha già un account lo usa normalmente. Chi è già nel gruppo mantiene il proprio posto senza duplicati. In seguito basta effettuare l'accesso; non serve reinserire il codice.

Se hai preparato posti senza account, puoi rimuoverli prima dell'estrazione per lasciare che quelle persone si iscrivano da sole con lo stesso nome. Non rimuovere i partecipanti che hanno già collegato il proprio account. Il codice non permette di selezionare o appropriarsi del posto di un altro partecipante.

Le iscrizioni sono aperte fino all'estrazione, con un massimo di 80 partecipanti. Puoi cambiare il codice prima dell'estrazione: quello precedente smette di funzionare, mentre gli iscritti mantengono l'accesso. Condividi il codice solo con le persone che vuoi ammettere al gruppo.

## Eliminare una campagna

Il creatore trova il comando in **Organizza → Impostazioni → Elimina Secret Santa**. Deve digitare il nome esatto dell'evento e premere **Elimina definitivamente**. L'operazione rimuove i dati di quella campagna, inclusi gli abbinamenti; gli account e le altre campagne restano validi. È disponibile anche dopo l'estrazione o la chiusura dell'evento.
