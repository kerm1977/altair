# Enviar una notificacion a TABLAMAGICA por OTA, sin recompilar el APK.
# Uso: python scripts\notificar_ota.py "Titulo" "Mensaje" [ip-telefono]
import json, os, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'www', 'data', 'notificacion-ota.json')

def main():
    if len(sys.argv) < 3:
        print('uso: python scripts\notificar_ota.py "Titulo" "Mensaje" [ip-telefono]')
        return 2
    titulo, mensaje = sys.argv[1].strip(), sys.argv[2].strip()
    if not mensaje:
        print('mensaje vacio')
        return 2
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    datos = {
        'id': 'af-a2dc-' + time.strftime('%Y%m%d%H%M%S'),
        'titulo': titulo[:120] or 'Notificación',
        'mensaje': mensaje[:2000],
    }
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(datos, f, ensure_ascii=False, indent=2)
    # El watcher vigila este archivo, reconstruye bundle.zip y avisa al telefono
    # con el protocolo JSON correcto. ota_push.py es un camino viejo y no se usa.
    cmd = [sys.executable, os.path.join(ROOT, 'scripts', 'ota_watch.py')]
    if len(sys.argv) > 3:
        cmd.append(sys.argv[3])
    viva = False
    try:
        import urllib.request
        viva = urllib.request.urlopen('http://localhost:18706/stamp.json', timeout=1).status == 200
    except Exception:
        pass
    if not viva:
        log = open(os.path.join(ROOT, 'scripts', 'ota_watch.log'), 'ab')
        kwargs = {'stdout': log, 'stderr': log, 'stdin': subprocess.DEVNULL}
        if os.name == 'nt':
            kwargs['creationflags'] = subprocess.DETACHED_PROCESS | subprocess.CREATE_NEW_PROCESS_GROUP
        subprocess.Popen(cmd, cwd=ROOT, **kwargs)
        time.sleep(4)
    os.utime(OUT, None)
    print('notificacion %s preparada; OTA la entrega sin recompilar' % datos['id'])
    return 0

if __name__ == '__main__':
    sys.exit(main())
