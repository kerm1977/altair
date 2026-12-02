# -*- coding: utf-8 -*-
import io, sys, re
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
p = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\index.html'
s = open(p, encoding='utf-8', errors='replace').read()
i = s.find('senderismo')
print(s[max(0,i-500):i+600])
print('=====BTN===')
j = s.find('btnConsolaDev')
print(s[max(0,j-400):j+400])
