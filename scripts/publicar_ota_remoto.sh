#!/bin/bash
# publica el bundle OTA remoto en GitHub releases — correr tras cada commit de www
set -e
cd "$(dirname "$0")/.."
python3 - << 'PYEOF'
import io, os, zipfile, json, datetime
# el sello se regenera SIEMPRE al publicar: cada publicacion es una version nueva
ts_nuevo = datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')
open('www/js/ota_stamp.js', 'w', encoding='utf-8').write("// sello OTA\nwindow.AF_OTA = { ts: '" + ts_nuevo + "' };\n")
buf = io.BytesIO()
with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as z:
    for base, dirs, files in os.walk('www'):
        dirs[:] = [d for d in dirs if d != 'builtin' and not d.startswith('.')]
        for f in files:
            if f.startswith('.'):
                continue
            p = os.path.join(base, f)
            z.write(p, os.path.relpath(p, 'www'))
os.makedirs('/tmp/ota_remoto', exist_ok=True)
open('/tmp/ota_remoto/bundle.zip', 'wb').write(buf.getvalue())
# el sello remoto usa el MISMO ts canonico del contenido (www/js/ota_stamp.js)
# asi un mismo contenido es la misma version en los dos canales — sin bucles
import re
src = open('www/js/ota_stamp.js', encoding='utf-8').read()
mm = re.search(r"ts:\s*'([^']+)'", src)
ts = mm.group(1) if mm else datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')
json.dump({'ts': ts}, open('/tmp/ota_remoto/stamp.json', 'w'))
print('bundle+stamp listos, ts', ts)
PYEOF
gh release delete ota --repo kerm1977/altair -y 2>/dev/null || true
gh release create ota --repo kerm1977/altair --title "OTA remoto" --notes "canal remoto" /tmp/ota_remoto/bundle.zip /tmp/ota_remoto/stamp.json -p
echo "OTA remoto publicado"
