@echo off
chcp 65001 >nul
title Mon suivi emploi - espace de démonstration
cd /d "%~dp0"
if exist "%~dp0node\node.exe" set "PATH=%~dp0node;%PATH%"
where node >nul 2>nul
if errorlevel 1 goto pas_pret
if not exist "node_modules\better-sqlite3\package.json" goto pas_pret
echo.
node scripts\demo.js
echo.
echo  Notez ce code, puis ouvrez l'application et touchez « J'ai déjà un code ».
echo  Cet espace ne contient que des exemples fictifs.
echo.
pause
exit /b

:pas_pret
echo.
echo  Lancez d'abord une fois le fichier Lancer-Mon-suivi-emploi.bat
pause
exit /b 1
