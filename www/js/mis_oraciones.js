// mis_oraciones.js — oraciones propias del usuario con mini-editor WYSIWYG
// persistencia dual: cache local instantaneo + SQLite del sync server de la matriz
// para que ninguna oracion se pierda jamas (orden literal Kenneth 2026-12-27)
(function () {
    var LS_KEY = 'mis_oraciones_v1';
    var SYNC = 'http://127.0.0.1:19706';
    function cargar() {
        try { return JSON.parse(localStorage.getItem(LS_KEY) || '[]'); } catch (e) { return []; }
    }
    function guardarTodas(lista) { localStorage.setItem(LS_KEY, JSON.stringify(lista)); }
    function asegurarIds(lista) {
        var cambio = false;
        lista.forEach(function (o) {
            if (!o.id) { o.id = 'or' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); cambio = true; }
        });
        if (cambio) guardarTodas(lista);
        return lista;
    }
    // ---- capa SQLite: el servidor sync de la matriz es la preservacion durable ----
    function syncPut(oracion) {
        try {
            fetch(SYNC + '/api/sync/put', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ store: 'oraciones', id: oracion.id, data: oracion })
            }).catch(function () {});
        } catch (e) {}
    }
    function syncDel(id) {
        try {
            fetch(SYNC + '/api/sync/del', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ store: 'oraciones', id: id })
            }).catch(function () {});
        } catch (e) {}
    }
    function sincronizarDesdeServidor() {
        // al arrancar: si el SQLite de la PC tiene oraciones, ese es el respaldo canonico —
        // se fusionan con las locales sin perder ninguna de los dos lados
        try {
            fetch(SYNC + '/api/sync/all', { method: 'GET' })
                .then(function (r) { return r.ok ? r.json() : null; })
                .then(function (dato) {
                    if (!dato || !dato.oraciones) return;
                    var remotas = Object.keys(dato.oraciones).map(function (k) { return dato.oraciones[k]; });
                    if (!remotas.length) return;
                    var locales = asegurarIds(cargar());
                    var porId = {};
                    locales.forEach(function (o) { if (o.id) porId[o.id] = o; });
                    var fusion = [];
                    var usados = {};
                    remotas.forEach(function (o) {
                        if (o && o.id) { fusion.push(o); usados[o.id] = true; }
                    });
                    locales.forEach(function (o) {
                        if (o.id && !usados[o.id]) {
                            fusion.push(o);
                            syncPut(o); // la local que el servidor no tenia: subirla al respaldo
                        }
                    });
                    guardarTodas(fusion);
                    pintarLista();
                })
                .catch(function () { /* sin servidor: el cache local manda, nada se pierde */ });
        } catch (e) {}
    }
    function exec(cmd, val) {
        document.execCommand(cmd, false, val || null);
        document.getElementById('mo-cuerpo').focus();
    }
    function abrirEditor() {
        var w = document.getElementById('mo-editor');
        if (!w) return;
        w.style.display = 'flex';
        document.getElementById('mo-titulo').value = '';
        document.getElementById('mo-desc').value = '';
        document.getElementById('mo-cuerpo').innerHTML = '';
        document.getElementById('mo-editando').value = '';
        var pm = document.getElementById('prayersModal');
        if (pm && window.bootstrap) { var m = bootstrap.Modal.getInstance(pm); if (m) m.hide(); }
        setTimeout(function () { document.getElementById('mo-titulo').focus(); }, 150);
    }
    function cerrarEditor() { document.getElementById('mo-editor').style.display = 'none'; }
    function alertaMo(msg) {
        var a = document.getElementById('mo-alerta');
        a.textContent = msg; a.style.display = 'block';
        setTimeout(function () { a.style.display = 'none'; }, 2500);
    }
    function guardarOracion() {
        var titulo = document.getElementById('mo-titulo').value.trim();
        var desc = document.getElementById('mo-desc').value.trim();
        var cuerpo = document.getElementById('mo-cuerpo').innerHTML.trim();
        if (!titulo || !cuerpo) { alertaMo('Falta el título o el contenido de la oración.'); return; }
        var lista = asegurarIds(cargar());
        var idx = document.getElementById('mo-editando').value;
        var guardada;
        if (idx !== '' && lista[idx]) {
            lista[idx] = { id: lista[idx].id, titulo: titulo, desc: desc, cuerpo: cuerpo };
            guardada = lista[idx];
        } else {
            guardada = { id: 'or' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), titulo: titulo, desc: desc, cuerpo: cuerpo };
            lista.push(guardada);
        }
        guardarTodas(lista);
        syncPut(guardada);
        cerrarEditor();
        pintarLista();
    }
    function confirmarMo(texto, alSi) {
        var ov = document.createElement('div');
        ov.style.cssText = 'position:fixed;inset:0;z-index:2100;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:20px';
        ov.innerHTML = '<div style="background:#fff;border-radius:16px;padding:22px;max-width:320px;width:100%;text-align:center;box-shadow:0 10px 34px rgba(0,0,0,.3)">' +
            '<div style="font-size:.95rem;color:#212529;margin-bottom:16px;line-height:1.5">' + texto + '</div>' +
            '<div style="display:flex;gap:8px">' +
            '<button data-x="no" style="flex:1;padding:9px;border:1px solid #ced4da;border-radius:10px;background:#fff;cursor:pointer">Cancelar</button>' +
            '<button data-x="si" style="flex:1;padding:9px;border:none;border-radius:10px;background:#b22234;color:#fff;font-weight:700;cursor:pointer">Sí, continuar</button>' +
            '</div></div>';
        document.body.appendChild(ov);
        ov.querySelector('[data-x=no]').onclick = function () { ov.remove(); };
        ov.querySelector('[data-x=si]').onclick = function () { ov.remove(); alSi(); };
    }

    function borrarOracion(i) {
        confirmarMo('¿Estás seguro de que querés eliminar esta oración? <b>(confirmación 1 de 3)</b>', function () {
            confirmarMo('La oración se borrará permanentemente y no se puede recuperar. ¿Confirmás? <b>(confirmación 2 de 3)</b>', function () {
                confirmarMo('<b>Última confirmación (3 de 3)</b><br>¿Eliminar definitivamente esta oración?', function () {
                    var lista = cargar();
                    var victima = lista[i];
                    lista.splice(i, 1);
                    guardarTodas(lista);
                    if (victima && victima.id) syncDel(victima.id);
                    pintarLista();
                });
            });
        });
    }
    function editarOracion(i) {
        var o = cargar()[i];
        if (!o) return;
        abrirEditor();
        document.getElementById('mo-titulo').value = o.titulo;
        document.getElementById('mo-desc').value = o.desc || '';
        document.getElementById('mo-cuerpo').innerHTML = o.cuerpo;
        document.getElementById('mo-editando').value = String(i);
    }
    function verOracion(i) {
        var o = cargar()[i];
        if (!o) return;
        if (window.abrirOracionModal) {
            var tmp = document.createElement('div');
            tmp.innerHTML = o.cuerpo;
            var plano = tmp.textContent.replace(/\s+/g, ' ').trim();
            window.abrirOracionModal(o.titulo, o.cuerpo, o.titulo + '\n\n' + plano + '\n\n— Divina Misericordia');
        } else {
            document.getElementById('mo-visor-titulo').textContent = o.titulo;
            document.getElementById('mo-visor-cuerpo').innerHTML = o.cuerpo;
            document.getElementById('mo-visor').style.display = 'flex';
        }
    }
    function escMo(t) { var d = document.createElement('div'); d.textContent = t; return d.innerHTML; }
    function pintarLista() {
        var cont = document.getElementById('mo-lista');
        if (!cont) return;
        var lista = cargar();
        if (!lista.length) { cont.innerHTML = ''; return; }
        var html = '<hr class="my-3 opacity-25"><h6 class="fw-bold text-dark mb-2">Mis oraciones</h6>';
        lista.forEach(function (o, i) {
            html += '<div class="card mb-2 shadow-sm"><div class="card-body py-2 px-3">' +
                '<div class="d-flex justify-content-between align-items-center">' +
                '<div style="cursor:pointer;flex:1" onclick="misOraciones.ver(' + i + ')">' +
                '<b>' + escMo(o.titulo) + '</b>' +
                (o.desc ? '<div class="small text-muted">' + escMo(o.desc) + '</div>' : '') +
                '</div>' +
                '<div class="d-flex gap-1">' +
                '<button class="btn btn-sm btn-outline-secondary" onclick="misOraciones.editar(' + i + ')" title="Editar"><i class="bi bi-pencil"></i></button>' +
                '<button class="btn btn-sm btn-outline-danger" onclick="misOraciones.borrar(' + i + ')" title="Borrar"><i class="bi bi-trash"></i></button>' +
                '</div></div></div></div>';
        });
        cont.innerHTML = html;
    }
    window.misOraciones = {
        abrir: abrirEditor, cerrar: cerrarEditor, guardar: guardarOracion,
        borrar: borrarOracion, editar: editarOracion, ver: verOracion,
        pintar: pintarLista, exec: exec,
        cerrarVisor: function () { document.getElementById('mo-visor').style.display = 'none'; }
    };
    document.addEventListener('DOMContentLoaded', function () {
        pintarLista();
        sincronizarDesdeServidor();
    });
})();
