# -*- coding: utf-8 -*-
# agregar boton Consola visible en la barra de botones del pie + captura de conexion
import io, sys, os, re
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
AL = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair'
idx_p = os.path.join(AL, 'www', 'index.html')
s = open(idx_p, encoding='utf-8', errors='replace').read()

# 1) boton Consola junto al boton de info (aboutModal)
ancla = 'data-bs-target="#aboutModal" title="Acerca de La Tribu">'
if 'btnConsolaDev' not in s and ancla in s:
    # insertar despues del cierre de ese boton — buscar el </button> siguiente al ancla
    i = s.find(ancla)
    j = s.find('</button>', i)
    if i >= 0 and j >= 0:
        boton = ('</button>\n        <button id="btnConsolaDev" type="button" '
                 'class="btn btn-light text-secondary rounded-circle shadow action-btn border" '
                 'title="Consola de desarrollo"><i class="bi bi-terminal"></i></button>')
        # reemplazar el cierre original una sola vez en esa posicion
        s = s[:j] + boton + s[j + len('</button>'):]
        open(idx_p, 'w', encoding='utf-8', newline='\n').write(s)
        print('boton Consola insertado en la barra del pie')
    else:
        print('ancla hallada pero sin cierre de boton')
elif 'btnConsolaDev' in s:
    print('boton ya existia')
else:
    print('ANCLA NO HALLADA — revisar')

# 2) enganche del boton + captura de conexion — script pequeno al final
s = open(idx_p, encoding='utf-8', errors='replace').read()
if 'btnConsolaDev' in s and 'consolaConexion' not in s:
    enganche = '''<script>
// boton Consola visible — abre la consola y reporta estado de conexion en vivo
(function(){
 function consolaConexion(){
  try{
   var lineas=[];
   lineas.push('red: '+(navigator.onLine?'con internet':'sin internet'));
   if(navigator.connection)lineas.push('tipo: '+(navigator.connection.effectiveType||'?'));
   lineas.push('receptor TribalFtp: '+(window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.TribalFtp?'PRESENTE':'AUSENTE'));
   lineas.push('updater Capgo: '+(window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.CapacitorUpdater?'PRESENTE':'AUSENTE'));
   fetch('http://192.168.100.129:18706/stamp.json',{cache:'no-store'}).then(function(r){
    console.log('[conexion] servidor OTA matriz: '+r.status);
   }).catch(function(e){console.log('[conexion] servidor OTA matriz: SIN CONTACTO')});
   lineas.forEach(function(l){console.log('[conexion] '+l)});
  }catch(e){}
 }
 document.addEventListener('click',function(e){
  if(e.target.closest('#btnConsolaDev')){
   consolaConexion();
   if(window.devConsole&&devConsole.abrir)devConsole.abrir();
  }
});
})();
</script>
</body>'''
    s = s.replace('</body>', enganche, 1)
    open(idx_p, 'w', encoding='utf-8', newline='\n').write(s)
    print('enganche de consola+conexion instalado')
print('LISTO')
