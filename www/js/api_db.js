// ==============================================================================
// ARCHIVO: www/js/api_db.js
// ROL: Controlador de API y Sesiones (Frontend) — SQLite UNICA base de datos
// PocketBase extirpado por completo (orden literal Kenneth 2026-12-27):
// la persistencia vive en el servidor sync de la matriz (SQLite real, puerto 19706)
// ==============================================================================

console.log("🚀 Iniciando api_db.js (modo SQLite exclusivo)...");

// La base de datos unica: el sync server SQLite de la PC.
// En el telefono (Capacitor) la sesion vive solo en el dispositivo.
// hostSync: el servidor SQLite vive en la PC — en el telefono 127.0.0.1 es el
// telefono mismo, asi que en nativo se deriva del canal OTA (af_ota_url) que
// ya conoce la IP de la PC. En navegador/PC queda 127.0.0.1.
function hostSync() {
  try {
    const esNativo = !!(window.Capacitor && window.Capacitor.Plugins);
    if (esNativo) {
      const url = localStorage.getItem('af_ota_url') || '';
      const m = url.match(/^https?:\/\/([^:/]+)/);
      if (m) return 'http://' + m[1] + ':19706';
    }
  } catch (e) {}
  return 'http://127.0.0.1:19706';
}
const SYNC_URL = hostSync();
// Variable de compatibilidad: el chequeador de conexion la usa para el latido
const POCKETBASE_URL = SYNC_URL;

const apiDb = {

    // ==========================================
    // NUCLEO SQLite: lectura y escritura de documentos
    // ==========================================

    _leerTodo: async function () {
        const r = await fetch(SYNC_URL + '/api/sync/all');
        if (!r.ok) throw new Error('sync no responde');
        return await r.json();
    },

    _poner: async function (store, id, data) {
        await fetch(SYNC_URL + '/api/sync/put', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ store: store, id: id, data: data })
        });
    },

    _sha256: async function (texto) {
        const data = new TextEncoder().encode(texto);
        const buf = await crypto.subtle.digest('SHA-256', data);
        return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    },

    // ==========================================
    // GESTION DE SESIONES
    // ==========================================

    guardarSesion: function (token, usuario) {
        localStorage.setItem('jwt_token', token);
        localStorage.setItem('usuario', JSON.stringify(usuario));
    },

    obtenerToken: function () {
        return localStorage.getItem('jwt_token');
    },

    obtenerUsuario: function () {
        const usu = localStorage.getItem('usuario');
        return usu ? JSON.parse(usu) : null;
    },

    cerrarSesion: function () {
        localStorage.removeItem('jwt_token');
        localStorage.removeItem('usuario');
        if (typeof window.cargarVista === 'function') {
            window.cargarVista('login', 'Login');
        } else {
            window.location.reload();
        }
    },

    estaAutenticado: function () {
        return this.obtenerToken() !== null || localStorage.getItem('usuario') !== null;
    },

    // ==========================================
    // AUTENTICACION SQLite
    // ==========================================

    login: async function (email, password) {
        try {
            const hash = await this._sha256(password);
            const todo = await this._leerTodo();
            const usuarios = (todo && todo.usuarios) || {};
            const doc = usuarios[email];
            if (!doc) {
                return { exito: false, error: 'No existe una cuenta con ese correo.' };
            }
            if (doc.passHash !== hash) {
                return { exito: false, error: 'Contraseña incorrecta.' };
            }
            if (doc.estado === 'inactivo') {
                return { exito: false, error: 'Tu cuenta está inactiva o bloqueada.' };
            }
            const token = 'sqlite-' + Date.now().toString(36);
            this.guardarSesion(token, doc);
            return { exito: true, usuario: doc };
        } catch (error) {
            // sin servidor sync disponible: sesion local de emergencia si ya existia
            const previo = this.obtenerUsuario();
            if (previo && previo.email === email) {
                const hash = await this._sha256(password);
                if (previo.passHash === hash) {
                    return { exito: true, usuario: previo };
                }
            }
            return { exito: false, error: 'La base de datos SQLite no está disponible.' };
        }
    },

    registro: async function (nombre, email, password) {
        try {
            const todo = await this._leerTodo();
            const usuarios = (todo && todo.usuarios) || {};
            if (usuarios[email]) {
                return { exito: false, error: 'Ese correo ya tiene una cuenta.' };
            }
            const hash = await this._sha256(password);
            const doc = {
                email: email, nombre: nombre, passHash: hash,
                estado: 'activo', creado: new Date().toISOString()
            };
            await this._poner('usuarios', email, doc);
            return await this.login(email, password);
        } catch (error) {
            return { exito: false, error: 'La base de datos SQLite no está disponible.' };
        }
    },

    // ==========================================
    // BIOMETRIA NATIVA (Huella / FaceID) — solo en el APK
    // ==========================================

    biometria: {
        verificarDisponibilidad: async function () {
            try {
                if (!window.Capacitor || !window.Capacitor.Plugins.NativeBiometric) return false;
                const result = await window.Capacitor.Plugins.NativeBiometric.isAvailable();
                return result.isAvailable;
            } catch (e) {
                return false;
            }
        },

        guardarCredenciales: async function (email, password) {
            try {
                if (!window.Capacitor || !window.Capacitor.Plugins.NativeBiometric) return;
                await window.Capacitor.Plugins.NativeBiometric.setCredentials({
                    username: email,
                    password: password,
                    server: 'com.titan.app'
                });
            } catch (e) { }
        },

        eliminarCredenciales: async function () {
            try {
                if (!window.Capacitor || !window.Capacitor.Plugins.NativeBiometric) return;
                await window.Capacitor.Plugins.NativeBiometric.deleteCredentials({
                    server: 'com.titan.app'
                });
            } catch (e) { }
        },

        iniciarSesion: async function () {
            try {
                if (!window.Capacitor || !window.Capacitor.Plugins.NativeBiometric) {
                    return { exito: false, error: 'Biometría no soportada en este dispositivo.' };
                }
                const credentials = await window.Capacitor.Plugins.NativeBiometric.getCredentials({
                    server: 'com.titan.app',
                    reason: 'Usa tu huella dactilar para acceder de forma segura',
                    title: 'Autenticación Biométrica',
                    subtitle: 'Confirma tu identidad para ingresar'
                });
                if (credentials && credentials.username && credentials.password) {
                    return await apiDb.login(credentials.username, credentials.password);
                }
                return { exito: false, error: 'No se encontraron credenciales previas guardadas.' };
            } catch (e) {
                return { exito: false, error: 'Lector cancelado o huella no reconocida.' };
            }
        }
    }
};

