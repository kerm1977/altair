# -*- coding: utf-8 -*-
# portar TribalFtpPlugin + MainActivity registrado + devconsole de tablamagica a altair
import io, sys, os
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
B = r'C:\Users\MINIOS\Documents\appfactory'
SHELL = os.path.join(B, 'apk_shell', 'android', 'app', 'src', 'main', 'java', 'com', 'miapp', 'local')
TM = os.path.join(B, 'proyectos', 'moviles', 'tablamagica')
AL = os.path.join(B, 'proyectos', 'otras', 'altair')
ALJ = os.path.join(AL, 'android', 'app', 'src', 'main', 'java', 'com', 'miapp', 'local')
os.makedirs(ALJ, exist_ok=True)

# 1) copiar TODOS los plugins java del shell (TribalFtp y cualquier acompanante)
copiados = []
for f in os.listdir(SHELL):
    if f.endswith('.java'):
        s = open(os.path.join(SHELL, f), encoding='utf-8', errors='replace').read()
        open(os.path.join(ALJ, f), 'w', encoding='utf-8', newline='\n').write(s)
        copiados.append(f)
print('java copiados:', copiados)

# 2) MainActivity: el shell registra plugins en onCreate — copiar esa version tal cual
ma_shell = os.path.join(SHELL, 'MainActivity.java')
if os.path.isfile(ma_shell):
    s = open(ma_shell, encoding='utf-8', errors='replace').read()
    open(os.path.join(ALJ, 'MainActivity.java'), 'w', encoding='utf-8', newline='\n').write(s)
    print('MainActivity del shell instalado (registra plugins)')
    print(s[:400])

# 3) devconsole de tablamagica -> altair www
dc_src = os.path.join(TM, 'www', 'js', 'devconsole.js')
if os.path.isfile(dc_src):
    s = open(dc_src, encoding='utf-8', errors='replace').read()
    s = s.replace('18700', '18706').replace('19700', '19706')
    open(os.path.join(AL, 'www', 'js', 'devconsole.js'), 'w', encoding='utf-8', newline='\n').write(s)
    print('devconsole.js copiado con puertos altair')
else:
    print('NO hay devconsole en tablamagica??')

# 4) cablear devconsole en index.html si falta
idx = os.path.join(AL, 'www', 'index.html')
s = open(idx, encoding='utf-8', errors='replace').read()
if 'devconsole.js' not in s:
    s = s.replace('</body>', '<script src="js/devconsole.js"></script>\n</body>', 1)
    open(idx, 'w', encoding='utf-8', newline='\n').write(s)
    print('index cableado con devconsole')
else:
    print('index ya tenia devconsole')
print('PORT COMPLETO')
