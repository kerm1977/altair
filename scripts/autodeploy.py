# -*- coding: utf-8 -*-
# autodeploy.py — vigilante de GitHub para la matriz (modulo anti-estupidez fase 2)
# Corre invisible en la PC: cada 60s revisa si hay commit nuevo en kerm1977/altair.
# Si lo hay: descarga el zip, lo extrae y copia www/ a la matriz. El watcher OTA
# de la matriz hace el resto (re-estampa y empaqueta) y el telefono se actualiza solo.
# Una vez instalado NO se necesita la conexion de Devin para desplegar — jamas.
import os
import shutil
import socket
import tempfile
import time
import subprocess

REPO = "kerm1977/altair"
RAMA = "main"
INTERVALO = 60
BASE = os.path.join(os.path.expanduser("~"), "Documents", "appfactory")
DESTINO = os.path.join(BASE, "proyectos", "otras", "altair", "www")
SELLO = os.path.join(BASE, ".autodeploy_sha")
BITACORA = os.path.join(BASE, "autodeploy.log")


def anotar(msg):
    try:
        linea = time.strftime("[%H:%M:%S %d-%m] ") + msg + "\n"
        with open(BITACORA, "a", encoding="utf-8") as f:
            f.write(linea)
        # bitacora acotada — 400 lineas maximo
        with open(BITACORA, encoding="utf-8") as f:
            lineas = f.readlines()
        if len(lineas) > 400:
            with open(BITACORA, "w", encoding="utf-8") as f:
                f.writelines(lineas[-300:])
    except Exception:
        pass


def sha_remoto():
    r = subprocess.run(
        ["git", "ls-remote", "https://github.com/" + REPO, RAMA],
        capture_output=True, timeout=30)
    if r.returncode != 0:
        return ""
    return r.stdout.decode("utf-8", "replace").split()[0] if r.stdout.strip() else ""


def sha_local():
    try:
        with open(SELLO, encoding="utf-8") as f:
            return f.read().strip()
    except Exception:
        return ""


def descargar_y_desplegar(sha):
    tmp = tempfile.mkdtemp(prefix="autodep_")
    try:
        # git es el unico transporte confiable en esta red — codeload esta bloqueado
        r = subprocess.run(
            ["git", "clone", "--depth", "1", "-q",
             "https://github.com/" + REPO, os.path.join(tmp, "src")],
            capture_output=True, timeout=300)
        if r.returncode != 0:
            anotar("ERROR git clone: " + r.stderr.decode("utf-8", "replace")[:100])
            return False
        raiz = os.path.join(tmp, "src", "www")
        if not os.path.isdir(raiz):
            anotar("ERROR: el zip no trae www/")
            return False
        os.makedirs(DESTINO, exist_ok=True)
        # copia espejo: borra lo que ya no existe en el repo y copia lo nuevo
        for carpeta, _, archivos in os.walk(raiz):
            rel = os.path.relpath(carpeta, raiz)
            destino_dir = DESTINO if rel == "." else os.path.join(DESTINO, rel)
            os.makedirs(destino_dir, exist_ok=True)
            for a in archivos:
                shutil.copy2(os.path.join(carpeta, a), os.path.join(destino_dir, a))
        # limpiar archivos que ya no existen en el repo
        for carpeta, _, archivos in os.walk(DESTINO):
            rel = os.path.relpath(carpeta, DESTINO)
            origen_dir = raiz if rel == "." else os.path.join(raiz, rel)
            for a in archivos:
                if not os.path.exists(os.path.join(origen_dir, a)):
                    try:
                        os.remove(os.path.join(carpeta, a))
                    except Exception:
                        pass
        # re-estampar el sello OTA con la hora del despliegue — el telefono
        # compara este ts y sin sello fresco jamas ve la actualizacion
        import datetime
        sello_js = os.path.join(DESTINO, "js", "ota_stamp.js")
        try:
            with open(sello_js, "w", encoding="utf-8") as f:
                f.write("// sello OTA\nwindow.AF_OTA = { ts: '%s' };\n" %
                        datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"))
        except Exception as e:
            anotar("aviso: no pude re-estampar: " + str(e)[:80])
        with open(SELLO, "w", encoding="utf-8") as f:
            f.write(sha)
        anotar("desplegado commit " + sha[:8] + " en la matriz")
        reiniciar_ota()
        return True
    except Exception as e:
        anotar("ERROR despliegue: " + str(e)[:120])
        return False
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


PUERTO_OTA = 18706
OTA_SERVER = os.path.join(BASE, "proyectos", "otras", "altair", "scripts", "ota_server.py")


def reiniciar_ota():
    # mata al servidor OTA por el PID que escucha el puerto y lo relanza —
    # sin esto el telefono seguiria viendo el sello cacheado viejo
    try:
        r = subprocess.run(["netstat", "-ano"], capture_output=True, timeout=20)
        for linea in r.stdout.decode("utf-8", "replace").splitlines():
            if (":" + str(PUERTO_OTA)) in linea and "LISTENING" in linea:
                partes = linea.split()
                pid = partes[-1]
                subprocess.run(["taskkill", "/f", "/pid", pid],
                               capture_output=True, timeout=15)
                anotar("OTA anterior terminado (pid " + pid + ")")
        time.sleep(2)
        subprocess.Popen(["pythonw", OTA_SERVER],
                         creationflags=0x08000000 | 0x00000008,
                         cwd=os.path.dirname(OTA_SERVER))
        anotar("OTA relanzado con contenido nuevo")
    except Exception as e:
        anotar("aviso reinicio OTA: " + str(e)[:100])


def principal():
    anotar("autodeploy arrancado — vigilando " + REPO)
    while True:
        try:
            # sin internet no hay nada que hacer — reintenta en el proximo ciclo
            socket.create_connection(("github.com", 443), timeout=8).close()
            sha = sha_remoto()
            if sha and sha != sha_local():
                descargar_y_desplegar(sha)
        except Exception as e:
            anotar("ciclo con error: " + str(e)[:100])
        time.sleep(INTERVALO)


if __name__ == "__main__":
    principal()
