# -*- coding: utf-8 -*-
import io, sys, re
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
fp = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\js\index.js'
s = open(fp, encoding='utf-8', errors='replace').read()
for m in re.finditer(r'stepBadge\.textContent|stepBadge\.innerText|badgeIcon\.className', s):
    print('>>>', s[max(0,m.start()-260):m.start()+140].replace(chr(10),' ')[:400])
    print('---')
