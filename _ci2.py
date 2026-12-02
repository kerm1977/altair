# -*- coding: utf-8 -*-
import io, sys, re, os
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
raiz = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www'
# buscar en todos los archivos quien asigna o cambia currentDevotion y los botones de devocion
for f in ['js' + os.sep + 'index.js', 'index.html', 'js' + os.sep + 'devocion_misericordia.js', 'js' + os.sep + 'devocion_rosario.js', 'js' + os.sep + 'devocion_nino.js']:
    fp = os.path.join(raiz, f)
    if not os.path.exists(fp): continue
    s = open(fp, encoding='utf-8', errors='replace').read()
    for pat in [r'currentDevotion\s*=\s*[\'"]?\w+', r'onclick="[^"]*(misericordia|rosario|nino)[^"]*"', r'cargarDevocion|iniciarDevocion|seleccionarDevocion|devotion']:
        for m in list(re.finditer(pat, s))[:3]:
            print(f, '>>>', s[max(0,m.start()-100):m.start()+180].replace(chr(10),' ')[:270])
            print('---')
