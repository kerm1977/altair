# -*- coding: utf-8 -*-
# reemplazo fragmento por fragmento — las concatenaciones literales del overlay
import io, sys, re
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
p = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\js\ota.js'
s = open(p, encoding='utf-8', errors='replace').read()

# volcar el estado actual del overlay para calibrar
i = s.find('function overlay')
print('--- overlay actual ---')
print(s[i:i+1300])
