// ==============================================================================
// ARCHIVO: www/js/index.js
// ROL: Controlador Principal, Interfaz UI y Lógica Global (LIMPIO DE DIBUJO)
// ==============================================================================

// --- CONSTANTES PARA ORACIONES COMPLETAS GLOBALES ---
const FULL_PADRE_NUESTRO = "Padre nuestro que estás en el cielo, santificado sea tu Nombre; venga a nosotros tu reino; hágase tu voluntad en la tierra como en el cielo. Danos hoy nuestro pan de cada día; perdona nuestras ofensas, como también nosotros perdonamos a los que nos ofenden; no nos dejes caer en la tentación, y líbranos del mal. Amén.";
const FULL_AVE_MARIA = "Dios te salve, María, llena eres de gracia, el Señor es contigo. Bendita tú eres entre todas las mujeres, y bendito es el fruto de tu vientre, Jesús. Santa María, Madre de Dios, ruega por nosotros, pecadores, ahora y en la hora de nuestra muerte. Amén.";
const FULL_GLORIA = "Gloria al Padre, y al Hijo, y al Espíritu Santo. Como era en el principio, ahora y siempre, por los siglos de los siglos. Amén.\n\nJaculatoria de Fátima:\nOh Jesús mío, perdona nuestros pecados, líbranos del fuego del infierno, lleva al cielo a todas las almas, especialmente a las más necesitadas de tu infinita misericordia. Amén.";
const FULL_CREDO = "Creo en Dios Padre, Todopoderoso, Creador del cielo y de la tierra. Y en Jesucristo, su único Hijo, Nuestro Señor, que fue concebido por obra y gracia del Espíritu Santo, nació de Santa María Virgen, padeció bajo el poder de Poncio Pilato, fue crucificado, muerto y sepultado, descendió a los infiernos, al tercer día resucitó entre los muertos, subió a los cielos y está sentado a la derecha de Dios Padre, Todopoderoso. Desde allí vendrá a juzgar a vivos y a muertos. Creo en el Espíritu Santo, la Santa Iglesia Católica, la comunión de los santos, el perdón de los pecados, la resurrección de la carne y la vida perdurable. Amén.";
const FULL_SALVE = "Dios te salve, Reina y Madre de misericordia, vida, dulzura y esperanza nuestra; Dios te salve. A ti llamamos los desterrados hijos de Eva; a ti suspiramos, gimiendo y llorando en este valle de lágrimas. Ea, pues, Señora, abogada nuestra, vuelve a nosotros esos tus ojos misericordiosos; y después de este destierro muéstranos a Jesús, fruto bendito de tu vientre. ¡Oh clementísima, oh piadosa, oh dulce siempre Virgen María! Ruega por nosotros, Santa Madre de Dios, para que seamos dignos de alcanzar las promesas de Nuestro Señor Jesucristo. Amén.";

// --- DELEGADOR DE SECUENCIAS LÓGICAS (LLAMA A LOS ARCHIVOS EXTERNOS) ---
function generateSteps(devotionType) {
    if (devotionType === 'misericordia' && typeof window.generarPasosMisericordia === 'function') {
        return window.generarPasosMisericordia();
    } else if (devotionType === 'rosario' && typeof window.generarPasosRosario === 'function') {
        return window.generarPasosRosario();
    } else if (devotionType === 'nino' && typeof window.generarPasosNino === 'function') {
        return window.generarPasosNino();
    }
    return [];
}

// Estado persistente
let currentDevotion = localStorage.getItem('selected_devotion') || 'misericordia';
window.currentDevotion = currentDevotion; // Exponer para dibujo_decenario.js
let selectedMystery = localStorage.getItem('selected_mystery') || 'auto';

let logicalSteps = generateSteps(currentDevotion);
let currentStepIndex = 0;
        // restaurar progreso propio de esta devocion si existia
        try {
            var _pp2 = JSON.parse(localStorage.getItem('progreso_por_devocion') || '{}');
            if (typeof _pp2[currentDevotion] === 'number') {
                currentStepIndex = Math.min(_pp2[currentDevotion], logicalSteps.length - 1);
            }
        } catch (e) {}
let beadPositions = [];

// Elementos DOM
const rosaryContainer = document.getElementById('rosary-container');
const prayerCardContent = document.getElementById('prayer-card-content');
const prayerTitle = document.getElementById('prayer-title');
const prayerText = document.getElementById('prayer-text');
const stepBadge = document.getElementById('step-badge');
const badgeIcon = document.getElementById('badge-icon');
const mysterySelectorContainer = document.getElementById('mystery-selector-container');

// Botones de la barra lateral de UI
const btnSidebarRead = document.getElementById('sidebar-btn-read');
const fullPrayerTitle = document.getElementById('fullPrayerTitle');
const fullPrayerText = document.getElementById('fullPrayerText');

const btnPrevFloat = document.getElementById('sidebar-btn-prev');
const btnNextFloat = document.getElementById('sidebar-btn-next');

let completionModal, settingsModal, sangreAguaModal;
let progressResetModal, progressConfirmModal;

// Variables de Progreso Independientes
let completedCountMisericordia = parseInt(localStorage.getItem('misericordia_count')) || 0;
let userGoalMisericordia = parseInt(localStorage.getItem('misericordia_goal')) || 9;
let nextAskMisericordia = parseInt(localStorage.getItem('misericordia_next_ask')) || userGoalMisericordia;

let completedCountRosario = parseInt(localStorage.getItem('rosario_count')) || 0;
let userGoalRosario = parseInt(localStorage.getItem('rosario_goal')) || 9;
let nextAskRosario = parseInt(localStorage.getItem('rosario_next_ask')) || userGoalRosario;

let completedCountNino = parseInt(localStorage.getItem('nino_count')) || 0;
let userGoalNino = parseInt(localStorage.getItem('nino_goal')) || 9;
let nextAskNino = parseInt(localStorage.getItem('nino_next_ask')) || userGoalNino;

let runCompleted = false;

