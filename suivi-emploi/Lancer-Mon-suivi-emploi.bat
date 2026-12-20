@echo off
chcp 65001 >nul
title Mon suivi emploi
cd /d "%~dp0"
rem Utilise le moteur Node.js fourni dans le dossier "node", sinon celui installé sur l'ordinateur.
if exist "%~dp0node\node.exe" set "PATH=%~dp0node;%PATH%"

where node >nul 2>nul
if errorlevel 1 goto pas_de_node

if exist "node_modules\better-sqlite3\package.json" goto lancer
echo.
echo  Première installation : 1 à 2 minutes, une seule fois...
call npm install --omit=dev --no-audit --no-fund
if errorlevel 1 goto echec_installation

:lancer
echo.
echo  ==============================================================
echo    Mon suivi emploi est lancé.
echo    Le navigateur va s'ouvrir sur http://localhost:3000
echo.
echo    Laissez cette fenêtre ouverte pendant que vous l'utilisez.
echo    Pour arrêter l'application : fermez cette fenêtre.
echo.
echo    Pour la tablette : regardez la ligne « Sur une tablette... » ci-dessous.
echo  ==============================================================
echo.
start "" /min cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:3000"
node server.js
echo.
pause
exit /b

:pas_de_node
echo.
echo  Node.js n'est pas installé sur cet ordinateur.
echo  La page de téléchargement va s'ouvrir : installez la version LTS,
echo  puis double-cliquez de nouveau sur ce fichier.
start "" https://nodejs.org/fr/download
pause
exit /b 1

:echec_installation
echo.
echo  L'installation n'a pas marché. Vérifiez la connexion internet, puis relancez ce fichier.
pause
exit /b 1
