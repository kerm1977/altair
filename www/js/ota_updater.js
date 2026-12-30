// ==============================================================================
// ARCHIVO: www/js/ota_updater.js
// ROL: Sistema de Actualizaciones Automáticas (OTA) interactivo
// CANAL: el de la matriz AppFactory — ota_watch.py sirve /bundle.zip y /stamp.json
// en la PC y empuja por TribalFtp. SQLite es la unica base de datos;
// PocketBase quedo extirpado (reconstruido por orden literal Kenneth 2026-12-27)
// ==============================================================================

let globalUpdateData = null;

// ---------------- utilidades del canal matriz ----------------
function otaUrlGuardada() {
    try { return localStorage.getItem('af_ota_url'); } catch (e) { return null; }
}
function otaBaseDe(url) {
    return String(url || '').replace(/\/bundle\.zip.*$/, '');
}
function otaUpdater() {
    return window.Capacitor && window.Capacitor.Plugins &&
        window.Capacitor.Plugins.CapacitorUpdater;
}

// ---- canal remoto: GitHub releases — cualquier dispositivo, cualquier red ----
const REMOTO_STAMP = 'https://github.com/kerm1977/altair/releases/download/ota/stamp.json';
const REMOTO_BUNDLE = 'https://github.com/kerm1977/altair/releases/download/ota/bundle.zip';

async function consultarSelloRemoto() {
    const H = window.Capacitor && window.Capacitor.Plugins &&
        window.Capacitor.Plugins.CapacitorHttp;
    try {
        if (H && H.get) {
            const r = await H.get({ url: REMOTO_STAMP, connectTimeout: 7000, readTimeout: 7000 });
            let d = r && r.data;
            if (typeof d === 'string') { try { d = JSON.parse(d); } catch (x) { d = null; } }
            return d;
        }
        const ctrl = new AbortController();
        const to = setTimeout(() => ctrl.abort(), 7000);
        const r = await fetch(REMOTO_STAMP, { signal: ctrl.signal, cache: 'no-store' });
        clearTimeout(to);
        if (!r.ok) return null;
        return await r.json();
    } catch (e) {
        return null;
    }
}

// Consulta el sello del PC: el mismo /stamp.json que vigila ota.js
async function consultarSelloPC() {
    const url = otaUrlGuardada();
    if (!url) return null;
    const base = otaBaseDe(url);
    const H = window.Capacitor && window.Capacitor.Plugins &&
        window.Capacitor.Plugins.CapacitorHttp;
    // en la app nativa se usa CapacitorHttp (atraviesa sin CORS); en navegador, fetch
    if (H && H.get) {
        const r = await H.get({ url: base + '/stamp.json' });
        let d = r && r.data;
        if (typeof d === 'string') { try { d = JSON.parse(d); } catch (x) { d = null; } }
        return d;
    }
    const r = await fetch(base + '/stamp.json');
    if (!r.ok) throw new Error('stamp inalcanzable');
    return await r.json();
}

