# -*- coding: utf-8 -*-
# modal continuar/reiniciar + guardado robusto de progreso por devocion
import io, sys, re
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
fp = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\js\index.js'
s = open(fp, encoding='utf-8', errors='replace').read()

# ver la parte final de changeDevotion — que hace despues de cambiar iconos
i = s.find('window.changeDevotion = function()')
j = s.find('logicalSteps = generateSteps(currentDevotion);', i)
# ojo: hay DOS generateSteps — el de carga inicial y el del cambio. tomar el que esta dentro de changeDevotion
print('--- dentro de changeDevotion tras generateSteps ---')
print(s[j:j+1400])
