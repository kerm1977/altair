# -*- coding: utf-8 -*-
import io, sys
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
p = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\js\mis_oraciones.js'
s = open(p, encoding='utf-8', errors='replace').read()

viejo = '''    function borrarOracion(i) {
        var lista = cargar();
        lista.splice(i, 1);
        guardarTodas(lista);
        pintarLista();
    }'''
nuevo = '''    function confirmarMo(texto, alSi) {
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
                    lista.splice(i, 1);
                    guardarTodas(lista);
                    pintarLista();
                });
            });
        });
    }'''

if viejo in s:
    s = s.replace(viejo, nuevo, 1)
    open(p, 'w', encoding='utf-8', newline='\n').write(s)
    print('triple confirmacion instalada')
else:
    print('ancla no hallada')
