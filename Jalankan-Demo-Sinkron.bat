@echo off
chcp 65001 >nul
title Server Demo Digital Turbine.com (Mode Sinkron)
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
    echo.
    echo [X] Node.js belum terpasang di komputer ini.
    echo     Unduh gratis di: https://nodejs.org
    echo.
    pause
    exit /b 1
)

echo.
echo ==============================================
echo   SERVER DEMO DIGITAL TURBINE.COM
echo ==============================================
echo   Panel Admin : http://localhost:8900/Admin/
echo   Halaman User: http://localhost:8900/
echo.
echo   Agar klien bisa ikut dari HP/PC mereka
echo   (mode sinkron), bagikan alamat:
echo     - Satu Wi-Fi : http://ALAMAT-IP:8900
echo       (alamat IP ditampilkan saat server menyala)
echo     - Lintas internet: jalankan "lt --port 8900"
echo.
echo   Biarkan jendela ini terbuka selama demo.
echo   Tekan Ctrl+C untuk mematikan server.
echo ==============================================
echo.

start "" http://localhost:8900/
node server-demo.js
pause
