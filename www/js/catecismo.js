/* catecismo.js — lector del Catecismo estilo Moon+ : buscador, capitulos,
   tamano ajustable, 3 temas de vista, marcador de 4 colores y notas.
   Persistencia: localStorage inmediata + servidor SQLite de respaldo. */
(function () {
  const SYNC = 'http://127.0.0.1:19706';
  const LS_MARCAS = 'cat_marcas_v1';
  const LS_NOTAS = 'cat_notas_v1';
  const LS_PREFS = 'cat_prefs_v1';
  let DATOS = null;          // json del catecismo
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

  async function cargarDatos() {
    if (DATOS) return DATOS;
    const r = await fetch('catecismo.json');
    DATOS = await r.json();
    return DATOS;
  }

  function nombreParte(clave) {
    if (clave.startsWith('p1')) return 'Primera parte — La profesión de la fe';
    if (clave.startsWith('p2')) return 'Segunda parte — La celebración del misterio cristiano';
    if (clave.startsWith('p3')) return 'Tercera parte — La vida en Cristo';
    if (clave.startsWith('p4')) return 'Cuarta parte — La oración cristiana';
    return 'Documentos introductorios';
  }

  function ordenClaves() {
    const peso = (k) => {
      if (k.startsWith('lettera')) return 0;
      if (k.startsWith('aposcons')) return 1;
      if (k.startsWith('prologue')) return 2;
      return 10;
    };
    return Object.keys(DATOS).sort((a, b) => {
      const pa = peso(a), pb = peso(b);
      if (pa !== pb) return pa - pb;
      return a < b ? -1 : 1;
    });
  }

  function construir() {
    if ($('#lector-catecismo')) return;
    const el = document.createElement('div');
    el.id = 'lector-catecismo';
    el.className = 'oculto tema-claro';
    el.innerHTML =
      '<div class="cat-barra">' +
      '  <button id="cat-cerrar" title="Cerrar">✕</button>' +
      '  <button id="cat-indice-btn" title="Capítulos">☰</button>' +
      '  <button id="cat-buscar-btn" title="Buscar">🔍</button>' +
      '  <button id="cat-notas-btn" title="Mis notas guardadas">📝</button>' +
      '  <span class="cat-titulo" id="cat-titulo">Catecismo</span>' +
      '  <button id="cat-menos" title="Letra más pequeña">A−</button>' +
      '  <button id="cat-mas" title="Letra más grande">A+</button>' +
      '  <button id="cat-tema" title="Tema de lectura">◐</button>' +
      '</div>' +
      '<div class="cat-cuerpo" id="cat-cuerpo"></div>' +
      '<div id="cat-indice" class="oculto"></div>' +
      '<div id="cat-busqueda"></div>';

    const paleta = document.createElement('div');
    paleta.id = 'cat-paleta';
    paleta.innerHTML =
      '<span class="color-dot" data-c="1" style="background:#ffe066"></span>' +
      '<span class="color-dot" data-c="2" style="background:#8ce99a"></span>' +
      '<span class="color-dot" data-c="3" style="background:#74c0fc"></span>' +
      '<span class="color-dot" data-c="4" style="background:#faa2c1"></span>' +
      '<span class="borrar" data-c="0">✕</span>' +
      '<span class="borrar" data-nota="1" title="Crear nota de la selección" style="border-left:1px solid rgba(255,255,255,.3);padding-left:.45rem">📝</span>';

    const modal = document.createElement('div');
    modal.id = 'cat-nota-modal';
    modal.innerHTML =
      '<div class="caja">' +
      '  <div style="font-weight:700;margin-bottom:.2rem" id="cat-nota-titulo">Nota</div>' +
      '  <div id="cat-nota-ref" style="font-size:.78rem;color:#777;margin-bottom:.5rem"></div>' +
      '  <input id="cat-nota-nombre" placeholder="Nombre de la nota" style="width:100%;border-radius:8px;border:1px solid #ccc;padding:.45rem .6rem;margin-bottom:.5rem;font-size:.95rem">' +
      '  <textarea id="cat-nota-texto" placeholder="Escribí tu nota sobre este numeral..."></textarea>' +
      '  <div class="botones">' +
      '    <button class="eliminar" id="cat-nota-eliminar">Eliminar</button>' +
      '    <button class="cancelar" id="cat-nota-cancelar">Cancelar</button>' +
      '    <button class="guardar" id="cat-nota-guardar">Guardar</button>' +
      '  </div>' +
      '</div>';

    document.body.appendChild(el);
    document.body.appendChild(paleta);
    document.body.appendChild(modal);

    $('#cat-cerrar').onclick = cerrar;
    $('#cat-indice-btn').onclick = toggleIndice;
    $('#cat-buscar-btn').onclick = toggleBusqueda;
    $('#cat-notas-btn').onclick = mostrarNotas;
    $('#cat-tema').onclick = ciclarTema;
    $('#cat-mas').onclick = () => ajustarLetra(2);
    $('#cat-menos').onclick = () => ajustarLetra(-2);
    $('#cat-nota-cancelar').onclick = () => $('#cat-nota-modal').classList.remove('visible');
    $('#cat-nota-guardar').onclick = guardarNota;
    $('#cat-nota-eliminar').onclick = eliminarNota;

    paleta.querySelectorAll('[data-c]').forEach((d) => {
      d.addEventListener('mousedown', (e) => { e.preventDefault(); aplicarMarca(parseInt(d.dataset.c, 10)); });
    });
    paleta.querySelector('[data-nota]').addEventListener('mousedown', (e) => {
      e.preventDefault(); notaDesdeSeleccion();
    });
    document.addEventListener('selectionchange', alSeleccionar);
    document.addEventListener('mousedown', (e) => {
      if (!paleta.contains(e.target)) paleta.classList.remove('visible');
    });
  }

  function aplicarPrefs() {
    const p = prefs();
    const el = $('#lector-catecismo');
    el.classList.remove('tema-claro', 'tema-sepia', 'tema-noche');
    el.classList.add('tema-' + (p.tema || 'claro'));
    $('#cat-cuerpo').style.fontSize = (p.letra || 19) + 'px';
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
  }

  function cerrar() {
    $('#lector-catecismo').classList.add('oculto');
    document.body.style.overflow = '';
  }

  async function abrir() {
    construir();
    aplicarPrefs();
    $('#lector-catecismo').classList.remove('oculto');
    document.body.style.overflow = 'hidden';
    await cargarDatos();
    if (!capActual) mostrarIndice();
    else renderCapitulo(capActual);
  }

  function toggleIndice() {
    const ind = $('#cat-indice');
    if (ind.classList.contains('oculto')) mostrarIndice();
    else ind.classList.add('oculto');
  }

  function mostrarIndice() {
    const ind = $('#cat-indice');
    $('#cat-busqueda').classList.remove('visible');
    let html = '';
    let partePrev = '';
    ordenClaves().forEach((clave) => {
      const parte = nombreParte(clave);
      if (parte !== partePrev) {
        html += '<div class="parte-titulo">' + parte + '</div>';
        partePrev = parte;
      }
      const titulo = (DATOS[clave].titulo || clave).replace(/^Catecismo[^,]*,\s*/i, '');
      html += '<button class="cap-item" data-cap="' + clave + '">' + titulo + '</button>';
    });
    ind.innerHTML = html;
    ind.classList.remove('oculto');
    ind.querySelectorAll('.cap-item').forEach((b) => {
      b.onclick = () => { ind.classList.add('oculto'); renderCapitulo(b.dataset.cap); };
    });
  }

  function renderCapitulo(clave, scrollANum) {
    capActual = clave;
    const cap = DATOS[clave];
    const m = marcas();
    const n = notas();
    let html = '';
    cap.bloques.forEach((b) => {
      if (b.t === 'h') {
        html += '<h4>' + b.x + '</h4>';
      } else if (b.t === 'n') {
        const id = clave + ':' + b.num;
        const contenido = m[id] || b.x;
        const prefijoNota = clave + ':' + b.num;
        const tieneNota = Object.keys(n).some((k) => k === prefijoNota || k.startsWith(prefijoNota + ':'));
        const indNota = tieneNota ? '<span class="nota-ind">📝</span>' : '';
        html += '<p class="cat-num" data-cap="' + clave + '" data-num="' + b.num + '" id="num-' + b.num + '">' +
          '<span class="nro" title="Tocar para nota">' + b.num + '</span>' +
          '<span class="texto">' + contenido + '</span>' + indNota + '</p>';
      } else {
        html += '<p>' + b.x + '</p>';
      }
    });
    const cuerpo = $('#cat-cuerpo');
    cuerpo.innerHTML = html;
    cuerpo.scrollTop = 0;
    $('#cat-titulo').textContent = (cap.titulo || 'Catecismo').replace(/^Catecismo[^,]*,\s*/i, '').slice(0, 60);
    cuerpo.querySelectorAll('.nro').forEach((nro) => {
      nro.onclick = (e) => {
        const p = e.target.closest('.cat-num');
        abrirNota(p.dataset.cap, parseInt(p.dataset.num, 10));
      };
    });
    if (scrollANum) {
      setTimeout(() => {
        const dest = document.getElementById('num-' + scrollANum);
        if (dest) dest.scrollIntoView({ block: 'center' });
      }, 60);
    }
  }

  /* ---------- marcador de 4 colores ---------- */
  function alSeleccionar() {
    const sel = window.getSelection();
    const paleta = $('#cat-paleta');
    if (!sel || sel.isCollapsed || !sel.rangeCount) return;
    const r = sel.getRangeAt(0);
    const cont = r.commonAncestorContainer;
    const nodo = cont.nodeType === 3 ? cont.parentNode : cont;
    const p = nodo.closest ? nodo.closest('.cat-num') : null;
    if (!p || !$('#lector-catecismo').contains(p) || !$('#lector-catecismo').contains(nodo)) return;
    if (!p.contains(r.startContainer) || !p.contains(r.endContainer)) return;
    paletaSel = { cap: p.dataset.cap, num: parseInt(p.dataset.num, 10), range: r.cloneRange(), texto: sel.toString().trim() };
    const rect = r.getBoundingClientRect();
    paleta.style.left = Math.max(8, Math.min(window.innerWidth - 190, rect.left + rect.width / 2 - 90)) + 'px';
    paleta.style.top = Math.max(8, rect.top - 48) + 'px';
    paleta.classList.add('visible');
  }

  function aplicarMarca(color) {
    if (!paletaSel) return;
    const { cap, num, range } = paletaSel;
    const p = document.querySelector('.cat-num[data-cap="' + cap + '"][data-num="' + num + '"] .texto');
    if (!p) return;
    if (color === 0) {
      // quitar todas las marcas del numeral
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
    $('#cat-paleta').classList.remove('visible');
    paletaSel = null;
    persistirNumero(cap, num, p.innerHTML);
  }

  function persistirNumero(cap, num, html) {
    const id = cap + ':' + num;
    const m = marcas();
    m[id] = html;
    localStorage.setItem(LS_MARCAS, JSON.stringify(m));
    syncPoner('catecismo_marcas', id, { html, cap, num });
  }

  /* ---------- notas ---------- */
  let notaActual = null;  // {id, cap, num, fragmento}

  function encabezadosPrevios(cap, num) {
    const capD = DATOS[cap];
    const encs = [];
    for (const b of capD.bloques) {
      if (b.t === 'n' && b.num === num) break;
      if (b.t === 'h') encs.push(b.x);
    }
    return encs.slice(-2);
  }

  function referenciaDe(cap, num) {
    const capTitulo = (DATOS[cap].titulo || '').replace(/^Catecismo[^,]*,\s*/i, '');
    const encs = encabezadosPrevios(cap, num);
    return {
      capitulo: capTitulo,
      seccion: encs.join(' — '),
      linea: capTitulo + ' · ' + (encs.length ? encs.join(' — ') + ' · ' : '') + 'Numeral ' + num
    };
  }

  function notasDelNumeral(cap, num) {
    const prefijo = cap + ':' + num;
    const n = notas();
    return Object.keys(n).filter((k) => k === prefijo || k.startsWith(prefijo + ':')).map((k) => [k, n[k]]);
  }

  function abrirNota(cap, num, fragmento, idExistente) {
    const previas = notasDelNumeral(cap, num);
    let id = idExistente || null;
    if (!id && previas.length === 1) id = previas[0][0];      // editar la unica existente
    if (!id) id = cap + ':' + num + ':' + Date.now().toString(36);
    const prev = idExistente || previas.length ? (notas()[id] || null) : null;
    notaActual = { id, cap, num, fragmento: fragmento || (prev && prev.fragmento) || '' };
    const ref = referenciaDe(cap, num);
    $('#cat-nota-titulo').textContent = prev ? 'Editar nota' : 'Nueva nota';
    $('#cat-nota-ref').textContent = ref.linea;
    $('#cat-nota-nombre').value = (prev && prev.nombre) || '';
    $('#cat-nota-texto').value = prev ? (prev.texto || '')
      : (fragmento ? '\u00ab' + fragmento + '\u00bb\n\n' : '');
    $('#cat-nota-modal').classList.add('visible');
    setTimeout(() => $('#cat-nota-nombre').focus(), 120);
  }

  function notaDesdeSeleccion() {
    if (!paletaSel) return;
    const { cap, num, texto } = paletaSel;
    window.getSelection().removeAllRanges();
    $('#cat-paleta').classList.remove('visible');
    paletaSel = null;
    abrirNota(cap, num, texto);
  }

  function guardarNota() {
    if (!notaActual) return;
    const nombre = $('#cat-nota-nombre').value.trim();
    const texto = $('#cat-nota-texto').value.trim();
    const n = notas();
    if (nombre || texto) {
      n[notaActual.id] = {
        nombre: nombre || ('Nota del numeral ' + notaActual.num),
        texto,
        fragmento: notaActual.fragmento || '',
        cap: notaActual.cap,
        num: notaActual.num,
        ref: referenciaDe(notaActual.cap, notaActual.num).linea,
        creada: new Date().toISOString()
      };
      syncPoner('catecismo_notas', notaActual.id, n[notaActual.id]);
    } else {
      delete n[notaActual.id];
    }
    localStorage.setItem(LS_NOTAS, JSON.stringify(n));
    $('#cat-nota-modal').classList.remove('visible');
    renderCapitulo(notaActual.cap, notaActual.num);
    notaActual = null;
  }

  function eliminarNota() {
    if (!notaActual) return;
    const n = notas();
    delete n[notaActual.id];
    localStorage.setItem(LS_NOTAS, JSON.stringify(n));
    syncPoner('catecismo_notas', notaActual.id, { borrada: true });
    $('#cat-nota-modal').classList.remove('visible');
    renderCapitulo(notaActual.cap, notaActual.num);
    notaActual = null;
  }

  /* ---------- area de notas guardadas ---------- */
  function mostrarNotas() {
    const bq = $('#cat-busqueda');
    $('#cat-indice').classList.add('oculto');
    const n = notas();
    const ids = Object.keys(n).sort((a, b) => {
      const fa = (n[a] && n[a].creada) || ''; const fb = (n[b] && n[b].creada) || '';
      return fa < fb ? 1 : -1;
    });
    const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
    let html = '<div style="display:flex;align-items:center;gap:.6rem;margin-bottom:.7rem">' +
      '<button id="cat-notas-volver" style="border:1px solid rgba(120,120,120,.4);background:none;color:inherit;border-radius:8px;padding:.3rem .6rem">←</button>' +
      '<b>Mis notas guardadas</b></div>';
    if (!ids.length) {
      html += '<p style="opacity:.6;padding:1rem">Todavía no tenés notas. Seleccioná texto en cualquier numeral y tocá 📝 en la paleta de colores, o tocá el numerito del numeral.</p>';
    }
    ids.forEach((id) => {
      const nota = n[id];
      if (typeof nota === 'string') return;   // formato viejo: se ignora en la lista
      html += '<div class="cat-resultado" data-id="' + esc(id) + '">' +
        '<div style="display:flex;justify-content:space-between;align-items:center">' +
        '<b>' + esc(nota.nombre) + '</b>' +
        '<span style="display:flex;gap:.5rem">' +
        '<span class="editar-nota" data-id="' + esc(id) + '" style="cursor:pointer" title="Editar">✎</span>' +
        '<span class="borrar-nota" data-id="' + esc(id) + '" style="cursor:pointer" title="Eliminar">🗑</span>' +
        '</span></div>' +
        '<div class="res-cap">' + esc(nota.ref || ('Numeral ' + nota.num)) + '</div>' +
        (nota.fragmento ? '<div style="opacity:.75;font-size:.86rem;font-style:italic">«' + esc(nota.fragmento.slice(0, 130)) + '»</div>' : '') +
        (nota.texto ? '<div style="font-size:.9rem;margin-top:.15rem">' + esc(nota.texto.slice(0, 160)) + '</div>' : '') +
        '</div>';
    });
    bq.innerHTML = html;
    bq.classList.add('visible');
    $('#cat-notas-volver').onclick = () => bq.classList.remove('visible');
    bq.querySelectorAll('.cat-resultado').forEach((r) => {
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
        syncPoner('catecismo_notas', x.dataset.id, { borrada: true });
        mostrarNotas();
      };
    });
  }

  /* ---------- buscador ---------- */
  function toggleBusqueda() {
    const bq = $('#cat-busqueda');
    if (bq.classList.contains('visible')) { bq.classList.remove('visible'); return; }
    $('#cat-indice').classList.add('oculto');
    bq.innerHTML = '<input type="search" id="cat-input-buscar" placeholder="Buscar en todo el catecismo..." autocomplete="off">' +
      '<div id="cat-resultados"></div>';
    bq.classList.add('visible');
    const input = $('#cat-input-buscar');
    input.focus();
    let timer = null;
    input.oninput = () => {
      clearTimeout(timer);
      timer = setTimeout(() => buscar(input.value.trim()), 280);
    };
  }

  function buscar(termino) {
    const cont = $('#cat-resultados');
    if (!termino || termino.length < 3) { cont.innerHTML = ''; return; }
    const t = termino.toLowerCase();
    const hallazgos = [];
    ordenClaves().forEach((clave) => {
      const cap = DATOS[clave];
      cap.bloques.forEach((b) => {
        if (b.t !== 'n') return;
        const idx = b.x.toLowerCase().indexOf(t);
        if (idx >= 0 && hallazgos.length < 60) {
          const ini = Math.max(0, idx - 45);
          const frag = b.x.slice(ini, idx + t.length + 75);
          hallazgos.push({ clave, num: b.num, frag, titulo: (cap.titulo || '').replace(/^Catecismo[^,]*,\s*/i, '').slice(0, 50) });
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
        return '<div class="cat-resultado" data-cap="' + h.clave + '" data-num="' + h.num + '">' +
          '<div class="res-cap">Numeral ' + h.num + ' — ' + esc(h.titulo) + '</div>…' + res + '…</div>';
      }).join('');
    cont.querySelectorAll('.cat-resultado').forEach((r) => {
      r.onclick = () => {
        $('#cat-busqueda').classList.remove('visible');
        renderCapitulo(r.dataset.cap, parseInt(r.dataset.num, 10));
      };
    });
  }

  window.abrirCatecismo = abrir;
})();
