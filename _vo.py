# -*- coding: utf-8 -*-
import io, sys, re
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
p = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\js\ota.js'
s = open(p, encoding='utf-8', errors='replace').read()
print('== total lineas:', len(s.splitlines()))
# ver todo lo relacionado con download/set/reload del CapacitorUpdater
for m in re.finditer(r'(download|CapacitorUpdater|\.set\(|reload|window\.location|aplicar|instala)', s, re.I):
    ini = max(0, m.start()-60)
    print('>>>', s[ini:m.start()+150].replace(chr(10),' ')[:210])
    print('---')
