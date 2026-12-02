# -*- coding: utf-8 -*-
import io, sys, re
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
s = open(r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\android\app\src\main\java\com\miapp\local\TribalFtpPlugin.java', encoding='utf-8', errors='replace').read()
# rutas que atiende el servidor
for m in re.finditer(r'"(/[a-zA-Z]+)"', s):
    print('ruta:', m.group(1))
for m in re.finditer(r'tribalPing|notifyEvent|emit', s):
    print('evento:', s[max(0, m.start()-100):m.start()+100].replace('\n', ' ')[:200])
    print('==')
