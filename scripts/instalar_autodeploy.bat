@echo off
REM instala el autodeploy en la matriz — una sola vez y para siempre
set AF=%USERPROFILE%\Documents\appfactory
curl -sL "https://raw.githubusercontent.com/kerm1977/altair/main/scripts/autodeploy.py" -o "%AF%\autodeploy.py"
reg add "HKCU\Software\Microsoft\Windows\CurrentVersion\Run" /v AutoDeployMatriz /t REG_SZ /d "pythonw \"%AF%\autodeploy.py\"" /f >nul
start "" pythonw "%AF%\autodeploy.py"
echo AUTODEPLOY INSTALADO Y ARRANCADO
