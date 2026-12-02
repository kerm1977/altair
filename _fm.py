# -*- coding: utf-8 -*-
import io, sys, os
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
mf = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\android\app\src\main\AndroidManifest.xml'
s = open(mf, encoding='utf-8', errors='replace').read()
viejo = 'android:name="com.getcapacitor.BridgeActivity"'
if viejo in s:
    s = s.replace(viejo, 'android:name="com.miapp.local.MainActivity"', 1)
    open(mf, 'w', encoding='utf-8', newline='\n').write(s)
    print('manifest corregido — ahora arranca com.miapp.local.MainActivity con los plugins')
else:
    print('ya estaba corregido o ancla distinta')
