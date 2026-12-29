@echo off
setlocal enabledelayedexpansion
REM autodeploy anti-estupidez v3 — nombres unicos, sin colisiones en TEMP
set AF=%USERPROFILE%\Documents\appfactory
set TAG=%RANDOM%%RANDOM%
set ZIP=%TEMP%\ad_%TAG%.zip
set DIR=%TEMP%\ad_%TAG%

echo === PASO 1: descarga ===
curl -sL -o "%ZIP%" "https://github.com/kerm1977/altair/archive/refs/heads/main.zip"
if not exist "%ZIP%" (echo ERROR: no bajo el zip & goto fin)
mkdir "%DIR%"
cd /d "%DIR%"

echo === PASO 2: extraccion ===
tar -xf "%ZIP%"
if not exist altair-main\www (echo ERROR: el zip no trae www & goto fin)

echo === PASO 3: copia a la matriz ===
xcopy /E /Y /Q altair-main\www\* "%AF%\proyectos\otras\altair\www\" >nul
echo DESPLIEGUE INMEDIATO OK
del /q "%ZIP%" >nul 2>&1

echo === PASO 4: vigilante permanente ===
curl -sL "https://raw.githubusercontent.com/kerm1977/altair/main/scripts/autodeploy.py" -o "%AF%\autodeploy.py"
echo Set sh = CreateObject("WScript.Shell") > "%AF%\autodeploy.vbs"
echo sh.Run "python """"%AF%\autodeploy.py""""", 0, False >> "%AF%\autodeploy.vbs"
reg add "HKCU\Software\Microsoft\Windows\CurrentVersion\Run" /v AutoDeployMatriz /t REG_SZ /d "wscript \"%AF%\autodeploy.vbs\"" /f >nul
cscript //nologo "%AF%\autodeploy.vbs"
echo VIGILANTE REGISTRADO

:fin
echo === FIN ===
