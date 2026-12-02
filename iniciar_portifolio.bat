@echo off
title Servidor Local - Portifolio Marcos
cd /d "%~dp0"
echo ======================================================
echo    INICIANDO SERVIDOR DO PORTIFOLIO MARCOS
echo ======================================================
echo.
echo Abrindo o navegador em: http://localhost:3000/portifolio-marcos
echo.
start http://localhost:3000/portifolio-marcos
node server.js
pause
