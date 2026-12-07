# Publicar la versión de prueba (Cloudflare Workers + Supabase)

## 1. Supabase (base de datos y archivos privados)
1. Crea un proyecto en https://supabase.com (región **South America (São Paulo)**).
2. Abre **SQL Editor**, pega todo `supabase/esquema.sql` y pulsa **Run**. Crea las tablas (con RLS y sin acceso público) y el bucket privado `privado`.
3. En **Project Settings → API** copia la *Project URL* y la *service_role key* (esta última es secreta: solo va e## 2. Cloudflare Workers (hosting)
1. En el panel de Cloudflare: **Workers & Pages → Create → Import a repository** y elige `vip-directory-colombia` (rama de producción: la que se vaya a publicar).
2. Comandos: sirven los que Cloudflare pone por defecto (`npm run build` y `npx wrangler deploy`): `wrangler.jsonc` tiene un paso `build` que ejecuta OpenNext antes de publicar.
3. En **Settings → Variables and Secrets** del Worker agrega como *Secret* (y también en *Build variables* las `NEXT_PUBLIC_*`):

| Variable | Valor |
| --- | --- |
| `SUPABASE_URL` | Project URL de Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role key de Supabase |
| `DATA_ENCRYPTION_KEY` | Frase secreta larga e inventada (mínimo 32 caracteres). **Guárdala: si se pierde, los documentos ya cifrados no se pueden abrir.** |
| `SESSION_SECRET` | Otra frase secreta distinta, de 32+ caracteres |
| `ADMIN_PASSWORD` | Contraseña del panel `/admin` (mínimo 12 caracteres) |
| `NEXT_PUBLIC_CORREO_CONTACTO` | Correo para privacidad y soporte (también en `wrangler.jsonc`) |
| `NEXT_PUBLIC_RESPONSABLE` | Nombre o razón social del responsable de los datos |
| `NEXT_PUBLIC_NIT` | NIT o cédula (opcional) |

4. Deploy. La página queda en `https://vip-directory-colombia.<cuenta>.workers.dev` (luego se puede conectar un dominio propio).

Desde un computador también funciona: `npx wrangler login`, `npx wrangler secret put <VARIABLE>` para cada secreto y `npm run cf:deploy`.

**Plan:** el paquete pesa ~1,2 MB comprimido, cabe en el plan gratis (límite 3 MB). El plan gratis da 10 ms de CPU por petición; si aparecen errores 1102 en páginas pesadas, pasar a Workers Paid (US$5/mes).

**Nota técnica:** Cache Components de Next.js está desactivado porque OpenNext aún no lo soporta del todo en Cloudflare. Probar localmente en el runtime de Workers: `npm run cf:preview` (con `.dev.vars`).

>.vercel.app`.

## Cómo funciona
- `/registro`: los datos privados se guardan cifrados (AES-256-GCM); documentos y selfie se cifran antes de subirse; fotos y videos van directo al bucket privado con URL firmada.
- Ningún perfil aparece en el directorio hasta que el administrador lo aprueba en `/admin` marcando que comprobó edad, identidad y contenido. La base de datos impide `aprobado` sin `edad_verificada`.
- Reportes por posible menor, suplantación o contenido sin consentimiento ocultan el perfil al instante.
- `/admin/registros/<id>` permite rechazar, despublicar o eliminar todo (derecho de supresión).
- Sin variables de Supabase la app corre en **modo local** (`.datos-locales/`, contraseña admin `admin-local-123`), solo para desarrollo con `npm run dev` (o `MODO_LOCAL=1 npm start`). No funciona dentro de Workers.
- `MOSTRAR_EJEMPLOS=1` vuelve a mostrar los 16 perfiles inventados; `PAGOS_ACTIVOS=1` activa la página de planes Bre-B (aún simulada).