document.addEventListener("DOMContentLoaded", function() {
    // Validaciones de modales
    const elCompletion = document.getElementById('completionModal');
    if (elCompletion) completionModal = new bootstrap.Modal(elCompletion);
    
    const elSettings = document.getElementById('settingsModal');
    if (elSettings) settingsModal = new bootstrap.Modal(elSettings);
    
    const elSangreAgua = document.getElementById('sangreAguaModal');
    if (elSangreAgua) sangreAguaModal = new bootstrap.Modal(elSangreAgua);
    
    const elProgressReset = document.getElementById('progressResetModal');
    if (elProgressReset) progressResetModal = new bootstrap.Modal(elProgressReset);
    
    const elProgressConfirm = document.getElementById('progressConfirmModal');
    if (elProgressConfirm) progressConfirmModal = new bootstrap.Modal(elProgressConfirm);
    
    const mysterySelector = document.getElementById('mysterySelector');
    if(mysterySelector) mysterySelector.value = selectedMystery;

    // UI visual inicial
    if (currentDevotion === 'rosario') {
        const devRosario = document.getElementById('devRosario');
        if (devRosario) devRosario.checked = true;
        if(mysterySelectorContainer) mysterySelectorContainer.classList.remove('d-none');
    } else if (currentDevotion === 'nino') {
        const devNino = document.getElementById('devNino');
        if (devNino) devNino.checked = true;
        if(mysterySelectorContainer) mysterySelectorContainer.classList.add('d-none');
    } else {
        const devMisericordia = document.getElementById('devMisericordia');
        if (devMisericordia) devMisericordia.checked = true;
        if(mysterySelectorContainer) mysterySelectorContainer.classList.add('d-none');
    }

    const modalIcon = document.getElementById('modal-icon');
    const btnModalClose = document.getElementById('btn-modal-close');
    
    if (currentDevotion === 'misericordia') {
        if(modalIcon) modalIcon.innerHTML = '<i class="bi bi-droplet-half text-primary"></i>';
        if(btnModalClose) btnModalClose.className = 'btn btn-primary w-100 py-2 fs-5';
    } else if (currentDevotion === 'rosario') {
        if(modalIcon) modalIcon.innerHTML = '<i class="bi bi-heart-fill text-danger"></i>';
        if(btnModalClose) btnModalClose.className = 'btn btn-danger w-100 py-2 fs-5';
    } else {
        if(modalIcon) modalIcon.innerHTML = '<i class="bi bi-star-fill text-warning"></i>';
        if(btnModalClose) btnModalClose.className = 'btn btn-warning text-dark fw-bold w-100 py-2 fs-5';
    }

    logicalSteps = generateSteps(currentDevotion);
    updateProgressUI();
    if (typeof renderRosary === 'function') renderRosary();
    updateUI();
});

// --- SISTEMA DE PROGRESO INDEPENDIENTE ---
function updateProgressUI() {
    let currentCount = currentDevotion === 'misericordia' ? completedCountMisericordia : (currentDevotion === 'rosario' ? completedCountRosario : completedCountNino);
    let currentGoal = currentDevotion === 'misericordia' ? userGoalMisericordia : (currentDevotion === 'rosario' ? userGoalRosario : userGoalNino);

    let progressTitleName = "Santo Rosario";
    if (currentDevotion === 'misericordia') progressTitleName = "Divina Misericordia";
    if (currentDevotion === 'nino') progressTitleName = "Niño Jesús";

    const countElem = document.getElementById('completed-count');
    if(countElem) countElem.textContent = currentCount;
    
    const goalElem = document.getElementById('goal-selector');
    if(goalElem) goalElem.value = currentGoal;

    const nombresMeta = { 9: 'Novenario · 9 días', 15: '15 días', 30: '30 días' };
    const gl = document.getElementById('goal-label');
    if (gl) gl.textContent = nombresMeta[currentGoal] || (currentGoal + ' días');
    
    const progressPercent = Math.min((currentCount / currentGoal) * 100, 100);
    const progressBar = document.getElementById('goal-progress-bar');
    if(progressBar) {
        progressBar.style.width = `${progressPercent}%`;
        progressBar.textContent = `${Math.round(progressPercent)}%`;
        progressBar.setAttribute('aria-valuenow', progressPercent);
    }

    const titleElem = document.getElementById('progress-title');
    if(titleElem) titleElem.innerHTML = `<i class="bi bi-trophy text-warning me-1"></i> Progreso (${progressTitleName})`;
}

window.changeGoal = function() {
    const goalSelector = document.getElementById('goal-selector');
    if(!goalSelector) return;
    
    let newGoal = parseInt(goalSelector.value);
    
    if (currentDevotion === 'misericordia') {
        userGoalMisericordia = newGoal;
        nextAskMisericordia = newGoal; 
        localStorage.setItem('misericordia_goal', newGoal);
        localStorage.setItem('misericordia_next_ask', newGoal);
    } else if (currentDevotion === 'rosario') {
        userGoalRosario = newGoal;
        nextAskRosario = newGoal;
        localStorage.setItem('rosario_goal', newGoal);
        localStorage.setItem('rosario_next_ask', newGoal);
    } else {
        userGoalNino = newGoal;
        nextAskNino = newGoal;
        localStorage.setItem('nino_goal', newGoal);
        localStorage.setItem('nino_next_ask', newGoal);
    }
    updateProgressUI();
};

window.hideSettingsModal = function() {
    if(settingsModal) settingsModal.hide();
};

