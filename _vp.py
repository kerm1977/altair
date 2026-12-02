# -*- coding: utf-8 -*-
import io, sys
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
p = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\index.html'
s = open(p, encoding='utf-8', errors='replace').read()
i = s.find('prayersModal')
print(s[max(0,i-100):i+1600])
print('===FIN MODAL===')
j = s.find('id="prayersModal"')
k = s.find('</div>\n                </div>\n            </div>', j)
print(s[j:j+1800])
