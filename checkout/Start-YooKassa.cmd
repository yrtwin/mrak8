@echo off
setlocal
cd /d "%~dp0"
echo MRAK8 / YOOKASSA TEST
echo Use TEST shop credentials only. Keep the CDEK window open.
echo http://127.0.0.1:8099/mrak8/storage08/walk/
:again
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; function Read-MrakValue($label){ $v=Read-Host $label -AsSecureString; if(!$v.Length){throw 'Empty value'}; return [System.Net.NetworkCredential]::new('', $v).Password.Trim() }; $env:YOOKASSA_SHOP_ID=Read-MrakValue '1. TEST shopId'; $env:YOOKASSA_SECRET=Read-MrakValue '2. TEST API secret (test_...)'; $env:CDEK_RELAY='1'; $env:PORT='8099'; node ./server.mjs; exit $LASTEXITCODE"
if not errorlevel 2 goto done
choice /C YN /M "Retry with test shopId and key"
if errorlevel 2 goto done
goto again
:done
pause
