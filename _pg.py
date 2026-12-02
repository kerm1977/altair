# -*- coding: utf-8 -*-
# persistir progreso por devocion — no se pierde al rotar la pildora
import io, sys, re
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
fp = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\js\index.js'
s = open(fp, encoding='utf-8', errors='replace').read()
hechos = []

# 1) al cambiar de devocion: guardar paso actual de la devocion saliente
ancla = "currentDevotion = checkedDevotion.value;"
i = s.find(ancla)
if i > 0 and 'progresoPorDevocion' not in s:
    inj = '''// progresoPorDevocion: cada devocionario recuerda su paso
        try {
            var _pp = JSON.parse(localStorage.getItem('progreso_por_devocion') || '{}');
            _pp[currentDevotion] = currentStepIndex;
            localStorage.setItem('progreso_por_devocion', JSON.stringify(_pp));
        } catch (e) {}
        '''
    s = s[:i] + inj + s[i:]
    hechos.append('guardado de progreso al cambiar')

# 2) al terminar de generar pasos de la nueva devocion: restaurar
# buscar asignaciones de currentStepIndex = 0 tipicas tras cambio
m = re.search(r'currentStepIndex\s*=\s*0\s*;', s)
if m and 'restaurar progreso' not in s:
    inj2 = '''currentStepIndex = 0;
        // restaurar progreso propio de esta devocion si existia
        try {
            var _pp2 = JSON.parse(localStorage.getItem('progreso_por_devocion') || '{}');
            if (typeof _pp2[currentDevotion] === 'number') currentStepIndex = _pp2[currentDevotion];
        } catch (e) {}'''
    s = s[:m.start()] + inj2 + s[m.end():]
    hechos.append('restauracion de progreso al entrar')

if hechos:
    open(fp, 'w', encoding='utf-8', newline='\n').write(s)
print(' | '.join(hechos) if hechos else 'ANCLAS NO HALLADAS')
