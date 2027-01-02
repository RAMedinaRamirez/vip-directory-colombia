# Publicar la versión de prueba (Cloudflare Workers + Supabase)

## 1. Supabase (base de datos y archivos privados)
1. Crea un proyecto en https://supabase.com (región **South America (São Paulo)**).
2. Abre **SQL Editor**, pega todo `supabase/esquema.sql` y pulsa **Run**. Crea las tablas (con RLS y sin acceso público) y el bucket privado `privado`.
3. En **Project Settings → API** copia la *Project URL* y la *service_role key* (esta última es secreta: solo va e## 2. Cloudflare Workers (hosting)
1. En el panel de Cloudflare: **Workers & Pages → Create → Import a repository** y elige `vip-directory-colombia` (rama de producción: **main**. En **Settings → Build → Branch control** debe decir `main`; las demás ramas solo generan vistas previas con `wrangler preview`).
2. Comandos: sirven los que Cloudflare pone por defecto (`npm run build` y `npx wrangler deploy`): `wrangler.jsonc` tiene un paso `build` que ejecuta OpenNext antes de publicar.
3. En **Settings → Variables and Secrets** del Worker agrega como *Secret* (y también en *Build variables* las `NEXT_PUBLIC_*`):

| Variable | Valor |
| --- | --- |
| `SUPABASE_URL` | Project URL de Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role key de Supabase |
| `DATA_ENCRYPTION_KEY` | Frase secreta larga e inventada (mínimo 32 caracteres). **Guárdala: si se pierde, los documentos ya cifrados no se pueden abrir.** |
| `SESSION_SECRET` | Otra frase secreta distinta, de 32+ caracteres |
| `ADMIN_PASSWORD` | Contraseña de arranque (mínimo 12 caracteres): solo sirve para el primer ingreso de `AdminDirectory` mientras no exista ningún administrador. Después se puede borrar. |
| `NEXT_PUBLIC_CORREO_CONTACTO` | Correo para privacidad y soporte (también en `wrangler.jsonc`) |
| `NEXT_PUBLIC_RESPONSABLE` | Nombre o razón social del responsable de los datos |
| `NEXT_PUBLIC_NIT` | NIT o cédula (opcional) |

4. Deploy. La página queda en `https://vip-directory-colombia.<cuenta>.workers.dev` (luego se puede conectar un dominio propio).

Desde un computador también funciona: `npx wrangler login`, `npx wrangler secret put <VARIABLE>` para cada secreto y `npm run cf:deploy`.

**Plan:** el paquete pesa ~1,2 MB comprimido, cabe en el plan gratis (límite 3 MB). El plan gratis da 10 ms de CPU por petición; si aparecen errores 1102 en páginas pesadas, pasar a Workers Paid (US$5/mes).

**Nota técnica:** Cache Components de Next.js está desactivado porque OpenNext aún no lo soporta del todo en Cloudflare. Probar localmente en el runtime de Workers: `npm run cf:preview` (con `.dev.vars`).

>.vercel.app`.

## 2. Cuentas de modelos: códigos por correo y SMS

1. Vuelve a ejecutar `supabase/esquema.sql` completo en Supabase → SQL Editor (crea las tablas `cuentas` y `codigos` y agrega columnas a `registros`; se puede repetir sin perder datos).
2. Correo (Resend): verifica tu dominio en Resend y crea una API key. En Cloudflare → Settings → Runtime variables and secrets, tipo **Secret**:
   - `RESEND_API_KEY`
   - `CORREO_REMITENTE`, por ejemplo `VIP Directory <no-responder@tudominio.com>`
3. SMS (Twilio): compra un número con SMS y agrega como **Secret**:
   - `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`
   - `TWILIO_FROM`: el número (+1…) o el Messaging Service SID (MG…)
   - Mientras no estén estas tres claves, la verificación por SMS no aparece en la página. Se activa sola al agregarlas.
4. Sugerencias de direcciones en «Registrar mi negocio» (opcional): en Google Cloud activa facturación y **Places API (New)**, crea una clave limitada a esa API y ponle una cuota de 300 solicitudes de Autocomplete al día (así no pasa de las 10.000 gratis al mes). Agrégala como **Secret** con el nombre `GOOGLE_MAPS_API_KEY`. Sin ella, la dirección se escribe a mano.
5. Revisa `/api/salud`: debe decir `correo: configurado` y `sms: configurado`.

Sin estos datos, en modo local los códigos aparecen en la consola del servidor.

### Continuar con Google (opcional, solo clientes que escriben reseñas)

El botón aparece solo cuando existen las dos claves; sin ellas todo sigue igual, con el código por correo.

1. En [Google Auth Platform](https://console.cloud.google.com/auth/clients) crea un cliente de tipo **Aplicación web** con esta única URI de redireccionamiento autorizada: `https://directoriovip.com/api/clientes/google/vuelta`. No hacen falta orígenes de JavaScript.
2. Público: **Externo** y estado **En producción**. No pidas permisos adicionales: el sitio solo usa `openid` y `email`, que no son sensibles.
3. En Cloudflare, tipo **Secret**: `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`. Nunca en el repositorio ni en un chat.
4. `/api/salud` debe decir `google: configurado`.

Google borra los clientes sin uso durante 6 meses (avisa 30 días antes). Si cambias `SITIO_URL`, cambia también la URI en Google.

## Cómo funciona
- `/registro`: los datos privados se guardan cifrados (AES-256-GCM); documentos y selfie se cifran antes de subirse; fotos y videos van directo al bucket privado con URL firmada.
- Ningún perfil aparece en el directorio hasta que el administrador lo aprueba en `/admin` marcando que comprobó edad, identidad y contenido. La base de datos impide `aprobado` sin `edad_verificada`.
- Reportes por posible menor, suplantación o contenido sin consentimiento ocultan el perfil al instante.
- `/admin/registros/<id>` permite rechazar, despublicar o eliminar todo (derecho de supresión).
- Sin variables de Supabase la app corre en **modo local** (`.datos-locales/`, contraseña admin `admin-local-123`), solo para desarrollo con `npm run dev` (o `MODO_LOCAL=1 npm start`). No funciona dentro de Workers.
- `MOSTRAR_EJEMPLOS=1` vuelve a mostrar los 16 perfiles inventados. Los planes y precios solo se ven en `/mi-perfil`; `/planes` lleva allí.

## 3. Cuentas de administrador

1. Vuelve a ejecutar `supabase/esquema.sql` (crea la tabla `administradores`; no borra nada).
2. Primer ingreso en `/admin/ingresar`: usuario **AdminDirectory** y, como contraseña, el valor del secreto `ADMIN_PASSWORD`. Solo funciona mientras no exista ningún administrador.
3. El panel pide crear de inmediato una contraseña propia (mínimo 12 caracteres). Se guarda con hash PBKDF2; nadie puede leerla. Desde ese momento `ADMIN_PASSWORD` ya no abre el panel.
4. En **Administradores** se crean más cuentas (con contraseña temporal que deben cambiar), se desactivan o se eliminan.
5. Avisos: cada vez que llega una solicitud nueva o una modelo envía cambios, se envía un correo (por Resend) a los administradores que tengan correo y avisos activos en **Mi cuenta**; si ninguno tiene correo, va a `NEXT_PUBLIC_CORREO_CONTACTO`. El correo no lleva datos de la persona, solo cuántos perfiles esperan y el enlace al panel. `SITIO_URL` (opcional) cambia el enlace; por defecto `https://directoriovip.com`.
6. Los administradores pueden editar el perfil público de cualquier registro y quitar fotos o videos. Editar no publica: un registro sin aprobar sigue oculto hasta pasar por «Aprobar y publicar».

## Registro de sex shops

Antes de publicar esta versión, vuelve a ejecutar `supabase/esquema.sql` (crea la tabla `tiendas`; no borra nada). Las tiendas se registran en `/registrar-negocio`, se publican de inmediato en `/sex-shops` y se ocultan o eliminan en `/admin/tiendas`.
