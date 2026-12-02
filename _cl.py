# -*- coding: utf-8 -*-
import io, sys
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

# 1) ver datos_tribu.js completo
p = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\js\datos_tribu.js'
s = open(p, encoding='utf-8', errors='replace').read()
print('=== datos_tribu.js ===')
print(s[-1500:])
