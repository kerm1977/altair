# -*- coding: utf-8 -*-
import io, sys, os, re
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
raiz = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www'
hits = []
for dp, dn, fn in os.walk(raiz):
    if 'node_modules' in dp: continue
    for f in fn:
        if f.endswith(('.html', '.js')):
            fp = os.path.join(dp, f)
            try: s = open(fp, encoding='utf-8', errors='replace').read()
            except: continue
            low = s.lower()
            if 'oraciones comunes' in low or 'guía de oraciones' in low or 'guia de oraciones' in low:
                hits.append(fp[len(raiz)+1:])
print('archivos:', hits)
# ver el contexto en el primero
if hits:
    fp = os.path.join(raiz, hits[0].replace('/', os.sep))
    s = open(fp, encoding='utf-8', errors='replace').read()
    low = s.lower()
    i = max(low.find('oraciones comunes'), low.find('guía de oraciones'), low.find('guia de oraciones'))
    print('---contexto---')
    print(s[max(0,i-400):i+700])
