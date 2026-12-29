// musica.js — buscar canciones del dispositivo, historial persistente (IndexedDB),
// paginacion, eliminacion y mini reproductor compacto play/stop
(function () {
    var LS = 'historial_musica_v2';
    var audio = null;
    var actualUrl = null;
    var sonandoNombre = null;
    var paginaActual = 0;
    var POR_PAGINA = 10;

    /* ---------- IndexedDB: las canciones viven dentro de la app ---------- */
    function abrirDB() {
        return new Promise(function (res, rej) {
            var req = indexedDB.open('musica_db', 1);
            req.onupgradeneeded = function () {
                req.result.createObjectStore('canciones');
            };
            req.onsuccess = function () { res(req.result); };
            req.onerror = function () { rej(req.error); };
        });
    }
    function idbPoner(nombre, blob) {
        return abrirDB().then(function (db) {
            return new Promise(function (res) {
                var tx = db.transaction('canciones', 'readwrite');
                tx.objectStore('canciones').put(blob, nombre);
                tx.oncomplete = function () { db.close(); res(); };
                tx.onerror = function () { db.close(); res(); };
            });
        });
    }
    function idbObtener(nombre) {
        return abrirDB().then(function (db) {
            return new Promise(function (res) {
                var tx = db.transaction('canciones', 'readonly');
                var rq = tx.objectStore('canciones').get(nombre);
                rq.onsuccess = function () { res(rq.result || null); };
                rq.onerror = function () { res(null); };
            });
        });
    }
    function idbBorrar(nombre) {
        return abrirDB().then(function (db) {
            return new Promise(function (res) {
                var tx = db.transaction('canciones', 'readwrite');
                tx.objectStore('canciones').delete(nombre);
                tx.oncomplete = function () { db.close(); res(); };
                tx.onerror = function () { db.close(); res(); };
            });
        });
    }

    /* ---------- historial ---------- */
    function historial() {
        try { return JSON.parse(localStorage.getItem(LS) || '[]'); } catch (e) { return []; }
    }
    function guardarHist(l) { localStorage.setItem(LS, JSON.stringify(l)); }

    function agregarAlHistorial(nombre) {
        var l = historial().filter(function (x) { return x.n !== nombre; });
        l.unshift({ n: nombre, ts: Date.now() });
        if (l.length > 100) l = l.slice(0, 100);
        guardarHist(l);
    }

    function eliminarDelHistorial(nombre) {
        guardarHist(historial().filter(function (x) { return x.n !== nombre; }));
        idbBorrar(nombre);
        if (sonandoNombre === nombre) detener();
        var total = historial().length;
        var maxPag = Math.max(0, Math.ceil(total / POR_PAGINA) - 1);
        if (paginaActual > maxPag) paginaActual = maxPag;
        pintarHistorial();
    }

    /* ---------- reproductor ---------- */
    function nombreLimpio(nombre) {
        return (nombre || '').replace(/\.(mp3|wav|wma|m4a|aac|ogg|flac|opus|mp4)$/i, '');
    }

    function pintarPlayer() {
        var player = document.getElementById('musica-player');
        if (!player) return;
        document.getElementById('musica-sonando').textContent = nombreLimpio(sonandoNombre);
        var icono = document.getElementById('musica-play-icono');
        if (icono) icono.className = 'bi ' + (audio && !audio.paused ? 'bi-pause-fill' : 'bi-play-fill');
    }

    function reproducir(url, nombre) {
        if (audio) { audio.pause(); audio = null; }
        audio = new Audio(url);
        audio.play().catch(function () {});
        audio.addEventListener('ended', pintarPlayer);
        audio.addEventListener('pause', pintarPlayer);
        audio.addEventListener('play', pintarPlayer);
        sonandoNombre = nombre;
        document.getElementById('musica-player').style.display = 'flex';
        document.body.classList.add('musica-activa');
        pintarPlayer();
    }

    function togglePlay() {
        if (!audio) return;
        if (audio.paused) audio.play().catch(function () {});
        else audio.pause();
        pintarPlayer();
    }

    function detener() {
        if (audio) { audio.pause(); audio = null; }
        document.getElementById('musica-player').style.display = 'none';
        document.body.classList.remove('musica-activa');
    }

    /* ---------- buscar en el dispositivo ---------- */
    function buscarArchivo() {
        var inp = document.createElement('input');
        inp.type = 'file';
        inp.accept = 'audio/*';
        inp.onchange = function () {
            if (!inp.files || !inp.files[0]) return;
            var f = inp.files[0];
            idbPoner(f.name, f).then(function () {
                if (actualUrl) URL.revokeObjectURL(actualUrl);
                actualUrl = URL.createObjectURL(f);
                agregarAlHistorial(f.name);
                reproducir(actualUrl, f.name);
                pintarHistorial();
            });
        };
        inp.click();
    }

    /* ---------- reproducir desde el historial — sin reabrir el explorador ---------- */
    function reproducirHist(nombre) {
        if (sonandoNombre === nombre && audio) {
            // si ya estaba sonando esa misma, retomarla donde quedo
            audio.play().catch(function () {});
            document.getElementById('musica-player').style.display = 'flex';
            document.body.classList.add('musica-activa');
            pintarPlayer();
            return;
        }
        idbObtener(nombre).then(function (blob) {
            if (!blob) {
                // la cancion ya no esta guardada — limpiar y avisar en la lista
                guardarHist(historial().filter(function (x) { return x.n !== nombre; }));
                pintarHistorial();
                return;
            }
            if (actualUrl) URL.revokeObjectURL(actualUrl);
            actualUrl = URL.createObjectURL(blob);
            reproducir(actualUrl, nombre);
        });
    }

    /* ---------- lista paginada ---------- */
    function irPagina(delta) {
        var total = historial().length;
        var maxPag = Math.max(0, Math.ceil(total / POR_PAGINA) - 1);
        paginaActual = Math.max(0, Math.min(maxPag, paginaActual + delta));
        pintarHistorial();
    }

    function pintarHistorial() {
        var cont = document.getElementById('musica-lista');
        if (!cont) return;
        var l = historial();
        if (!l.length) {
            cont.innerHTML = '<div class="small text-muted text-center py-2">Sin canciones en el historial todavía</div>';
            return;
        }
        var totalPag = Math.ceil(l.length / POR_PAGINA);
        if (paginaActual >= totalPag) paginaActual = totalPag - 1;
        var desde = paginaActual * POR_PAGINA;
        var trozo = l.slice(desde, desde + POR_PAGINA);

        var html = trozo.map(function (x, i) {
            var idx = desde + i;
            var nombre = x.n.replace(/&/g, '&amp;').replace(/</g, '&lt;');
            var esSonando = x.n === sonandoNombre;
            return '<div class="d-flex align-items-center justify-content-between border rounded px-2 py-1 mb-1 bg-white">' +
                '<span class="small text-truncate' + (esSonando ? ' fw-bold text-danger' : '') + '" style="max-width:65%">' +
                    (esSonando ? '♪ ' : '') + nombre + '</span>' +
                '<span class="d-flex gap-1">' +
                    '<button class="btn btn-sm btn-outline-primary" onclick="musicaApp.reproducirIndice(' + idx + ')" title="Reproducir"><i class="bi bi-play-fill"></i></button>' +
                    '<button class="btn btn-sm btn-outline-secondary" onclick="musicaApp.eliminarIndice(' + idx + ')" title="Eliminar del historial"><i class="bi bi-trash"></i></button>' +
                '</span>' +
                '</div>';
        }).join('');

        if (totalPag > 1) {
            html += '<div class="d-flex align-items-center justify-content-center gap-2 mt-2">' +
                '<button class="btn btn-sm btn-outline-danger" ' + (paginaActual === 0 ? 'disabled' : '') + ' onclick="musicaApp.irPagina(-1)"><i class="bi bi-chevron-left"></i></button>' +
                '<span class="small text-muted">' + (paginaActual + 1) + ' / ' + totalPag + '</span>' +
                '<button class="btn btn-sm btn-outline-danger" ' + (paginaActual >= totalPag - 1 ? 'disabled' : '') + ' onclick="musicaApp.irPagina(1)"><i class="bi bi-chevron-right"></i></button>' +
                '</div>';
        }
        cont.innerHTML = html;
    }

    function abrirModal() {
        pintarHistorial();
        document.getElementById('musica-modal').style.display = 'flex';
    }
    function cerrarModal() { document.getElementById('musica-modal').style.display = 'none'; }

    function reproducirIndice(idx) {
        var x = historial()[idx];
        if (x) reproducirHist(x.n);
    }
    function eliminarIndice(idx) {
        var x = historial()[idx];
        if (x) eliminarDelHistorial(x.n);
    }

    window.musicaApp = {
        abrir: abrirModal, cerrar: cerrarModal,
        buscarArchivo: buscarArchivo, detener: detener, togglePlay: togglePlay,
        reproducirHist: reproducirHist, eliminarHist: eliminarDelHistorial,
        reproducirIndice: reproducirIndice, eliminarIndice: eliminarIndice,
        irPagina: irPagina
    };
})();