// ==========================================
// CONTROLADOR DE UI GLOBAL PARA LOGIN
// ==========================================

window.togglePassword = function (inputId = 'login-password', iconId = 'icono-ojo-login') {
    const passwordInput = document.getElementById(inputId);
    const icon = document.getElementById(iconId);

    if (passwordInput && icon) {
        if (passwordInput.type === 'password') {
            passwordInput.type = 'text';
            icon.classList.remove('bi-eye-slash');
            icon.classList.add('bi-eye');
        } else {
            passwordInput.type = 'password';
            icon.classList.remove('bi-eye');
            icon.classList.add('bi-eye-slash');
        }
    }
};

window.cargarCredencialesGuardadas = function () {
    const credenciales = localStorage.getItem('credenciales_guardadas');
    if (credenciales) {
        try {
            const data = JSON.parse(credenciales);
            const emailInput = document.getElementById('login-email');
            const passwordInput = document.getElementById('login-password');
            const recordarCheckbox = document.getElementById('login-recordar');

            if (emailInput && passwordInput && recordarCheckbox) {
                emailInput.value = data.email || '';
                passwordInput.value = data.password || '';
                recordarCheckbox.checked = true;
            }
        } catch (e) { }
    }
};

window.procesarLoginUI = async function (event) {
    if (event) event.preventDefault();

    const email = document.getElementById('login-email')?.value;
    const password = document.getElementById('login-password')?.value;
    const recordarCheckbox = document.getElementById('login-recordar');
    const errorDiv = document.getElementById('login-error');
    const btnText = document.getElementById('login-text') || document.getElementById('btn-login-submit');
    const btnSpinner = document.getElementById('login-spinner');
    const btnLogin = document.getElementById('btn-login') || document.getElementById('btn-login-submit');

    if (!email || !password) {
        if (errorDiv) {
            errorDiv.textContent = 'Por favor ingresa tu correo y contraseña.';
            errorDiv.classList.remove('d-none');
        }
        return;
    }

    if (errorDiv) errorDiv.classList.add('d-none');
    if (btnLogin) btnLogin.disabled = true;
    if (btnSpinner) btnSpinner.classList.remove('d-none');
    if (btnText && btnText.tagName === 'SPAN') btnText.innerText = 'INGRESANDO...';

    const resultado = await apiDb.login(email, password);

    if (btnLogin) btnLogin.disabled = false;
    if (btnSpinner) btnSpinner.classList.add('d-none');
    if (btnText && btnText.tagName === 'SPAN') btnText.innerText = 'INGRESAR AL SISTEMA';

    if (resultado.exito) {
        if (recordarCheckbox && recordarCheckbox.checked) {
            localStorage.setItem('credenciales_guardadas', JSON.stringify({ email, password }));
            await apiDb.biometria.guardarCredenciales(email, password);
        } else {
            localStorage.removeItem('credenciales_guardadas');
            await apiDb.biometria.eliminarCredenciales();
        }

        if (window.mostrarNotificacion) window.mostrarNotificacion(`¡Bienvenido, ${resultado.usuario.nombre || 'Usuario'}!`, 'success');

        if (typeof window.cargarVista === 'function') {
            window.cargarVista('inicio', 'Inicio');
        } else {
            window.location.reload();
        }
    } else {
        if (errorDiv) {
            errorDiv.textContent = resultado.error || 'Error al iniciar sesión.';
            errorDiv.classList.remove('d-none');
        }
    }
};

