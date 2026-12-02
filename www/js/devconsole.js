// Consola de desarrollo — generado por AppFactory. Offline, sin CDNs.
// Boton flotante discreto: 10 toques en menos de 4 s abren la consola.
// Captura console.log/warn/error y errores JS; copiar o compartir por WhatsApp.
(function(){
var MAXL=400,log=[],abierto=false,taps=0,timer=null,filtro='todo',colaLog=[],tmLog=null;
function add(tipo,args){
  var txt=Array.prototype.map.call(args,function(a){
    try{return typeof a==='object'?JSON.stringify(a):String(a)}catch(e){return String(a)}
  }).join(' ');
  log.push({t:new Date().toLocaleTimeString(),tipo:tipo,txt:txt});
  if(log.length>MAXL)log.shift();
  try{
   var u='';try{var ou=localStorage.getItem('af_ota_url');if(ou)u=new URL(ou).origin+'/log'}catch(e){}
   if(u){colaLog.push('['+new Date().toLocaleTimeString()+'] '+tipo.toUpperCase()+': '+txt);clearTimeout(tmLog);tmLog=setTimeout(function(){var lineas=colaLog.slice();colaLog=[];try{fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({lines:lineas})}).catch(function(){})}catch(e){}},400)}
  }catch(e){}
  pintar();
}
['log','warn','error','info'].forEach(function(tipo){
  var orig=console[tipo].bind(console);
  console[tipo]=function(){add(tipo,arguments);orig.apply(null,arguments)};
});
window.addEventListener('error',function(e){
  add('error',['JS: '+(e.message||'?')+' @ '+(e.filename||'').split('/').pop()+':'+e.lineno]);
});
window.addEventListener('unhandledrejection',function(e){
  add('error',['Promesa rechazada: '+String(e.reason&&e.reason.message||e.reason)]);
});
function lineas(f){
  var ls=log.filter(function(l){
    if(!f||f==='todo')return true;
    if(f==='error')return l.tipo==='error';
    if(f==='warn')return l.tipo==='warn'||l.tipo==='error';
    return true;
  });
  return ls.map(function(l){return '['+l.t+'] '+l.tipo.toUpperCase()+': '+l.txt}).join('\n')||'(sin registros todavia)';
}
function texto(){return lineas('todo')}
var panel=null,ta=null;
function construir(){
  panel=document.createElement('div');
  panel.style.cssText='position:fixed;inset:0;background:rgba(2,6,23,.96);z-index:99999;display:flex;flex-direction:column;padding:10px;font-family:monospace';
  var bar=document.createElement('div');
  bar.style.cssText='display:flex;gap:8px;align-items:center;margin-bottom:8px;flex-wrap:wrap';
  var tit=document.createElement('strong');
  tit.textContent='Consola de la aplicación';tit.style.cssText='color:#e2e8f0;font-size:.85rem;flex:1';
  bar.appendChild(tit);
  function btn(t,fn,color){
    var b=document.createElement('button');b.type='button';b.textContent=t;
    b.style.cssText='background:'+(color||'#1e293b')+';color:#fff;border:0;border-radius:8px;padding:6px 12px;font-size:.75rem;cursor:pointer';
    b.onclick=fn;return b;
  }
  ['todo','error','warn'].forEach(function(f){
    var lbl=f==='todo'?'Todo':(f==='error'?'Errores':'Avisos');
    var bf=btn(lbl,function(){
      filtro=f;
      bar.querySelectorAll('button[data-f]').forEach(function(x){x.style.outline='none'});
      bf.style.outline='2px solid #22d3ee';
      pintar();
    },f==='error'?'#7f1d1d':(f==='warn'?'#713f12':'#1e293b'));
    bf.setAttribute('data-f',f);
    if(f==='todo')bf.style.outline='2px solid #22d3ee';
    bar.appendChild(bf);
  });
  bar.appendChild(btn('Seleccionar',function(){
    if(ta){ta.focus();ta.select();ta.setSelectionRange(0,ta.value.length);add('info',['Todo el registro seleccionado — listo para copiar'])}
  },'#334155'));
  bar.appendChild(btn('Copiar',function(){
    var copiar=function(t){
      if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(t);
      ta.select();document.execCommand('copy');return Promise.resolve();
    };
    copiar(lineas(filtro)).then(function(){add('info',['Consola copiada al portapapeles ('+filtro+')'])});
  }));
  bar.appendChild(btn('WhatsApp',function(){
    window.open('https://wa.me/?text='+encodeURIComponent(texto().slice(-3500)),'_blank');
  },'#128C7E'));
  bar.appendChild(btn('Comparar texto',function(){
   var entrada=window.prompt?null:null;
   var caja=document.createElement('div');
   caja.style.cssText='position:fixed;inset:0;background:rgba(2,6,23,.98);z-index:100002;display:flex;flex-direction:column;padding:12px;gap:8px';
   caja.innerHTML='<strong style="color:#e2e8f0">PASO 1 de 2 — pegá el texto ERRADO (el que salió en WhatsApp)</strong><textarea id="cmp-txt" style="flex:1;background:#0f172a;color:#a5f3fc;border-radius:10px;padding:10px;font-size:.75rem" placeholder="Pegá aquí el texto que salió en WhatsApp"></textarea><div style="display:flex;gap:8px"><button id="cmp-ok" style="flex:1;background:#128C7E;color:#fff;border:0;border-radius:8px;padding:10px">Registrar en consola</button><button id="cmp-x" style="flex:1;background:#e11d48;color:#fff;border:0;border-radius:8px;padding:10px">Cerrar</button></div>';
   document.body.appendChild(caja);
   caja.querySelector('#cmp-x').onclick=function(){caja.remove()};
   caja.querySelector('#cmp-ok').onclick=function(){
   var t=caja.querySelector('#cmp-txt').value;
   var paso=caja.getAttribute('data-paso')||'1';
   var tag=paso==='1'?'[comparar-errado]':'[comparar-correcto]';
   add('info',[tag+' INICIO']);String(t).split(String.fromCharCode(10)).slice(0,150).forEach(function(ln){add('info',[tag+' '+ln])});add('info',[tag+' FIN — caracteres: '+t.length]);
   if(paso==='1'){
    caja.setAttribute('data-paso','2');
    caja.querySelector('strong').textContent='PASO 2 de 2 — pegá el texto CORRECTO (como debería verse)';
    caja.querySelector('#cmp-txt').value='';
    caja.querySelector('#cmp-ok').textContent='Registrar correcto y cerrar';
   }else{caja.remove()}
  };
  },'#7c3aed'));
  bar.appendChild(btn('Limpiar',function(){log=[];pintar()}));
  bar.appendChild(btn('Cerrar',function(){toggle()},'#e11d48'));
  ta=document.createElement('textarea');
  ta.readOnly=true;ta.spellcheck=false;
  ta.style.cssText='flex:1;background:#0f172a;color:#a5f3fc;border:1px solid #1e293b;border-radius:10px;padding:10px;font-size:.72rem;font-family:monospace;resize:none';
  panel.appendChild(bar);panel.appendChild(ta);
}
function pintar(){if(ta){ta.value=lineas(filtro);ta.scrollTop=ta.scrollHeight}}
function toggle(){
  abierto=!abierto;
  if(abierto){
    if(!panel)construir();
    document.body.appendChild(panel);pintar();
  }else if(panel&&panel.parentNode)panel.parentNode.removeChild(panel);
}
window.devConsole={abrir:function(){if(!abierto)toggle()},toggle:toggle,texto:texto,
  toque:function(){taps++;clearTimeout(timer);timer=setTimeout(function(){taps=0},4000);if(taps>= 5){taps=0;toggle();return true}return false}};

// La consola NO flota sobre la app en producción. La shell de perfil expone
// #pfconsolebtn y llama devConsole.toggle(); los 10 toques siguen como respaldo.
add('info',['Consola lista — acceso desde el perfil']);
})();