async function verificarActualizacionesOTA() {
    const btnCheck = document.getElementById('btn-check-update');
    const iconCheck = document.getElementById('icon-check-update');
    const textCheck = document.getElementById('text-check-update');
    const badgeUpdate = document.getElementById('badge-update-available');

    try {
        // 1. EL ANTIDOTO AL BUCLE: notificar que la app arranco bien (anti-rollback)
        if (otaUpdater()) {
            try {
                await Capacitor.Plugins.CapacitorUpdater.notifyAppReady();
                console.log("✅ App viva y lista. Rollback de seguridad desactivado.");
            } catch (e) {
                console.warn("No se requirió notificar notifyAppReady:", e);
            }
        }

        if (!btnCheck) return;

        // 2. Mensaje de exito si acabamos de actualizar
        const justUpdatedVersion = localStorage.getItem('just_updated');
        if (justUpdatedVersion) {
            localStorage.removeItem('just_updated');

            const exitoDiv = document.createElement('div');
            exitoDiv.className = 'position-fixed top-0 start-50 translate-middle-x mt-4 bg-success text-white px-4 py-3 rounded shadow-lg text-center fw-bold';
            exitoDiv.style.zIndex = "9999";
            exitoDiv.innerHTML = `<i class="bi bi-check-circle-fill fs-4 d-block mb-1"></i> ¡Éxito!<br>La versión ${justUpdatedVersion} se instaló correctamente.`;
            document.body.appendChild(exitoDiv);

            setTimeout(() => {
                exitoDiv.style.transition = "opacity 0.8s ease";
                exitoDiv.style.opacity = "0";
                setTimeout(() => exitoDiv.remove(), 800);
            }, 5000);
        }

        if (!otaUpdater()) {
            btnCheck.disabled = true;
            textCheck.innerText = "Solo en App Móvil";
            iconCheck.className = 'bi bi-phone';
            return;
        }

        // 3. El canal remoto no necesita nada guardado; el LAN usa la URL del PC si existe
        const urlBundle = otaUrlGuardada();

        // 4. Canal remoto primero (internet, cualquier red) — LAN de respaldo
        let sello = await consultarSelloRemoto();
        let urlElegida = REMOTO_BUNDLE;
        let esRemoto = true;
        if (!sello || !sello.ts) {
            sello = await consultarSelloPC();
            urlElegida = otaUrlGuardada();
            esRemoto = false;
        }
        if (!sello || !sello.ts) throw new Error("No hay paquete OTA servido (ni remoto ni PC).");

        const versionServidor = String(sello.ts).trim();

        // 5. Version real = el sello del paquete que ESTA CORRIENDO ahora mismo
        // (window.AF_OTA.ts lo graba ota_stamp.js dentro de cada bundle) — esta es
        // la verdad absoluta: ni registros pegados ni estados internos del motor.
        // los registros viejos solo sirven de respaldo si el sello no existe (2026-12-30)
        let versionLocal = (window.AF_OTA && window.AF_OTA.ts) ? String(window.AF_OTA.ts).trim() : '';
        if (!versionLocal) {
            versionLocal = localStorage.getItem('installed_version') || '0.0.0';
            try {
                const estado = await Capacitor.Plugins.CapacitorUpdater.current();
                if (estado && estado.bundle && estado.bundle !== 'builtin' && typeof estado.bundle === 'string') {
                    versionLocal = estado.bundle.trim();
                    localStorage.setItem('installed_version', versionLocal);
                }
            } catch (e) {
                if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.CapacitorUpdater) console.warn("No se pudo leer el estado interno de CapacitorUpdater", e);
            }
        }

        // 6. Comparar: hay version nueva en la PC?
        if (versionServidor !== versionLocal) {
            globalUpdateData = {
                version: versionServidor,
                url: esRemoto ? REMOTO_BUNDLE : urlBundle,
                sha: sello.sha || ''
            };

            btnCheck.disabled = false;
            btnCheck.classList.replace('btn-outline-dark', 'btn-success');
            iconCheck.className = 'bi bi-cloud-arrow-down-fill text-white';
            textCheck.innerText = `¡Instalar versión ${versionServidor}!`;

            btnCheck.setAttribute('data-bs-toggle', 'modal');
            btnCheck.setAttribute('data-bs-target', '#updateAppModal');

            if (badgeUpdate) badgeUpdate.classList.remove('d-none');
            return;
        }

        // 7. Ya esta al dia
        btnCheck.disabled = true;
        btnCheck.classList.remove('btn-success');
        btnCheck.classList.add('btn-outline-dark');
        btnCheck.removeAttribute('data-bs-toggle');
        btnCheck.removeAttribute('data-bs-target');
        iconCheck.className = 'bi bi-check-circle-fill text-success';
        textCheck.innerText = "App actualizada al día";
        if (badgeUpdate) badgeUpdate.classList.add('d-none');

    } catch (error) {
        console.error("❌ Error en OTA:", error);
        if (btnCheck) {
            btnCheck.disabled = true;
            iconCheck.className = 'bi bi-wifi-off text-danger';
            textCheck.innerText = "Servidor OTA inalcanzable";
            if (badgeUpdate) badgeUpdate.classList.add('d-none');
        }
    }
}

