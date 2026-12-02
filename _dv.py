# -*- coding: utf-8 -*-
import io, sys
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
hechos = []

# ---------- 1) index.js: pildora dinamica + marcar devocion en body ----------
fp = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\js\index.js'
s = open(fp, encoding='utf-8', errors='replace').read()

viejo = 'if(stepBadge) stepBadge.textContent = step.badge;'
nuevo = '''if(stepBadge) {
            var nombreDev = currentDevotion === 'misericordia' ? 'Misericordia' : (currentDevotion === 'rosario' ? 'Rosario' : 'Niño Jesús');
            stepBadge.textContent = nombreDev;
        }
        document.body.dataset.devocion = currentDevotion;'''
if viejo in s and 'nombreDev' not in s:
    s = s.replace(viejo, nuevo, 1)
    open(fp, 'w', encoding='utf-8', newline='\n').write(s)
    hechos.append('pildora dinamica por devocion')
elif 'nombreDev' in s:
    hechos.append('pildora ya estaba')
else:
    hechos.append('ANCLA PILADORA NO HALLADA')

# ---------- 2) index.css: halo por devocion ----------
fc = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\css\index.css'
c = open(fc, encoding='utf-8', errors='replace').read()
if 'devocion="rosario"' not in c:
    c += '''
/* halo por devocion — misericordia conserva el original azul/rosado/dorado */
body[data-devocion="rosario"] .bead-wrapper.active::before {
    background: conic-gradient(
        rgba(255, 160, 170, 0.0),
        rgba(230, 60, 80, 0.85) 70deg,
        rgba(255, 190, 200, 0.0) 110deg,
        rgba(200, 30, 60, 0.8) 170deg,
        rgba(255, 220, 225, 0.0) 220deg,
        rgba(255, 120, 140, 0.8) 280deg,
        rgba(255, 200, 210, 0.0) 330deg,
        rgba(230, 60, 80, 0.0) 360deg
    );
}
body[data-devocion="nino"] .bead-wrapper.active::before,
body:not([data-devocion]) .bead-wrapper.active::before {
    background: conic-gradient(
        rgba(150, 220, 160, 0.0),
        rgba(80, 160, 90, 0.85) 70deg,
        rgba(220, 190, 150, 0.0) 110deg,
        rgba(150, 100, 60, 0.8) 170deg,
        rgba(255, 200, 200, 0.0) 220deg,
        rgba(210, 60, 70, 0.8) 280deg,
        rgba(180, 230, 190, 0.0) 330deg,
        rgba(80, 160, 90, 0.0) 360deg
    );
}
'''
    open(fc, 'w', encoding='utf-8', newline='\n').write(c)
    hechos.append('halo por devocion agregado')
else:
    hechos.append('halo ya estaba')

print(' | '.join(hechos))
