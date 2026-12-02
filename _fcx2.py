# -*- coding: utf-8 -*-
import io, sys
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
p = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\index.html'
s = open(p, encoding='utf-8', errors='replace').read()

viejo = """   fetch('http://192.168.100.129:18706/stamp.json',{cache:'no-store'}).then(function(r){
    console.log('[conexion] servidor OTA matriz: '+r.status);
   }).catch(function(e){console.log('[conexion] servidor OTA matriz: SIN CONTACTO')});"""

nuevo = """   // prueba por el canal nativo CapacitorHttp — el mismo que usa el OTA real
   (function(){
    var url='http://192.168.100.129:18706/stamp.json';
    function reportar(ok,extra){console.log('[conexion] servidor OTA matriz: '+(ok?extra:'SIN CONTACTO'));}
    try{
     if(window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.CapacitorHttp){
      Capacitor.Plugins.CapacitorHttp.get({url:url,params:{},headers:{}}).then(function(r){
       reportar(true,'CONECTADO canal nativo ('+r.status+')');
      }).catch(function(){reportar(false);});
     }else{
      fetch(url,{cache:'no-store'}).then(function(r){reportar(true,'respuesta '+r.status);}).catch(function(){reportar(false);});
     }
    }catch(e3){reportar(false);}
   })();"""

if viejo in s:
    s = s.replace(viejo, nuevo, 1)
    open(p, 'w', encoding='utf-8', newline='\n').write(s)
    print('prueba de conexion migrada al canal nativo')
else:
    print('ancla no hallada')