async function descargarActualizacionDirecta() {
    if (!globalUpdateData) return;

    const btnCheck = document.getElementById('btn-check-update');
    const btnDownloadModal = document.getElementById('btn-download-update');
    const btnLater = document.getElementById('btn-later-update');
    const progressContainer = document.getElementById('update-progress-container');
    const progressBar = document.getElementById('update-progress-bar');
    const progressText = document.getElementById('update-progress-text');

    if (btnCheck) btnCheck.disabled = true;
    if (btnDownloadModal) {
        btnDownloadModal.disabled = true;
        btnDownloadModal.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span> Procesando...`;
    }
    if (btnLater) btnLater.classList.add('d-none');
    if (progressContainer) progressContainer.classList.remove('d-none');
    if (progressBar) {
        progressBar.style.width = '0%';
        progressBar.innerText = '0%';
        progressBar.classList.remove('bg-danger');
        progressBar.classList.add('bg-success');
    }

    try {
        const CapacitorUpdater = Capacitor.Plugins.CapacitorUpdater;

        CapacitorUpdater.addListener('download', (info) => {
            const porcentaje = Math.min(100, Math.max(0, Math.round(info.percent))) || 0;

            if (progressBar) {
                progressBar.style.width = `${porcentaje}%`;
                progressBar.innerText = `${porcentaje}%`;
            }
            if (progressText) {
                progressText.innerText = `Descargando actualización: ${porcentaje}%`;
            }
        });

        // el bundle lo sirve ota_watch.py de la matriz en la PC
        if (progressText) progressText.innerText = "Conectando con la PC...";

        const versionDescargada = await CapacitorUpdater.download({
            url: globalUpdateData.url,
            version: globalUpdateData.version,
            checksum: globalUpdateData.sha || ''
        });

        if (progressText) progressText.innerText = "¡Descarga completa! Instalando...";
        if (progressBar) {
            progressBar.classList.remove('progress-bar-animated');
            progressBar.style.width = '100%';
            progressBar.innerText = "100%";
        }

        localStorage.setItem('installed_version', globalUpdateData.version);
        localStorage.setItem('just_updated', globalUpdateData.version);

        await CapacitorUpdater.set({ id: versionDescargada.id });

    } catch (err) {
        console.error("Error al actualizar:", err);
        if (btnDownloadModal) {
            btnDownloadModal.disabled = false;
            btnDownloadModal.innerHTML = `<i class="bi bi-arrow-repeat me-1"></i> Reintentar Descarga`;
        }
        if (progressText) progressText.innerText = "Fallo en la descarga. Revisa que la PC esté en la misma red WiFi.";
        if (progressBar) progressBar.classList.replace('bg-success', 'bg-danger');
        if (btnLater) btnLater.classList.remove('d-none');
    }
}

// Exponer la funcion para poder llamarla desde el HTML
window.descargarActualizacionDirecta = descargarActualizacionDirecta;

// EJECUCION SEGURA: DOMContentLoaded asegura que la app evite el Rollback al arrancar
document.addEventListener('DOMContentLoaded', () => {
    verificarActualizacionesOTA();

    const btnDescargaModal = document.getElementById('btn-download-update');
    if (btnDescargaModal) {
        const nuevoBtn = btnDescargaModal.cloneNode(true);
        btnDescargaModal.parentNode.replaceChild(nuevoBtn, btnDescargaModal);
        nuevoBtn.addEventListener('click', descargarActualizacionDirecta);
    }
});

// Respaldo de inicializacion
document.addEventListener('deviceready', () => {
    verificarActualizacionesOTA();
}, false);

// Volver a chequear si abren el modal de ajustes
const settingsModalEl_ota = document.getElementById('settingsModal');
if (settingsModalEl_ota) {
    settingsModalEl_ota.addEventListener('show.bs.modal', () => {
        verificarActualizacionesOTA();
    });
}
