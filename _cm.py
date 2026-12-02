# -*- coding: utf-8 -*-
import io, sys, os, re
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
A = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\android'
mf = os.path.join(A, 'app', 'src', 'main', 'AndroidManifest.xml')
s = open(mf, encoding='utf-8', errors='replace').read()
print('package/manifest:')
print(s[:400])
for m in re.finditer(r'android:name="([^"]*MainActivity[^"]*)"', s):
    print('activity declarada:', m.group(1))
# donde viven las clases java
base = os.path.join(A, 'app', 'src', 'main', 'java')
for root, dd, ff in os.walk(base):
    for f in ff:
        if f.endswith('.java'):
            print('java:', os.path.join(root, f).replace(base, '.')[:110])
