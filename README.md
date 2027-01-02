# VIP Directory Colombia · Versión de prueba

Directorio publicitario independiente (solo Colombia, español, COP).
Next.js 16 (App Router) + TypeScript + Tailwind CSS 4, con registro real sobre Supabase, desplegado en Cloudflare Workers (OpenNext), (PostgreSQL + Storage privado) y panel `/admin` con aprobación manual.

**Cómo publicarlo:** ver [DESPLIEGUE.md](DESPLIEGUE.md).

## Cómo verlo en tu computador

Requiere Node.js 20 o superior.

```bash
npm install
npm run dev
```

Abre http://localhost:3000

## Qué incluye

| Ruta | Contenido |
| --- | --- |
| `/` | Portada: aviso de mayoría de edad, buscador departamento → ciudad, VIP, premium, recientes, verificadas, ciudades |
| `/buscar` | Directorio con filtros (departamento, ciudad, edad 18+, nacionalidad, estatura, cabello, verificadas, premium, fotos, videos) y orden |
| `/colombia/[ciudad]` | Página por ciudad (141 municipios de los 32 departamentos + Bogotá) |
| `/modelos/[slug]` | Perfil público: galería, videos, datos, contacto autorizado, verificación, reportar / eliminar |
| `/registro` | Registro en 5 pasos: datos privados, verificación (simulada), perfil público, cargador multimedia, consentimientos con evidencia |
| `/planes` | Lleva a `/mi-perfil`: los planes y precios solo se ven dentro del perfil |
| `/clubes`, `/clubes/[slug]` | Clubes y reservados: solo información del local. Se registran en `/registrar-negocio` y el administrador los publica en `/admin/clubes` |
| `/admin/pagos` | Panel administrativo: confirmar o rechazar pagos Bre-B a mano, con lista de chequeo y bitácora |
| `/ingresar` | Inicio de sesión y panel de modelo de ejemplo (estadísticas, pausar, eliminar datos) |
| `/admin/resenas` | Revisión de reseñas. Se leen y escriben solo en cada perfil, y el cliente se registra ahí mismo con alias y correo, que confirma con un código. Cada modelo puede apagarlas en Mi perfil |
| `/ayuda`, `/terminos`, `/privacidad` | Ayuda, reportes y textos legales pendientes |

## Simulado (sin proveedor todavía)

- Verificación de identidad y edad: `src/app/registro/Registro.tsx` → `verificar()`
- Subida de archivos (S3 multiparte reanudable): `src/app/registro/CargadorMultimedia.tsx`
- Pagos Bre-B (llave, titular y NIT de ejemplo en `src/data/pagos.ts`): las solicitudes se guardan en el navegador (`src/lib/pagosStore.ts`) para que se vean en `/admin/pagos`. En producción: tabla `pagos` en PostgreSQL y comprobantes en S3 privado.
- Reportes a moderación: `src/app/modelos/[slug]/Reportar.tsx`

## Datos

- `src/data/colombia.ts`: departamentos y municipios principales (en producción: DIVIPOLA del DANE en PostgreSQL).
- `src/data/perfiles.ts`: 16 perfiles inventados. Fotos de marcador, sin imágenes reales.
- Marca: `public/marca/` (logos, favicon). Paleta y tipografías en `src/app/globals.css`.

## Vista previa en un solo archivo

`npm run preview:build` genera `preview/dist/` (index.html + app.js + marca/): la misma app empaquetada con rutas por `#`
(por ejemplo `#modelos-isabella-marin`, `#admin-pagos`), para publicarla como página estática sin servidor.
`next/link` y `next/navigation` se reemplazan por los adaptadores de `preview/shims/`.
