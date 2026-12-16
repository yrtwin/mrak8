@echo off
setlocal
cd /d "%~dp0"
echo MRAK8 / CDEK
echo https://lk.cdek.ru/integration/index
echo http://127.0.0.1:8098/mrak8/shop/
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; function Read-MrakValue($label){ $v=Read-Host $label -AsSecureString; if(!$v.Length){throw 'Empty value'}; return [System.Net.NetworkCredential]::new('', $v).Password.Trim() }; $env:CDEK_ID=Read-MrakValue '1. Account'; $env:CDEK_SECRET=Read-MrakValue '2. Secure password'; $env:YOOKASSA_SHOP_ID=$null; $env:YOOKASSA_SECRET=$null; $env:PORT='8098'; node ./server.mjs"
pause
