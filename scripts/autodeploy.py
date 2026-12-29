# -*- coding: utf-8 -*-
# autodeploy.py — vigilante de GitHub para la matriz (modulo anti-estupidez fase 2)
# Corre invisible en la PC: cada 60s revisa si hay commit nuevo en kerm1977/altair.
# Si lo hay: descarga el zip, lo extrae y copia www/ a la matriz. El watcher OTA
# de la matriz hace el resto (re-estampa y empaqueta) y el telefono se actualiza solo.
# Una vez instalado NO se necesita la conexion de Devin para desplegar — jamas.
import json
import os
import shutil
import socket
import tempfile
import time
import urllib.request
import zipfile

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
    url = "https://api.github.com/repos/%s/commits/%s" % (REPO, RAMA)
    req = urllib.request.Request(url, headers={"User-Agent": "autodeploy"})
    with urllib.request.urlopen(req, timeout=15) as r:
        return json.loads(r.read().decode("utf-8"))["sha"]


def sha_local():
    try:
        with open(SELLO, encoding="utf-8") as f:
            return f.read().strip()
    except Exception:
        return ""


def descargar_y_desplegar(sha):
    tmp = tempfile.mkdtemp(prefix="autodep_")
    try:
        zip_path = os.path.join(tmp, "repo.zip")
        url = "https://github.com/%s/archive/refs/heads/%s.zip" % (REPO, RAMA)
        req = urllib.request.Request(url, headers={"User-Agent": "autodeploy"})
        with urllib.request.urlopen(req, timeout=120) as r, open(zip_path, "wb") as f:
            shutil.copyfileobj(r, f)
        with zipfile.ZipFile(zip_path) as z:
            z.extractall(tmp)
        raiz = os.path.join(tmp, "altair-" + RAMA, "www")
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
        with open(SELLO, "w", encoding="utf-8") as f:
            f.write(sha)
        anotar("desplegado commit " + sha[:8] + " en la matriz")
        return True
    except Exception as e:
        anotar("ERROR despliegue: " + str(e)[:120])
        return False
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def principal():
    anotar("autodeploy arrancado — vigilando " + REPO)
    while True:
        try:
            # sin internet no hay nada que hacer — reintenta en el proximo ciclo
            socket.create_connection(("api.github.com", 443), timeout=8).close()
            sha = sha_remoto()
            if sha and sha != sha_local():
                descargar_y_desplegar(sha)
        except Exception as e:
            anotar("ciclo con error: " + str(e)[:100])
        time.sleep(INTERVALO)


if __name__ == "__main__":
    principal()
