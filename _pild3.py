# -*- coding: utf-8 -*-
import io, sys
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
p = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\css\index.css'
s = open(p, encoding='utf-8', errors='replace').read()
viejo = '''    padding: 3px 12px !important;
    font-size: 0.72rem !important;'''
nuevo = '''    padding: 5px 15px !important;
    font-size: 0.82rem !important;'''
if viejo in s:
    s = s.replace(viejo, nuevo, 1)
    open(p, 'w', encoding='utf-8', newline='\n').write(s)
    print('tamano intermedio aplicado')
else:
    print('ancla no hallada')
