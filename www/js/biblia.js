/* biblia.js — lector del Biblia estilo Moon+ : buscador, capitulos,
   tamano ajustable, 3 temas de vista, marcador de 4 colores y notas.
   Persistencia: localStorage inmediata + servidor SQLite de respaldo. */
(function () {
  const SYNC = (typeof hostSync === 'function' ? hostSync() : 'http://127.0.0.1:19706');
  const LS_MARCAS = 'bib_marcas_v1';
  const LS_NOTAS = 'bib_notas_v1';
  const LS_PREFS = 'bib_prefs_v1';
  let DATOS = null;          // json del biblia
  let capActual = null;
  let paletaSel = null;      // {cap, num, range}

  const $ = (s) => document.querySelector(s);

  function prefs() {
    try { return JSON.parse(localStorage.getItem(LS_PREFS)) || {}; } catch (e) { return {}; }
  }
  function guardarPrefs(p) { localStorage.setItem(LS_PREFS, JSON.stringify(p)); }
  function marcas() {
    try { return JSON.parse(localStorage.getItem(LS_MARCAS)) || {}; } catch (e) { return {}; }
  }
  function notas() {
    try { return JSON.parse(localStorage.getItem(LS_NOTAS)) || {}; } catch (e) { return {}; }
  }
  function syncPoner(coleccion, id, doc) {
    try {
      fetch(SYNC + '/api/sync/put', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ coleccion, id, doc })
      }).catch(() => {});
    } catch (e) {}
  }

  let META = null;           // manifiesto ligero: titulos, encabezados y rangos — sin texto
  const CAPS = {};           // cache de capitulos completos cargados bajo demanda

  let ORDEN_LIBROS = [];
  async function cargarDatos() {
    if (META) return META;
    const r = await fetch('biblia/manifiesto.json');
    const man = await r.json();
    META = man.libros;            // sigla -> {titulo, capitulos, versiculos, numMin, numMax}
    ORDEN_LIBROS = man.orden;     // orden canonico de lectura
    DATOS = META;  // compatibilidad: las lecturas de metadatos no cambian
    return META;
  }

  async function cargarCapitulo(clave) {
    if (CAPS[clave]) return CAPS[clave];
    const r = await fetch('biblia/' + clave + '.json');
    CAPS[clave] = await r.json();
    return CAPS[clave];
  }

  function capCargado(clave) {
    return CAPS[clave] || null;
  }

  function nombreParte(clave) {
    return estructuraDe(clave).parte;
  }

  function ordenClaves() {
    // orden canonico — viene listo en el manifiesto
    if (ORDEN_LIBROS.length) return ORDEN_LIBROS.slice();
    return Object.keys(META);
  }

  /* estructura de cada libro: titulo del manifiesto y testamento por orden canonico */
  function estructuraDe(clave) {
    const titulo = (META[clave] && META[clave].titulo) || clave;
    const idxMat = ORDEN_LIBROS.indexOf('mat');
    const idx = ORDEN_LIBROS.indexOf(clave);
    const parte = (idxMat >= 0 && idx >= idxMat) ? 'Nuevo Testamento' : 'Antiguo Testamento';
    return { parte, seccion: '', titulo };
  }

  function tituloCorto(clave) {
    return (META[clave] && META[clave].titulo) || clave;
  }

  function construir() {
    if ($('#lector-biblia')) return;
    const el = document.createElement('div');
    el.id = 'lector-biblia';
    el.className = 'oculto tema-claro';
    el.innerHTML =
      '<button id="bib-menu-btn" title="Menú" class="bib-flotante">☰</button>' +
      '<div id="bib-menu" class="oculto">' +
      '  <button data-acc="indice">📖 Capítulos</button>' +
      '  <button data-acc="buscar">🔍 Buscar</button>' +
      '  <button data-acc="selecciones">🖍 Selecciones subrayadas</button>' +
      '  <button data-acc="notas">📝 Mis notas guardadas</button>' +
      '  <button data-acc="marcador-guardar">🔖 Guardar marcador aquí</button>' +
      '  <button data-acc="marcador-ir">📍 Ir al marcador</button>' +
      '  <button data-acc="formatos">🖋 Formatos de lectura</button>' +
      '  <button data-acc="tema">◐ Color del tema</button>' +
      '  <button data-acc="anclar" id="bib-acc-anclar">📌 Anclar a la vista principal</button>' +
      '  <button data-acc="cerrar">✕ Cerrar biblia</button>' +
      '  <div style="text-align:center;font-size:.68rem;opacity:.5;padding:.3rem 0 0">versión v8 · 02:44</div>' +
      '</div>' +
      '<button id="bib-navcap" class="oculto" title="Ir a capítulo y versículo">' +
      '<span id="bib-navcap-pos">Cap. 1 · Vers. 1</span>' +
      '<span class="bib-navcap-flecha">▾</span>' +
      '</button>' +
      '<div id="bib-goto-overlay" class="oculto">' +
      '<div class="bib-goto-carta">' +
      '  <div class="bib-goto-titulo">Ir al pasaje</div>' +
      '  <div class="bib-goto-libro" id="bib-goto-libro"></div>' +
      '  <label class="bib-goto-label">Capítulo</label>' +
      '  <button type="button" id="bib-goto-cap" class="bib-goto-campo" data-campo="cap"><span class="bib-goto-valor">1</span><span class="bib-goto-chevron">▾</span></button>' +
      '  <div class="bib-goto-fila">' +
      '    <div class="bib-goto-col">' +
      '      <label class="bib-goto-label">Versículo desde</label>' +
      '      <button type="button" id="bib-goto-desde" class="bib-goto-campo" data-campo="desde"><span class="bib-goto-valor">1</span><span class="bib-goto-chevron">▾</span></button>' +
      '    </div>' +
      '    <div class="bib-goto-col">' +
      '      <label class="bib-goto-label">Hasta <span class="bib-goto-opcional">(opcional)</span></label>' +
      '      <button type="button" id="bib-goto-hasta" class="bib-goto-campo" data-campo="hasta"><span class="bib-goto-valor">final</span><span class="bib-goto-chevron">▾</span></button>' +
      '    </div>' +
      '  </div>' +
      '  <div id="bib-goto-rejilla-caja" class="oculto">' +
      '    <div id="bib-goto-rejilla-titulo"></div>' +
      '    <div id="bib-goto-rejilla"></div>' +
      '  </div>' +
      '  <div class="bib-goto-botones">' +
      '    <button class="bib-goto-btn secundario" id="bib-goto-cancelar">Cancelar</button>' +
      '    <button class="bib-goto-btn compartir" id="bib-goto-compartir" title="Compartir el fragmento seleccionado">📤 Compartir</button>' +
      '    <button class="bib-goto-btn primario" id="bib-goto-leer">Leer</button>' +
      '  </div>' +
      '</div>' +
      '</div>' +
      '<span id="bib-titulo" style="display:none"></span>' +
      '<div class="bib-cuerpo" id="bib-cuerpo" lang="es"></div>' +
      '<div id="bib-indice" class="oculto"></div>' +
      '<div id="bib-busqueda"></div>';

    const paleta = document.createElement('div');
    paleta.id = 'bib-paleta';
    paleta.innerHTML =
      '<span class="color-dot" data-c="1" style="background:#ffe066"></span>' +
      '<span class="color-dot" data-c="2" style="background:#8ce99a"></span>' +
      '<span class="color-dot" data-c="3" style="background:#74c0fc"></span>' +
      '<span class="color-dot" data-c="4" style="background:#faa2c1"></span>' +
      '<span class="borrar" data-c="0">✕</span>' +
      '<span class="borrar" data-nota="1" title="Crear nota de la selección" style="border-left:1px solid rgba(255,255,255,.3);padding-left:.45rem">📝</span>' +
      '<span class="borrar" data-marcador="1" title="Dejar la lectura aquí" style="color:#ff8787;font-weight:700;border-left:1px solid rgba(255,255,255,.3);padding-left:.45rem">🔖</span>' +
      '<span class="borrar" data-share="1" title="Compartir el texto seleccionado" style="border-left:1px solid rgba(255,255,255,.3);padding-left:.45rem">📤</span>';

    const modal = document.createElement('div');
    modal.id = 'bib-nota-modal';
    modal.innerHTML =
      '<div class="caja">' +
      '  <div style="font-weight:700;margin-bottom:.2rem" id="bib-nota-titulo">Nota</div>' +
      '  <div id="bib-nota-ref" style="font-size:.78rem;color:#777;margin-bottom:.5rem"></div>' +
      '  <input id="bib-nota-nombre" placeholder="Nombre de la nota" style="width:100%;border-radius:8px;border:1px solid #ccc;padding:.45rem .6rem;margin-bottom:.5rem;font-size:.95rem">' +
      '  <textarea id="bib-nota-texto" placeholder="Escribí tu nota sobre este versículo..."></textarea>' +
      '  <div class="botones">' +
      '    <button class="eliminar" id="bib-nota-eliminar">Eliminar</button>' +
      '    <button class="cancelar" id="bib-nota-cancelar">Cancelar</button>' +
      '    <button class="guardar" id="bib-nota-guardar">Guardar</button>' +
      '  </div>' +
      '</div>';

    document.body.appendChild(el);
    document.body.appendChild(paleta);
    document.body.appendChild(modal);

    $('#bib-menu-btn').onclick = (e) => {
      e.stopPropagation();
      $('#bib-menu').classList.toggle('oculto');
    };
    $('#bib-navcap').onclick = (e) => {
      e.stopPropagation();
      abrirGoto();
    };
    document.addEventListener('click', (e) => {
      const menu = $('#bib-menu');
      if (menu && !menu.classList.contains('oculto') && !menu.contains(e.target) && e.target.id !== 'bib-menu-btn') {
        menu.classList.add('oculto');
      }
    });
    $('#bib-menu').addEventListener('click', (e) => {
      const b = e.target.closest('[data-acc]');
      if (!b) return;
      $('#bib-menu').classList.add('oculto');
      const acc = b.dataset.acc;
      if (acc === 'indice') toggleIndice();
      else if (acc === 'buscar') toggleBusqueda();
      else if (acc === 'selecciones') mostrarSelecciones();
      else if (acc === 'notas') mostrarNotas();
      else if (acc === 'marcador-guardar') guardarMarcador(true);
      else if (acc === 'marcador-ir') irAlMarcador();
      else if (acc === 'formatos') toggleFormatos();
      else if (acc === 'tema') ciclarTema();
      else if (acc === 'anclar') toggleAncla();
else if (acc === 'cerrar') confirmarCerrar();
    });
    const cuerpoNav = el;  // los gestos cubren todo el biblia, no solo el texto

    // paso de hoja: deslizar o tocar los bordes (sin romper la seleccion de texto)
    let toqueX = null, toqueY = null;
    cuerpoNav.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) { toqueX = e.touches[0].clientX; toqueY = e.touches[0].clientY; }
    }, { passive: true });
    cuerpoNav.addEventListener('touchend', (e) => {
      if (toqueX === null) return;
      const dx = e.changedTouches[0].clientX - toqueX;
      const dy = e.changedTouches[0].clientY - toqueY;
      toqueX = null;
      if (Math.abs(dx) > 70 && Math.abs(dy) < 60) {
        cambiarHoja(dx < 0 ? 1 : -1);   // deslizar a la izquierda avanza, a la derecha retrocede
      }
    }, { passive: true });
    cuerpoNav.addEventListener('click', (e) => {
      if (window.getSelection().toString()) return;           // hay seleccion — no es paso de hoja
      if (e.target.closest('.nro,.nota-ind,a,button,#bib-menu,#bib-formatos,#bib-menu-btn,#bib-indice,#bib-busqueda,input,textarea,select')) return; // toco un control
      if (!$('#bib-indice').classList.contains('oculto') || $('#bib-busqueda').classList.contains('visible')) return; // navegando paneles
      const x = e.clientX / window.innerWidth;
      if (x < 0.22) cambiarHoja(-1);
      else if (x > 0.78) cambiarHoja(1);
    });

    $('#bib-nota-cancelar').onclick = () => $('#bib-nota-modal').classList.remove('visible');
    $('#bib-nota-guardar').onclick = guardarNota;
    $('#bib-nota-eliminar').onclick = eliminarNota;

    paleta.querySelectorAll('[data-c]').forEach((d) => {
      d.addEventListener('mousedown', (e) => { e.preventDefault(); aplicarMarca(parseInt(d.dataset.c, 10)); });
    });
    paleta.querySelector('[data-nota]').addEventListener('mousedown', (e) => {
      e.preventDefault(); notaDesdeSeleccion();
    });
    paleta.querySelector('[data-marcador]').addEventListener('mousedown', (e) => {
      e.preventDefault();
      if (!paletaSel) return;
      let numMarca = paletaSel.num;
      if (!numMarca) {
        // capitulo sin versículoes cerca: anclar al primer versículo real del capitulo
        const mm = META[paletaSel.cap];
        numMarca = mm && mm.numMin ? mm.numMin : 1;
      }
      const datos = { cap: paletaSel.cap, num: numMarca, ts: Date.now() };
      localStorage.setItem(LS_MARCADOR, JSON.stringify(datos));
      syncPoner('biblia_marcador', 'ultimo', datos);
      paleta.classList.remove('visible');
      if (paletaSel.cap === capActual && paginasCache.length) {
        const pos = $('#bib-cuerpo').scrollTop;
        renderHoja(paginaActual);
        $('#bib-cuerpo').scrollTop = pos;
      }
    });
    paleta.querySelector('[data-share]').addEventListener('mousedown', (e) => {
      e.preventDefault();
      if (!paletaSel) return;
      const texto = paletaSel.texto;
      const referencia = paletaSel.num ? '\n— La Sagrada Biblia — Torres Amat, versículo ' + paletaSel.num : '\n— La Sagrada Biblia — Torres Amat';
      if (navigator.share) {
        navigator.share({ text: texto + referencia }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(texto + referencia).catch(() => {});
      }
    });
    document.addEventListener('selectionchange', alSeleccionar);
    const sondearSeleccion = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.rangeCount) return;
      const cont = sel.getRangeAt(0).commonAncestorContainer;
      const nodo = cont.nodeType === 3 ? cont.parentNode : cont;
      if (nodo.closest && nodo.closest('#lector-biblia')) alSeleccionar();
    };
    document.addEventListener('touchend', () => {
      // el webview de android a veces no dispara selectionchange en seleccion tactil —
      // se sondea al soltar el dedo en dos tiempos: gesto simple y arrastre de manijas
      setTimeout(sondearSeleccion, 120);
      setTimeout(sondearSeleccion, 600);
    }, { passive: true });
    document.addEventListener('contextmenu', () => {
      // el long-press de seleccion muchas veces llega como contextmenu
      setTimeout(sondearSeleccion, 150);
    });
    document.addEventListener('mousedown', (e) => {
      if (paleta.contains(e.target)) return;
      // en el telefono el gesto de seleccion termina con un mouse fantasma que
      // cerraba la paleta al instante — mientras haya texto seleccionado, no se cierra
      if (window.getSelection().toString()) return;
      paleta.classList.remove('visible');
    });
  }

  function aplicarPrefs() {
    const p = prefs();
    const el = $('#lector-biblia');
    el.classList.remove('tema-claro', 'tema-sepia', 'tema-noche');
    el.classList.add('tema-' + (p.tema || 'claro'));
    $('#bib-cuerpo').style.fontSize = (p.letra || 19) + 'px';
    $('#bib-cuerpo').style.lineHeight = (p.inter || 1.75);
    $('#bib-cuerpo').classList.remove('alin-left', 'alin-center', 'alin-right', 'alin-justify');
    $('#bib-cuerpo').classList.add('alin-' + (p.alineado || 'justify'));
  }

  function ciclarTema() {
    const p = prefs();
    const orden = ['claro', 'sepia', 'noche'];
    p.tema = orden[(orden.indexOf(p.tema || 'claro') + 1) % 3];
    guardarPrefs(p); aplicarPrefs();
  }

  function ajustarLetra(delta) {
    const p = prefs();
    p.letra = Math.min(30, Math.max(14, (p.letra || 19) + delta));
    guardarPrefs(p); aplicarPrefs();
    pintarNumerosFmt();
  }

  function cerrar() {
    $('#lector-biblia').classList.add('oculto');
    document.body.style.overflow = '';
    refrescarAncla();
    const mc = $('#bib-cerrar-modal');
    if (mc) mc.classList.remove('visible');
  }

  function confirmarCerrar() {
    let mc = $('#bib-cerrar-modal');
    if (!mc) {
      mc = document.createElement('div');
      mc.id = 'bib-cerrar-modal';
      mc.innerHTML =
        '<div class="caja" style="text-align:center">' +
        '  <div style="font-size:2rem;margin-bottom:.3rem">📖</div>' +
        '  <div style="font-weight:700;margin-bottom:.4rem">¿Cerrar el biblia?</div>' +
        '  <div style="font-size:.85rem;color:#777;margin-bottom:.9rem;line-height:1.45">Tu marcador queda guardado — la próxima vez continuarás exactamente donde vas.</div>' +
        '  <div class="botones" style="justify-content:center">' +
        '    <button class="cancelar" id="bib-cerrar-no">Seguir leyendo</button>' +
        '    <button class="guardar" id="bib-cerrar-si" >Sí, cerrar</button>' +
        '  </div>' +
        '</div>';
      document.body.appendChild(mc);
      mc.querySelector('#bib-cerrar-no').onclick = () => mc.classList.remove('visible');
      mc.querySelector('#bib-cerrar-si').onclick = () => cerrar();
      mc.addEventListener('click', (e) => { if (e.target === mc) mc.classList.remove('visible'); });
    }
    mc.classList.add('visible');
  }

  async function abrir() {
    construir();
    aplicarPrefs();
    $('#lector-biblia').classList.remove('oculto');
    document.body.style.overflow = 'hidden';
    refrescarAncla();
    await cargarDatos();
    const marc = leerMarcador();
    if (marc && DATOS[marc.cap]) {
      renderCapitulo(marc.cap, marc.num);
    } else if (!capActual) mostrarIndice();
    else renderCapitulo(capActual);
    // el marcador solo se pone a mano: tocando un versículo y confirmando,
    // o con "guardar marcador aqui" del menu — nada de autoguardado sorpresa
  }

  function toggleIndice() {
    const ind = $('#bib-indice');
    if (ind.classList.contains('oculto')) mostrarIndice();
    else ind.classList.add('oculto');
  }

  function mostrarIndice() {
    ocultarNavcap();
    const ind = $('#bib-indice');
    $('#bib-busqueda').classList.remove('visible');
    let html = '';
    let partePrev = '__ini__';
    let seccionPrev = '';
    let numero = 0;
    // conteo de libros por testamento para los encabezados
    const conteoTestamento = {};
    ordenClaves().forEach((c) => {
      const p = estructuraDe(c).parte;
      conteoTestamento[p] = (conteoTestamento[p] || 0) + 1;
    });
    ordenClaves().forEach((clave) => {
      const est = estructuraDe(clave);
      // encabezado de parte cuando cambia
      let parteNom = est.parte;
      if (conteoTestamento[parteNom]) parteNom += ' (' + conteoTestamento[parteNom] + ' libros)';
      if (!parteNom) {
        parteNom = clave.startsWith('p2') ? 'SEGUNDA PARTE LA CELEBRACIÓN DEL MISTERIO CRISTIANO'
          : clave.startsWith('p3') ? 'TERCERA PARTE LA VIDA EN CRISTO'
          : clave.startsWith('p4') ? 'CUARTA PARTE LA ORACIÓN CRISTIANA'
          : clave.startsWith('p1') ? 'PRIMERA PARTE LA PROFESIÓN DE LA FE'
          : 'DOCUMENTOS INTRODUCTORIOS';
      }
      if (parteNom !== partePrev) {
        // rotulo de la edicion antes del Antiguo Testamento, separado por hr
        // (orden literal 2026-12-30) — el texto es la Biblia Torres Amat (1825):
        // "En el principio crio Dios el cielo y la tierra" — catolica, dominio publico
        if (parteNom.indexOf('Antiguo') === 0 && html.indexOf('edicion-biblia') < 0) {
          html += '<div class="edicion-biblia" style="text-align:center;padding:1rem .8rem .4rem;opacity:.75">'
                +   '<div style="font-size:.8rem;letter-spacing:.14em;text-transform:uppercase;font-weight:700">Edición del texto</div>'
                +   '<div style="font-size:1.02rem;font-weight:600;margin-top:.15rem">Sagrada Biblia — Torres Amat (1825)</div>'
                +   '<div style="font-size:.75rem;opacity:.8;margin-top:.15rem">Traducción católica de dominio público, con los libros deuterocanónicos</div>'
                +   '</div><hr style="width:70%;margin:.6rem auto 1rem;opacity:.35">';
        }
        html += '<div class="parte-titulo">' + parteNom + '</div>';
        partePrev = parteNom;
        seccionPrev = '';
      }
      if (est.seccion && est.seccion !== seccionPrev) {
        html += '<div class="seccion-titulo">' + est.seccion + '</div>';
        seccionPrev = est.seccion;
      }
      numero++;
      const mm = META[clave] || {};
      const rango = mm.numMax ? ' <span class="cap-rango">nn. ' + mm.numMin + '–' + mm.numMax + '</span>' : '';
      html += '<button class="cap-item" data-cap="' + clave + '">' +
        '<span class="cap-num">' + numero + '</span><span class="cap-texto">' + tituloCorto(clave) + rango + '</span></button>';
    });
    ind.innerHTML = html;
    ind.classList.remove('oculto');
    ind.querySelectorAll('.cap-item').forEach((b) => {
      b.onclick = () => { ind.classList.add('oculto'); renderCapitulo(b.dataset.cap); };
    });
  }

  /* ---------- ancla a la vista principal ---------- */
  function anclaActiva() {
    return !!prefs().anclado;
  }

  function construirAncla() {
    if ($('#bib-ancla')) return;
    const b = document.createElement('button');
    b.id = 'bib-ancla';
    b.innerHTML = '📖 <span>Biblia</span>';
    b.onclick = () => abrir();
    document.body.appendChild(b);
  }

  function refrescarAncla() {
    construirAncla();
    const b = $('#bib-ancla');
    const lectorAbierto = $('#lector-biblia') && !$('#lector-biblia').classList.contains('oculto');
    b.style.display = (anclaActiva() && !lectorAbierto) ? '' : 'none';
    const op = $('#bib-acc-anclar');
    if (op) op.textContent = anclaActiva() ? '📌 Desanclar de la vista principal' : '📌 Anclar a la vista principal';
  }

  function toggleAncla() {
    const p = prefs();
    p.anclado = !p.anclado;
    guardarPrefs(p);
    refrescarAncla();
  }

  /* ---------- formatos de lectura ---------- */
  function construirFormatos() {
    if ($('#bib-formatos')) return;
    const f = document.createElement('div');
    f.id = 'bib-formatos';
    f.className = 'oculto';
    f.innerHTML =
      '<div class="fmt-fila"><span>Letra <span id="fmt-letra-num" class="fmt-num"></span></span>' +
      '  <button data-fmt="letra-menos">A−</button>' +
      '  <button data-fmt="letra-mas">A+</button></div>' +
      '<div class="fmt-fila"><span>Interlineado <span id="fmt-inter-num" class="fmt-num"></span></span>' +
      '  <button data-fmt="inter-menos">−</button>' +
      '  <button data-fmt="inter-mas">+</button></div>' +
      '<div class="fmt-fila"><span>Alineado</span>' +
      '  <button data-fmt="alin-left" title="Izquierda">⯇</button>' +
      '  <button data-fmt="alin-center" title="Centrado">≡</button>' +
      '  <button data-fmt="alin-right" title="Derecha">⯈</button>' +
      '  <button data-fmt="alin-justify" title="Justificado">☰</button></div>';
    $('#lector-biblia').appendChild(f);
    f.addEventListener('click', (e) => {
      const b = e.target.closest('[data-fmt]');
      if (!b) return;
      const acc = b.dataset.fmt;
      if (acc === 'letra-mas') ajustarLetra(2);
      else if (acc === 'letra-menos') ajustarLetra(-2);
      else if (acc === 'inter-mas') ajustarInterlineado(0.1);
      else if (acc === 'inter-menos') ajustarInterlineado(-0.1);
      else if (acc === 'alin-left') ajustarAlineado('left');
      else if (acc === 'alin-center') ajustarAlineado('center');
      else if (acc === 'alin-right') ajustarAlineado('right');
      else if (acc === 'alin-justify') ajustarAlineado('justify');
    });
    document.addEventListener('click', (e) => {
      if (f.classList.contains('oculto')) return;
      if (f.contains(e.target)) return;
      if (e.target.closest('#bib-menu,#bib-menu-btn')) return;  // el toque del menu que lo abrio no lo cierra
      f.classList.add('oculto');
    });
  }

  function toggleFormatos() {
    construirFormatos();
    $('#bib-formatos').classList.toggle('oculto');
    pintarAlineado();
  }

  function ajustarAlineado(modo) {
    const p = prefs();
    p.alineado = modo;
    guardarPrefs(p);
    aplicarPrefs();
    pintarAlineado();
  }

  function pintarNumerosFmt() {
    const p = prefs();
    const ln = document.getElementById('fmt-letra-num');
    if (ln) ln.textContent = '(' + (p.letra || 19) + ')';
    const inum = document.getElementById('fmt-inter-num');
    if (inum) inum.textContent = '(' + (p.inter || 1.75).toFixed(2).replace(/0+$/, '').replace(/\.$/, '') + ')';
  }

  function pintarAlineado() {
    pintarNumerosFmt();
    const p = prefs();
    const actual = p.alineado || 'justify';
    document.querySelectorAll('#bib-formatos [data-fmt^="alin-"]').forEach((b) => {
      const mapa = { 'alin-left': 'left', 'alin-center': 'center', 'alin-right': 'right', 'alin-justify': 'justify' };
      b.classList.toggle('fmt-activo', mapa[b.dataset.fmt] === actual);
    });
  }

  function ajustarInterlineado(delta) {
    const p = prefs();
    p.inter = Math.min(2.4, Math.max(1.2, Math.round(((p.inter || 1.75) + delta) * 10) / 10));
    guardarPrefs(p);
    aplicarPrefs();
    pintarNumerosFmt();
  }

  /* ---------- hojas del libro: paginacion y paso de hoja ---------- */
  const NUMS_POR_HOJA = 8;
  let paginaActual = 0;
  let paginasCache = [];

  function paginar(bloques) {
    const paginas = [];
    let actual = [];
    let cuenta = 0;
    for (const b of bloques) {
      // un encabezado principal abre hoja nueva si ya hay contenido — las partes respiran
      if (b.t === 'h' && cuenta > 0 && actual.length) {
        paginas.push(actual);
        actual = [];
        cuenta = 0;
      }
      actual.push(b);
      if (b.t === 'n') cuenta++;
      if (cuenta >= NUMS_POR_HOJA) {
        paginas.push(actual);
        actual = [];
        cuenta = 0;
      }
    }
    if (actual.length) paginas.push(actual);
    return paginas.length ? paginas : [[]];
  }

  /* ---------- citas biblicas: letra mas pequena y tenue ----------
     formato del vaticano: "Jn 17, 3", "1 Tm 2, 3-4", "Hch 4, 12", "Sal 23" */
  const RE_CITA = /\b((?:[123]\s?)?(?:Gn|G[eé]n|Ex|Lv|Nm|Dt|Jos|Juec?|Rt|Sam|Esd|Neh|Tb|Tob|Jdt|Est|Mac|Jb|Sal|Pr|Qo|Ct|Cant|Sb|Sab|Sir|Si|Is|Jr|Jer|Lm|Ba|Bar|Ez|Dn|Os|Jl|Am|Abd|Jon|Miq|Mi|Na|Hab|So|Ag|Za|Zac|Ml|Mal|Mt|Mc|Lc|Jn|Hch|Rm|Rom|Cor|Co|Gal|Ga|Ef|Flp|Fil|Fl|Col|Tes|Ts|Tim|Tm|Tit|Tt|Flm|Heb|He|St|Sant|Ped|Jud|Ap|Cr|Re|Ts|P|S|M|R)\.?)\s+(\d+(?:\s?,\s?\d+(?:\s?[-–]\s?\d+)?)?(?:\s?;\s?\d+(?:\s?,\s?\d+(?:\s?[-–]\s?\d+)?)?)*)/g;

  function marcarCitas(texto) {
    return texto.replace(RE_CITA, '<span class="cita-biblia">$1 $2</span>');
  }

  function hojaDeVersiculo(num) {
    for (let i = 0; i < paginasCache.length; i++) {
      if (paginasCache[i].some((b) => b.t === 'n' && b.num === num)) return i;
    }
    return 0;
  }

  function capituloVecino(direccion) {
    const orden = ordenClaves();
    const i = orden.indexOf(capActual);
    const j = i + direccion;
    return (j >= 0 && j < orden.length) ? orden[j] : null;
  }

  function cambiarHoja(delta) {
    const nueva = paginaActual + delta;
    if (nueva >= 0 && nueva < paginasCache.length) { renderHoja(nueva); return; }
    // paso continuo: cruzar al capitulo vecino
    const vecino = capituloVecino(delta);
    if (!vecino) return;
    if (fragmentoActivo) { fragmentoActivo = null; pintarChipFragmento(); }
    capActual = vecino;
    cargarCapitulo(vecino).then((capV) => {
      if (capActual !== vecino) return;
      paginasCache = paginar(capV.bloques);
      const idx = delta > 0 ? 0 : paginasCache.length - 1;
      $('#bib-titulo').textContent = tituloCorto(vecino).slice(0, 60);
      poblarNavcap(vecino);
      renderHoja(idx);
    });
  }

  function renderHoja(idx) {
    paginaActual = idx;
    const clave = capActual;
    const cap = capCargado(clave);
    if (!cap) { cargarCapitulo(clave).then(() => renderHoja(idx)); return; }
    const m = marcas();
    const n = notas();
    let html = '';
    paginasCache[idx].forEach((b) => {
      if (b.t === 'h') {
        html += '<h4>' + b.x + '</h4>';
      } else if (b.t === 'n') {
        const id = clave + ':' + b.num;
        const contenido = m[id] || marcarCitas(b.x);
        const prefijoNota = clave + ':' + b.num;
        const tieneNota = Object.keys(n).some((k) => k === prefijoNota || k.startsWith(prefijoNota + ':'));
        const indNota = tieneNota ? '<span class="nota-ind">📝</span>' : '';
        const marc = leerMarcador();
        const esMarcador = marc && marc.cap === clave && marc.num === b.num;
        const indMarcador = '';
        html += '<p class="bib-num' + (esMarcador ? ' bib-num-marcado' : '') + '" data-cap="' + clave + '" data-num="' + b.num + '" id="num-' + b.num + '">' +
          '<span class="nro" title="Tocar para nota">' + (b.v || b.num) + '</span>' +
          '<span class="texto">' + contenido + '</span>' + indNota + indMarcador + '</p>';
      } else {
        html += '<p>' + marcarCitas(b.x) + '</p>';
      }
    });
    // tirita roja: esta hoja tiene el marcador de lectura
    const marcHoja = leerMarcador();
    if (marcHoja && marcHoja.cap === clave && paginasCache[idx].some((b) => b.t === 'n' && b.num === marcHoja.num)) {
      html = '<div class="bib-lengueta" title="Aquí dejaste la lectura — versículo ' + marcHoja.num + '"></div>' + html;
    }
    const cuerpo = $('#bib-cuerpo');
    cuerpo.innerHTML = html;
    cuerpo.scrollTop = 0;
    cuerpo.querySelectorAll('.nro').forEach((nro) => {
      nro.onclick = (e) => {
        const p = e.target.closest('.bib-num');
        abrirNota(p.dataset.cap, parseInt(p.dataset.num, 10));
      };
    });
    // indicador de hoja
    let ind = $('#bib-hoja-ind');
    if (!ind) {
      ind = document.createElement('div');
      ind.id = 'bib-hoja-ind';
      $('#lector-biblia').appendChild(ind);
    }
    // contexto: numero de parte segun el orden del indice
    ind.innerHTML = 'Hoja ' + (idx + 1) + ' de ' + paginasCache.length +
      '<span class="hoja-contexto">' + tituloCorto(clave).slice(0, 30) + '</span>';
    ind.style.display = paginasCache.length > 1 ? '' : 'none';
    const primerVerso = paginasCache[idx].find((b) => b.t === 'n');
    if (primerVerso) sincronizarNavcap(clave, primerVerso.num);
  }

  async function renderCapitulo(clave, scrollANum) {
    capActual = clave;
    const cap = await cargarCapitulo(clave);
    if (capActual !== clave) return;  // el usuario salto a otro mientras cargaba
    const frag = (fragmentoActivo && fragmentoActivo.clave === clave) ? fragmentoActivo : null;
    paginasCache = paginar(frag ? bloquesDelFragmento(cap, frag) : cap.bloques);
    poblarNavcap(clave);
    pintarChipFragmento();
    paginaActual = scrollANum ? hojaDeVersiculo(scrollANum) : 0;
    renderHoja(paginaActual);
    $('#bib-titulo').textContent = tituloCorto(clave).slice(0, 60);
    if (scrollANum) {
      sincronizarNavcap(clave, scrollANum);
      setTimeout(() => {
        const dest = document.getElementById('num-' + scrollANum);
        if (!dest) return;
        dest.scrollIntoView({ block: 'center' });
        dest.classList.add('bib-foco');
        setTimeout(() => dest.classList.remove('bib-foco'), 2600);
      }, 60);
    }
  }

  /* ---------- marcador de 4 colores ---------- */
  function alSeleccionar() {
    const sel = window.getSelection();
    const paleta = $('#bib-paleta');
    if (!sel || sel.isCollapsed || !sel.rangeCount) return;
    let r = sel.getRangeAt(0);
    const cont = r.commonAncestorContainer;
    const nodo = cont.nodeType === 3 ? cont.parentNode : cont;
    // la paleta aparece para CUALQUIER texto del lector — dentro o fuera de versículoes
    const lector = $('#lector-biblia');
    if (!lector.contains(r.startContainer)) return;
    const inicioNodo = r.startContainer.nodeType === 3 ? r.startContainer.parentNode : r.startContainer;
    let p = (inicioNodo.closest ? inicioNodo.closest('.bib-num') : null) || (nodo.closest ? nodo.closest('.bib-num') : null);
    // si el texto no es versículo (parrafos de introduccion), anclar al versículo mas cercano
    // hacia atras en el documento — para referencia de nota y marcador
    if (!p) {
      const nums = lector.querySelectorAll('.bib-num');
      for (let i = nums.length - 1; i >= 0; i--) {
        if (nums[i].compareDocumentPosition(r.startContainer) & Node.DOCUMENT_POSITION_FOLLOWING) { p = nums[i]; break; }
      }
      if (!p && nums.length) p = nums[0];
    }
    if (!p) {
      // capitulo sin versículoes en esta hoja: referencia generica del capitulo actual
      paletaSel = { cap: capActual, num: 0, range: r.cloneRange(), texto: sel.toString().trim() };
    } else {
      // si la seleccion se sale del versículo, recortar el rango al final de este — la marca aplica dentro
      if (p.contains(r.startContainer) && !p.contains(r.endContainer)) {
        try {
          const recorte = r.cloneRange();
          const textoNodo = p.querySelector('.texto') || p;
          recorte.setEndAfter(textoNodo.lastChild || textoNodo);
          r = recorte;
        } catch (e) {}
      }
      paletaSel = { cap: p.dataset.cap, num: parseInt(p.dataset.num, 10), range: r.cloneRange(), texto: sel.toString().trim() };
    }
    // barra fija abajo centrada: el menu nativo de copiar/compartir del telefono es una
    // capa del sistema que flota junto a la seleccion y tapa cualquier cosa cercana —
    // abajo en zona segura jamas lo cruza (asi lo hacen los lectores serios)
    paleta.style.left = '50%';
    paleta.style.top = 'auto';
    paleta.style.bottom = '12px';
    paleta.style.transform = 'translateX(-50%)';
    // si la seleccion cae sobre una marca existente, ese circulito lleva un iconito:
    // tocarlo otra vez quita el color — el mismo boton pone y quita
    paletaSel.marcaActual = 0;
    const nodoIni = r.startContainer.nodeType === 3 ? r.startContainer.parentNode : r.startContainer;
    let sobreMarca = nodoIni.closest ? nodoIni.closest('[class*="marca-"]') : null;
    if (!sobreMarca) {
      // la seleccion puede empezar antes de la marca — buscar por interseccion del rango
      const zona = p || nodoIni.parentNode;
      const spans = zona ? zona.querySelectorAll('[class*="marca-"]') : [];
      for (const sp of spans) {
        try { if (r.intersectsNode(sp)) { sobreMarca = sp; break; } } catch (e) {}
      }
    }
    if (sobreMarca) {
      const m = (sobreMarca.className.match(/marca-([1-4])/) || [])[1];
      if (m) paletaSel.marcaActual = parseInt(m, 10);
    }
    paleta.querySelectorAll('.color-dot').forEach((d) => {
      const esActual = parseInt(d.dataset.c, 10) === paletaSel.marcaActual;
      d.innerHTML = esActual ? '<span style="font-size:.8rem;color:#fff;text-shadow:0 0 3px rgba(0,0,0,.8);pointer-events:none">✕</span>' : '';
      d.style.display = 'inline-flex';
      d.style.alignItems = 'center';
      d.style.justifyContent = 'center';
      d.style.boxShadow = esActual ? '0 0 0 2px #fff, 0 0 8px rgba(0,0,0,.5)' : '';
    });
    paleta.classList.add('visible');
  }

  function aplicarMarca(color) {
    if (!paletaSel) return;
    const { cap, num, range } = paletaSel;
    const p = document.querySelector('.bib-num[data-cap="' + cap + '"][data-num="' + num + '"] .texto');
    if (color !== 0 && paletaSel.marcaActual === color) {
      // tocar el mismo color que ya tiene la seleccion DESMARCA — quita los spans que cruce
      document.querySelectorAll('.bib-num[data-cap="' + cap + '"][data-num="' + num + '"] .texto .marca-' + color).forEach((sp) => {
        try {
          if (range.intersectsNode(sp)) sp.replaceWith(document.createTextNode(sp.textContent));
        } catch (e) {}
      });
      window.getSelection().removeAllRanges();
      $('#bib-paleta').classList.remove('visible');
      paletaSel = null;
      if (p) persistirNumero(cap, num, p.innerHTML);
      return;
    }
    if (color === 0) {
      if (!p) return;
      // quitar todas las marcas del versículo
      p.querySelectorAll('[class^="marca-"]').forEach((sp) => {
        sp.replaceWith(document.createTextNode(sp.textContent));
      });
    } else {
      try {
        const frag = range.extractContents();
        const span = document.createElement('span');
        span.className = 'marca-' + color;
        span.appendChild(frag);
        range.insertNode(span);
      } catch (e) { /* seleccion atravesando nodos — ignorar */ }
    }
    window.getSelection().removeAllRanges();
    $('#bib-paleta').classList.remove('visible');
    paletaSel = null;
    if (p) persistirNumero(cap, num, p.innerHTML);
  }

  function persistirNumero(cap, num, html) {
    const id = cap + ':' + num;
    const m = marcas();
    m[id] = html;
    localStorage.setItem(LS_MARCAS, JSON.stringify(m));
    syncPoner('biblia_marcas', id, { html, cap, num });
  }

  /* ---------- notas ---------- */
  let notaActual = null;  // {id, cap, num, fragmento}

  function encabezadosPrevios(cap, num) {
    const capD = capCargado(cap);
    if (!capD) return (META[cap] && META[cap].headers || []).slice(-2);
    const encs = [];
    for (const b of capD.bloques) {
      if (b.t === 'n' && b.num === num) break;
      if (b.t === 'h') encs.push(b.x);
    }
    return encs.slice(-2);
  }

  function referenciaDe(cap, num) {
    const capTitulo = (((META[cap] && META[cap].titulo) || '')).replace(/^Biblia[^,]*,\s*/i, '');
    const encs = encabezadosPrevios(cap, num);
    return {
      capitulo: capTitulo,
      seccion: encs.join(' — '),
      linea: capTitulo + ' · ' + (encs.length ? encs.join(' — ') + ' · ' : '') + 'Versículo ' + num
    };
  }

  function notasDelVersiculo(cap, num) {
    const prefijo = cap + ':' + num;
    const n = notas();
    return Object.keys(n).filter((k) => k === prefijo || k.startsWith(prefijo + ':')).map((k) => [k, n[k]]);
  }

  function abrirNota(cap, num, fragmento, idExistente) {
    const previas = notasDelVersiculo(cap, num);
    let id = idExistente || null;
    if (!id && previas.length === 1) id = previas[0][0];      // editar la unica existente
    if (!id) id = cap + ':' + num + ':' + Date.now().toString(36);
    const prev = idExistente || previas.length ? (notas()[id] || null) : null;
    notaActual = { id, cap, num, fragmento: fragmento || (prev && prev.fragmento) || '' };
    const ref = referenciaDe(cap, num);
    $('#bib-nota-titulo').textContent = prev ? 'Editar nota' : 'Nueva nota';
    $('#bib-nota-ref').textContent = ref.linea;
    $('#bib-nota-nombre').value = (prev && prev.nombre) || '';
    $('#bib-nota-texto').value = prev ? (prev.texto || '')
      : (fragmento ? '\u00ab' + fragmento + '\u00bb\n\n' : '');
    $('#bib-nota-modal').classList.add('visible');
    setTimeout(() => $('#bib-nota-nombre').focus(), 120);
  }

  function notaDesdeSeleccion() {
    if (!paletaSel) return;
    const { cap, num, texto } = paletaSel;
    window.getSelection().removeAllRanges();
    $('#bib-paleta').classList.remove('visible');
    paletaSel = null;
    abrirNota(cap, num, texto);
  }

  function guardarNota() {
    if (!notaActual) return;
    const nombre = $('#bib-nota-nombre').value.trim();
    const texto = $('#bib-nota-texto').value.trim();
    const n = notas();
    if (nombre || texto) {
      n[notaActual.id] = {
        nombre: nombre || ('Nota del versículo ' + notaActual.num),
        texto,
        fragmento: notaActual.fragmento || '',
        cap: notaActual.cap,
        num: notaActual.num,
        ref: referenciaDe(notaActual.cap, notaActual.num).linea,
        creada: new Date().toISOString()
      };
      syncPoner('biblia_notas', notaActual.id, n[notaActual.id]);
    } else {
      delete n[notaActual.id];
    }
    localStorage.setItem(LS_NOTAS, JSON.stringify(n));
    $('#bib-nota-modal').classList.remove('visible');
    renderCapitulo(notaActual.cap, notaActual.num);
    notaActual = null;
  }

  function eliminarNota() {
    if (!notaActual) return;
    const n = notas();
    delete n[notaActual.id];
    localStorage.setItem(LS_NOTAS, JSON.stringify(n));
    syncPoner('biblia_notas', notaActual.id, { borrada: true });
    $('#bib-nota-modal').classList.remove('visible');
    renderCapitulo(notaActual.cap, notaActual.num);
    notaActual = null;
  }

  /* ---------- area de notas guardadas ---------- */
  function mostrarNotas() {
    const bq = $('#bib-busqueda');
    $('#bib-indice').classList.add('oculto');
    const n = notas();
    const ids = Object.keys(n).sort((a, b) => {
      const fa = (n[a] && n[a].creada) || ''; const fb = (n[b] && n[b].creada) || '';
      return fa < fb ? 1 : -1;
    });
    const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
    let html = '<div style="display:flex;align-items:center;gap:.6rem;margin-bottom:.7rem">' +
      '<button id="bib-notas-volver" style="border:1px solid rgba(120,120,120,.4);background:none;color:inherit;border-radius:8px;padding:.3rem .6rem">←</button>' +
      '<b>Mis notas guardadas</b></div>';
    if (!ids.length) {
      html += '<p style="opacity:.6;padding:1rem">Todavía no tenés notas. Seleccioná texto en cualquier versículo y tocá 📝 en la paleta de colores, o tocá el numerito del versículo.</p>';
    }
    ids.forEach((id) => {
      const nota = n[id];
      if (typeof nota === 'string') return;   // formato viejo: se ignora en la lista
      html += '<div class="bib-resultado" data-id="' + esc(id) + '">' +
        '<div style="display:flex;justify-content:space-between;align-items:center">' +
        '<b>' + esc(nota.nombre) + '</b>' +
        '<span style="display:flex;gap:.5rem">' +
        '<span class="editar-nota" data-id="' + esc(id) + '" style="cursor:pointer" title="Editar">✎</span>' +
        '<span class="borrar-nota" data-id="' + esc(id) + '" style="cursor:pointer" title="Eliminar">🗑</span>' +
        '</span></div>' +
        '<div class="res-cap">' + esc(nota.ref || ('Versículo ' + nota.num)) + '</div>' +
        (nota.fragmento ? '<div style="opacity:.75;font-size:.86rem;font-style:italic">«' + esc(nota.fragmento.slice(0, 130)) + '»</div>' : '') +
        (nota.texto ? '<div style="font-size:.9rem;margin-top:.15rem">' + esc(nota.texto.slice(0, 160)) + '</div>' : '') +
        '</div>';
    });
    bq.innerHTML = html;
    bq.classList.add('visible');
    $('#bib-notas-volver').onclick = () => bq.classList.remove('visible');
    bq.querySelectorAll('.bib-resultado').forEach((r) => {
      r.onclick = (e) => {
        if (e.target.classList.contains('editar-nota') || e.target.classList.contains('borrar-nota')) return;
        const nota = notas()[r.dataset.id];
        if (!nota) return;
        bq.classList.remove('visible');
        renderCapitulo(nota.cap, nota.num);
      };
    });
    bq.querySelectorAll('.editar-nota').forEach((x) => {
      x.onclick = () => {
        const nota = notas()[x.dataset.id];
        if (!nota) return;
        bq.classList.remove('visible');
        abrirNota(nota.cap, nota.num, nota.fragmento, x.dataset.id);
      };
    });
    bq.querySelectorAll('.borrar-nota').forEach((x) => {
      x.onclick = () => {
        const n2 = notas();
        delete n2[x.dataset.id];
        localStorage.setItem(LS_NOTAS, JSON.stringify(n2));
        syncPoner('biblia_notas', x.dataset.id, { borrada: true });
        mostrarNotas();
      };
    });
  }

  /* ---------- selecciones subrayadas ---------- */
  const NOMBRES_COLOR = { 1: 'amarillo', 2: 'verde', 3: 'azul', 4: 'rosa' };

  function mostrarSelecciones() {
    const bq = $('#bib-busqueda');
    $('#bib-indice').classList.add('oculto');
    const m = marcas();
    const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
    let items = [];
    Object.keys(m).forEach((id) => {
      const partes = id.split(':');
      const cap = partes[0], num = parseInt(partes[1], 10);
      if (!DATOS || !DATOS[cap]) return;
      const tmp = document.createElement('div');
      tmp.innerHTML = m[id];
      tmp.querySelectorAll('[class^="marca-"]').forEach((sp) => {
        const color = sp.className.replace('marca-', '');
        items.push({ cap, num, color, texto: sp.textContent.trim() });
      });
    });
    let html = '<div style="display:flex;align-items:center;gap:.6rem;margin-bottom:.7rem">' +
      '<button id="bib-sel-volver" style="border:1px solid rgba(120,120,120,.4);background:none;color:inherit;border-radius:8px;padding:.3rem .6rem">←</button>' +
      '<b>Selecciones subrayadas</b></div>';
    if (!items.length) {
      html += '<p style="opacity:.6;padding:1rem">Todavía no hay subrayados. Seleccioná texto en cualquier versículo y elegí un color de la paleta.</p>';
    }
    items.forEach((it, i) => {
      const ref = referenciaDe(it.cap, it.num).linea;
      html += '<div class="bib-resultado" data-i="' + i + '">' +
        '<div class="res-cap"><span class="marca-' + it.color + '" style="display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:.3rem"></span>' +
        esc(NOMBRES_COLOR[it.color] || '') + ' — versículo ' + it.num + '</div>' +
        '<div style="font-size:.92rem" class="marca-' + it.color + '" >«' + esc(it.texto.slice(0, 180)) + '»</div>' +
        '<div class="res-cap" style="margin-top:.15rem">' + esc(ref) + '</div>' +
        '</div>';
    });
    bq.innerHTML = html;
    bq.classList.add('visible');
    $('#bib-sel-volver').onclick = () => bq.classList.remove('visible');
    bq.querySelectorAll('.bib-resultado').forEach((r) => {
      r.onclick = () => {
        const it = items[parseInt(r.dataset.i, 10)];
        bq.classList.remove('visible');
        renderCapitulo(it.cap, it.num);
      };
    });
  }

  /* ---------- marcador de lectura ---------- */
  const LS_MARCADOR = 'bib_marcador_v1';

  function versículoVisible() {
    const cuerpo = $('#bib-cuerpo');
    const nums = cuerpo.querySelectorAll('.bib-num');
    for (const p of nums) {
      const r = p.getBoundingClientRect();
      if (r.bottom > 90) return parseInt(p.dataset.num, 10);
    }
    return nums.length ? parseInt(nums[nums.length - 1].dataset.num, 10) : null;
  }

  function guardarMarcador(aviso) {
    if (!capActual) return;
    const num = versículoVisible();
    const datos = { cap: capActual, num, ts: Date.now() };
    localStorage.setItem(LS_MARCADOR, JSON.stringify(datos));
    syncPoner('biblia_marcador', 'ultimo', datos);
    if (aviso) {
      const t = $('#bib-titulo');
      const antes = t.textContent;
      t.textContent = '🔖 Marcador guardado';
      setTimeout(() => { t.textContent = antes; }, 1400);
      if (paginasCache.length) {
        const pos = $('#bib-cuerpo').scrollTop;
        renderHoja(paginaActual);
        $('#bib-cuerpo').scrollTop = pos;   // conservar la posicion — nada de saltos
      }
    }
  }

  /* mini modal: dejar la lectura hasta aqui */
  function proponerMarcador(cap, num, x, y) {
    let pm = $('#bib-prop-marcador');
    if (!pm) {
      pm = document.createElement('div');
      pm.id = 'bib-prop-marcador';
      document.body.appendChild(pm);
      document.addEventListener('mousedown', (e) => {
        if (!pm.contains(e.target)) pm.classList.remove('visible');
      });
    }
    pm.innerHTML =
      '<div class="pm-txt">¿Dejar la lectura hasta aquí?<br><strong>Versículo ' + num + '</strong></div>' +
      '<div class="pm-botones">' +
      '  <button class="pm-si">🔖 Dejar aquí</button>' +
      '  <button class="pm-no">No</button>' +
      '</div>';
    pm.querySelector('.pm-si').onclick = () => {
      const datos = { cap, num, ts: Date.now() };
      localStorage.setItem(LS_MARCADOR, JSON.stringify(datos));
      syncPoner('biblia_marcador', 'ultimo', datos);
      pm.classList.remove('visible');
      if (cap === capActual && paginasCache.length) {
        const pos = $('#bib-cuerpo').scrollTop;
        renderHoja(paginaActual);
        $('#bib-cuerpo').scrollTop = pos;
      }
    };
    pm.querySelector('.pm-no').onclick = () => pm.classList.remove('visible');
    // posicion cerca del toque, sin salirse de pantalla
    const px = Math.min(Math.max(12, x - 110), window.innerWidth - 240);
    const py = Math.min(Math.max(60, y - 110), window.innerHeight - 130);
    pm.style.left = px + 'px';
    pm.style.top = py + 'px';
    pm.classList.add('visible');
  }

  function leerMarcador() {
    try { return JSON.parse(localStorage.getItem(LS_MARCADOR)); } catch (e) { return null; }
  }

  function irAlMarcador() {
    const m = leerMarcador();
    if (!m || !DATOS[m.cap]) {
      const t = $('#bib-titulo');
      const antes = t.textContent;
      t.textContent = 'No hay marcador guardado';
      setTimeout(() => { t.textContent = antes; }, 1400);
      return;
    }
    renderCapitulo(m.cap, m.num);
  }

  /* ---------- buscador ---------- */
  function toggleBusqueda() {
    const bq = $('#bib-busqueda');
    if (bq.classList.contains('visible')) { bq.classList.remove('visible'); return; }
    $('#bib-indice').classList.add('oculto');
    bq.innerHTML = '<input type="search" id="bib-input-buscar" placeholder="Buscar en todo el biblia..." autocomplete="off">' +
      '<div id="bib-resultados"></div>';
    bq.classList.add('visible');
    const input = $('#bib-input-buscar');
    input.focus();
    let timer = null;
    input.oninput = () => {
      clearTimeout(timer);
      timer = setTimeout(() => buscar(input.value.trim()), 280);
    };
  }

  async function buscar(termino) {
    const cont = $('#bib-resultados');
    if (!termino || termino.length < 3) { cont.innerHTML = ''; return; }
    const t = termino.toLowerCase();
    // cargar los capitulos que falten en paralelo — solo la primera busqueda lo siente
    const faltan = ordenClaves().filter((c) => !capCargado(c));
    if (faltan.length) {
      cont.innerHTML = '<p style="opacity:.6;padding:1rem">Preparando la búsqueda…</p>';
      await Promise.all(faltan.map((c) => cargarCapitulo(c)));
      cont.innerHTML = '';
    }
    const hallazgos = [];
    ordenClaves().forEach((clave) => {
      const cap = capCargado(clave);
      if (!cap) return;
      cap.bloques.forEach((b) => {
        if (b.t !== 'n') return;
        const idx = b.x.toLowerCase().indexOf(t);
        if (idx >= 0 && hallazgos.length < 60) {
          const ini = Math.max(0, idx - 45);
          const frag = b.x.slice(ini, idx + t.length + 75);
          hallazgos.push({ clave, num: b.num, frag, titulo: (cap.titulo || '').replace(/^Biblia[^,]*,\s*/i, '').slice(0, 50) });
        }
      });
    });
    if (!hallazgos.length) {
      cont.innerHTML = '<p style="opacity:.6;padding:1rem">Sin resultados para «' + termino + '»</p>';
      return;
    }
    const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    cont.innerHTML = '<p style="opacity:.6;font-size:.85rem">' + hallazgos.length + ' resultado(s)</p>' +
      hallazgos.map((h) => {
        const res = esc(h.frag).replace(new RegExp('(' + termino.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'), '<mark>$1</mark>');
        return '<div class="bib-resultado" data-cap="' + h.clave + '" data-num="' + h.num + '">' +
          '<div class="res-cap">Versículo ' + h.num + ' — ' + esc(h.titulo) + '</div>…' + res + '…</div>';
      }).join('');
    cont.querySelectorAll('.bib-resultado').forEach((r) => {
      r.onclick = () => {
        $('#bib-busqueda').classList.remove('visible');
        renderCapitulo(r.dataset.cap, parseInt(r.dataset.num, 10));
      };
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    try {
      const p = prefs();
      if (p.anclado) refrescarAncla();
    } catch (e) {}
  });

  /* mapa de capitulos: versiculo visible -> ordinal unico del libro */
  function mapaCaps(clave) {
    const cap = capCargado(clave);
    const mapa = {};
    const orden = [];
    if (!cap) return { mapa, orden };
    for (const b of cap.bloques) {
      if (b.t !== 'n') continue;
      const c = String(b.cap);
      if (!mapa[c]) { mapa[c] = { inicio: b.num, versos: {} }; orden.push(c); }
      mapa[c].versos[b.v] = b.num;
    }
    return { mapa, orden };
  }

  /* navegacion por pasaje: boton en pildora que abre el modal elegante.
     desde es obligatorio; hasta es opcional — sin hasta, la lectura sigue normal */
  function poblarNavcap(clave) {
    const nav = $('#bib-navcap');
    if (!nav) return;
    const { orden } = mapaCaps(clave);
    if (!orden.length) { nav.classList.add('oculto'); return; }
    nav.classList.remove('oculto');
  }

  /* refleja la posicion actual en la pildora — ordinal -> cap/ver */
  function sincronizarNavcap(clave, ordinal) {
    const nav = $('#bib-navcap');
    if (!nav || nav.classList.contains('oculto')) return;
    const pos = $('#bib-navcap-pos');
    const { mapa } = mapaCaps(clave);
    for (const c of Object.keys(mapa)) {
      for (const v of Object.keys(mapa[c].versos)) {
        if (mapa[c].versos[v] === ordinal) {
          pos.textContent = 'Cap. ' + c + ' · Vers. ' + v;
          return;
        }
      }
    }
  }

  /* ordena numeros de capitulo como numeros, no como texto */
  function ordenarCaps(orden) {
    return orden.slice().sort((a, b) => (parseInt(a, 10) || 0) - (parseInt(b, 10) || 0));
  }

  /* estado del selector de pasaje */
  const gotoEstado = { cap: '1', desde: 1, hasta: 0 };  // hasta 0 = final

  function gotoValor(campo) {
    return gotoEstado[campo];
  }

  function pintarCampo(campo) {
    const el = $('#bib-goto-' + campo);
    if (!el) return;
    const span = el.querySelector('.bib-goto-valor');
    if (campo === 'cap') span.textContent = 'Capítulo ' + gotoEstado.cap;
    else if (campo === 'desde') span.textContent = String(gotoEstado.desde);
    else span.textContent = gotoEstado.hasta ? String(gotoEstado.hasta) : 'final';
  }

  /* rejilla numerica elegante — reemplaza los selectores planos del sistema */
  function abrirRejilla(campo) {
    const clave = capActual;
    const { mapa, orden } = mapaCaps(clave);
    const caja = $('#bib-goto-rejilla-caja');
    const rejilla = $('#bib-goto-rejilla');
    const titulo = $('#bib-goto-rejilla-titulo');
    let numeros = [];
    let conFinal = false;
    if (campo === 'cap') {
      numeros = ordenarCaps(orden).map((c) => parseInt(c, 10));
      titulo.textContent = 'Elegí el capítulo';
    } else {
      const total = Object.keys(mapa[gotoEstado.cap].versos).length;
      numeros = Array.from({ length: total }, (_, i) => i + 1);
      conFinal = (campo === 'hasta');
      titulo.textContent = campo === 'desde' ? 'Versículo desde' : 'Versículo hasta — o dejalo en final';
    }
    const actual = gotoValor(campo);
    let html = '';
    if (conFinal) {
      html += '<button type="button" class="bib-celda celda-final' + (!actual ? ' elegida' : '') + '" data-n="0">final</button>';
    }
    numeros.forEach((n) => {
      const esElegido = (campo === 'cap' && String(n) === String(gotoEstado.cap)) ||
        (campo !== 'cap' && n === actual);
      html += '<button type="button" class="bib-celda' + (esElegido ? ' elegida' : '') + '" data-n="' + n + '">' + n + '</button>';
    });
    rejilla.innerHTML = html;
    caja.classList.remove('oculto');
    rejilla.querySelectorAll('.bib-celda').forEach((celda) => {
      celda.onclick = () => {
        const n = parseInt(celda.dataset.n, 10);
        if (campo === 'cap') {
          gotoEstado.cap = String(n);
          gotoEstado.desde = 1;
          gotoEstado.hasta = 0;
          pintarCampo('desde');
          pintarCampo('hasta');
        } else if (campo === 'desde') {
          gotoEstado.desde = n;
          if (gotoEstado.hasta && gotoEstado.hasta < n) gotoEstado.hasta = 0;
          pintarCampo('hasta');
        } else {
          gotoEstado.hasta = n;
        }
        pintarCampo(campo);
        caja.classList.add('oculto');
      };
    });
    // la celda elegida queda a la vista sin buscarla
    setTimeout(() => {
      const el = rejilla.querySelector('.elegida');
      if (el) el.scrollIntoView({ block: 'center' });
    }, 30);
  }

  function abrirGoto() {
    const clave = capActual;
    if (!clave) return;
    const { orden } = mapaCaps(clave);
    if (!orden.length) return;
    const overlay = $('#bib-goto-overlay');
    overlay.classList.remove('oculto');
    $('#bib-goto-libro').textContent = tituloCorto(clave);
    $('#bib-goto-rejilla-caja').classList.add('oculto');
    // preseleccionar la posicion actual de lectura
    const mpos = ($('#bib-navcap-pos').textContent.match(/Cap\. (\d+) · Vers\. (\d+)/) || []);
    if (mpos[1] && orden.includes(mpos[1])) {
      gotoEstado.cap = mpos[1];
      gotoEstado.desde = parseInt(mpos[2], 10) || 1;
    } else {
      gotoEstado.cap = ordenarCaps(orden)[0];
      gotoEstado.desde = 1;
    }
    gotoEstado.hasta = 0;
    pintarCampo('cap');
    pintarCampo('desde');
    pintarCampo('hasta');
    ['cap', 'desde', 'hasta'].forEach((campo) => {
      $('#bib-goto-' + campo).onclick = (e) => {
        e.stopPropagation();
        const caja = $('#bib-goto-rejilla-caja');
        // tocar el mismo campo otra vez cierra la rejilla
        if (!caja.classList.contains('oculto') && caja.dataset.campo === campo) {
          caja.classList.add('oculto');
          return;
        }
        caja.dataset.campo = campo;
        abrirRejilla(campo);
      };
    });
    $('#bib-goto-cancelar').onclick = () => overlay.classList.add('oculto');
    overlay.onclick = (e) => { if (e.target === overlay) overlay.classList.add('oculto'); };
    $('#bib-goto-leer').onclick = () => {
      overlay.classList.add('oculto');
      if (gotoEstado.hasta) {
        // fragmento acotado: solo el tramo desde-hasta existe en la vista
        const hastaReal = Math.max(gotoEstado.hasta, gotoEstado.desde);
        fragmentoActivo = { clave, cap: gotoEstado.cap, desde: gotoEstado.desde, hasta: hastaReal };
        const { mapa } = mapaCaps(clave);
        const ordinal = (mapa[gotoEstado.cap] && mapa[gotoEstado.cap].versos[gotoEstado.desde]) || 1;
        renderCapitulo(clave, ordinal);
      } else {
        fragmentoActivo = null;
        pintarChipFragmento();
        saltarAVersiculo(clave, gotoEstado.cap, gotoEstado.desde);
      }
    };
    $('#bib-goto-compartir').onclick = () => compartirFragmento(clave, gotoEstado.cap);
  }

  /* texto del fragmento desde/hasta del capitulo — sin hasta, hasta el final del capitulo */
  function textoFragmento(clave, cap, desde, hasta) {
    const { mapa } = mapaCaps(clave);
    const datos = capCargado(clave);
    if (!mapa[cap] || !datos) return '';
    const ordinales = [];
    for (let v = desde; v <= hasta; v++) {
      if (mapa[cap].versos[v]) ordinales.push(mapa[cap].versos[v]);
    }
    const porOrdinal = {};
    datos.bloques.forEach((b) => { if (b.t === 'n') porOrdinal[b.num] = b; });
    return ordinales.map((o) => porOrdinal[o]).filter(Boolean)
      .map((b) => b.x.trim()).join(' ');
  }

  async function compartirFragmento(clave, cap) {
    const desde = gotoEstado.desde;
    const { mapa } = mapaCaps(clave);
    const totalCap = Object.keys(mapa[cap].versos).length;
    const hasta = gotoEstado.hasta ? Math.max(gotoEstado.hasta, desde) : totalCap;
    const hastaSel = gotoEstado.hasta ? '1' : '';
    const libro = tituloCorto(clave);
    const cita = libro + ' ' + cap + ':' + desde + (hastaSel && hasta !== desde ? '-' + hasta : (!hastaSel ? '-' + totalCap : ''));
    const cuerpo = textoFragmento(clave, cap, desde, hasta);
    if (!cuerpo) return;
    const texto = cuerpo + '\n— ' + cita + '\nLa Sagrada Biblia — Torres Amat';
    $('#bib-goto-overlay').classList.add('oculto');
    try {
      if (navigator.share) {
        await navigator.share({ title: cita, text: texto });
      } else {
        await navigator.clipboard.writeText(texto);
        avisoCopiado();
      }
    } catch (e) {
      try { await navigator.clipboard.writeText(texto); avisoCopiado(); } catch (e2) {}
    }
  }

  function avisoCopiado() {
    const t = document.createElement('div');
    t.className = 'bib-aviso-copia';
    t.textContent = 'Fragmento copiado — pegalo donde querás';
    document.body.appendChild(t);
    setTimeout(() => t.classList.add('visible'), 20);
    setTimeout(() => { t.classList.remove('visible'); setTimeout(() => t.remove(), 400); }, 2400);
  }

  /* modo fragmento: la vista muestra SOLO el tramo desde-hasta elegido */
  let fragmentoActivo = null;   // {clave, cap, desde, hasta}

  function bloquesDelFragmento(cap, frag) {
    const salida = [];
    let capCorriente = null;
    for (const b of cap.bloques) {
      if (b.t === 'h') {
        const mh = b.x.match(/(\d+)\s*$/);
        capCorriente = mh ? mh[1] : capCorriente;
        if (String(capCorriente) === String(frag.cap)) salida.push(b);
      } else if (b.t === 'n') {
        if (String(b.cap) !== String(frag.cap)) continue;
        if (b.v >= frag.desde && b.v <= frag.hasta) salida.push(b);
      }
    }
    return salida;
  }

  function pintarChipFragmento() {
    let chip = $('#bib-frag-chip');
    if (!fragmentoActivo) {
      if (chip) chip.classList.add('oculto');
      return;
    }
    if (!chip) {
      chip = document.createElement('button');
      chip.id = 'bib-frag-chip';
      chip.type = 'button';
      $('#lector-biblia').appendChild(chip);
      chip.onclick = () => {
        const clave = fragmentoActivo.clave;
        const cap = fragmentoActivo.cap;
        const desde = fragmentoActivo.desde;
        fragmentoActivo = null;
        pintarChipFragmento();
        // volver a la lectura completa en la posicion donde estaba
        const { mapa } = mapaCaps(clave);
        const ordinal = (mapa[String(cap)] && mapa[String(cap)].versos[desde]) || 1;
        renderCapitulo(clave, ordinal);
      };
    }
    const f = fragmentoActivo;
    chip.innerHTML = '<span class="frag-texto">Fragmento ' + f.cap + ':' + f.desde + '–' + f.hasta + '</span><span class="frag-x">✕ lectura completa</span>';
    chip.classList.remove('oculto');
  }

  function saltarAVersiculo(clave, cap, ver) {
    const { mapa } = mapaCaps(clave);
    const m = mapa[String(cap)];
    if (!m) return;
    const ordinal = m.versos[ver] || m.inicio;
    renderCapitulo(clave, ordinal);
  }

  function ocultarNavcap() {
    const nav = $('#bib-navcap');
    if (nav) nav.classList.add('oculto');
  }

  window.abrirBiblia = abrir;
})();
