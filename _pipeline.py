# -*- coding: utf-8 -*-
# pipeline_altair.py — OTA identico a tablamagica (archivos probados) con puertos propios
# + sync capacitor + fix java 17 + compilacion APK
import io, sys, os, shutil, subprocess, re, time
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
B = r'C:\Users\MINIOS\Documents\appfactory'
TM = os.path.join(B, 'proyectos', 'moviles', 'tablamagica')
AL = os.path.join(B, 'proyectos', 'otras', 'altair')

def conv(s):
    # solo puertos: tablamagica 18700/19700 -> altair 18706/19706
    # el 8890 se queda (es el receptor del telefono, igual en todas)
    s = s.replace('19700', '19706').replace('18700', '18706')
    return s

# 1) ota.js probado de tablamagica -> altair www
src = os.path.join(TM, 'www', 'js', 'ota.js')
s = open(src, encoding='utf-8', errors='replace').read()
open(os.path.join(AL, 'www', 'js', 'ota.js'), 'w', encoding='utf-8', newline='\n').write(conv(s))
print('ota.js de tablamagica copiado (puertos 18706/19706)')

# 2) scripts probados de tablamagica -> altair scripts
for f in ('ota_watch.py', 'ota_push.py', 'sync_server.py', 'notificar_ota.py'):
    srcf = os.path.join(TM, 'scripts', f)
    if not os.path.isfile(srcf):
        print('no existe en tablamagica:', f)
        continue
    s = open(srcf, encoding='utf-8', errors='replace').read()
    s = conv(s)
    # token propio de altair en sync_server
    if f == 'sync_server.py':
        import json
        reg = json.load(open(os.path.join(B, 'registry.json'), encoding='utf-8'))
        tok = reg['apps'].get('app-3d2e4b47', {}).get('token', '')
        s = re.sub(r"APP_TOKEN\s*=\s*'[^']*'", "APP_TOKEN = '%s'" % tok, s)
    open(os.path.join(AL, 'scripts', f), 'w', encoding='utf-8', newline='\n').write(s)
    print('script copiado:', f)

# 3) verificar que no queden puertos de tablamagica en lo instalado
for f in ('ota_watch.py', 'ota_push.py', 'sync_server.py'):
    p = os.path.join(AL, 'scripts', f)
    s = open(p, encoding='utf-8', errors='replace').read()
    malos = [x for x in ('18700', '19700', '8891', '8892') if x in s]
    print(f, 'conflictos:', malos if malos else 'ninguno')
s = open(os.path.join(AL, 'www', 'js', 'ota.js'), encoding='utf-8').read()
print('ota.js conflictos:', [x for x in ('18700', '19700', '8891') if x in s] or 'ninguno')

# 4) sello ota_stamp inicial si no existe
st = os.path.join(AL, 'www', 'js', 'ota_stamp.js')
if not os.path.isfile(st):
    open(st, 'w', encoding='utf-8', newline='\n').write("// sello OTA\nwindow.AF_OTA = { ts: '%s' };" % time.strftime('%Y-%m-%d %H:%M:%S'))

# 5) index.html referencia ota.js?
idx = os.path.join(AL, 'www', 'index.html')
s = open(idx, encoding='utf-8', errors='replace').read()
if 'ota.js' not in s:
    s = s.replace('</body>', '<script src="js/ota_stamp.js"></script><script src="js/ota.js"></script>\n</body>', 1)
    open(idx, 'w', encoding='utf-8', newline='\n').write(s)
    print('index cableado')
else:
    print('index ya referencia ota.js')
print('PASO 1 COMPLETO')
