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
| `MONGODB_URI` | URI del usuario de MongoDB con permisos de lectura y escritura sobre la base del proyecto. |
| `MONGODB_DB` | Nombre de la base. Si se omite, se usa la base indicada en la URI. |
| `TELEGRAM_CLIENT_ID` | Client ID numérico del bot en BotFather. |
| `TELEGRAM_BOT_USERNAME` | Usuario público del bot. Abre automáticamente el chat tras un inicio de sesión exitoso. |
| `BOT_USERS_API_URL` | URL HTTPS de `/api/users`, la misma que usa el bot para registrar perfiles. |
| `PORT` | Puerto HTTP del servidor Node. Predeterminado: `3000`. |

En @BotFather, abre **Bot Settings → Web Login** del bot indicado en
`TELEGRAM_CLIENT_ID`, registra el origen de tu web en **Allowed URLs** y conserva
`RS256` como algoritmo de firma. Para el SDK, el origen donde se muestra el
botón debe estar autorizado. Termina TLS en el proxy de producción y conserva
el encabezado `Cross-Origin-Opener-Policy: same-origin-allow-popups` del servidor.

```sh
npm ci
npm start
```

`npm start` compila Angular y arranca el servidor. Si ya generaste la
compilación, usa `npm run serve`. Abre `http://localhost:3000` o el puerto que hayas configurado.
El servidor no escucha hasta conectarse a MongoDB y preparar los índices.
La API deduce el origen a partir de la dirección de la solicitud. Para alojar
el servidor Node detrás de un proxy con HTTPS, usa `HTTPS_ONLY=1` y conserva
el encabezado `Host` del navegador al pasar la solicitud al servidor.

## Vercel

Importa el proyecto en Vercel. El archivo `vercel.json` configura la
compilación de Angular, los archivos estáticos y la función de la cuenta.
En **Environment Variables**, configura `MONGODB_URI`, `TELEGRAM_CLIENT_ID` y, si corresponde,
`MONGODB_DB` y `TELEGRAM_BOT_USERNAME`. Vercel asigna la URL y el puerto. Registra en **Allowed URLs**
de @BotFather la dirección HTTPS que usarás para abrir la web.

MongoDB crea las colecciones `telegramUsers` y `telegramChallenges` y sus
índices durante el arranque. Las cuentas se identifican por el ID de Telegram.
Se guardan hasta 100 fechas de acceso y 20 sesiones por cuenta. Una sesión
vence a los siete días. Los identificadores de sesión se almacenan como
resúmenes criptográficos y los ID tokens de Telegram no se guardan.

El inicio de sesión solicita el perfil y el permiso para compartir el teléfono.
Se completa únicamente si Telegram entrega un número válido en el token
firmado. Si falta el teléfono, el servidor rechaza el nuevo acceso antes de
guardar la cuenta o revocar sesiones existentes.

Tras iniciar sesión, la web abre Telegram en la misma pestaña con el parámetro
`start=web`. El usuario pulsa
«Iniciar» para que el bot procese el comando y registre el `telegramId` con su
API existente. La web guarda el mismo identificador en MongoDB al iniciar sesión.

Si configuras `BOT_USERS_API_URL` en el servidor o en Vercel, cada inicio de
sesión verificado envía el ID, usuario, nombre y fecha de acceso a la misma
ruta `POST /api/users` del bot. También envía el apellido y la URL de la foto
cuando Telegram los entrega, y el teléfono si el usuario autoriza compartirlo.
La
ruta debe registrar o actualizar usando `telegramId` para evitar duplicados.
MongoDB mantiene los datos de sesión y cuenta de la web. Si la API del bot
falla, la web conserva el inicio de sesión y registra el fallo en el servidor.

## Privacidad y derechos de cuenta

Tras iniciar sesión, el enlace «Privacidad y derechos de cuenta» de la página
principal abre `/privacidad`. Allí se pueden enviar consultas de privacidad,
solicitudes de rectificación y solicitudes de cierre. Los envíos repetidos de
cierre conservan la fecha original. Las solicitudes de privacidad y rectificación
se registran en `accountPrivacyRequests`, con una pendiente por tipo y cuenta.

Configura `ACCOUNT_ADMIN_TELEGRAM_IDS` en el servidor o en Vercel con los IDs
numéricos de Telegram de los administradores, separados por comas. Con la
variable vacía, ningún usuario tiene permisos administrativos. Las operaciones
administrativas requieren una sesión de Telegram válida de uno de esos IDs.

- `GET /api/account/privacy-requests` lista hasta 100 solicitudes pendientes de
  privacidad y rectificación, empezando por la más antigua.
- `PATCH /api/account/privacy-requests` marca una solicitud como tramitada. Envía
  el `telegramId`, `kind` y `requestedAt` devueltos por la lista después de
  gestionar la solicitud y responder al titular. Se conserva el registro.
- `GET /api/account/deletion-requests` lista las solicitudes pendientes.
- `DELETE /api/account/deletion-requests` aprueba una solicitud pendiente.
  Envía JSON con `telegramId` como cadena y `confirm: true`. La solicitud
  debe incluir el origen del sitio y la cookie de sesión de administrador.
- `DELETE /api/account/me` rechaza el borrado directo, incluso con una sesión válida.

La aprobación desactiva la cuenta, revoca sus sesiones e impide volver a
iniciar sesión con su ID de Telegram. Conserva el perfil, los accesos
existentes y los datos de tramitación. Administración debe revisar qué
registros debe conservar y aplicar los plazos de conservación y supresión
que correspondan. La aplicación no ejecuta una purga automática.
