# Purple Music — Fase 1 (offline)

1. Sube esta carpeta a un repositorio de GitHub (rama `main`).
2. Actions → "Build APK" → se ejecuta solo en cada push (o "Run workflow").
3. Descarga `purple-music-apk` desde Artifacts, descomprime e instala el `.apk`.

## Firma estable (recomendado)
Sin firma, el APK es *debug* y se firma con una clave distinta en cada build: para actualizar hay que desinstalar antes.
Para firmar siempre igual crea un keystore y añade en Settings → Secrets → Actions:
`KEYSTORE_BASE64` (keystore en base64), `KEYSTORE_PASSWORD`, `KEY_ALIAS`.

## Añadir una fase nueva
Crea `src/views/<modulo>.js` (exporta `{id,label,icon,mount(host)}`) y regístralo en `src/tabs.js`.
