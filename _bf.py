# -*- coding: utf-8 -*-
# parche completo: constructor de oraciones + botones volver + info dev en menu
import io, sys
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
base = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www'
hechos = []

# ---------- 1) mis_oraciones.js ----------
js = '''// mis_oraciones.js — oraciones propias del usuario con mini-editor WYSIWYG
(function () {
    var LS_KEY = 'mis_oraciones_v1';
    function cargar() {
        try { return JSON.parse(localStorage.getItem(LS_KEY) || '[]'); } catch (e) { return []; }
    }
    function guardarTodas(lista) { localStorage.setItem(LS_KEY, JSON.stringify(lista)); }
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
        var lista = cargar();
        var idx = document.getElementById('mo-editando').value;
        if (idx !== '' && lista[idx]) lista[idx] = { titulo: titulo, desc: desc, cuerpo: cuerpo };
        else lista.push({ titulo: titulo, desc: desc, cuerpo: cuerpo });
        guardarTodas(lista);
        cerrarEditor();
        pintarLista();
    }
    function borrarOracion(i) {
        var lista = cargar();
        lista.splice(i, 1);
        guardarTodas(lista);
        pintarLista();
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
        document.getElementById('mo-visor-titulo').textContent = o.titulo;
        document.getElementById('mo-visor-cuerpo').innerHTML = o.cuerpo;
        document.getElementById('mo-visor').style.display = 'flex';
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
    document.addEventListener('DOMContentLoaded', pintarLista);
})();
'''
open(base + r'\js\mis_oraciones.js', 'w', encoding='utf-8', newline='\n').write(js)
hechos.append('mis_oraciones.js creado')

# ---------- 2) editor html ----------
editor = '''
<!-- Editor de oracion propia — ventana completa -->
<div id="mo-editor" style="display:none;position:fixed;inset:0;z-index:2000;background:#f4f6fb;flex-direction:column;overflow-y:auto">
    <div class="d-flex align-items-center justify-content-between px-3 py-2 bg-white shadow-sm">
        <button class="btn btn-outline-secondary btn-sm" onclick="misOraciones.cerrar()"><i class="bi bi-arrow-left me-1"></i>Volver al menú</button>
        <b class="text-dark">Nueva oración</b>
        <span style="width:70px"></span>
    </div>
    <div class="container py-3" style="max-width:720px">
        <div id="mo-alerta" class="alert alert-warning py-2 small" style="display:none"></div>
        <input type="hidden" id="mo-editando">
        <label class="form-label fw-bold small mb-1">Título de la oración</label>
        <input id="mo-titulo" class="form-control mb-2" placeholder="Ej: Oración por mi familia">
        <label class="form-label fw-bold small mb-1">Pequeña descripción</label>
        <input id="mo-desc" class="form-control mb-3" placeholder="Opcional — para qué o por quién es">
        <div class="btn-toolbar flex-wrap gap-1 mb-1 bg-white rounded shadow-sm p-2" role="toolbar">
            <button class="btn btn-sm btn-outline-dark" onclick="misOraciones.exec('undo')" title="Deshacer"><i class="bi bi-arrow-counterclockwise"></i></button>
            <button class="btn btn-sm btn-outline-dark" onclick="misOraciones.exec('redo')" title="Rehacer"><i class="bi bi-arrow-clockwise"></i></button>
            <span class="vr mx-1"></span>
            <button class="btn btn-sm btn-outline-dark" onclick="misOraciones.exec('bold')" title="Negrita"><i class="bi bi-type-bold"></i></button>
            <button class="btn btn-sm btn-outline-dark" onclick="misOraciones.exec('italic')" title="Itálica"><i class="bi bi-type-italic"></i></button>
            <button class="btn btn-sm btn-outline-dark" onclick="misOraciones.exec('underline')" title="Subrayado"><i class="bi bi-type-underline"></i></button>
            <span class="vr mx-1"></span>
            <button class="btn btn-sm btn-outline-dark" onclick="misOraciones.exec('justifyLeft')" title="Izquierda"><i class="bi bi-text-left"></i></button>
            <button class="btn btn-sm btn-outline-dark" onclick="misOraciones.exec('justifyCenter')" title="Centro"><i class="bi bi-text-center"></i></button>
            <button class="btn btn-sm btn-outline-dark" onclick="misOraciones.exec('justifyRight')" title="Derecha"><i class="bi bi-text-right"></i></button>
            <button class="btn btn-sm btn-outline-dark" onclick="misOraciones.exec('justifyFull')" title="Justificado"><i class="bi bi-justify"></i></button>
            <span class="vr mx-1"></span>
            <button class="btn btn-sm btn-outline-dark" onclick="misOraciones.exec('formatBlock','blockquote')" title="Cita"><i class="bi bi-quote"></i></button>
        </div>
        <div id="mo-cuerpo" contenteditable="true" class="bg-white rounded shadow-sm p-3 mb-3"
             style="min-height:45vh;outline:none;font-family:Georgia,serif;line-height:1.7"
             placeholder="Pegá o escribí aquí la oración…"></div>
        <div class="d-flex gap-2 mb-4">
            <button class="btn btn-primary flex-fill py-2" onclick="misOraciones.guardar()"><i class="bi bi-check2 me-1"></i>Guardar oración</button>
            <button class="btn btn-outline-secondary" onclick="misOraciones.cerrar()">Cancelar</button>
        </div>
    </div>
</div>

<!-- Visor de oracion propia -->
<div id="mo-visor" style="display:none;position:fixed;inset:0;z-index:2001;background:rgba(0,0,0,.5);align-items:center;justify-content:center;padding:18px" onclick="if(event.target===this)misOraciones.cerrarVisor()">
    <div class="bg-white rounded-4 shadow-lg p-4" style="max-width:640px;width:100%;max-height:85vh;overflow-y:auto">
        <div class="d-flex justify-content-between align-items-start mb-2">
            <h4 id="mo-visor-titulo" class="prayer-title fw-bold mb-0"></h4>
            <button class="btn-close" onclick="misOraciones.cerrarVisor()"></button>
        </div>
        <div id="mo-visor-cuerpo" style="font-family:Georgia,serif;line-height:1.8"></div>
    </div>
</div>
<style>
#mo-cuerpo:empty:before { content: attr(placeholder); color: #9aa5b1; }
#mo-cuerpo blockquote { border-left: 4px solid #b22234; margin: .6em 0; padding: .3em 1em; color: #555; background: #faf6f0; font-style: italic; }
</style>
'''

