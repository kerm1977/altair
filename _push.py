# -*- coding: utf-8 -*-
# empujar actualizacion OTA a altair — protocolo correcto: POST {url,checksum,version}
import io, sys, os, json, time, hashlib, urllib.request, http.client
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
AL = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair'
# 1) sello fresco
ts = time.strftime('%Y-%m-%d %H:%M:%S')
open(os.path.join(AL, 'www', 'js', 'ota_stamp.js'), 'w', encoding='utf-8', newline='\n').write(
    "// sello OTA\nwindow.AF_OTA = { ts: '%s' };" % ts)
print('sello:', ts)
# 2) esperar que el watcher reempaquete
time.sleep(6)
# 3) leer bundle del servidor y verificar sha contra stamp.json
for intento in range(8):
    try:
        st = json.loads(urllib.request.urlopen('http://localhost:18706/stamp.json', timeout=4).read())
        b = urllib.request.urlopen('http://localhost:18706/bundle.zip', timeout=10).read()
        sha = hashlib.sha256(b).hexdigest()
        if sha.startswith(str(st.get('sha', 'x'))):
            print('bundle verificado sha ok — empujando al telefono')
            version = 'altair-' + ts.replace(' ', '-').replace(':', '')
            payload = json.dumps({'url': 'http://192.168.100.129:18706/bundle.zip',
                                  'checksum': sha, 'version': version})
            try:
                c = http.client.HTTPConnection('192.168.100.154', 8890, timeout=10)
                c.request('POST', '/ota', payload, {'Content-Type': 'application/json'})
                r = c.getresponse()
                print('RESPUESTA TELEFONO /ota:', r.status, r.read()[:200])
                c.close()
            except Exception as e:
                print('fallo el envio al telefono:', str(e)[:100])
            break
        else:
            print('intento', intento + 1, 'sha aun no coincide — esperando')
            time.sleep(4)
    except Exception as e:
        print('intento', intento + 1, 'error:', str(e)[:90])
        time.sleep(4)
