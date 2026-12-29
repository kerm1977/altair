# Claves de firma de tienda — Divina Misericordia

## Dónde viven las claves (mapa de recuperación)

Las claves de firma **no están escritas en este archivo ni en este repo** —
este repositorio es público y las claves en texto plano aquí serían robables.
Cuando Kenneth pida "la clave del almacén de firma" o "la clave maestra de respaldo",
se recuperan de estos lugares, en este orden:

1. **Bóveda de secretos de la organización en Devin** (la fuente de verdad):
   - `ALTAIR_CLAVE_ALMACEN` — clave del almacén de firma y de la llave (son la misma)
   - `ALTAIR_CLAVE_MAESTRA_RESPALDO` — clave que descifra `android/firma_tienda_backup.enc`
   Cualquier sesión de Devin de esta organización puede leerlas y entregarlas.

2. **El papel** — Kenneth las anotó en papel cuando fueron entregadas el 2026-12-29.

3. **La PC** — el archivo `android/firma_tienda.properties` (gitignorado, nunca se sube)
   dentro de la carpeta de compilación `Documents\appfactory\tienda_build`, una vez configurado.

## Piezas del sistema de firma

| Pieza | Ubicación | ¿En el repo? |
|---|---|---|
| Keystore original (`firma_tienda_divina_misericordia.jks`) | `Documents\appfactory\` en la PC | **Nunca** |
| Respaldo cifrado del keystore | `android/firma_tienda_backup.enc` | Sí — cifrado AES-256, inservible sin la clave maestra |
| `firma_tienda.properties` | carpeta android de compilación | No — gitignorado |
| Claves (texto) | bóveda Devin + papel | **Nunca** |

## Descifrar el respaldo (si la llave original se pierde)

```
openssl enc -d -aes-256-cbc -pbkdf2 -in android\firma_tienda_backup.enc -out firma_tienda_divina_misericordia.jks -pass pass:CLAVE-MAESTRA
```

Y si todo se perdiera a la vez: Play App Signing de Google permite resetear
la llave de subida desde Play Console — por eso hay que activarlo al crear la app.
