# -*- coding: utf-8 -*-
# paso 2: corregir puerto del bundle server en ota.js (8891->18706), sync, fix java, compilar
import io, sys, os, subprocess, time
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
AL = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair'

# 1) ota.js: el servidor de bundle de altair es 18706 (identico mecanismo, otro puerto)
p = os.path.join(AL, 'www', 'js', 'ota.js')
s = open(p, encoding='utf-8', errors='replace').read()
s = s.replace('8891', '18706').replace('8892', '19706')
open(p, 'w', encoding='utf-8', newline='\n').write(s)
import re
print('puertos finales ota.js:', sorted(set(re.findall(r'(?:8890|8891|8892|18706|19706|18700)', s))))

# 2) cap sync android (copia www al apk y regenera gradle)
npx = r'C:\Program Files\nodejs\npx.cmd'
log = open(os.path.join(AL, '_build5.log'), 'w', buffering=1)
log.write('== sync ==\n')
r1 = subprocess.run([npx, 'cap', 'sync', 'android'], cwd=AL, stdout=log, stderr=subprocess.STDOUT)
log.write('sync rc=%d\n' % r1.returncode)

# 3) fix java 21->17 en gradle regenerados
A = os.path.join(AL, 'android')
for f in (os.path.join(A, 'app', 'capacitor.build.gradle'),
          os.path.join(A, 'capacitor-cordova-android-plugins', 'build.gradle')):
    if os.path.isfile(f):
        g = open(f, encoding='utf-8', errors='replace').read()
        g2 = g.replace('VERSION_21', 'VERSION_17')
        if g2 != g:
            open(f, 'w', encoding='utf-8', newline='\n').write(g2)
            log.write('fix java17 en %s\n' % os.path.basename(f))

# 4) compilar
log.write('== gradle ==\n')
env2 = dict(os.environ, ANDROID_HOME=r'C:\Users\MINIOS\Documents\appfactory\tools\sdk')
r2 = subprocess.run(['cmd', '/c', 'gradlew.bat', 'assembleDebug', '--console=plain'],
                    cwd=A, stdout=log, stderr=subprocess.STDOUT, env=env2)
apk = os.path.join(A, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk')
log.write('\nfin rc=%d apk=%s\n' % (r2.returncode, os.path.isfile(apk)))
log.close()
print('sync rc=%d build rc=%d apk=%s' % (r1.returncode, r2.returncode, os.path.isfile(apk)))
# 5) copiar a raiz si salio
if os.path.isfile(apk):
    import shutil
    shutil.copy2(apk, os.path.join(AL, 'altair.apk'))
    print('altair.apk actualizado:', os.path.getsize(os.path.join(AL, 'altair.apk')))
