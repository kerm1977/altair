# -*- coding: utf-8 -*-
# 1) mejorar diagnostico: volcar la lista real de plugins que ve el puente
import io, sys, os
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
idx = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\index.html'
s = open(idx, encoding='utf-8', errors='replace').read()
viejo = "lineas.push('receptor TribalFtp: '+(window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.TribalFtp?'PRESENTE':'AUSENTE'));"
nuevo = ("try{var llaves=window.Capacitor&&Capacitor.Plugins?Object.keys(Capacitor.Plugins):[];"
         "lineas.push('plugins visibles: '+llaves.join(','));}catch(e2){}\n   "
         "lineas.push('receptor TribalFtp: '+(window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.TribalFtp?'PRESENTE':'AUSENTE'));")
if viejo in s:
    s = s.replace(viejo, nuevo, 1)
    open(idx, 'w', encoding='utf-8', newline='\n').write(s)
    print('diagnostico mejorado — ahora lista todos los plugins visibles')
else:
    print('ancla no hallada')
