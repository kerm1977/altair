# -*- coding: utf-8 -*-
import io, sys, os, re
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
AL = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair'
idx = open(os.path.join(AL, 'www', 'index.html'), encoding='utf-8', errors='replace').read()
print('largo index:', len(idx))
# pie de pagina — buscar tribu/senderismo
for m in re.finditer(r'(?i)(tribu|senderismo|footer|pie)', idx):
    print('...', idx[max(0, m.start()-80):m.start()+150].replace('\n', ' ')[:230])
    print('==')
    if m.start() > 30000:
        break
