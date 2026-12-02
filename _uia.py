# -*- coding: utf-8 -*-
import io, sys, os, re
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
AL = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair'

# 1) CSS de la pildora y el escenario — revisar reglas actuales
css_p = os.path.join(AL, 'www', 'css')
print('css files:', sorted(os.listdir(css_p))[:12])
for x in sorted(os.listdir(css_p)):
    if x.endswith('.css'):
        c = open(os.path.join(css_p, x), encoding='utf-8', errors='replace').read()
        for nom in ('step-indicator-fixed', 'main-content'):
            if nom in c:
                i = c.find(nom)
                print(x, ':', c[max(0, i - 30):i + 260].replace('\n', ' ')[:280])
