# -*- coding: utf-8 -*-
import io, sys, re
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
s = open(r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\js\index.js', encoding='utf-8', errors='replace').read()
# ver el handler completo de cambio de devocion
i = s.find('checkedDevotion')
print(s[max(0,i-600):i+1500])
