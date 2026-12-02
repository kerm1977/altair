# -*- coding: utf-8 -*-
import io, sys
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
p = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\css\index.css'
s = open(p, encoding='utf-8', errors='replace').read()
# reemplazar la regla anterior por una con especificidad doble que vence a bootstrap
viejo = '''/* pildora-compacta: inicio mas pequena y discreta */
.step-indicator-fixed {
    padding: 4px 14px !important;
    font-size: 0.8rem !important;
}'''
nuevo = '''/* pildora-compacta: inicio mas pequena y discreta — especificidad doble vence a bootstrap */
.step-indicator-fixed.step-indicator-fixed {
    padding: 3px 12px !important;
    font-size: 0.72rem !important;
    top: 6px !important;
}'''
if viejo in s:
    s = s.replace(viejo, nuevo, 1)
    open(p, 'w', encoding='utf-8', newline='\n').write(s)
    print('regla reforzada con doble clase + top forzado')
else:
    print('regla anterior no hallada — agrego nueva')
    s += '\n' + nuevo + '\n'
    open(p, 'w', encoding='utf-8', newline='\n').write(s)
    print('agregada al final')
