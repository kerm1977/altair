# -*- coding: utf-8 -*-
import io, sys
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
p = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\js\ota.js'
s = open(p, encoding='utf-8', errors='replace').read()
viejo = "'border-radius:12px;background:var(--page-bg,#c7dbc3);color:#111827;font-weight:800;cursor:pointer;"
nuevo = "'border-radius:25px;background:linear-gradient(135deg,#0d6efd,#b22234);color:#ffffff;font-weight:800;cursor:pointer;box-shadow:0 4px 14px rgba(13,110,253,.35);"
if viejo in s:
    s = s.replace(viejo, nuevo, 1)
    open(p, 'w', encoding='utf-8', newline='\n').write(s)
    print('boton retematizado azul-rojizo')
else:
    print('ancla del boton no hallada')
