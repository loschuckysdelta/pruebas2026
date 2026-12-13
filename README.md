# Chucky Voucher

Generador Angular en la ruta raíz `/`, con 15 formatos de demostración.
El servidor entrega el generador y la API de cuentas, y requiere una conexión
activa a MongoDB para arrancar. El anuncio usa el proveedor configurado en
`public/ad.html`.

## Cuenta con Telegram y MongoDB

Se necesita Node.js 24 y una base de datos MongoDB. Para servir Angular y la
API desde el mismo origen, copia `.env.example` a `.env` y configura:

| Variable | Valor |
| --- | --- |
| `APP_ORIGIN` | Origen HTTPS de la web, por ejemplo `https://tu-dominio.example`. Para desarrollo puedes usar `http://localhost:3000`. |
| `MONGODB_URI` | URI del usuario de MongoDB con permisos de lectura y escritura sobre la base del proyecto. |
| `MONGODB_DB` | Nombre de la base. Si se omite, se usa la base indicada en la URI. |
| `PORT` | Puerto HTTP del servidor Node. Predeterminado: `3000`. |

En @BotFather, abre **Bot Settings → Web Login** del bot con Client ID
`9147624464`, registra el origen de tu web en **Allowed URLs** y conserva
`RS256` como algoritmo de firma. Para el SDK, el origen donde se muestra el
botón debe estar autorizado. Termina TLS en el proxy de producción y conserva
el encabezado `Cross-Origin-Opener-Policy: same-origin-allow-popups` del servidor.

```sh
npm ci
npm start
```

`npm start` compila Angular y arranca el servidor. Si ya generaste la
compilación, usa `npm run serve`. Abre la URL configurada en `APP_ORIGIN`.
El servidor no escucha hasta conectarse a MongoDB y preparar los índices.
En el despliegue puedes inyectar las mismas variables desde el entorno sin
crear un archivo `.env`.


MongoDB crea las colecciones `telegramUsers` y `telegramChallenges` y sus
índices durante el arranque. Las cuentas se identifican por el ID de Telegram.
Se guardan hasta 100 fechas de acceso y 20 sesiones por cuenta. Una sesión
vence a los siete días. Los identificadores de sesión se almacenan como
resúmenes criptográficos y los ID tokens de Telegram no se guardan.

El inicio de sesión pide el perfil. El usuario puede activar la solicitud
opcional del teléfono, cuyo valor solo se guarda si Telegram lo entrega en
el token firmado. Un nuevo acceso sin teléfono autorizado lo elimina del
perfil local. El usuario también puede eliminarlo desde Privacidad.
