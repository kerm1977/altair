# -*- coding: utf-8 -*-
import io, sys, re
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
fp = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\js\index.js'
s = open(fp, encoding='utf-8', errors='replace').read()
# como se cambia de devocion actualmente
for m in re.finditer(r"currentDevotion\s*=\s*'", s):
    print('>>>', s[max(0,m.start()-200):m.start()+150].replace(chr(10),' ')[:340])
    print('---')
# funciones de cambio
for m in re.finditer(r'(function\s+\w*[Dd]evocion\w*|switchDevotion|cambiarDevocion|setDevotion)', s):
    print('FUNC >>>', s[max(0,m.start()-100):m.start()+250].replace(chr(10),' ')[:330])
    print('---')
