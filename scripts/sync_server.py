# ==============================================================================
# sync_server.py — Servidor SQLite + notificaciones de la app (AppFactory)
# Endpoints sync: /ping /api/sync/all /api/sync/put /api/sync/del /api/sync/bulk
# Endpoints notifs: /api/notifs/nueva /api/notifs/pendientes /api/notifs/leida
# Corre en la PC de la matriz (no dentro del APK); cada app tiene SU puerto.
# ==============================================================================
import json, os, sqlite3, time
from flask import Flask, request, jsonify

APP_PORT = int(os.environ.get('SYNC_PORT', '19706'))
APP_TOKEN = os.environ.get('APP_TOKEN', 'eca4c36007a74420b67530172a3105f4313a6f27a0c1424b')
DB_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'appdata.db')

app = Flask(__name__)

def db():
    con = sqlite3.connect(DB_FILE)
    con.execute('''CREATE TABLE IF NOT EXISTS doc (
        store TEXT NOT NULL, doc_id TEXT NOT NULL,
        data TEXT NOT NULL, updated INTEGER NOT NULL,
        PRIMARY KEY (store, doc_id))''')
    con.execute('''CREATE TABLE IF NOT EXISTS notif (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        titulo TEXT, mensaje TEXT, leida INTEGER DEFAULT 0,
        ts INTEGER NOT NULL)''')
    con.commit()
    return con

@app.after_request
def cors(r):
    r.headers['Access-Control-Allow-Origin'] = '*'
    r.headers['Access-Control-Allow-Headers'] = 'Content-Type,X-App-Token'
    r.headers['Access-Control-Allow-Methods'] = 'GET,POST,DELETE,OPTIONS'
    return r

def _token_ok():
    if not APP_TOKEN or APP_TOKEN == 'eca4c36007a74420b67530172a3105f4313a6f27a0c1424b':
        return True
    return request.headers.get('X-App-Token', '') == APP_TOKEN

@app.route('/ping')
def ping():
    return jsonify(ok=True, ts=int(time.time()))

@app.route('/api/sync/all')
def sync_all():
    con = db()
    out = {}
    for store, doc_id, data in con.execute('SELECT store, doc_id, data FROM doc'):
        out.setdefault(store, {})[doc_id] = json.loads(data)
    con.close()
    return jsonify(out)

@app.route('/api/sync/put', methods=['POST', 'OPTIONS'])
def sync_put():
    if request.method == 'OPTIONS':
        return ('', 204)
    b = request.get_json(force=True)
    con = db()
    con.execute('INSERT OR REPLACE INTO doc VALUES (?,?,?,?)',
                (b['store'], str(b['id']), json.dumps(b.get('data')), int(time.time())))
    con.commit(); con.close()
    return jsonify(ok=True)

@app.route('/api/sync/del', methods=['POST', 'OPTIONS'])
def sync_del():
    if request.method == 'OPTIONS':
        return ('', 204)
    b = request.get_json(force=True)
    con = db()
    con.execute('DELETE FROM doc WHERE store=? AND doc_id=?', (b['store'], str(b['id'])))
    con.commit(); con.close()
    return jsonify(ok=True)

@app.route('/api/sync/bulk', methods=['POST', 'OPTIONS'])
def sync_bulk():
    if request.method == 'OPTIONS':
        return ('', 204)
    b = request.get_json(force=True)
    con = db()
    for item in b.get('docs', []):
        con.execute('INSERT OR REPLACE INTO doc VALUES (?,?,?,?)',
                    (item['store'], str(item['id']), json.dumps(item.get('data')), int(time.time())))
    con.commit(); con.close()
    return jsonify(ok=True)

# ---- notificaciones OTA de la fabrica ----

@app.route('/api/notifs/nueva', methods=['POST', 'OPTIONS'])
def notif_nueva():
    if request.method == 'OPTIONS':
        return ('', 204)
    if not _token_ok():
        return jsonify(ok=False, error='token invalido'), 403
    b = request.get_json(force=True)
    con = db()
    cur = con.execute('INSERT INTO notif (titulo, mensaje, leida, ts) VALUES (?,?,0,?)',
                      (b.get('titulo', ''), b.get('mensaje', ''), int(time.time())))
    con.commit()
    nid = cur.lastrowid
    con.close()
    return jsonify(ok=True, id=nid)

