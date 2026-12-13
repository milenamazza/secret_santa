@echo off
cd /d "%~dp0"
echo.
echo Casa degli Elfi - anteprima locale
echo Apri http://127.0.0.1:5173/ nel browser.
echo Lascia aperta questa finestra mentre usi il sito.
echo.
if not exist "node_modules\vite\bin\vite.js" (
  call npm.cmd ci
  if errorlevel 1 (
    echo Installazione non riuscita. Controlla Node.js e la connessione.
    pause
    exit /b 1
  )
)
call npm.cmd run dev -- --port 5173 --strictPort
if errorlevel 1 echo Se il sito e' gia' avviato, apri l'indirizzo indicato sopra.
pause
