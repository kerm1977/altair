# -*- coding: utf-8 -*-
import io, sys, re
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
p = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\index.html'
s = open(p, encoding='utf-8', errors='replace').read()

i = s.find('servidor OTA matriz')
if i < 0:
    print('no hallado')
    sys.exit()
# volcar la prueba actual para reemplazarla exacta
print(s[max(0,i-700):i+300])
