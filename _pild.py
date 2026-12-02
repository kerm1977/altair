# -*- coding: utf-8 -*-
import io, sys
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
p = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\css\index.css'
s = open(p, encoding='utf-8', errors='replace').read()
o = s
# mas pegada arriba
s = s.replace('    top: 30px; /* Alineado exactamente con fab-settings en PC */', '    top: 10px; /* pegada al borde superior */', 1)
s = s.replace('        top: 25px;', '        top: 8px;', 1)
# mas pequena: reducir padding y fuente via regla propia
if 'pildora-compacta' not in s:
    s += '''
/* pildora-compacta: inicio mas pequena y discreta */
.step-indicator-fixed {
    padding: 4px 14px !important;
    font-size: 0.8rem !important;
}
'''
if s != o:
    open(p, 'w', encoding='utf-8', newline='\n').write(s)
    print('pildora achicada y subida')
else:
    print('anclas no halladas')