window.changeDevotion = function() {
    const checkedDevotion = document.querySelector('input[name="devotion"]:checked');
    if(!checkedDevotion) return;
    
    // progresoPorDevocion: cada devocionario recuerda su paso
        try {
            var _pp = JSON.parse(localStorage.getItem('progreso_por_devocion') || '{}');
            _pp[currentDevotion] = currentStepIndex;
            localStorage.setItem('progreso_por_devocion', JSON.stringify(_pp));
        } catch (e) {}
        currentDevotion = checkedDevotion.value;
    window.currentDevotion = currentDevotion; // Actualizar para dibujo_decenario.js
    localStorage.setItem('selected_devotion', currentDevotion);
    
    const mysterySelector = document.getElementById('mysterySelector');
    if (mysterySelector) {
        localStorage.setItem('selected_mystery', mysterySelector.value);
    }
    
    if (currentDevotion === 'rosario') {
        if(mysterySelectorContainer) mysterySelectorContainer.classList.remove('d-none');
    } else {
        if(mysterySelectorContainer) mysterySelectorContainer.classList.add('d-none');
    }

    logicalSteps = generateSteps(currentDevotion);
    
    const modalIcon = document.getElementById('modal-icon');
    const btnModalClose = document.getElementById('btn-modal-close');
    
    if (currentDevotion === 'misericordia') {
        if(modalIcon) modalIcon.innerHTML = '<i class="bi bi-droplet-half text-primary"></i>';
        if(btnModalClose) btnModalClose.className = 'btn btn-primary w-100 py-2 fs-5';
    } else if (currentDevotion === 'rosario') {
        if(modalIcon) modalIcon.innerHTML = '<i class="bi bi-heart-fill text-danger"></i>';
        if(btnModalClose) btnModalClose.className = 'btn btn-danger w-100 py-2 fs-5';
    } else {
        if(modalIcon) modalIcon.innerHTML = '<i class="bi bi-star-fill text-warning"></i>';
        if(btnModalClose) btnModalClose.className = 'btn btn-warning text-dark fw-bold w-100 py-2 fs-5';
    }

    updateProgressUI();

    // modalContinuarProgreso: si esta devocion tenia avance guardado, preguntar
    try {
        var _pp3 = JSON.parse(localStorage.getItem('progreso_por_devocion') || '{}');
        var _guardado = _pp3[currentDevotion];
        if (typeof _guardado === 'number' && _guardado > 0) {
            var _ov = document.createElement('div');
            _ov.style.cssText = 'position:fixed;inset:0;z-index:2200;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:20px';
            _ov.innerHTML = '<div style="background:#fff;border-radius:16px;padding:22px;max-width:330px;width:100%;text-align:center;box-shadow:0 10px 34px rgba(0,0,0,.3)">' +
                '<div style="font-size:1rem;font-weight:700;color:#212529;margin-bottom:8px">Progreso guardado</div>' +
                '<div style="font-size:.9rem;color:#495057;margin-bottom:16px;line-height:1.5">Tenías un avance en este devocionario. ¿Querés continuar donde quedaste o empezar desde cero?</div>' +
                '<div style="display:flex;flex-direction:column;gap:8px">' +
                '<button data-x="cont" style="padding:10px;border:none;border-radius:10px;background:#0d6efd;color:#fff;font-weight:700;cursor:pointer">Continuar mi progreso</button>' +
                '<button data-x="cero" style="padding:10px;border:1px solid #ced4da;border-radius:10px;background:#fff;color:#495057;cursor:pointer">Empezar desde cero</button>' +
                '</div></div>';
            document.body.appendChild(_ov);
            _ov.querySelector('[data-x=cont]').onclick = function () {
                _ov.remove();
                currentStepIndex = _guardado;
                window.currentStepPublic = currentStepIndex;
                updateUI();
                resetDecenario();
            };
            _ov.querySelector('[data-x=cero]').onclick = function () {
                _ov.remove();
                delete _pp3[currentDevotion];
                localStorage.setItem('progreso_por_devocion', JSON.stringify(_pp3));
                resetDecenario();
            };
        } else {
            resetDecenario();
        }
    } catch (e) { resetDecenario(); }
};

// exposicion publica para la barra de progreso
window.currentStepPublic = currentStepIndex;
window.logicalStepsCount = logicalSteps.length;

// imagen de la lectura segun la oracion del paso —
// oremos=espiritu santo, contricion=virgen con angeles, profesion/credo=credo,
// gloria=coro celestial, todo lo demas tras la jaculatoria=sagrada familia (nino)
function imagenDeLectura(step) {
    const t = (step && step.title) || '';
    if (/oremos/i.test(t)) return 'img/oraciones/espiritu.jpg';
    if (/contrici/i.test(t)) return 'img/oraciones/contricion.jpg';
    if (/profesi|credo/i.test(t)) return 'img/oraciones/credo.jpg';
    if (/gloria/i.test(t)) return 'img/oraciones/gloria.jpg';
    if (currentDevotion === 'nino') return 'img/medals/nino.jpg';
    return 'img/medals/' + currentDevotion + '.jpg';
}

// candado de lectura: si el paso tiene oracion larga (librito azul), la flecha
// de pasar queda bloqueada hasta que la persona abra la lectura — pero SOLO en
// el inicio (la cruz y las primeras tres bolitas) y en la gran jaculatoria del
// cierre (la Salve / el Santo Dios). las decenas y demas pasos se rezan de
// corrido sin freno — el librito sigue ahi para quien quiera abrirlo, pero ya
// no obliga (orden literal 2026-12-29: que no se vuelva lento ni tedioso)
// --- persistencia por dispositivo: localStorage inmediato + IndexedDB espejo ---
// (orden literal 2026-12-30: indices DB y local storage en el dispositivo de cada usuario)
function lecturaNoVolverActiva() {
    try { return localStorage.getItem('lectura_no_volver') === '1'; } catch (e) { return false; }
}
function lecturasYaLeidas() {
    try { return JSON.parse(localStorage.getItem('lecturas_leidas') || '[]'); } catch (e) { return []; }
}
function claveLectura(step) {
    return (typeof currentDevotion !== 'undefined' ? currentDevotion : '') + '|' + (step.title || '');
}
function idbPoner(id, valor) {
    // espejo best-effort en IndexedDB — sobrevive limpiezas de WebView que localStorage no
    try {
        const req = indexedDB.open('divina_persistencia', 1);
        req.onupgradeneeded = function() { req.result.createObjectStore('prefs'); };
        req.onsuccess = function() {
            const tx = req.result.transaction('prefs', 'readwrite');
            tx.objectStore('prefs').put(valor, id);
        };
    } catch (e) {}
}
function idbRescatar() {
    // al arrancar: si localStorage se perdio pero IndexedDB tiene el trigger, se restaura
    try {
        const req = indexedDB.open('divina_persistencia', 1);
        req.onupgradeneeded = function() { req.result.createObjectStore('prefs'); };
        req.onsuccess = function() {
            const tx = req.result.transaction('prefs', 'readonly');
            ['lectura_no_volver', 'lecturas_leidas'].forEach(function(k) {
                const g = tx.objectStore('prefs').get(k);
                g.onsuccess = function() {
                    if (g.result && !localStorage.getItem(k)) {
                        try { localStorage.setItem(k, g.result); } catch (e) {}
                    }
                };
            });
        };
    } catch (e) {}
}
try { idbRescatar(); } catch (e) {}