window.procesarLoginBiometrico = async function () {
    const errorDiv = document.getElementById('login-error');
    if (errorDiv) errorDiv.classList.add('d-none');

    const resultado = await apiDb.biometria.iniciarSesion();

    if (resultado.exito) {
        if (window.mostrarNotificacion) window.mostrarNotificacion('¡Identidad verificada, bienvenido!', 'success');
        if (typeof window.cargarVista === 'function') {
            window.cargarVista('inicio', 'Inicio');
        } else {
            window.location.reload();
        }
    } else {
        if (errorDiv) {
            errorDiv.textContent = resultado.error || 'Lector cancelado o huella no reconocida.';
            errorDiv.classList.remove('d-none');
        }
    }
};

// ==========================================
// CONFIGURACION DE VISIBILIDAD DE BIOMETRIA
// ==========================================

document.head.insertAdjacentHTML('beforeend', '<style>body.ocultar-biometria #btn-bio-login { display: none !important; }</style>');

if (localStorage.getItem('mostrar_biometria') === 'false') {
    document.body.classList.add('ocultar-biometria');
}

window.toggleBiometriaUI = function () {
    const estadoActual = localStorage.getItem('mostrar_biometria') !== 'false';
    const nuevoEstado = !estadoActual;
    localStorage.setItem('mostrar_biometria', nuevoEstado);

    if (nuevoEstado) {
        document.body.classList.remove('ocultar-biometria');
        if (window.mostrarNotificacion) window.mostrarNotificacion('Botón de biometría visible', 'success');
    } else {
        document.body.classList.add('ocultar-biometria');
        if (window.mostrarNotificacion) window.mostrarNotificacion('Botón de biometría oculto', 'info');
    }

    window.actualizarTextoBotonBiometria();
};

window.actualizarTextoBotonBiometria = function () {
    const btn = document.getElementById('btn-toggle-biometria-ajustes');
    if (btn) {
        const estado = localStorage.getItem('mostrar_biometria') !== 'false';
        if (estado) {
            btn.innerHTML = `
                <div class="card-body d-flex align-items-center p-3">
                    <div class="bg-success text-white rounded-circle p-3 me-3 d-flex align-items-center justify-content-center shadow-sm">
                         <i class="bi bi-fingerprint fs-4"></i>
                    </div>
                    <div>
                        <h6 class="fw-bold mb-1 text-dark">Biometría en Login</h6>
                        <small class="text-success fw-bold">Visible (Toque para ocultar)</small>
                    </div>
                    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" fill="currentColor" class="text-success ms-auto" viewBox="0 0 16 16">
                        <path d="M5 3a5 5 0 0 0 0 10h6a5 5 0 0 0 0-10H5zm6 9a4 4 0 1 1 0-8 4 4 0 0 1 0 8z"/>
                    </svg>
                </div>
            `;
        } else {
            btn.innerHTML = `
                <div class="card-body d-flex align-items-center p-3">
                    <div class="bg-secondary text-white rounded-circle p-3 me-3 d-flex align-items-center justify-content-center shadow-sm">
                         <i class="bi bi-fingerprint fs-4"></i>
                    </div>
                    <div>
                        <h6 class="fw-bold mb-1 text-dark">Biometría en Login</h6>
                        <small class="text-muted fw-bold">Oculta (Toque para mostrar)</small>
                    </div>
                    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" fill="currentColor" class="text-secondary ms-auto" viewBox="0 0 16 16">
                        <path d="M11 3a5 5 0 0 0 0 10h-6a5 5 0 0 0 0-10h6zm-6 9a4 4 0 1 1 0-8 4 4 0 0 1 0 8z"/>
                    </svg>
                </div>
            `;
        }
    }
};

window.apiDb = apiDb;
