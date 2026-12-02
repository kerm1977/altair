# -*- coding: utf-8 -*-
# barra de progreso vertical al lado izquierdo + empuje final
import io, sys
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
hechos = []

# 1) css de la barra
fc = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\css\index.css'
c = open(fc, encoding='utf-8', errors='replace').read()
if 'barra-progreso-devocion' not in c:
    c += '''
/* barra de progreso vertical del avance — lado izquierdo */
#barra-progreso-devocion {
    position: fixed;
    left: 6px;
    top: 20%;
    height: 60%;
    width: 6px;
    background: rgba(0, 0, 0, 0.08);
    border-radius: 4px;
    z-index: 1029;
    overflow: hidden;
}
#barra-progreso-devocion .relleno {
    position: absolute;
    bottom: 0;
    left: 0;
    width: 100%;
    height: 0%;
    background: linear-gradient(to top, #0d6efd, #b22234);
    border-radius: 4px;
    transition: height 0.5s ease;
}
'''
    open(fc, 'w', encoding='utf-8', newline='\n').write(c)
    hechos.append('css barra')

# 2) elemento + logica en index.html
fp = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\index.html'
s = open(fp, encoding='utf-8', errors='replace').read()
if 'barra-progreso-devocion' not in s:
    frag = '''
<div id="barra-progreso-devocion"><div class="relleno"></div></div>
<script>
// actualiza la barra vertical con el avance del paso actual
(function () {
    function pintar() {
        try {
            var badge = document.getElementById('step-badge');
            var rel = document.querySelector('#barra-progreso-devocion .relleno');
            if (!rel) return;
            // el total y el paso los expone index.js por pasos — estimar por cuentas completadas
            var total = document.querySelectorAll('.bead-wrapper').length;
            var hechas = document.querySelectorAll('.bead-wrapper.completed').length;
            if (total > 0) rel.style.height = Math.min(100, Math.round((hechas / total) * 100)) + '%';
        } catch (e) {}
    }
    setInterval(pintar, 1200);
})();
</script>
'''
    j = s.rfind('</body>')
    s = s[:j] + frag + '\n' + s[j:]
    open(fp, 'w', encoding='utf-8', newline='\n').write(s)
    hechos.append('barra instalada')

print(' | '.join(hechos) if hechos else 'ya estaba')
