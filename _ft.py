# -*- coding: utf-8 -*-
# 1) barra continua suave  2) modal continuar/reiniciar progreso al cambiar devocion
import io, sys, re
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
hechos = []
base = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www'

# ---------- 1) barra continua — quitar segmentos, una sola barra ----------
fc = base + r'\css\index.css'
c = open(fc, encoding='utf-8', errors='replace').read()
# revertir estilos segmentados
seg_css_ini = c.find('/* segmentos de la barra de progreso')
if seg_css_ini > 0:
    seg_css_fin = c.find('}', c.find('.seg-progreso.actual', seg_css_ini))
    # quitar todo el bloque de segmentos hasta el ultimo cierre
    bloque_fin = c.find('}\n', seg_css_fin) + 2
    c = c[:seg_css_ini] + c[bloque_fin:]
    hechos.append('css segmentos eliminado')

fp = base + r'\index.html'
s = open(fp, encoding='utf-8', errors='replace').read()
# reemplazar la logica segmentada por continua — avance por paso, no por cuentas
vi = s.find('// barra segmentada: un segmento por cuenta')
if vi > 0:
    vf = s.find('</script>', vi)
    nuevo = '''// barra continua — avanza suave con el paso actual del devocionario
(function () {
    function pintar() {
        try {
            var rel = document.querySelector('#barra-progreso-devocion .relleno');
            if (!rel) return;
            var pasos = window.logicalStepsCount || 0;
            var actual = typeof window.currentStepPublic === 'number' ? window.currentStepPublic : 0;
            if (pasos > 0) rel.style.height = Math.min(100, Math.round(((actual + 1) / pasos) * 100)) + '%';
        } catch (e) {}
    }
    setInterval(pintar, 800);
})();
'''
    s = s[:vi] + nuevo + s[vf:]
    hechos.append('logica barra continua')

# restaurar estilos originales de la barra (relleno visible)
c2 = open(fc, encoding='utf-8', errors='replace').read()
if 'overflow: visible;\n    display: flex' in c2:
    c2 = c2.replace('''    background: transparent;
    overflow: visible;
    display: flex;
    flex-direction: column-reverse;
    gap: 2px;
''', '''    background: rgba(0, 0, 0, 0.08);
    overflow: hidden;
''', 1)
    c2 = c2.replace('#barra-progreso-devocion .relleno { display: none; }\n', '', 1)
    open(fc, 'w', encoding='utf-8', newline='\n').write(c2)
    hechos.append('relleno restaurado')

# ---------- 2) index.js: exponer pasos publicos + modal continuar/reiniciar ----------
fj = base + r'\js\index.js'
j = open(fj, encoding='utf-8', errors='replace').read()

# 2a) exponer para la barra
if 'currentStepPublic' not in j:
    j = j.replace('function updateUI() {', '''// exposicion publica para la barra de progreso
window.currentStepPublic = currentStepIndex;
window.logicalStepsCount = logicalSteps.length;

function updateUI() {''', 1)
    # actualizar en cada cambio de paso — dentro de updateUI tras fijar step
    j = j.replace('const step = logicalSteps[currentStepIndex];',
                  'const step = logicalSteps[currentStepIndex];\n    window.currentStepPublic = currentStepIndex;\n    window.logicalStepsCount = logicalSteps.length;', 1)
    hechos.append('pasos expuestos para barra')

# 2b) modal continuar/reiniciar al cambiar devocion
if 'modalContinuarProgreso' not in j:
    # inyectar dentro de changeDevotion antes de resetDecenario: si hay progreso guardado, preguntar
    viejo_reset = '''    updateProgressUI();
    resetDecenario();
};'''
    nuevo_reset = '''    updateProgressUI();

    // modalContinuarProgreso: si esta devocion tenia avance guardado, preguntar
    try {
        var _pp3 = JSON.parse(localStorage.getItem('progreso_por_devocion') || '{}');
        var _guardado = _pp3[currentDevotion];
        if (typeof _guardado === 'number' && _guardado > 0) {
            var _ov = document.createElement('div');
            _ov.style.cssText = 'position:fixed;inset:0;z-index:2200;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:20px';
            _ov.innerHTML = '<div style="background:#fff;border-radius:16px;padding:22px;max-width:330px;width:100%;text-align:center;box-shadow:0 10px 34px rgba(0,0,0,.3)">' +
                '<div style="font-size:1rem;font-weight:700;color:#212529;margin-bottom:8px">Progreso guardado</div>' +
                '<div style="font-size:.9rem;color:#495057;margin-bottom:16px;line-height:1.5">Tenías un avance en este devocionario. ¿Querés continuar donde quedaste o empezar desde cero?</div>' +
                '<div style="display:flex;flex-direction:column;gap:8px">' +
                '<button data-x="cont" style="padding:10px;border:none;border-radius:10px;background:#0d6efd;color:#fff;font-weight:700;cursor:pointer">Continuar mi progreso</button>' +
                '<button data-x="cero" style="padding:10px;border:1px solid #ced4da;border-radius:10px;background:#fff;color:#495057;cursor:pointer">Empezar desde cero</button>' +
                '</div></div>';
            document.body.appendChild(_ov);
            _ov.querySelector('[data-x=cont]').onclick = function () {
                _ov.remove();
                currentStepIndex = _guardado;
                window.currentStepPublic = currentStepIndex;
                updateUI();
                resetDecenario();
            };
            _ov.querySelector('[data-x=cero]').onclick = function () {
                _ov.remove();
                delete _pp3[currentDevotion];
                localStorage.setItem('progreso_por_devocion', JSON.stringify(_pp3));
                resetDecenario();
            };
        } else {
            resetDecenario();
        }
    } catch (e) { resetDecenario(); }
};'''
    if viejo_reset in j:
        j = j.replace(viejo_reset, nuevo_reset, 1)
        hechos.append('modal continuar/reiniciar instalado')
    else:
        hechos.append('ANCLA RESET NO HALLADA')

open(fj, 'w', encoding='utf-8', newline='\n').write(j)
open(fp, 'w', encoding='utf-8', newline='\n').write(s)
print(' | '.join(hechos))