function esLecturaObligatoria(step) {
    if (!step.fullText) return false;
    if (lecturaNoVolverActiva()) return false; // trigger permanente — el paso fluye libre
    if (step.loopId === 0) return true;
    return /salve|santo dios/i.test(step.title || '');
}

let lecturaPendiente = false;
let toquesBloqueados = 0;

// ============================================================================
// BLINDADO POR ORDEN LITERAL DE KENNETH (2026-12-30):
// "Blinda toda la informacion" — todo el sistema de lectura guiada queda
// CONGELADO, ninguna IA lo vuelve a tocar sin orden expresa de Kenneth:
// 1. la pildora seguir leyendo y su inflado en 2 niveles con tope de pantalla
// 2. el destello de cristal en el 2do toque y el modal aviso desde el 3ero
// 3. el arrastre: orbe circular al moverla, pancita oculta en el borde derecho
//    (un toque abre la oracion, despegue por presion de 1 segundo) y la vuelta
//    a pildora original al caer contra el borde inferior
// 4. el trigger no volver a mostrar: persistido en localStorage + IndexedDB;
//    sin el la lectura es SIEMPRE obligatoria — solo el trigger desbloquea
// 5. la X del modal: abajo a la derecha, vidrio esmerilado, jamas tapa texto
// ============================================================================
// ============ arrastre de la pildora seguir leyendo (orden literal 2026-12-30) ============
// pildora abajo-centro -> arrastrarla la vuelve orbe circular con solo el librito
// -> soltarla pegada al borde derecho la vuelve pancita oculta (medio circulo
// asomado, sin efectos, un toque abre la oracion) -> para despegarla de la
// pancita se mantiene presionada 1 segundo y se arrastra afuera.
(function() {
    let modoLectura = 'pildora'; // pildora | orbe | pancita
    let arrastrando = false;
    let huboArrastre = false;
    let agarreX = 0, agarreY = 0;
    let pulsacionLarga = null;
    let enganchePancita = false;

    function colocar(el, cx, cy) {
        const vw = window.innerWidth, vh = window.innerHeight;
        const mitad = 27;
        cx = Math.max(mitad - 6, Math.min(vw - mitad + 30, cx));
        cy = Math.max(mitad + 4, Math.min(vh - mitad - 4, cy));
        el.style.left = (cx - mitad) + 'px';
        el.style.top = (cy - mitad) + 'px';
        return { cx, cy };
    }

    function convertirEnOrbe(el) {
        if (modoLectura === 'orbe') return;
        modoLectura = 'orbe';
        el.classList.remove('modo-pancita');
        el.classList.add('modo-orbe');
    }

    function acoplarPancita(el, cy) {
        modoLectura = 'pancita';
        el.classList.remove('modo-orbe', 'arrastrando');
        el.classList.add('modo-pancita');
        const vw = window.innerWidth, vh = window.innerHeight;
        cy = Math.max(40, Math.min(vh - 40, cy));
        // medio circulo asomado: la mitad derecha queda fuera de la pantalla
        el.style.left = (vw - 27) + 'px';
        el.style.top = (cy - 27) + 'px';
    }

    function iniciarArrastrePildora() {
        const el = document.getElementById('sidebar-btn-read');
        if (!el || el._arrastreListo) return;
        el._arrastreListo = true;

        el.addEventListener('pointerdown', function(ev) {
            try { el.setPointerCapture(ev.pointerId); } catch(e) {}
            huboArrastre = false;
            enganchePancita = false;
            agarreX = ev.clientX;
            agarreY = ev.clientY;
            if (modoLectura === 'pancita') {
                // en pancita solo se despega manteniendo presionado 1 segundo
                pulsacionLarga = setTimeout(function() {
                    enganchePancita = true;
                    arrastrando = true;
                    convertirEnOrbe(el);
                    el.classList.add('arrastrando');
                    try { if (navigator.vibrate) navigator.vibrate(25); } catch(e) {}
                }, 1000);
            }
        });

        el.addEventListener('pointermove', function(ev) {
            if (ev.buttons === 0) return;
            const dx = ev.clientX - agarreX, dy = ev.clientY - agarreY;
            if (modoLectura === 'pancita' && !enganchePancita) {
                // antes del segundo de presion no se mueve
                if (Math.hypot(dx, dy) > 24 && pulsacionLarga) { clearTimeout(pulsacionLarga); pulsacionLarga = null; }
                return;
            }
            if (!arrastrando && Math.hypot(dx, dy) > 9) {
                arrastrando = true;
                huboArrastre = true;
                convertirEnOrbe(el);
                el.classList.add('arrastrando');
            }
            if (arrastrando) {
                huboArrastre = true;
                colocar(el, ev.clientX, ev.clientY);
                ev.preventDefault();
            }
        });

        function soltar(ev) {
            if (pulsacionLarga) { clearTimeout(pulsacionLarga); pulsacionLarga = null; }
            if (!arrastrando) return;
            arrastrando = false;
            el.classList.remove('arrastrando');
            const r = el.getBoundingClientRect();
            const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
            if (cx >= window.innerWidth - 34) {
                acoplarPancita(el, cy);
                try { if (navigator.vibrate) navigator.vibrate(18); } catch(e) {}
            } else if (cy >= window.innerHeight - 95) {
                // si cae abajo contra el borde inferior vuelve a su apariencia
                // original de pildora en su posicion natural (orden literal 2026-12-30)
                modoLectura = 'pildora';
                el.classList.remove('modo-orbe', 'modo-pancita');
                el.style.left = '';
                el.style.top = '';
                try { if (navigator.vibrate) navigator.vibrate(18); } catch(e) {}
            }
        }
        el.addEventListener('pointerup', soltar);
        el.addEventListener('pointercancel', soltar);

        // el modal se abre manualmente: solo el toque limpio — nunca tras arrastrar
        el.addEventListener('click', function(ev) {
            if (huboArrastre) {
                huboArrastre = false;
                ev.preventDefault();
                return;
            }
            if (el.classList.contains('d-none') || el.classList.contains('prayer-btn-hidden')) return;
            const modalEl = document.getElementById('fullPrayerModal');
            if (modalEl && window.bootstrap) bootstrap.Modal.getOrCreateInstance(modalEl).show();
        });
    }

    function iniciarTriggerNoVolver() {
        const chk = document.getElementById('chk-no-volver-mostrar');
        if (!chk || chk._listo) return;
        chk._listo = true;
        chk.checked = lecturaNoVolverActiva();
        chk.addEventListener('change', function() {
            try {
                localStorage.setItem('lectura_no_volver', chk.checked ? '1' : '0');
                idbPoner('lectura_no_volver', chk.checked ? '1' : '0');
            } catch (e) {}
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() { iniciarArrastrePildora(); iniciarTriggerNoVolver(); });
    } else {
        iniciarArrastrePildora();
        iniciarTriggerNoVolver();
    }
})();

let avisoLecturaModal = null;
function mostrarAvisoSeguirLeyendo() {
    let el = document.getElementById('avisoLecturaModal');
    if (!el) {
        el = document.createElement('div');
        el.className = 'modal fade';
        el.id = 'avisoLecturaModal';
        el.tabIndex = -1;
        el.innerHTML = `
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content border-0 shadow-lg" style="border-radius:18px">
                <div class="modal-body text-center p-4">
                    <div style="font-size:2.2rem;line-height:1" class="mb-2">👇</div>
                    <h5 class="fw-bold mb-2">Un momento</h5>
                    <p class="mb-3 text-secondary">Para poder continuar tienes que apretar el botón de <strong>Seguir leyendo</strong> que está abajo.</p>
                    <button type="button" class="btn btn-entendido" data-bs-dismiss="modal">Entendido</button>
                </div>
            </div>
        </div>`;
        document.body.appendChild(el);
    }
    if (!avisoLecturaModal) avisoLecturaModal = new bootstrap.Modal(el);
    avisoLecturaModal.show();
}

function marcarLecturaHecha() {
    if (!lecturaPendiente) return;
    lecturaPendiente = false;
    toquesBloqueados = 0;
    if (btnSidebarRead) btnSidebarRead.style.setProperty('--inflado-lectura', 1);
    if (btnSidebarRead) btnSidebarRead.classList.remove('librito-obligatorio');
            sincronizarManitaGuia(false);
    if (btnNextFloat) {
        btnNextFloat.classList.remove('candado-lectura');
        btnNextFloat.style.opacity = '1';
    }
}

function updateUI() {
    if (!prayerCardContent || !logicalSteps.length) return;

    prayerCardContent.style.opacity = '0';
    const step = logicalSteps[currentStepIndex];
    window.currentStepPublic = currentStepIndex;
    window.logicalStepsCount = logicalSteps.length;

    // persistir la posicion en cada paso — si la app se cierra por accidente,
    // al reabrir arranca exactamente donde quedo
    try {
        var _ppu = JSON.parse(localStorage.getItem('progreso_por_devocion') || '{}');
        _ppu[currentDevotion] = currentStepIndex;
        localStorage.setItem('progreso_por_devocion', JSON.stringify(_ppu));
    } catch (e) {}

    setTimeout(() => {
        if(prayerTitle) prayerTitle.textContent = step.title;
        if(prayerText) prayerText.innerHTML = step.text; 
        if(stepBadge) {
            var nombreDev = currentDevotion === 'misericordia' ? 'Misericordia' : (currentDevotion === 'rosario' ? 'Rosario' : 'Niño Jesús');
            stepBadge.textContent = nombreDev;
        }
        document.body.dataset.devocion = currentDevotion;
        
        var tmdMisterio = document.getElementById('titulo-misterio-dia');
        // la coronilla de la misericordia se reza sin importar el dia — los
        // misterios del dia solo aplican al santo rosario y al nino jesus
        // (orden literal 2026-12-30)
        const aplicaMisterio = (currentDevotion === 'rosario' || currentDevotion === 'nino');
        if (tmdMisterio) tmdMisterio.style.display = (step.physicalId === 1 && aplicaMisterio) ? '' : 'none';
        if (step.fullText) {
            if(btnSidebarRead) btnSidebarRead.classList.remove('prayer-btn-hidden', 'd-none');
            if(fullPrayerTitle) fullPrayerTitle.textContent = step.title;
            if(fullPrayerText) fullPrayerText.innerHTML = step.fullText.replace(/\n/g, '<br>');
            const imgLectura = document.getElementById('fullPrayerImg');
            if (imgLectura) imgLectura.src = imagenDeLectura(step); 
            // candado solo donde la lectura es obligatoria — el resto fluye libre
            lecturaPendiente = esLecturaObligatoria(step);
            toquesBloqueados = 0;
            if (btnSidebarRead) btnSidebarRead.style.setProperty('--inflado-lectura', 1);
            if (btnNextFloat) {
                btnNextFloat.classList.toggle('candado-lectura', lecturaPendiente);
                btnNextFloat.style.opacity = lecturaPendiente ? '.45' : '';
                btnNextFloat.classList.remove('siguiente-invita');
            }
            if (btnSidebarRead) btnSidebarRead.classList.toggle('librito-obligatorio', lecturaPendiente);
            sincronizarManitaGuia(lecturaPendiente);
            try {
                if (navigator.vibrate) {
                    if (lecturaPendiente) navigator.vibrate([40, 60, 70]); // larga y marcada: hay que abrir si o si
                    else navigator.vibrate(18); // leve: una bolita mas del rezo
                }
            } catch(e) {}
        } else {
            if(btnSidebarRead) btnSidebarRead.classList.add('prayer-btn-hidden', 'd-none');
            lecturaPendiente = false;
            if (btnNextFloat) {
                btnNextFloat.classList.remove('candado-lectura');
                btnNextFloat.style.opacity = '1';
            }
            if (btnSidebarRead) btnSidebarRead.classList.remove('librito-obligatorio');
            sincronizarManitaGuia(false);
            try { if (navigator.vibrate) navigator.vibrate(18); } catch(e) {}
        }
        
        if (badgeIcon) {
            if (currentDevotion === 'misericordia') badgeIcon.className = 'bi bi-droplet-half text-primary me-1';
            else if (currentDevotion === 'rosario') badgeIcon.className = 'bi bi-suit-heart-fill text-danger me-1';
            else badgeIcon.className = 'bi bi-star-fill text-warning me-1';
        }
        
        prayerCardContent.style.opacity = '1';
    }, 250);

    const activePhysicalId = step.physicalId;
    const currentLoop = step.loopId;
    
    const wrappers = document.querySelectorAll('.bead-wrapper');
    wrappers.forEach((wrapper, pId) => {
        wrapper.classList.remove('active', 'completed');
        
        if (pId === activePhysicalId) {
            wrapper.classList.add('active');
        } else {
            if (currentLoop === 0) {
                if (pId < activePhysicalId) wrapper.classList.add('completed');
            } else if (currentDevotion === 'nino' && currentLoop === 6) {
                if (pId > activePhysicalId || pId > 3) wrapper.classList.add('completed');
            } else if (currentDevotion === 'nino' && currentLoop === 7) {
                if (pId !== 4 && pId !== 0) wrapper.classList.add('completed');
            } else if (currentDevotion === 'nino' && currentLoop >= 8) {
                if (pId !== 0) wrapper.classList.add('completed');
            } else if (currentDevotion !== 'nino' && currentLoop >= 6) { 
                if (pId !== 4 && pId !== 0) wrapper.classList.add('completed');
            } else {
                if (pId < 5) {
                    wrapper.classList.add('completed'); 
                } else if (pId < activePhysicalId) {
                    wrapper.classList.add('completed'); 
                }
            }
        }
    });

    if(btnPrevFloat) btnPrevFloat.disabled = currentStepIndex === 0;

    if (btnNextFloat) {
        if (currentStepIndex === logicalSteps.length - 1) {
            btnNextFloat.innerHTML = '<i class="bi bi-check-lg"></i>';
            btnNextFloat.className = 'btn rounded-circle shadow action-btn mb-3 bg-success text-white';
        } else {
            btnNextFloat.innerHTML = '<i class="bi bi-chevron-right"></i>';
            if (currentDevotion === 'misericordia') {
                btnNextFloat.className = 'btn rounded-circle shadow action-btn mb-3 bg-primary text-white';
            } else if (currentDevotion === 'rosario') {
                btnNextFloat.className = 'btn rounded-circle shadow action-btn mb-3 bg-danger text-white';
            } else {
                btnNextFloat.className = 'btn rounded-circle shadow action-btn mb-3 bg-warning text-dark';
            }
        }
    }
}

function handlePhysicalClick(pId) {
    // orden estricto: solo responde la bolita que sigue en la secuencia —
    // jamas se puede brincar de la uno a la tres ni adelantar cuentas
    const pasoActual = logicalSteps[currentStepIndex];
    const pasoSiguiente = logicalSteps[currentStepIndex + 1];
    // valida solo la bolita del paso que se esta rezando o la inmediata siguiente —
    // cualquier otra esta fuera de orden y no hace nada
    const esActual = pasoActual && pId === pasoActual.physicalId;
    const esSiguiente = pasoSiguiente && pId === pasoSiguiente.physicalId;
    if (!pasoSiguiente && !esActual) return;
    if (esActual || esSiguiente) {
        handleNext();
        return;
    }
    // toco una bolita fuera de orden: destello breve en la que corresponde
    const idCorrecto = pasoActual ? pasoActual.physicalId : 0;
    const correcto = document.getElementById('wrapper-' + idCorrecto);
    if (correcto && !correcto.classList.contains('guia-orden')) {
        correcto.classList.add('guia-orden');
        setTimeout(() => correcto.classList.remove('guia-orden'), 900);
    }
}

function sincronizarManitaGuia(activa) {
    const vieja = document.getElementById('manita-guia');
    // orden literal 2026-12-30: la manita se desaparece automaticamente si la
    // pildora salio de su posicion original (orbe o pancita) — y jamas sale
    // por encima de un modal abierto
    if (!btnSidebarRead) { if (vieja) vieja.remove(); return; }
    const fueraDeLugar = btnSidebarRead.classList.contains('modo-orbe') || btnSidebarRead.classList.contains('modo-pancita');
    const modalAbierto = !!document.querySelector('.modal.show');
    if (!activa || fueraDeLugar || modalAbierto) {
        if (vieja) vieja.remove();
        return;
    }
    const r = btnSidebarRead.getBoundingClientRect();
    // sale del lado visible — a la izquierda del librito, apuntando hacia el
    const cx = r.left - 30;
    const cy = r.top + r.height / 2 - 14;
    if (vieja) {
        vieja.style.left = cx + 'px';
        vieja.style.top = cy + 'px';
        return;
    }
    const mano = document.createElement('div');
    mano.id = 'manita-guia';
    mano.textContent = '\u{1F449}'; // mano senalando a la derecha, directo al librito
    mano.style.top = cy + 'px';
    mano.style.left = cx + 'px';
    document.body.appendChild(mano);
}

window.handlePhysicalClick = handlePhysicalClick; // Exponer para dibujo_decenario.js

function handleNext() {
    if (lecturaPendiente) {
        // no avanza: la persona no entendio que hay que abrir el seguir leyendo.
        // cada toque bloqueado la hace crecer un poco mas con vibracion doble,
        // escalando la alerta hasta que no haya forma de ignorarla (2026-12-30)
        toquesBloqueados++;
        sincronizarManitaGuia(true);
        // orden literal de Kenneth (2026-12-30): la pildora crece en dos
        // pasos y NUNCA pasa de 2x — si crece mas se desborda y se corre del
        // centro. toque 1: crece a 1.5x. toque 2: llega a 2x con destello de
        // cristal. toque 3 en adelante: ya no crece — sale un modal que le
        // explica a la persona que tiene que apretar seguir leyendo.
        if (btnSidebarRead) {
            // tope inteligente: jamas mas ancha que la pantalla — se mide la
            // pildora en su tamano natural y el inflado maximo es el que cabe
            // con 12px de margen a cada lado (o 2x, lo que llegue primero)
            if (!window._infladoTope) {
                // medicion unica y exacta: sin transicion para no medir a media animacion
                const tr = btnSidebarRead.style.transition;
                btnSidebarRead.style.transition = 'none';
                btnSidebarRead.style.setProperty('--inflado-lectura', 1);
                const anchoNatural = btnSidebarRead.getBoundingClientRect().width;
                window._infladoTope = Math.max(1, Math.min(2, (window.innerWidth - 24) / anchoNatural));
                btnSidebarRead.style.transition = tr;
            }
            const tope = window._infladoTope;
            const paso1 = Math.min(1.18, tope);
            const paso2 = Math.min(1.32, tope);
            if (toquesBloqueados === 1) {
                btnSidebarRead.style.setProperty('--inflado-lectura', paso1);
            } else if (toquesBloqueados === 2) {
                btnSidebarRead.style.setProperty('--inflado-lectura', paso2);
                btnSidebarRead.classList.remove('destello-cristal');
                void btnSidebarRead.offsetWidth; // reinicia la animacion
                btnSidebarRead.classList.add('destello-cristal');
            } else {
                btnSidebarRead.style.setProperty('--inflado-lectura', Math.min(1.32, tope));
                mostrarAvisoSeguirLeyendo();
            }
        }
        try { if (navigator.vibrate) navigator.vibrate([35, 50, 35]); } catch(e) {}
        return;
    }
    if (btnNextFloat) btnNextFloat.classList.remove('siguiente-invita');
    if (currentStepIndex < logicalSteps.length - 1) {
        currentStepIndex++;
        updateUI();
        
        if (currentStepIndex === logicalSteps.length - 1 && !runCompleted) {
            runCompleted = true;
            checkAndPromptProgress();
        }
    } else {
        if (currentDevotion === 'misericordia') {
            if(sangreAguaModal) sangreAguaModal.show();
        } else {
            if(completionModal) completionModal.show();
        }
    }
}

function checkAndPromptProgress() {
    let currentCount, currentGoal, nextAsk;

    if (currentDevotion === 'misericordia') {
        completedCountMisericordia++;
        localStorage.setItem('misericordia_count', completedCountMisericordia);
        currentCount = completedCountMisericordia;
        currentGoal = userGoalMisericordia;
        nextAsk = nextAskMisericordia;
    } else if (currentDevotion === 'rosario') {
        completedCountRosario++;
        localStorage.setItem('rosario_count', completedCountRosario);
        currentCount = completedCountRosario;
        currentGoal = userGoalRosario;
        nextAsk = nextAskRosario;
    } else {
        completedCountNino++;
        localStorage.setItem('nino_count', completedCountNino);
        currentCount = completedCountNino;
        currentGoal = userGoalNino;
        nextAsk = nextAskNino;
    }
    
    updateProgressUI();

    if (currentCount >= nextAsk) {
        if(progressResetModal) progressResetModal.show();
    }
}

window.keepProgress = function() {
    if(progressResetModal) progressResetModal.hide();
    if(progressConfirmModal) progressConfirmModal.hide();
    
    if (currentDevotion === 'misericordia') {
        nextAskMisericordia = completedCountMisericordia + 30;
        localStorage.setItem('misericordia_next_ask', nextAskMisericordia);
    } else if (currentDevotion === 'rosario') {
        nextAskRosario = completedCountRosario + 30;
        localStorage.setItem('rosario_next_ask', nextAskRosario);
    } else {
        nextAskNino = completedCountNino + 30;
        localStorage.setItem('nino_next_ask', nextAskNino);
    }
    
    showCompletion();
};

window.confirmProgressReset = function() {
    if(progressResetModal) progressResetModal.hide();
    if(progressConfirmModal) progressConfirmModal.show();
};

window.executeProgressReset = function() {
    if(progressConfirmModal) progressConfirmModal.hide();
    
    if (currentDevotion === 'misericordia') {
        completedCountMisericordia = 0;
        nextAskMisericordia = userGoalMisericordia;
        localStorage.setItem('misericordia_count', 0);
        localStorage.setItem('misericordia_next_ask', nextAskMisericordia);
    } else if (currentDevotion === 'rosario') {
        completedCountRosario = 0;
        nextAskRosario = userGoalRosario;
        localStorage.setItem('rosario_count', 0);
        localStorage.setItem('rosario_next_ask', nextAskRosario);
    } else {
        completedCountNino = 0;
        nextAskNino = userGoalNino;
        localStorage.setItem('nino_count', 0);
        localStorage.setItem('nino_next_ask', nextAskNino);
    }
    
    updateProgressUI();
    showCompletion();
};


// --- modal elegante de progreso ---
let progresoModalObj = null;
let entradaCatModalObj = null;

function metaActual() {
    return currentDevotion === 'misericordia' ? userGoalMisericordia : (currentDevotion === 'rosario' ? userGoalRosario : userGoalNino);
}
function conteoActual() {
    return currentDevotion === 'misericordia' ? completedCountMisericordia : (currentDevotion === 'rosario' ? completedCountRosario : completedCountNino);
}

window.abrirModalProgreso = function() {
    const el = document.getElementById('progresoModal');
    if (!el) return;
    if (!progresoModalObj) progresoModalObj = new bootstrap.Modal(el);
    const cnt = document.getElementById('progreso-modal-count');
    if (cnt) cnt.textContent = conteoActual();
    pintarMetaElegida();
    cancelarResetProgreso();
    progresoModalObj.show();
};

function pintarMetaElegida() {
    const meta = metaActual();
    document.querySelectorAll('.prog-meta-btn').forEach((b) => {
        const activa = parseInt(b.dataset.meta, 10) === meta;
        b.classList.toggle('prog-meta-activa', activa);
    });
}

window.elegirMeta = function(n) {
    if (currentDevotion === 'misericordia') {
        userGoalMisericordia = n; nextAskMisericordia = n;
        localStorage.setItem('misericordia_goal', n);
        localStorage.setItem('misericordia_next_ask', n);
    } else if (currentDevotion === 'rosario') {
        userGoalRosario = n; nextAskRosario = n;
        localStorage.setItem('rosario_goal', n);
        localStorage.setItem('rosario_next_ask', n);
    } else {
        userGoalNino = n; nextAskNino = n;
        localStorage.setItem('nino_goal', n);
        localStorage.setItem('nino_next_ask', n);
    }
    updateProgressUI();
    pintarMetaElegida();
};

window.resetearProgresoPaso1 = function() {
    const p1 = document.getElementById('progreso-reset-paso1');
    const p2 = document.getElementById('progreso-reset-paso2');
    if (p2) p2.classList.add('d-none');
    if (p1) p1.classList.remove('d-none');
};

window.resetearProgresoPaso2 = function() {
    const p1 = document.getElementById('progreso-reset-paso1');
    const p2 = document.getElementById('progreso-reset-paso2');
    if (p1) p1.classList.add('d-none');
    if (p2) p2.classList.remove('d-none');
};

window.cancelarResetProgreso = function() {
    const p1 = document.getElementById('progreso-reset-paso1');
    const p2 = document.getElementById('progreso-reset-paso2');
    if (p1) p1.classList.add('d-none');
    if (p2) p2.classList.add('d-none');
};

window.ejecutarResetDesdeModal = function() {
    cancelarResetProgreso();
    if (progresoModalObj) progresoModalObj.hide();
    executeProgressReset();
};

// --- modal de entrada al catecismo ---
window.mostrarEntradaCatecismo = function() {
    const el = document.getElementById('entradaCatecismoModal');
    if (!el) { if (typeof abrirCatecismo === 'function') abrirCatecismo(); return; }
    if (!entradaCatModalObj) entradaCatModalObj = new bootstrap.Modal(el);
    const msg = document.getElementById('entrada-catecismo-msg');
    let hay = null;
    try { hay = JSON.parse(localStorage.getItem('cat_marcador_v1')); } catch (e) {}
    if (msg) {
        msg.innerHTML = (hay && hay.num)
            ? '¿Querés abrir el Catecismo?<br><strong>Tu lectura continuará exactamente en el numeral ' + hay.num + '</strong>, donde la dejaste por última vez.'
            : '¿Querés abrir el Catecismo?<br>Comenzarás desde el índice de capítulos.';
    }
    entradaCatModalObj.show();
};

// --- entrada a la biblia: abre directo — el lector reanuda solo en el marcador ---
// --- misterio del dia segun el calendario tradicional del santo rosario ---
// gozosos: lunes y sabado | dolorosos: martes y viernes | gloriosos: miercoles y domingo | luminosos: jueves
window.misterioDelDia = function() {
    const dia = new Date().getDay();  // 0 domingo ... 6 sabado
    if (dia === 1 || dia === 6) return { nombre: 'Misterios Gozosos', dias: 'lunes y sábado', hoy: true };
    if (dia === 2 || dia === 5) return { nombre: 'Misterios Dolorosos', dias: 'martes y viernes', hoy: true };
    if (dia === 0 || dia === 3) return { nombre: 'Misterios Gloriosos', dias: 'miércoles y domingo', hoy: true };
    return { nombre: 'Misterios Luminosos', dias: 'jueves', hoy: true };
};

window.pintarTituloMisterio = function() {
    const el = document.getElementById('titulo-misterio-dia');
    if (!el) return;
    const m = misterioDelDia();
    el.innerHTML = '<span class="misterio-nombre">' + m.nombre + '</span><span class="misterio-dias">' + m.dias + '</span>';
};

window.mostrarEntradaBiblia = function() {
    if (typeof abrirBiblia === 'function') abrirBiblia();
};

window.confirmarEntradaCatecismo = function() {
    if (entradaCatModalObj) entradaCatModalObj.hide();
    if (typeof abrirCatecismo === 'function') abrirCatecismo();
};



window.toggleDonacion = function() {
    const cuerpo = document.getElementById('donacion-cuerpo');
    const flecha = document.getElementById('donacion-flecha');
    if (!cuerpo) return;
    const abierto = !cuerpo.classList.contains('d-none');
    cuerpo.classList.toggle('d-none', abierto);
    if (flecha) flecha.className = 'bi ' + (abierto ? 'bi-chevron-down' : 'bi-chevron-up') + ' ms-1 small';
};

window.copiarSinpe = function(btn) {
    const num = '50686227500';
    const aviso = document.getElementById('sinpe-copiado');
    const mostrar = () => { if (aviso) { aviso.style.visibility = 'visible'; setTimeout(() => { aviso.style.visibility = 'hidden'; }, 1800); } };
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(num).then(mostrar).catch(() => mostrar());
    } else { mostrar(); }
};

