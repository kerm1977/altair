# puente_kabita.py — puente de desarrollo para editar k-bita en red
# Corre en la laptop donde vive k-bita. Sirve archivos con token.
# Uso: python puente_kabita.py   (dejar la ventana abierta)
import http.server, socketserver, json, os, secrets, subprocess, sys, urllib.parse

RAIZ = os.path.join(os.path.expanduser('~'), 'Desktop', 'k-bita')
if not os.path.isdir(RAIZ):
    for candidata in [r'C:\Users\MINIOS\Desktop\k-bita', os.path.join(os.path.expanduser('~'), 'k-bita')]:
        if os.path.isdir(candidata):
            RAIZ = candidata
            break
TOKEN = secrets.token_urlsafe(18)
PUERTO = 20717

def dentro(path):
    real = os.path.realpath(os.path.join(RAIZ, path.lstrip('/\\')))
    return real if real.startswith(os.path.realpath(RAIZ)) else None

class Puente(http.server.BaseHTTPRequestHandler):
    def _token_ok(self, q):
        return q.get('token', [''])[0] == TOKEN

    def _json(self, obj, code=200):
        cuerpo = json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(cuerpo)))
        self.end_headers()
        self.wfile.write(cuerpo)

    def _ruta(self):
        u = urllib.parse.urlparse(self.path)
        return u.path, urllib.parse.parse_qs(u.query)

    def do_GET(self):
        path, q = self._ruta()
        if path == '/ping':
            return self._json({'ok': True, 'raiz': RAIZ})
        if not self._token_ok(q):
            return self._json({'error': 'token invalido'}, 403)
        rel = q.get('path', [''])[0]
        if path == '/ls':
            base = dentro(rel or '.')
            if not base or not os.path.isdir(base):
                return self._json({'error': 'carpeta no existe'}, 404)
            items = []
            for n in sorted(os.listdir(base)):
                p = os.path.join(base, n)
                items.append({'nombre': n, 'dir': os.path.isdir(p), 'tam': os.path.getsize(p) if os.path.isfile(p) else 0})
            return self._json({'items': items})
        if path == '/get':
            destino = dentro(rel)
            if not destino or not os.path.isfile(destino):
                return self._json({'error': 'archivo no existe'}, 404)
            with open(destino, 'rb') as f:
                datos = f.read()
            self.send_response(200)
            self.send_header('Content-Type', 'application/octet-stream')
            self.send_header('Content-Length', str(len(datos)))
            self.end_headers()
            return self.wfile.write(datos)
        if path == '/exec':
            cmd = q.get('cmd', [''])[0]
            if not cmd:
                return self._json({'error': 'sin comando'}, 400)
            try:
                r = subprocess.run(cmd, shell=True, cwd=RAIZ, capture_output=True, text=True, timeout=110)
                return self._json({'code': r.returncode, 'out': r.stdout[-12000:], 'err': r.stderr[-4000:]})
            except Exception as e:
                return self._json({'error': str(e)}, 500)
        return self._json({'error': 'ruta desconocida'}, 404)

    def do_POST(self):
        path, q = self._ruta()
        if not self._token_ok(q):
            return self._json({'error': 'token invalido'}, 403)
        if path == '/put':
            rel = q.get('path', [''])[0]
            destino = dentro(rel)
            if not destino:
                return self._json({'error': 'ruta fuera de k-bita'}, 403)
            largo = int(self.headers.get('Content-Length', 0))
            datos = self.rfile.read(largo)
            os.makedirs(os.path.dirname(destino), exist_ok=True)
            with open(destino, 'wb') as f:
                f.write(datos)
            return self._json({'ok': True, 'bytes': largo})
        return self._json({'error': 'ruta desconocida'}, 404)

    def log_message(self, *a):
        pass

print('=' * 56)
print('PUENTE KABITA escuchando en puerto', PUERTO)
print('Raiz:', RAIZ)
print('TOKEN:', TOKEN)
print('Pegale este TOKEN a Devin y listo — no cierres esta ventana.')
print('=' * 56)
if not os.path.isdir(RAIZ):
    print('OJO: no encontre la carpeta k-bita — revisa RAIZ en el script')
socketserver.ThreadingTCPServer.allow_reuse_address = True
with socketserver.ThreadingTCPServer(('0.0.0.0', PUERTO), Puente) as s:
    s.serve_forever()
