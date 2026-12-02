# -*- coding: utf-8 -*-
import io, sys
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
cambios = []

# 1) agregar enlace consola debajo de latribu.top en datos_tribu.js
p = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\js\datos_tribu.js'
s = open(p, encoding='utf-8', errors='replace').read()
viejo = '<a href="https://latribu.top" target="_blank" class="text-decoration-none social-link fw-bold"><i class="bi bi-globe me-2"></i>latribu.top</a>'
nuevo = viejo + '''
                    <a href="javascript:void(0)" onclick="window.devConsole&&devConsole.abrir();return false" class="text-decoration-none social-link fw-bold"><i class="bi bi-terminal me-2"></i>consola</a>'''
if viejo in s and 'bi-terminal me-2' not in s:
    s = s.replace(viejo, nuevo, 1)
    open(p, 'w', encoding='utf-8', newline='\n').write(s)
    cambios.append('enlace consola agregado al modal tribu')
else:
    cambios.append('ancla tribu: ' + ('ya estaba' if 'bi-terminal me-2' in s else 'NO HALLADA'))

# 2) quitar boton flotante del pie en index.html
p2 = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\index.html'
s2 = open(p2, encoding='utf-8', errors='replace').read()
btn = '<button id="btnConsolaDev" type="button" class="btn btn-light text-secondary rounded-circle shadow action-btn border" title="Consola de desarrollo"><i class="bi bi-terminal"></i></button>'
if btn in s2:
    s2 = s2.replace(btn, '', 1)
    open(p2, 'w', encoding='utf-8', newline='\n').write(s2)
    cambios.append('boton flotante eliminado')
else:
    cambios.append('boton flotante no hallado en index.html')

print(chr(10).join(cambios))
