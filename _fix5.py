# -*- coding: utf-8 -*-
import io, sys, os, re
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
p = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\js\devconsole.js'
s = open(p, encoding='utf-8', errors='replace').read()
# encontrar el umbral de toques actual
for m in re.finditer(r'(>=\s*10|==\s*10|>\s*9|>=\s*9|10\s*veces|cinco|diez)', s):
    print('candidato umbral:', s[max(0, m.start()-60):m.start()+60].replace('\n', ' ')[:130])
o = s
s = re.sub(r'>=\s*10', '>= 5', s)
s = re.sub(r'==\s*10', '== 5', s)
s = re.sub(r'>\s*9(?!\d)', '> 4', s)
if s != o:
    open(p, 'w', encoding='utf-8', newline='\n').write(s)
    print('umbral cambiado a 5 toques')
else:
    print('no hallé umbral 10 — revisar manual')
