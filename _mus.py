# -*- coding: utf-8 -*-
# musica: icono en pildora + modal buscar/historial + boton en menu + reproductor
import io, sys
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
base = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www'
hechos = []

# ---------- 1) musica.js ----------
js = '''// musica.js — buscar canciones del dispositivo, historial y reproductor simple
(function () {
    var LS = 'historial_musica_v1';
    var audio = null;
    var actualUrl = null;

    function historial() {
        try { return JSON.parse(localStorage.getItem(LS) || '[]'); } catch (e) { return []; }
    }
    function guardarHist(l) { localStorage.setItem(LS, JSON.stringify(l)); }

    function abrirModal() {
        pintarHistorial();
        document.getElementById('musica-modal').style.display = 'flex';
    }
    function cerrarModal() { document.getElementById('musica-modal').style.display = 'none'; }

    function agregarAlHistorial(nombre) {
        var l = historial();
        if (!l.includes(nombre)) l.unshift(nombre);
        if (l.length > 30) l = l.slice(0, 30);
        guardarHist(l);
    }

    function reproducir(url, nombre) {
        if (audio) { audio.pause(); audio = null; }
        audio = new Audio(url);
        audio.play().catch(function () {});
        document.getElementById('musica-sonando').textContent = nombre;
        document.getElementById('musica-player').style.display = 'flex';
    }

    function detener() {
        if (audio) audio.pause();
        document.getElementById('musica-player').style.display = 'none';
    }

    function buscarArchivo() {
        var inp = document.createElement('input');
        inp.type = 'file';
        inp.accept = 'audio/*';
        inp.onchange = function () {
            if (!inp.files || !inp.files[0]) return;
            var f = inp.files[0];
            if (actualUrl) URL.revokeObjectURL(actualUrl);
            actualUrl = URL.createObjectURL(f);
            agregarAlHistorial(f.name);
            reproducir(actualUrl, f.name);
            pintarHistorial();
        };
        inp.click();
    }

    function pintarHistorial() {
        var cont = document.getElementById('musica-lista');
        if (!cont) return;
        var l = historial();
        if (!l.length) {
            cont.innerHTML = '<div class="small text-muted text-center py-2">Sin canciones en el historial todavía</div>';
            return;
        }
        cont.innerHTML = l.map(function (n) {
            return '<div class="d-flex align-items-center justify-content-between border rounded px-2 py-1 mb-1 bg-white">' +
                '<span class="small text-truncate" style="max-width:75%">' + n + '</span>' +
                '<button class="btn btn-sm btn-outline-primary" onclick="musicaApp.buscarArchivo()"><i class="bi bi-play-fill"></i></button>' +
                '</div>';
        }).join('');
    }

    window.musicaApp = {
        abrir: abrirModal, cerrar: cerrarModal,
        buscarArchivo: buscarArchivo, detener: detener
    };
})();
'''
open(base + r'\js\musica.js', 'w', encoding='utf-8', newline='\n').write(js)
hechos.append('musica.js creado')

# ---------- 2) modal + player + script en index.html ----------
fp = base + r'\index.html'
s = open(fp, encoding='utf-8', errors='replace').read()

if 'musica-modal' not in s:
    frag = '''
<!-- Modal de musica: buscar o elegir del historial -->
<div id="musica-modal" style="display:none;position:fixed;inset:0;z-index:2150;background:rgba(0,0,0,.45);align-items:center;justify-content:center;padding:18px" onclick="if(event.target===this)musicaApp.cerrar()">
    <div class="bg-white rounded-4 shadow-lg p-3" style="max-width:420px;width:100%;max-height:80vh;overflow-y:auto">
        <div class="d-flex justify-content-between align-items-center mb-2">
            <h5 class="fw-bold mb-0 text-dark"><i class="bi bi-music-note-beamed me-1 text-danger"></i> Música</h5>
            <button class="btn-close" onclick="musicaApp.cerrar()"></button>
        </div>
        <button class="btn btn-outline-danger btn-custom w-100 py-2 mb-3" onclick="musicaApp.buscarArchivo()">
            <i class="bi bi-folder2-open me-1"></i> Buscar canción en el dispositivo
        </button>
        <h6 class="fw-bold small text-secondary mb-2">Historial de música</h6>
        <div id="musica-lista"></div>
    </div>
</div>

<!-- mini reproductor flotante -->
<div id="musica-player" style="display:none;position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:2140;background:#fff;border-radius:25px;box-shadow:0 6px 22px rgba(0,0,0,.25);padding:8px 16px;align-items:center;gap:10px;max-width:92%">
    <i class="bi bi-music-note text-danger"></i>
    <span id="musica-sonando" class="small text-truncate" style="max-width:200px"></span>
    <button class="btn btn-sm btn-outline-danger rounded-circle" onclick="musicaApp.detener()" title="Detener"><i class="bi bi-stop-fill"></i></button>
</div>
'''
    j = s.rfind('</body>')
    s = s[:j] + frag + '\n' + s[j:]
    hechos.append('modal y player inyectados')

if 'musica.js' not in s:
    j = s.rfind('</body>')
    s = s[:j] + '<script src="js/musica.js"></script>\n' + s[j:]
    hechos.append('script cableado')

# ---------- 3) icono de musica en el otro extremo de la pildora ----------
viejo_pill = '<span id="step-badge" class="fw-bold text-dark">Inicio</span>'
if viejo_pill in s and 'icono-musica' not in s:
    nuevo_pill = viejo_pill + '\n        <i id="icono-musica" class="bi bi-music-note-beamed ms-2 text-danger" style="cursor:pointer" title="Música"></i>'
    s = s.replace(viejo_pill, nuevo_pill, 1)
    hechos.append('icono musica en pildora')

# cablear toque del icono — sin interferir con el ciclo de la pildora
if 'musicaApp.abrir()' not in s:
    wire = '''
<script>
document.addEventListener('click', function (e) {
    if (e.target.closest('#icono-musica')) {
        e.stopPropagation();
        e.stopImmediatePropagation();
        musicaApp.abrir();
    }
}, true);
</script>
'''
    j = s.rfind('</body>')
    s = s[:j] + wire + '\n' + s[j:]
    hechos.append('toque del icono cableado')

# ---------- 4) boton historial de musica en el menu debajo de info dev ----------
ancla = '<i class="bi bi-info-circle me-1"></i> Información del desarrollador'
idx = s.find(ancla)
if idx > 0 and 'Historial de música' not in s:
    cierre = s.find('</button>', idx)
    if cierre > 0:
        nuevo_btn = '''</button>
                        
                        <button class="btn btn-outline-danger btn-custom w-100 py-2 shadow-sm bg-white-hover-fix" onclick="hideSettingsModal();musicaApp.abrir()">
                            <i class="bi bi-music-note-list me-1"></i> Historial de música
                        '''
        s = s[:cierre] + nuevo_btn + s[cierre+len('</button>'):]
        hechos.append('boton historial de musica en menu')

open(fp, 'w', encoding='utf-8', newline='\n').write(s)
print(' | '.join(hechos) if hechos else 'nada aplicado')
