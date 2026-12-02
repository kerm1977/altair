# -*- coding: utf-8 -*-
import io, sys
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
p = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\android\app\src\main\AndroidManifest.xml'
s = open(p, encoding='utf-8').read()
viejo = '<application\n        android:allowBackup="true"'
nuevo = '<application\n        android:usesCleartextTraffic="true"\n        android:allowBackup="true"'
if viejo in s and 'usesCleartextTraffic' not in s:
    s = s.replace(viejo, nuevo, 1)
    open(p, 'w', encoding='utf-8', newline='\n').write(s)
    print('usesCleartextTraffic agregado al manifiesto')
elif 'usesCleartextTraffic' in s:
    print('ya estaba')
else:
    print('ancla no hallada')