@app.route('/api/notifs/pendientes')
def notif_pendientes():
    con = db()
    rows = [{'id': r[0], 'titulo': r[1], 'mensaje': r[2], 'ts': r[3]}
            for r in con.execute('SELECT id, titulo, mensaje, ts FROM notif WHERE leida=0 ORDER BY id')]
    con.close()
    return jsonify(notifs=rows)

@app.route('/api/notifs/leida', methods=['POST', 'OPTIONS'])
def notif_leida():
    if request.method == 'OPTIONS':
        return ('', 204)
    b = request.get_json(force=True)
    con = db()
    con.execute('UPDATE notif SET leida=1 WHERE id=?', (int(b.get('id', 0)),))
    con.commit(); con.close()
    return jsonify(ok=True)

# ==============================================================================
# API v1 de La Matriz — el contrato sagrado de comunicacion entre apps.
# Las apps html/apk la sirven desde su sync server: mismo idioma que las flask.
# ==============================================================================
APP_NOMBRE_V1 = os.environ.get('APP_NOMBRE', 'TABLAMAGICA')
APP_ID_V1 = os.environ.get('APP_ID', 'app-86100720')
ARRANQUE_V1 = time.time()

@app.route('/api/v1/estado', methods=['GET', 'OPTIONS'])
def v1_estado():
    if request.method == 'OPTIONS':
        return ('', 204)
    return jsonify(ok=True, api='v1', app=APP_NOMBRE_V1, id=APP_ID_V1,
                   viva=True, segundos_viva=round(time.time() - ARRANQUE_V1))

@app.route('/api/v1/info', methods=['GET', 'OPTIONS'])
def v1_info():
    if request.method == 'OPTIONS':
        return ('', 204)
    return jsonify(ok=True, api='v1', nombre=APP_NOMBRE_V1, id=APP_ID_V1, matriz=True)

@app.route('/api/v1/datos', methods=['GET', 'POST', 'OPTIONS'])
def v1_datos():
    if request.method == 'OPTIONS':
        return ('', 204)
    con = db()
    if request.method == 'POST':
        if not _token_ok():
            con.close()
            return jsonify(ok=False, error='token invalido'), 403
        b = request.get_json(force=True) or {}
        store = b.get('store', 'api')
        doc_id = b.get('id', str(int(time.time() * 1000)))
        con.execute('INSERT OR REPLACE INTO doc (store, doc_id, data, updated) VALUES (?,?,?,?)',
                    (store, doc_id, json.dumps(b.get('data', {})), int(time.time())))
        con.commit(); con.close()
        return jsonify(ok=True, guardado=doc_id)
    store = request.args.get('store', '')
    if store:
        rows = [{'store': r[0], 'id': r[1], 'data': json.loads(r[2]), 'updated': r[3]}
                for r in con.execute('SELECT store, doc_id, data, updated FROM doc WHERE store=?', (store,))]
    else:
        rows = [{'store': r[0], 'id': r[1], 'data': json.loads(r[2]), 'updated': r[3]}
                for r in con.execute('SELECT store, doc_id, data, updated FROM doc ORDER BY updated DESC LIMIT 200')]
    con.close()
    return jsonify(ok=True, api='v1', datos=rows)

@app.route('/api/v1/sync', methods=['GET', 'POST', 'OPTIONS'])
def v1_sync():
    if request.method == 'OPTIONS':
        return ('', 204)
    con = db()
    if request.method == 'POST':
        if not _token_ok():
            con.close()
            return jsonify(ok=False, error='token invalido'), 403
        b = request.get_json(force=True) or {}
        origen = request.headers.get('X-App-Origen', 'desconocida')
        con.execute("INSERT OR REPLACE INTO doc (store, doc_id, data, updated) VALUES (?,?,?,?)",
                    ('sync_entrante', str(int(time.time() * 1000)),
                     json.dumps({'paquete': b, 'origen': origen}), int(time.time())))
        con.commit()
        n = con.execute("SELECT COUNT(*) FROM doc WHERE store='sync_entrante'").fetchone()[0]
        con.close()
        return jsonify(ok=True, en_cola=n)
    rows = [json.loads(r[0]) for r in con.execute(
        "SELECT data FROM doc WHERE store='sync_entrante' ORDER BY updated DESC LIMIT 100")]
    con.close()
    return jsonify(ok=True, api='v1', paquetes=rows)

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=APP_PORT, threaded=True)
