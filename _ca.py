# -*- coding: utf-8 -*-
import io, sys, os, re
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
mf = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\android\app\src\main\AndroidManifest.xml'
s = open(mf, encoding='utf-8', errors='replace').read()
# activity con LAUNCHER intent
i = s.find('MAIN')
print(s[max(0, i-700):i+300])
