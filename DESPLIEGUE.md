# Publicar la versión de prueba (Vercel + Supabase)

## 1. Supabase (base de datos y archivos privados)
1. Crea un proyecto en https://supabase.com (región **South America (São Paulo)**).
2. Abre **SQL Editor**, pega todo `supabase/esquema.sql` y pulsa **Run**. Crea las tablas (con RLS y sin acceso público) y el bucket privado `privado`.
3. En **Project Settings → API** copia la *Project URL* y la *service_role key* (esta última es secreta: solo va en Vercel).

## 2. Vercel (hosting)
1. Entra a https://vercel.com con tu GitHub e importa el repositorio `vip-directory-colombia`.
2. En **Settings → Environment Variables** agrega:

| Variable | Valor |
| --- | --- |
| `SUPABASE_URL` | Project URL de Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role key de Supabase |
| `DATA_ENCRYPTION_KEY` | 32 bytes aleatorios en base64 (`openssl rand -base64 32`). **Guárdala: si se pierde, los documentos ya cifrados no se pueden abrir.** |
| `SESSION_SECRET` | Texto aleatorio de 32+ caracteres (`openssl rand -base64 48`) |
| `ADMIN_PASSWORD` | Contraseña del panel `/admin` (mínimo 12 caracteres) |
| `NEXT_PUBLIC_CORREO_CONTACTO` | Correo para privacidad y soporte |
| `NEXT_PUBLIC_RESPONSABLE` | Nombre o razón social del responsable de los datos |
| `NEXT_PUBLIC_NIT` | NIT o cédula (opcional) |

3. **Deploy**. La página queda en `https://<proyecto>.vercel.app`.

## Cómo funciona
- `/registro`: los datos privados se guardan cifrados (AES-256-GCM); documentos y selfie se cifran antes de subirse; fotos y videos van directo al bucket privado con URL firmada.
- Ningún perfil aparece en el directorio hasta que el administrador lo aprueba en `/admin` marcando que comprobó edad, identidad y contenido. La base de datos impide `aprobado` sin `edad_verificada`.
- Reportes por posible menor, suplantación o contenido sin consentimiento ocultan el perfil al instante.
- `/admin/registros/<id>` permite rechazar, despublicar o eliminar todo (derecho de supresión).
- Sin variables de Supabase la app corre en **modo local** (`.datos-locales/`, contraseña admin `admin-local-123`), solo para desarrollo.
- `MOSTRAR_EJEMPLOS=1` vuelve a mostrar los 16 perfiles inventados; `PAGOS_ACTIVOS=1` activa la página de planes Bre-B (aún simulada).