p = base + r'\index.html'
s = open(p, encoding='utf-8', errors='replace').read()

if 'id="mo-editor"' not in s:
    j = s.rfind('</body>')
    s = s[:j] + editor + '\n' + s[j:]
    hechos.append('editor inyectado')
if 'mis_oraciones.js' not in s:
    j = s.rfind('</body>')
    s = s[:j] + '<script src="js/mis_oraciones.js"></script>\n' + s[j:]
    hechos.append('script cableado')

# ---------- 3) prayersModal: boton volver arriba + agregar oracion + lista abajo ----------
# 3a) volver arriba del titulo
ancla_h = '<h4 class="modal-title prayer-title fw-bold text-dark"><i class="bi bi-journal-text text-danger me-2"></i> Oraciones Comunes</h4>'
if ancla_h in s and 'mo-volver-top' not in s:
    nuevo_h = ('<div class="w-100 mb-2"><button id="mo-volver-top" class="btn btn-outline-custom btn-custom btn-sm px-3" data-bs-toggle="modal" data-bs-target="#settingsModal">'
               '<i class="bi bi-arrow-left"></i> Volver al Menú</button></div>' + ancla_h)
    s = s.replace(ancla_h, nuevo_h, 1)
    hechos.append('boton volver arriba del titulo')

# 3b) boton agregar + lista al final del acordeon — antes del modal-footer de prayersModal
pie = '''<div class="modal-footer border-0 justify-content-center">
                    <button class="btn btn-outline-custom btn-custom px-4" data-bs-toggle="modal" data-bs-target="#settingsModal">
                        <i class="bi bi-arrow-left"></i> Volver al Menú
                    </button>
                </div>'''
agregar = '''<div class="px-3 pb-2">
                        <button class="btn btn-outline-danger btn-custom w-100 py-2 shadow-sm" onclick="misOraciones.abrir()">
                            <i class="bi bi-plus-circle me-1"></i> Agregar una nueva oración
                        </button>
                        <div id="mo-lista" class="mt-2"></div>
                    </div>
                </div>
                ''' + pie.lstrip()
# el pie de prayersModal es el primero con ese texto — buscar dentro del fragmento del modal
j = s.find('id="prayersModal"')
k = s.find(pie, j)
if k > 0 and 'mo-lista' not in s[j:j+8000]:
    # cerrar el modal-body correctamente: el pie actual cierra body antes — insertamos antes del cierre
    s = s[:k] + agregar + s[k+len(pie):]
    hechos.append('boton agregar + lista en oraciones comunes')

# ---------- 4) info tribu al menu hamburguesa como "Información del desarrollador" ----------
# 4a) quitar boton flotante info del pie
btn_info = '''<button class="btn btn-light text-secondary rounded-circle shadow action-btn border" data-bs-toggle="modal" data-bs-target="#aboutModal" title="Acerca de La Tribu">
            <i class="bi bi-info-circle"></i>
        </button>'''
if btn_info in s:
    s = s.replace(btn_info, '', 1)
    hechos.append('boton info flotante eliminado')

# 4b) agregar boton en el menu (despues del de Historia de Santa Faustina)
ancla_menu = '<i class="bi bi-person-lines-fill me-1"></i> Historia de Santa Faustina'
idxm = s.find(ancla_menu)
if idxm > 0 and 'Información del desarrollador' not in s:
    cierre = s.find('</button>', idxm)
    if cierre > 0:
        nuevo_btn = '''</button>
                        
                        <button class="btn btn-outline-success btn-custom w-100 py-2 shadow-sm bg-white-hover-fix" data-bs-toggle="modal" data-bs-target="#aboutModal" onclick="hideSettingsModal()">
                            <i class="bi bi-info-circle me-1"></i> Información del desarrollador
                        '''
        s = s[:cierre] + nuevo_btn + s[cierre+len('</button>'):]
        hechos.append('boton info dev en el menu')

open(p, 'w', encoding='utf-8', newline='\n').write(s)
print(' | '.join(hechos) if hechos else 'NADA APLICADO — revisar anclas')
