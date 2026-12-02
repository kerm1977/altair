// musica.js — buscar canciones del dispositivo, historial y reproductor simple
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
