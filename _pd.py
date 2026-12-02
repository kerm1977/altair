# -*- coding: utf-8 -*-
import io, sys, re
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

# 1) como se actualiza hoy el step-badge
fp = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\js\index.js'
s = open(fp, encoding='utf-8', errors='replace').read()
for m in re.finditer(r'step-badge', s):
    print('INDEX.JS >>>', s[max(0,m.start()-200):m.start()+200].replace(chr(10),' ')[:380])
    print('---')
