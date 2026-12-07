# VIP Directory Colombia · Prototipo frontend

Prototipo navegable del directorio publicitario independiente (solo Colombia, español, COP).
Next.js 16 (App Router) + TypeScript + Tailwind CSS 4. Datos de ejemplo, sin backend.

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
| `/planes` | Gratuito, Premium y VIP en COP con duración y descuentos; pago simulado (tarjeta, PSE, Nequi, Daviplata) |
| `/ingresar` | Inicio de sesión y panel de modelo de ejemplo (estadísticas, pausar, eliminar datos) |
| `/ayuda`, `/terminos`, `/privacidad` | Ayuda, reportes y textos legales pendientes |

## Simulado (sin proveedor todavía)

- Verificación de identidad y edad: `src/app/registro/Registro.tsx` → `verificar()`
- Subida de archivos (S3 multiparte reanudable): `src/app/registro/CargadorMultimedia.tsx`
- Pagos en COP: `src/app/planes/Planes.tsx`
- Reportes a moderación: `src/app/modelos/[slug]/Reportar.tsx`

## Datos

- `src/data/colombia.ts`: departamentos y municipios principales (en producción: DIVIPOLA del DANE en PostgreSQL).
- `src/data/perfiles.ts`: 16 perfiles inventados. Fotos de marcador, sin imágenes reales.
- Marca: `public/marca/` (logos, favicon). Paleta y tipografías en `src/app/globals.css`.
