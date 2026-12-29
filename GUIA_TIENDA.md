# Guía para publicar en Google Play — Divina Misericordia

## Una sola vez: preparar la PC

1. **Node.js LTS 22+** instalado (nodejs.org — botón verde grande).
1b. **JDK 21** instalado — los complementos actuales lo exigen. Temurin gratis:
   adoptium.net → elegir versión 21 LTS → instalador Windows. Después reiniciar la terminal.
2. **Clonar el proyecto completo** en una carpeta de compilación (una sola vez):

   ```
   git clone https://github.com/kerm1977/altair %USERPROFILE%\Documents\appfactory\tienda_build
   ```

3. **Descifrar la llave de firma** — el respaldo cifrado está en el repo (`android/firma_tienda_backup.enc`).
   En la terminal de la carpeta `tienda_build`:

   ```
   openssl enc -d -aes-256-cbc -pbkdf2 -in android\firma_tienda_backup.enc -out %USERPROFILE%\Documents\appfactory\firma_tienda_divina_misericordia.jks -pass pass:CLAVE-MAESTRA
   ```

   (la CLAVE-MAESTRA te la dio Devin por el chat — guardala en papel, nunca en el repo)

   Si Windows no tiene openssl: viene con git — `C:\Program Files\Git\usr\bin\openssl.exe`.

4. **Crear `android\firma_tienda.properties`** copiando el `.ejemplo` y poniendo las claves
   (también entregadas por chat). Este archivo está en .gitignore — jamás se sube.

5. **Instalar dependencias** una sola vez, en la raíz de `tienda_build`:

   ```
   npm install --legacy-peer-deps
   ```

## Cada vez que querrás subir una versión a la tienda

```
cd %USERPROFILE%\Documents\appfactory\tienda_build
git pull
scripts\compilar_tienda.bat
```

El paquete firmado queda en `android\app\build\outputs\bundle\release\app-release.aab`.

## En Play Console (play.google.com/console)

1. Crear la app una vez: nombre "Divina Misericordia", idioma español, gratis.
2. Activar **Play App Signing** (Google guarda la llave maestra — si la tuya se pierde, se puede resetear).
3. Producción → Nueva versión → subir el `.aab`.
4. Completar ficha: descripción, capturas de teléfono (2 mínimo), ícono 512×512,
   imagen destacada 1024×500, clasificación de contenido, política de privacidad (URL obligatoria).
5. Enviar a revisión — tarda de horas a unos días.

## Notas importantes

- El sistema OTA sigue activo dentro de la app. Google Play no permite que las apps
  descarguen código fuera de la tienda: si en algún momento Google objeta, se desactiva
  el canal remoto para la versión de tienda y se mantiene para la distribución directa.
- versionCode/versionName en `android/app/build.gradle` deben subir con cada subida a la tienda
  (Google exige que cada paquete tenga versionCode mayor que el anterior).