function handlePrev() {
    if (currentStepIndex > 0) {
        currentStepIndex--;
        updateUI();
    }
}

window.resetDecenario = function() {
    currentStepIndex = 0;
    runCompleted = false;
    if (typeof renderRosary === 'function') renderRosary();
    updateUI();
}

window.showCompletion = function() {
    if(sangreAguaModal) sangreAguaModal.hide();
    if(completionModal) completionModal.show();
};

if(btnNextFloat) btnNextFloat.addEventListener('click', handleNext);

// abrir la lectura (librito azul o el modal de oracion completa) libera la flecha
// visor de imagen completa — tocar la imagen de la lectura la abre grande
(function() {
    const imgLectura = document.getElementById('fullPrayerImg');
    const visor = document.getElementById('visor-imagen');
    const visorImg = document.getElementById('visor-img');
    if (!imgLectura || !visor) return;
    imgLectura.addEventListener('click', function() {
        visorImg.src = imgLectura.src;
        visor.style.display = 'flex';
    });
    visor.addEventListener('click', function() {
        visor.style.display = 'none';
    });
})();

const modalLectura = document.getElementById('fullPrayerModal');
if (modalLectura) modalLectura.addEventListener('show.bs.modal', marcarLecturaHecha);

// la manita se apaga en cuanto se abre cualquier modal del decenario (menu,
// ajustes, oraciones) y se reevalua al cerrar (orden literal 2026-12-30)
document.addEventListener('show.bs.modal', function() { sincronizarManitaGuia(false); }, true);
document.addEventListener('hidden.bs.modal', function() {
    if (lecturaPendiente) sincronizarManitaGuia(true);
}, true);
// al cerrar la oracion de un paso obligatorio, la flecha de avanzar parpadea
// invitando a seguir — se apaga sola al avanzar (orden literal 2026-12-30)
if (modalLectura) modalLectura.addEventListener('hidden.bs.modal', () => {
    const paso = logicalSteps[currentStepIndex];
    if (paso && esLecturaObligatoria(paso) && btnNextFloat) {
        btnNextFloat.classList.add('siguiente-invita');
    }
});
if(btnPrevFloat) btnPrevFloat.addEventListener('click', handlePrev);

window.addEventListener('resize', () => {
    if (typeof renderRosary === 'function') renderRosary();
    updateUI();
});
pintarTituloMisterio();
