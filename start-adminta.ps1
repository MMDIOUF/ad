# start-adminta.ps1
Write-Host "-> Demarrage Admin TA..." -ForegroundColor Cyan

# Lancer backend
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot'; npm run server" -WindowStyle Normal

Start-Sleep -Seconds 3

# Lancer frontend
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot'; npm run dev" -WindowStyle Normal

Write-Host ""
Write-Host "OK Admin TA lance !" -ForegroundColor Green
Write-Host "   Frontend : https://10.144.20.1:3000" -ForegroundColor White
Write-Host "   Backend  : http://10.144.20.1:3007" -ForegroundColor White
Write-Host ""
Write-Host "Sur les autres appareils du reseau :" -ForegroundColor Yellow
Write-Host "   https://10.144.20.1:3000" -ForegroundColor White
