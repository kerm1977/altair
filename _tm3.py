# -*- coding: utf-8 -*-
# retematizar overlay con reemplazos directos — sin regex
import io, sys, re
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
p = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\js\ota.js'
s = open(p, encoding='utf-8', errors='replace').read()
cambios = 0

# 1) backdrop — cualquier variante conocida a difuminado azul-rojizo
for viejo in ["'background:rgba(13,110,253,.18);backdrop-filter:blur(8px);display:flex;align-items:center;' +",
              "'background:rgba(var(--page-bg-rgb,199,219,195),.28);backdrop-filter:blur(8px);display:flex;align-items:center;' +"]:
    if viejo in s:
        s = s.replace(viejo, "'background:linear-gradient(135deg,rgba(13,110,253,.30),rgba(178,34,52,.26));backdrop-filter:blur(10px);display:flex;align-items:center;' +", 1)
        cambios += 1
        print('backdrop azul-rojizo aplicado')
        break

# 2) caja — localizar la linea del box.style por su inicio fijo y reescribirla completa
import re as _re
m = _re.search(r"box\.style\.cssText='[^;]*';", s)
if m:
    print('box actual:', m.group(0)[:150])
    nueva = ("box.style.cssText='background:#ffffff;color:#212529;border-radius:18px;' +"
             "'padding:26px 24px;max-width:340px;width:100%;text-align:center;' +"
             "'box-shadow:0 14px 44px rgba(13,110,253,.22),0 6px 22px rgba(178,34,52,.18);font-family:system-ui,sans-serif';")
    s = s[:m.start()] + nueva + s[m.end():]
    cambios += 1
    print('caja blanca con sombra azul-rojiza')

# 3) boton — reescribir linea completa
m2 = _re.search(r"b\.style\.cssText='[^;]*';", s)
if m2:
    nueva_b = ("b.style.cssText='margin-top:16px;padding:11px 30px;border:none;border-radius:25px;' +"
               "'background:linear-gradient(135deg,#0d6efd,#b22234);color:#fff;font-size:.95rem;font-weight:600;' +"
               "'cursor:pointer;box-shadow:0 4px 14px rgba(13,110,253,.35)';")
    s = s[:m2.start()] + nueva_b + s[m2.end():]
    cambios += 1
    print('boton gradiente azul-rojizo')

open(p, 'w', encoding='utf-8', newline='\n').write(s)
print('cambios:', cambios)
# verificar restos verdes
verde = [x for x in ('c7dbc3', '199,219,195', 'neu-dark', 'neu-light') if x in s]
print('restos verdes:', verde if verde else 'ninguno')
