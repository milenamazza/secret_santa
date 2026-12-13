# Salvare e pubblicare

## Salvataggio

Il progetto è in C:\Users\milen\Desktop\random\secret_santa.

La cronologia Git locale conserva le versioni precedenti. Le copie ZIP dei sorgenti si trovano nella cartella random, accanto al progetto. Il codice si salva poi su GitHub collegando il repository remoto.

Il codice e i dati sono distinti:

- **Sorgenti**: cartella, Git e ZIP.
- **Demo**: dati solo nel browser; non vengono inclusi nello ZIP.
- **Eventi reali**: database Supabase, da salvare con un backup separato.

## Database

Le cinque migrazioni, i permessi e la funzione server sono già preparati. La quarta aggiunge il codice condiviso senza cancellare account, wishlist o abbinamenti; la quinta abilita il comando di eliminazione per il creatore. Per il progetto esistente segui [l'aggiornamento](AGGIORNAMENTO_CODICE_CONDIVISO.md).

Tutti accedono con email e password. Per le email di conferma e recupero dei cugini bisogna configurare anche l'invio SMTP nel progetto. I passaggi sono in [CONFIGURAZIONE.md](CONFIGURAZIONE.md).

## Sito online

1. Crea un repository GitHub vuoto, per esempio casa-degli-elfi.
2. Collega il repository locale a quello remoto e invia i commit.
3. Configura Supabase seguendo la guida: migrazioni, Auth con password, email e funzione quick-function.
4. Nelle impostazioni GitHub Pages scegli **GitHub Actions**.
5. Nelle variabili Actions configura VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY. Aggiungi VITE_TURNSTILE_SITE_KEY se lo usi.
6. Aggiorna gli indirizzi in Supabase con il percorso pubblico definitivo.
7. Esegui il workflow **Pubblica Casa degli Elfi**, già preparato.
8. Prova un evento con tre account fittizi prima di invitare i cugini.

Dopo la configurazione iniziale, i nuovi commit inviati su main avviano automaticamente la pubblicazione, che include controlli TypeScript e test. Run workflow rimane disponibile per una pubblicazione manuale.

Con GitHub Free, Pages richiede un repository pubblico; per un repository privato verifica il piano. I dati della famiglia restano in Supabase e non vanno nel repository. [Condizioni GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).

L'URL sarà del tipo https://TUO_UTENTE.github.io/casa-degli-elfi/. Il dominio personalizzato è facoltativo.

## Modificare l'evento

Solo il creatore vede **Organizza → Impostazioni**, dove può cambiare luogo, data, budget e messaggio. Nella stessa sezione gestisce elfi, inviti e coppie escluse.

Gli altri partecipanti trovano tutto in **Natale**, **Il mio regalo** e **Profilo**. Per entrare di nuovo non serve riaprire l'invito.
