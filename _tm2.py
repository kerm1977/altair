# -*- coding: utf-8 -*-
# reescribir el overlay completo — blanco con difuminado azul/rojizo del escenario
import io, sys, re
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
p = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\js\ota.js'
s = open(p, encoding='utf-8', errors='replace').read()

# 1) fondo difuminado azul-rojizo (como los tonos del rosario: azul cielo y rojo/carmesi)
s = re.sub(r"'background:rgba\(13,110,253,\.18\);backdrop-filter:blur\(8px);[^']*' \+",
    "'background:linear-gradient(135deg,rgba(13,110,253,.30),rgba(178,34,52,.26));backdrop-filter:blur(10px);display:flex;align-items:center;' +", s, count=1)
# por si quedo la variante anterior verde
s = re.sub(r"'background:rgba\(var\(--page-bg-rgb[^']*' \+",
    "'background:linear-gradient(135deg,rgba(13,110,253,.30),rgba(178,34,52,.26));backdrop-filter:blur(10px);display:flex;align-items:center;' +", s, count=1)

# 2) caja completamente blanca con sombra azul-rojiza suave
s = re.sub(r"'background:#ffffff;color:#212529;border-radius:16px;border-top:5px solid #0d6efd;border-bottom:3px solid #d4af37;' \+\s*'padding:24px 24px;max-width:340px;width:100%;text-align:center;' \+\s*'box-shadow:0 12px 40px rgba\(13,110,253,\.28\),0 2px 8px rgba\(0,0,0,\.18\);font-family:system-ui,sans-serif';",
    "'background:#ffffff;color:#212529;border-radius:18px;' +\n            'padding:26px 24px;max-width:340px;width:100%;text-align:center;' +\n            'box-shadow:0 14px 44px rgba(13,110,253,.22),0 6px 22px rgba(178,34,52,.18);font-family:system-ui,sans-serif';", s, count=1)

# 3) el boton — encontrar su estilo actual y blanquearlo/azularlo
m = re.search(r"(b\.style\.cssText=')([^']*)(')", s)
if m:
    print('boton actual:', m.group(2)[:220])
    nuevo_btn = ("margin-top:16px;padding:11px 30px;border:none;border-radius:25px;"
        "background:linear-gradient(135deg,#0d6efd,#b22234);color:#fff;font-size:.95rem;font-weight:600;"
        "cursor:pointer;box-shadow:0 4px 14px rgba(13,110,253,.35)")
    s = s[:m.start(2)] + nuevo_btn + s[m.end(2):]
    print('boton retematizado gradiente azul-rojizo')
else:
    print('boton no hallado')

open(p, 'w', encoding='utf-8', newline='\n').write(s)
print('overlay completamente retematizado — blanco azul/rojizo')

# verificar que no queden verdes neumorficos
s2 = open(p, encoding='utf-8').read()
verde = [x for x in ('c7dbc3', '199,219,195', 'neu-dark', 'neu-light', 'page-bg') if x in s2]
print('restos verdes/neumorficos:', verde if verde else 'ninguno')
