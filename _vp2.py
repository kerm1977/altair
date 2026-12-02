# -*- coding: utf-8 -*-
import io, sys
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
s = open(r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\index.html', encoding='utf-8', errors='replace').read()
j = s.find('id="prayersModal"')
k = s.find('<div class="modal fade', j+100)
frag = s[j:k if k > 0 else j+8000]
print('largo modal:', len(frag))
print(frag[-1300:])
