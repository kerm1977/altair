# -*- coding: utf-8 -*-
import io, sys, re
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
css = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\css\index.css'
s = open(css, encoding='utf-8', errors='replace').read()
# la regla movil tambien tiene padding 100 — bajarla igual que la de PC
o = s
s = s.replace('padding-top: 100px; /* Aumentado para que el decenario no choque NUNCA con el indicador superior */',
              'padding-top: 64px; /* escenario subido — indicador a la izquierda ya no choca */', 1)
if s != o:
    open(css, 'w', encoding='utf-8', newline='\n').write(s)
    print('padding movil corregido 100->64')
else:
    print('ancla movil no hallada')
