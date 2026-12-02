# -*- coding: utf-8 -*-
# retematizar el overlay del ota.js de altair — azul/blanco acorde a la app (bootstrap religioso)
import io, sys, os
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
p = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\js\ota.js'
s = open(p, encoding='utf-8', errors='replace').read()

viejo_bg = "'background:rgba(var(--page-bg-rgb,199,219,195),.28);backdrop-filter:blur(8px);display:flex;align-items:center;' +"
nuevo_bg = "'background:rgba(13,110,253,.18);backdrop-filter:blur(8px);display:flex;align-items:center;' +"
viejo_box = "'background:var(--page-bg,#c7dbc3);color:#334155;border-radius:20px;' +\n            'padding:22px 24px;max-width:340px;width:100%;text-align:center;' +\n            'box-shadow:calc(var(--shx) * 3px) calc(var(--shy) * 3px) 8px rgba(var(--neu-dark-rgb),.62),calc(var(--shx) * -2px) calc(var(--shy) * -2px) 6px rgba(var(--neu-light-rgb),.85);font-family:system-ui,sans-serif';"
nuevo_box = "'background:#ffffff;color:#212529;border-radius:16px;border-top:5px solid #0d6efd;' +\n            'padding:24px 24px;max-width:340px;width:100%;text-align:center;' +\n            'box-shadow:0 12px 40px rgba(13,110,253,.28),0 2px 8px rgba(0,0,0,.18);font-family:system-ui,sans-serif';"

cambios = 0
if viejo_bg in s:
    s = s.replace(viejo_bg, nuevo_bg, 1); cambios += 1
if viejo_box in s:
    s = s.replace(viejo_box, nuevo_box, 1); cambios += 1
print('cambios de tema aplicados:', cambios)

# boton del overlay tambien — buscar su estilo
import re
m = re.search(r"b\.style\.cssText='([^']{0,300})'", s)
if m:
    print('boton actual:', m.group(1)[:200])

open(p, 'w', encoding='utf-8', newline='\n').write(s)
print('tema altair aplicado al modal de conectividad')
