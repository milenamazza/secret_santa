# Schermata bianca e aggiornamenti

## Verifica del 14 dicembre 2026

L'utente ha segnalato una schermata bianca che riusciva a superare disabilitando la cache. Il sito non registra service worker e Vite assegna già nomi diversi ai file JavaScript quando cambiano.

Nella verifica remota GitHub Pages ha restituito HTTP 200 con **HTML di 0 byte**, sia sulla pagina principale sia su `index.html`, anche con un parametro nuovo nell'URL. L'header era `Cache-Control: max-age=600` e l'ETag terminava in `-0`. Il JavaScript della versione precedente era invece disponibile. Non è stato stabilito in quale fase dell'hosting o della pubblicazione si fosse svuotato l'HTML; il file sorgente e la compilazione locale erano presenti e validi.

## Correzioni

- La pagina contiene un messaggio iniziale leggibile prima del caricamento dell'app.
- Uno script inserito direttamente nell'HTML intercetta il mancato caricamento del modulo iniziale. Prova una sola navigazione con un parametro nuovo, conservando query string e frammento di invito. Se fallisce ancora, mostra un pulsante per riprovare; senza connessione evita la ricarica automatica.
- Il meccanismo non cancella sessioni o dati: usa soltanto una propria chiave temporanea. Evita cicli anche quando lo storage è bloccato. Dopo l'avvio rimuove il parametro di recupero dall'indirizzo.
- Prima di caricare l'artefatto, la pubblicazione verifica che `index.html` sia completo e che il modulo JavaScript esista e non sia vuoto.
- Ogni build include il proprio riferimento Git in un metadato. Dopo il deploy, il workflow legge il sito pubblico e verifica **la versione attesa**, l'HTML e il JavaScript. Un deploy non viene più considerato verificato soltanto perché l'azione Pages risulta riuscita.

GitHub Pages controlla gli header HTTP della cache. Non sono stati aggiunti falsi header tramite tag HTML, né disabilitata la cache di tutti i file. Il recupero richiede che il browser abbia ricevuto almeno una volta l'HTML aggiornato: nessuno script può essere eseguito se l'hosting restituisce un documento completamente vuoto.

## Verifica

Tre prove sul bundle di produzione simulano asset mancante, storage bloccato e assenza di connessione. Verificano anche conservazione di invito, parametri e storage. Le stesse prove sono incluse nel controllo browser in CI. I test di database e backend restano superati.

Controlli manuali ripetibili:

```text
node scripts/verify-build.mjs
node scripts/check-publication.mjs --cache-probe
node scripts/check-publication.mjs --watch --expect-startup
```

`verify-publication.mjs` è eseguito dopo la pubblicazione: confronta la versione nell'HTML con `GITHUB_SHA` e attende la propagazione per un periodo limitato. I controlli leggono solo file statici pubblici e non creano account o inviano email.
