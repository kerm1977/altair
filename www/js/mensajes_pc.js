// ==============================================================================
// ARCHIVO: www/js/mensajes_pc.js
// ROL: mensajes de la PC a la app — la matriz escribe en SQLite (sync server)
// y la app los muestra en un modal propio segun llegan, sin recargar.
// Canal: /api/notifs/nueva (PC) -> /api/notifs/pendientes (app) -> leida
// ==============================================================================
(function () {
    'use strict';
    var SYNC = 'http://127.0.0.1:19706';
    var mostrando = false;

    function esc(s) {
        return String(s == null ? '' : s).replace(/[<>&]/g, function (c) {
            return { '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c];
        });
    }

    function marcarLeida(id) {
        try {
            fetch(SYNC + '/api/notifs/leida', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: id })
            }).catch(function () { });
        } catch (e) { }
    }

    function modalMensaje(n) {
        if (mostrando) return;
        mostrando = true;
        var ov = document.createElement('div');
        ov.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:rgba(10,20,40,.45);' +
            'backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:20px';
        var box = document.createElement('div');
        box.style.cssText = 'background:#fff;color:#212529;border-radius:16px;border-top:5px solid #0d6efd;' +
            'padding:24px;max-width:360px;width:100%;text-align:center;' +
            'box-shadow:0 12px 40px rgba(0,0,0,.25);font-family:system-ui,sans-serif';
        var fecha = '';
        try { fecha = new Date((n.ts || 0) * 1000).toLocaleString('es-CR'); } catch (e) { }
        box.innerHTML =
            '<div style="font-size:2rem;line-height:1">&#128236;</div>' +
            '<h3 style="margin:8px 0 6px;font-size:1.1rem;color:#0d6efd;font-weight:700">' +
            esc(n.titulo || 'Mensaje de la PC') + '</h3>' +
            '<div style="font-size:.95rem;color:#334155;line-height:1.55;white-space:pre-wrap">' +
            esc(n.mensaje || '') + '</div>' +
            '<div style="font-size:.72rem;color:#94a3b8;margin-top:8px">' + esc(fecha) + '</div>';
        var b = document.createElement('button');
        b.textContent = 'Recibido';
        b.style.cssText = 'width:100%;margin-top:14px;padding:10px;border:0;border-radius:25px;' +
            'background:#0d6efd;color:#fff;font-weight:700;cursor:pointer';
        b.onclick = function () {
            marcarLeida(n.id);
            ov.remove();
            mostrando = false;
            setTimeout(revisar, 400); // si hay otra pendiente, mostrarla en cadena
        };
        box.appendChild(b);
        ov.appendChild(box);
        document.body.appendChild(ov);
    }

    function revisar() {
        if (mostrando) return;
        try {
            fetch(SYNC + '/api/notifs/pendientes')
                .then(function (r) { return r.json(); })
                .then(function (d) {
                    var lista = (d && d.notifs) || [];
                    if (lista.length) modalMensaje(lista[0]);
                })
                .catch(function () { });
        } catch (e) { }
    }

    // primer chequeo al cargar y latido cada 5 segundos
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { setTimeout(revisar, 1200); });
    } else {
        setTimeout(revisar, 1200);
    }
    setInterval(revisar, 5000);
})();
