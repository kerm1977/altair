# -*- coding: utf-8 -*-
import io, sys, re
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
p = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\css\index.css'
s = open(p, encoding='utf-8', errors='replace').read()
# buscar reglas de bolitas/beads
for m in re.finditer(r'\.(bead|bolita|rosary-bead|active)[^{]*\{', s):
    frag = s[m.start():m.start()+380].split('}')[0]
    print(frag + '}')
    print('---')
