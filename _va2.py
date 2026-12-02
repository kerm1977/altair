# -*- coding: utf-8 -*-
import io, sys, re, os
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
raiz = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www'
for dp, dn, fn in os.walk(raiz):
    if 'node_modules' in dp: continue
    for f in fn:
        if f.endswith(('.html', '.js')):
            fp = os.path.join(dp, f)
            try: s = open(fp, encoding='utf-8', errors='replace').read()
            except: continue
            if 'senderismo' in s.lower():
                i = s.lower().find('senderismo')
                print('ARCHIVO:', fp[len(raiz)+1:])
                print(s[max(0,i-600):i+400])
                print('=======')
                break
