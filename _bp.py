# -*- coding: utf-8 -*-
import io, sys, re, os
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
raiz = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www'
# donde se escribe el texto del indicador
for f in ['index.html', 'js' + os.sep + 'main.js', 'js' + os.sep + 'app.js', 'js' + os.sep + 'index.js']:
    fp = os.path.join(raiz, f)
    if not os.path.exists(fp): continue
    s = open(fp, encoding='utf-8', errors='replace').read()
    for m in re.finditer(r'(Inicio|step-indicator|stepIndicator|stepText)', s):
        print('ARCHIVO', f, '>>>', s[max(0,m.start()-120):m.start()+160].replace(chr(10),' ')[:260])
        print('---')
# listar js
print('JS:', sorted(os.listdir(os.path.join(raiz,'js'))))
