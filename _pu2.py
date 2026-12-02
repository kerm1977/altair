# -*- coding: utf-8 -*-
import io, sys, os
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
AL = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair'
css = os.path.join(AL, 'www', 'css', 'index.css')
s = open(css, encoding='utf-8', errors='replace').read()

# 1) pildora a la izquierda — misma altura, sin centrar
viejo = 'left: 50%;\n    transform: translateX(-50%);'
if viejo in s:
    s = s.replace(viejo, 'left: 16px;\n    transform: none;', 1)
    print('pildora movida a la izquierda')
else:
    print('ancla pildora variante — busco flexible')
    import re
    s2, n = re.subn(r'left:\s*50%;\s*\n\s*transform:\s*translateX\(-50%\);', 'left: 16px;\n    transform: none;', s)
    if n:
        s = s2
        print('pildora movida (regex)')
    else:
        print('NO SE PUDO MOVER — revisar manual')

# 2) subir el escenario — menos padding superior
viejo2 = 'padding-top: 100px;'
if viejo2 in s:
    s = s.replace(viejo2, 'padding-top: 64px;', 1)
    print('escenario subido (padding 100->64)')
viejo3 = 'padding-top: 140px !important;'
if viejo3 in s:
    s = s.replace(viejo3, 'padding-top: 104px !important;', 1)
    print('contenido oraciones subido (140->104)')

open(css, 'w', encoding='utf-8', newline='\n').write(s)

# 3) modal OTA mas bonito — tipografia serif dorada religiosa + borde doble
p = os.path.join(AL, 'www', 'js', 'ota.js')
t = open(p, encoding='utf-8', errors='replace').read()
viejo_h3 = "'<h3 style=\"margin:0 0 8px;font-size:1.05rem;color:#111827;font-weight:800\">' + titulo + '</h3>'"
nuevo_h3 = "'<h3 style=\"margin:0 0 10px;font-size:1.15rem;color:#0d6efd;font-weight:700;letter-spacing:.3px;font-family:Georgia,serif\">' + titulo + '</h3>'"
if viejo_h3 in t:
    t = t.replace(viejo_h3, nuevo_h3, 1)
    print('titulo del modal embellecido')
# borde dorado sutil alrededor del azul
t = t.replace('border-top:5px solid #0d6efd;', 'border-top:5px solid #0d6efd;border-bottom:3px solid #d4af37;', 1)
open(p, 'w', encoding='utf-8', newline='\n').write(t)
print('modal con acento dorado de la app')
print('PATCHES LISTOS')
