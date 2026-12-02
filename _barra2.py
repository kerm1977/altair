# -*- coding: utf-8 -*-
# barra segmentada: un segmento por cuenta — se enciende de a uno
import io, sys
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
hechos = []

# 1) css: segmentos
fc = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\css\index.css'
c = open(fc, encoding='utf-8', errors='replace').read()
if 'seg-progreso' not in c:
    c += '''
/* segmentos de la barra de progreso — una rayita por cuenta */
#barra-progreso-devocion {
    background: transparent;
    overflow: visible;
    display: flex;
    flex-direction: column-reverse;
    gap: 2px;
}
#barra-progreso-devocion .relleno { display: none; }
#barra-progreso-devocion .seg-progreso {
    flex: 1;
    width: 100%;
    background: rgba(0, 0, 0, 0.10);
    border-radius: 3px;
    transition: background 0.4s ease;
}
#barra-progreso-devocion .seg-progreso.encendido {
    background: linear-gradient(to top, #0d6efd, #b22234);
    box-shadow: 0 0 4px rgba(13, 110, 253, 0.5);
}
#barra-progreso-devocion .seg-progreso.actual {
    background: linear-gradient(to top, #6ea8fe, #d4656f);
    box-shadow: 0 0 6px rgba(178, 34, 52, 0.55);
}
'''
    open(fc, 'w', encoding='utf-8', newline='\n').write(c)
    hechos.append('css segmentos')

# 2) logica segmentada — reemplazar el script de la barra
fp = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\index.html'
s = open(fp, encoding='utf-8', errors='replace').read()
viejo_ini = s.find('// actualiza la barra vertical con el avance del paso actual')
if viejo_ini > 0:
    viejo_fin = s.find('</script>', viejo_ini)
    nuevo_js = '''// barra segmentada: un segmento por cuenta, se enciende de a uno por vuelta
(function () {
    function pintar() {
        try {
            var barra = document.getElementById('barra-progreso-devocion');
            if (!barra) return;
            var cuentas = document.querySelectorAll('.bead-wrapper');
            var total = cuentas.length;
            if (!total) return;
            // reconstruir segmentos si cambio el total (otra devocion)
            if (barra.querySelectorAll('.seg-progreso').length !== total) {
                barra.querySelectorAll('.seg-progreso').forEach(function (x) { x.remove(); });
                for (var i = 0; i < total; i++) {
                    var d = document.createElement('div');
                    d.className = 'seg-progreso';
                    barra.appendChild(d);
                }
            }
            var segs = barra.querySelectorAll('.seg-progreso');
            var hechas = document.querySelectorAll('.bead-wrapper.completed').length;
            // el orden de las cuentas en el DOM define el orden de los segmentos
            cuentas.forEach(function (cuenta, i) {
                if (!segs[i]) return;
                segs[i].classList.toggle('encendido', cuenta.classList.contains('completed'));
                segs[i].classList.toggle('actual', cuenta.classList.contains('active'));
            });
        } catch (e) {}
    }
    setInterval(pintar, 1000);
})();
'''
    s = s[:viejo_ini] + nuevo_js + s[viejo_fin:]
    open(fp, 'w', encoding='utf-8', newline='\n').write(s)
    hechos.append('logica segmentada instalada')

print(' | '.join(hechos) if hechos else 'anclas no halladas')
