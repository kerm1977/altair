@echo off
REM autodeploy anti-estupidez — despliegue inmediato sin python + vigilante permanente
set AF=%USERPROFILE%\Documents\appfactory

echo === PASO 1: despliegue inmediato (curl+tar, sin python) ===
cd /d %TEMP%
curl -sL -o altair.zip "https://github.com/kerm1977/altair/archive/refs/heads/main.zip"
if not exist altair.zip (echo ERROR: no bajo el zip & goto fin)
if exist aldep rmdir /s /q aldep
mkdir aldep
cd aldep
tar -xf ..\altair.zip
if not exist altair-main\www (echo ERROR: el zip no trae www & goto fin)
xcopy /E /Y /Q altair-main\www\* "%AF%\proyectos\otras\altair\www\" >nul
echo DESPLIEGUE INMEDIATO OK

echo === PASO 2: vigilante permanente ===
curl -sL "https://raw.githubusercontent.com/kerm1977/altair/main/scripts/autodeploy.py" -o "%AF%\autodeploy.py"
REM lanzador invisible estilo guardian — funciona con cualquier python
echo Set sh = CreateObject("WScript.Shell") > "%AF%\autodeploy.vbs"
echo sh.Run "python """"%AF%\autodeploy.py""""", 0, False >> "%AF%\autodeploy.vbs"
reg add "HKCU\Software\Microsoft\Windows\CurrentVersion\Run" /v AutoDeployMatriz /t REG_SZ /d "wscript \"%AF%\autodeploy.vbs\"" /f >nul
cscript //nologo "%AF%\autodeploy.vbs"
echo VIGILANTE REGISTRADO Y ARRANCADO

:fin
echo === LISTO — si viste DESPLIEGUE INMEDIATO OK ya podes buscar la actualizacion en el telefono en 2 minutos ===
