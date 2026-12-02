# OTA server — sirve www/ como bundle.zip y /stamp.json con el sello de version.
# Anti-embotellamiento: el teléfono detecta y jala actualizaciones solo, sin configuracion.
import io, os, re, socket, zipfile, json, hashlib
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WWW = os.path.join(ROOT, 'www')
SKIP = {'builtin'}
PORT = 18706

def _ip_lan():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(('8.8.8.8', 80)); ip = s.getsockname()[0]; s.close()
        return ip
    except Exception:
        return None

def _sello():
    p = os.path.join(WWW, 'js', 'ota_stamp.js')
    ts = ''
    try:
        m = re.search(r"ts: '([^']+)'", open(p, encoding='utf-8').read())
        ts = m.group(1) if m else ''
    except Exception:
        pass
    if not ts:
        ts = str(int(os.path.getmtime(WWW))) if os.path.isdir(WWW) else '0'
    return ts

def bundle():
    ip = _ip_lan()
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as z:
        for base, dirs, files in os.walk(WWW):
            dirs[:] = [d for d in dirs if d not in SKIP and not d.startswith('.')]
            for f in files:
                if f.startswith('.'):
                    continue
                p = os.path.join(base, f)
                rel = os.path.relpath(p, WWW)
                if ip and f.endswith('.js'):
                    try:
                        txt = open(p, encoding='utf-8').read()
                        if '__AF_IP__' in txt:
                            z.writestr(rel, txt.replace('__AF_IP__', ip))
                            continue
                    except Exception:
                        pass
                z.write(p, rel)
    return buf.getvalue()

_sha_cache = {'data': None, 'sha': ''}
def _sha_bundle():
    """sha256 real del bundle — el updater lo exige para aceptar la descarga."""
    data = bundle()
    if _sha_cache['data'] is not None and len(data) == _sha_cache['len']:
        return _sha_cache['sha']
    sha = hashlib.sha256(data).hexdigest()
    _sha_cache['sha'] = sha
    _sha_cache['len'] = len(data)
    _sha_cache['data'] = b''
    return sha

class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass
    def _enviar(self, data, tipo):
        self.send_response(200)
        self.send_header('Content-Type', tipo)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(data)
    def do_GET(self):
        if self.path == '/bundle.zip':
            data = bundle()
            self._enviar(data, 'application/zip')
            print('OTA servido: %d KB' % (len(data) // 1024), flush=True)
        elif self.path == '/stamp.json':
            ts = _sello()
            data = json.dumps({'ts': ts, 'sha': _sha_bundle()}).encode()
            self._enviar(data, 'application/json')
        else:
            ip = _ip_lan() or '<tu-ip>'
            txt = ('OTA listo. En el telefono: http://%s:%d/bundle.zip' % (ip, PORT)).encode()
            self._enviar(txt, 'text/plain')

if __name__ == '__main__':
    print('OTA server puerto %d — IP %s' % (PORT, _ip_lan()), flush=True)
    ThreadingHTTPServer(('0.0.0.0', PORT), H).serve_forever()
