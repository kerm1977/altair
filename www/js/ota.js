// ============================================================================
// ARCHIVO: js/ota.js — plantilla AppFactory
// OTA local con @capgo/capacitor-updater motor Capgo verificado:
//   - notifyAppReady() al arrancar (anti-rollback)
//   - push del PC: TribalFtp 'tribalOta' → pull (download + set/next)
//   - 'tribalPing' del PC → modal "comunicación viva"
//   - poller cada 8 s a /stamp.json del PC (respaldo si el evento se pierde)
//   - sello #build-tag: tap = URL manual → pull · hold 650 ms = reset()
//   - window.AF_OTA (js/ota_stamp.js) → modal "OTA aplicada" una vez
// ============================================================================
(function () {
    'use strict';
    var KEY = 'af_ota_url'; // af_ota_boot
    // arranque automatico anti-embotellamiento: la URL del servidor OTA de ESTA app
    // viene horneada de fabrica — cero configuracion manual, el poller arranca solo
    (function(){
      try{
        if(!localStorage.getItem('af_ota_url')){
          var auto='http://__AF_IP__:__AFPORT__/bundle.zip';
          if(auto.indexOf('__AF_IP__')<0&&auto.indexOf('__AFPORT__')<0)localStorage.setItem('af_ota_url',auto);
        }
      }catch(e){}
    })();
    var SEEN = 'af_ota_seen';

    function L(m) { try { console.log('[OTA] ' + m); } catch (e) {} }
    function UP() {
        return window.Capacitor && window.Capacitor.Plugins &&
            window.Capacitor.Plugins.CapacitorUpdater;
    }
    function HTTP() {
        return window.Capacitor && window.Capacitor.Plugins &&
            window.Capacitor.Plugins.CapacitorHttp;
    }
    function toast(m) {
        if (typeof window.toast === 'function') { window.toast(m); return; }
        L('toast: ' + m);
    }
    function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
    function baseOf(url) { return String(url).replace(/\/bundle\.zip.*$/, ''); }

    L('listo · UP=' + !!UP() + ' HTTP=' + !!HTTP() + ' · url=' + (lsGet(KEY) || '—'));

    var up = UP();
    if (up && up.notifyAppReady) {
        up.notifyAppReady()
            .then(function () { L('notifyAppReady OK'); })
            .catch(function (e) { L('notifyAppReady falló: ' + (e && e.message)); });
    } else L('CapacitorUpdater NO disponible — OTA muerto');

    // ---------------- pull: descarga y aplica via el plugin ----------------
    var pulling = false;
    function pull(url, version, checksum, silent) {
        var P = UP();
        if (!P || !P.download) { L('pull abortado: sin plugin'); return; }
        if (pulling) { L('pull en curso — ignorado ' + url); return; }
        pulling = true;
        setTimeout(function(){ if(pulling){ pulling=false; L('candado OTA liberado por timeout'); } },90000);
        L('pull → ' + url + ' · v=' + version + ' · sha=' +
            (checksum || '').slice(0, 12) + '…');
        if (!silent) toast('Descargando OTA…');
        P.download({ url: url, version: String(version || 'ota'),
                     checksum: checksum || '' })
            .then(function (bundle) {
                L('descargado id=' + bundle.id + ' — aplicando…');
                toast('Aplicando OTA…');
                return P.set({ id: bundle.id }).catch(function () {
                    L('set() falló → next() para el próximo arranque');
                    return P.next({ id: bundle.id });
                });
            }).then(function () { L('aplicado — el WebView recarga solo'); })
            .catch(function (e) {
                pulling = false;
                // backoff antibucle: esta version no se reintenta por 60s —
                // sin esto un fallo de red reintenta cada 2.5s para siempre
                window.__afOtaBackoffHasta = Date.now() + 60000;
                window.__afOtaBackoffVersion = version;
                L('FALLO descarga/aplicar: ' + (e && e.message || e) + ' — reintento en 60s');
            });
    }

    // ---------------- modales mínimos (sin dependencias de CSS) ----------------
    function esc(s) { return String(s == null ? '' : s).replace(/[<>&]/g, function (c) { return { '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]; }); }
    function overlay(titulo, html, btn) {
        var ov = document.createElement('div');
        ov.style.cssText = 'position:fixed;inset:0;z-index:2147483647;' +
            'background:rgba(var(--page-bg-rgb,199,219,195),.28);backdrop-filter:blur(8px);display:flex;align-items:center;' +
            'justify-content:center;padding:20px';
        var box = document.createElement('div');
        box.style.cssText = 'background:var(--page-bg,#c7dbc3);color:#334155;border-radius:20px;' +
            'padding:22px 24px;max-width:340px;width:100%;text-align:center;' +
            'box-shadow:calc(var(--shx) * 3px) calc(var(--shy) * 3px) 8px rgba(var(--neu-dark-rgb),.62),calc(var(--shx) * -2px) calc(var(--shy) * -2px) 6px rgba(var(--neu-light-rgb),.85);font-family:system-ui,sans-serif';
        box.innerHTML = '<h3 style="margin:0 0 8px;font-size:1.05rem;color:#111827;font-weight:800">' + titulo + '</h3>' +
            '<div style="font-size:.9rem;color:#334155;line-height:1.5">' + html + '</div>';
        var b = document.createElement('button');
        b.textContent = btn || 'Listo';
        b.style.cssText = 'width:100%;margin-top:14px;padding:10px;border:0;' +
            'border-radius:12px;background:var(--page-bg,#c7dbc3);color:#111827;font-weight:800;cursor:pointer;' +
            'box-shadow:calc(var(--shx) * 4px) calc(var(--shy) * 4px) 10px var(--neu-dark,#9cbe95),calc(var(--shx) * -3px) calc(var(--shy) * -3px) 8px var(--neu-light,#dde9db)';
        b.onclick = function () { ov.remove(); };
        box.appendChild(b); ov.appendChild(box); document.body.appendChild(ov);
        if (window.afOtaSonido) window.afOtaSonido();
    }
    function modalViva() {
        overlay('Comunicación viva',
            'La PC habla con esta aplicación — OTA listo.<br>' +
            new Date().toLocaleString('es-CR'));
    }

    // ---------------- sello de versión instalada (fijo, 25px del borde) -------
    function verTag() {
        var t = document.getElementById('ver-tag');
        if (!t) return;
        var O = window.AF_OTA;
        if (!O || !O.ts) { t.textContent = ''; return; }
        var m = O.ts.match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/);
        var txt = O.ts;
        if (m) {
            var d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
            txt = d.toLocaleString('es-CR');
        }
        t.textContent = 'v ' + txt;
    }
    verTag(); setTimeout(verTag, 1500);

    // ---------------- push del PC: TribalFtp dispara 'tribalOta' ----------------
    var FTP = window.Capacitor && window.Capacitor.Plugins &&
        window.Capacitor.Plugins.TribalFtp;
    if (FTP && FTP.addListener) {
        FTP.addListener('tribalOta', function (e) {
            L('evento tribalOta recibido: ' + (e && e.url || '(sin url)'));
            if (e && e.url) {
                lsSet(KEY, e.url);
                overlay('OTA recibida',
                    'La PC empujó una actualización.<br>Instalando versión <b>' +
                    esc(e.version || 'ota') + '</b>…');
                pull(e.url, e.version || ('ota-' + Date.now()), e.checksum || '');
            }
        });
        FTP.addListener('tribalPing', function () {
            L('ping recibido — modal de conexión');
            modalViva();
        });
        FTP.addListener('tribalInbox', function (e) {
            L('archivo recibido en bandeja: ' + (e && e.nombre || e && e.name || '?'));
            var nombre=(e&&(e.nombre||e.name||e.file))||'archivo';
            overlay('Archivo recibido de la PC',
                'La matriz envió <b>'+esc(nombre)+'</b> a esta aplicación.<br>Quedó en la bandeja de entrada (tribu_inbox).');
        });
        L('listeners tribalOta/tribalPing/tribalInbox armados');
        window.addEventListener('tribalInbox', function () {
            L('tribalInbox por ventana — archivo recibido de la PC');
            overlay('Archivo recibido de la PC',
                'La matriz envio un archivo a esta aplicacion.<br>Quedo en la bandeja de entrada.');
        });
    } else L('TribalFtp.addListener NO disponible — push muerto');

    // ---------------- poller: el sello del PC cada 8 s ----------------
    var lastPoll = '', pollFails = 0;
    function pollCheck() {
        var url = lsGet(KEY);
        if (!url || pulling) return;
        var H = HTTP();
        if (!H) return;
        var stamp = baseOf(url) + '/stamp.json';
        H.get({ url: stamp }).then(function (r) {
            var d = r && r.data;
            if (typeof d === 'string') { try { d = JSON.parse(d); } catch (x) {} }
            if (!d || !d.ts) return;
            if (window.__afOtaBackoffHasta && Date.now() < window.__afOtaBackoffHasta && d.ts === window.__afOtaBackoffVersion) { return; }
            if (d.ts !== lastPoll && d.ts !== lsGet(SEEN)) {
                L('sello nuevo del PC: ' + d.ts + ' (actual ' + lastPoll + ')');
                pull(url, d.ts, d.sha, true);   // silencioso: sin toasts
            }
            lastPoll = d.ts;
            if (pollFails) { L('poller recuperado'); pollFails = 0; }
        }).catch(function () {
            if (!(++pollFails % 10))
                L('poller sin contacto ×' + pollFails + ' (' + stamp + ')');
        });
    }
    setInterval(pollCheck, 2500);
    // canal secundario: chequeo instantaneo al volver a la app (no esperar 8 s)
    // y al recuperar red — asi la actualizacion entra en cuanto hay oportunidad
    function pollYa(){ try{ pollCheck(); }catch(e){} }
    document.addEventListener('visibilitychange', function(){ if(!document.hidden) pollYa(); });
    window.addEventListener('focus', pollYa);
    window.addEventListener('online', pollYa);
    document.addEventListener('resume', pollYa);
    setTimeout(pollCheck, 2500);        // chequeo al boot: update pendiente

    // ---------------- canal GitHub: actualizacion en segundo plano, invisible ----------------
    // la matriz publica www/bundle.zip + js/ota_stamp.js de esta app en el repo;
    // la app jala directo de GitHub — funciona incluso fuera del WiFi de la casa.
    function canalGitHub() {
        var gh = window.AF_GH;   // horneado por la fabrica: {repo, rama, carpeta}
        if (!gh || !gh.repo || pulling) return;
        var H = HTTP();
        if (!H) return;
        var raw = 'https://raw.githubusercontent.com/' + gh.repo + '/' + (gh.rama || 'main') + '/' + gh.carpeta;
        H.get({ url: raw + '/www/js/ota_stamp.js?t=' + Date.now() }).then(function (r) {
            var txt = typeof r.data === 'string' ? r.data : '';
            var m = txt.match(/ts: '([^']+)'/);
            if (!m) return;
            var ts = m[1];
            if (ts !== lsGet(SEEN) && ts !== lsGet('af_gh_seen')) {
                L('canal GitHub: version nueva ' + ts + ' — descargando en segundo plano');
                H.get({ url: raw + '/bundle.zip.sha256?t=' + Date.now() }).then(function (rs) {
                    var sha = (typeof rs.data === 'string' ? rs.data : '').trim();
                    pull(raw + '/bundle.zip', ts, sha, true);   // silencioso, segundo plano
                }).catch(function () {
                    pull(raw + '/bundle.zip', ts, '', true);
                });
            }
        }).catch(function () {});
    }
    setInterval(canalGitHub, 5000);        // GitHub cada 60 s (respaldo del canal LAN de 8 s)
    setTimeout(canalGitHub, 2500);          // y una pasada temprana al arrancar

    // ---- barra de progreso flotante: visible en TODA descarga OTA ----
    function barraProg(){
        var w=document.getElementById('afota-progwrap');
        if(w)return w;
        w=document.createElement('div');
        w.id='afota-progwrap';
        w.style.cssText='position:fixed;left:50%;bottom:26px;transform:translateX(-50%);z-index:2147483647;width:min(320px,86vw);display:none';
        w.innerHTML='<div style="background:var(--page-bg,#c7dbc3);border-radius:16px;padding:12px 14px;box-shadow:calc(var(--shx,3) * 4px) calc(var(--shy,3) * 4px) 10px var(--neu-dark,#9cbe95),calc(var(--shx,3) * -3px) calc(var(--shy,3) * -3px) 8px var(--neu-light,#dde9db)">'
          +'<div id="afota-progtxt" style="font-size:.78rem;font-weight:800;color:#2f3d28;text-align:center;margin-bottom:8px">Descargando actualización…</div>'
          +'<div style="height:10px;border-radius:6px;background:var(--neu-dark,#9cbe95);overflow:hidden;box-shadow:inset 2px 2px 4px rgba(0,0,0,.15)">'
          +'<div id="pfota-prog" style="height:100%;width:0%;background:linear-gradient(90deg,#4ade80,#16a34a);transition:width .25s;border-radius:6px"></div>'
          +'</div></div>';
        document.body.appendChild(w);
        return w;
    }
    function mostrarProg(visible){
        var w=barraProg();
        w.style.display=visible?'block':'none';
    }
    function progPct(pct){
        var p=document.getElementById('pfota-prog');
        if(p)p.style.width=Math.round(pct)+'%';
        var t=document.getElementById('afota-progtxt');
        if(t)t.textContent='Descargando actualización… '+Math.round(pct)+'%';
    }
    if (UP() && UP().addListener) {
        try {
            UP().addListener('download', function (e) {
                if (e && typeof e.percent === 'number') {
                    mostrarProg(true);
                    progPct(e.percent);
                    if(e.percent>=100)setTimeout(function(){mostrarProg(false)},1800);
                }
            });
        } catch (x) {}
    }
    // mostrar la barra cuando arranca cualquier pull y esconderla al terminar/fallar
    var _pullOriginal=pull;
    pull=function(url,version,checksum,silent){
        mostrarProg(true);progPct(0);
        return _pullOriginal(url,version,checksum,silent);
    };
    window.afOtaForzar = function (cb) {
        cb = cb || function () {};
        L('forzar actualizacion manual');
        cb('Buscando en la PC y en la nube…');
        try { pollCheck(); } catch (e) {}
        try { canalGitHub(); } catch (e) {}
        // chequeo inmediato extra por si los canales estaban a mitad de ciclo
        setTimeout(function(){ try{pollCheck()}catch(e){}; try{canalGitHub()}catch(e){} },2500);
        // resolucion garantizada: nunca queda pegado el mensaje
        var intentos=0;
        var reloj=setInterval(function(){
            intentos++;
            if(pulling){ cb('Descargando — mirá la barra de progreso abajo'); }
            else if(intentos>=2){
                clearInterval(reloj);
                cb('Sin versión nueva — ya estás al día');
            }
        },3500);
        setTimeout(function(){ clearInterval(reloj) },12000);
    };
    // ---------------- sello de build: tap = pull · hold = reset ----------------
    function wire() {
        var t = document.getElementById('build-tag');
        if (!t || t._otaWired) return;
        t._otaWired = 1;
        t.style.cursor = 'pointer';
        t.title = 'Toca: OTA manual · Mantén: volver al paquete';
        var txt = window.AF_BUILD || '';
        if (txt) t.textContent = '· ' + txt;
        var lp = null;
        t.addEventListener('click', function () {
            if (!UP()) { L('tap sello — sin plugin'); return; }
            var url = window.prompt('URL del bundle OTA',
                lsGet(KEY) || 'http://__AF_IP__:8891/bundle.zip');
            if (url == null) return;
            url = url.trim();
            lsSet(KEY, url);
            pull(url, 'manual-' + Date.now(), '');
        });
        t.addEventListener('pointerdown', function () {
            lp = setTimeout(function () {
                lp = null;
                var P = UP();
                if (P && P.reset &&
                    window.confirm('¿Quitar el OTA y volver al paquete?')) {
                    L('reset() → paquete empaquetado');
                    P.reset();
                }
            }, 650);
        });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
            t.addEventListener(ev, function () { clearTimeout(lp); lp = null; });
        });
    }
    wire();
    setTimeout(wire, 800); setTimeout(wire, 2500);

    // ---------------- modal «última OTA aplicada» ----------------
    var O = window.AF_OTA;
    L('stamp=' + (O && O.ts) + ' · seen=' + lsGet(SEEN));
    if (O && O.ts && O.ts !== lsGet(SEEN)) {
        lsSet(SEEN, O.ts);
        setTimeout(function () {
            overlay('OTA aplicada',
                (O.ts || '') + '<br>' + (O.files || 0) +
                ' archivo(s) enviados desde la PC');
        }, 600);
    }
})();
