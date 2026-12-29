@echo off
REM ============================================================
REM  COMPILADOR DE TIENDA — Divina Misericordia (Google Play)
REM  Produce el AAB firmado para subir a Play Console.
REM  Requisitos una sola vez:
REM   1. firma_tienda_divina_misericordia.jks en Documents\appfactory\
REM   2. android\firma_tienda.properties rellenado (ver el .ejemplo)
REM   3. node instalado — corre "npm install --legacy-peer-deps" en la raiz una vez
REM ============================================================
cd /d "%~dp0\.."

echo [1/4] Copiando la web actual al proyecto android...
if exist android\app\src\main\assets\public rmdir /s /q android\app\src\main\assets\public
xcopy /E /Y /Q www\* android\app\src\main\assets\public\ >nul
copy /Y capacitor.config.json android\app\src\main\assets\ >nul

echo [2/4] Sincronizando capacitor...
call npx cap sync android

REM cap sync sube el java a 21 — el proyecto esta disenado para 17, volver a forzarlo
powershell -command "(Get-Content android\app\capacitor.build.gradle) -replace 'VERSION_21','VERSION_17' | Set-Content android\app\capacitor.build.gradle"

echo [3/4] Compilando el paquete de tienda firmado (tarda varios minutos)...
cd android
call gradlew.bat bundleRelease
cd ..

echo [4/4] Listo. Tu paquete para Google Play esta en:
echo   android\app\build\outputs\bundle\release\app-release.aab
echo.
echo Subilo en play.google.com/console -^> Produccion -^> Nueva version
pause
