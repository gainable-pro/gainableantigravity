@echo off
chcp 65001 >nul
title Agence Commerciale IA - Worker PC Local (Gainable.fr / DuctedExpert.com)
cd /d "%~dp0"
echo ============================================================================
echo   AGENCE COMMERCIALE IA - WORKER HYBRIDE PC LOCAL
echo   Connecte votre PC (32 Go RAM / 16 coeurs) au Cockpit Admin Gainable.fr
echo   Aucun email n'est envoye sans votre validation dans l'onglet 4 !
echo ============================================================================
echo.
node scripts/ai-sales-local-worker.js
pause
