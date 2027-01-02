-- VIP Directory Colombia · esquema para Supabase
-- Pegar completo en Supabase → SQL Editor → Run. Se puede ejecutar más de una vez.
-- Todas las tablas tienen RLS activado y SIN políticas: solo el servidor (service_role) puede leer o escribir.

create table if not exists public.registros (
  id uuid primary key,
  creado timestamptz not null default now(),
  estado text not null check (estado in ('borrador','pendiente','aprobado','rechazado','retirado')),
  slug text not null unique,
  perfil jsonb not null,
  privado_cifrado text not null,
  huella_documento text not null,
  huella_correo text not null,
  edad_verificada boolean not null default false,
  revisado_en timestamptz,
  publicado_en timestamptz,
  motivo text,
  ip text,
  user_agent text,
  -- Un perfil nunca puede estar aprobado sin verificación de edad.
  constraint aprobado_requiere_edad check (estado <> 'aprobado' or edad_verificada)
);
create index if not exists registros_estado on public.registros (estado);
create index if not exists registros_huella_doc on public.registros (huella_documento);

create table if not exists public.archivos (
  id uuid primary key,
  registro_id uuid not null references public.registros(id) on delete cascade,
  clase text not null check (clase in ('documento_frente','documento_reverso','selfie','foto','video')),
  ruta text not null,
  mime text not null,
  tamano bigint not null,
  orden int not null default 0,
  subido boolean not null default false,
  cifrado boolean not null default false,
  creado timestamptz not null default now()
);
create index if not exists archivos_registro on public.archivos (registro_id);

create table if not exists public.consentimientos (
  id uuid primary key,
  registro_id uuid not null references public.registros(id) on delete cascade,
  clave text not null,
  documento text not null,
  version text not null,
  texto text not null,
  aceptado_cliente text not null,
  registrado_en timestamptz not null default now(),
  ip text,
  user_agent text
);
create index if not exists consentimientos_registro on public.consentimientos (registro_id);

create table if not exists public.reportes (
  id uuid primary key,
  creado timestamptz not null default now(),
  slug text not null,
  motivo text not null,
  detalle text not null default '',
  contacto text not null default '',
  atendido boolean not null default false,
  ip text
);

create table if not exists public.bitacora (
  id uuid primary key,
  creado timestamptz not null default now(),
  registro_id uuid,
  accion text not null,
  detalle text not null default ''
);
create index if not exists bitacora_registro on public.bitacora (registro_id);

-- Cuentas de las modelos (correo + contraseña) y códigos de verificación.
create table if not exists public.cuentas (
  id uuid primary key,
  creado timestamptz not null default now(),
  correo text not null unique,
  clave_hash text not null,
  correo_verificado boolean not null default false,
  telefono_huella text,
  ultimo_ingreso timestamptz
);

create table if not exists public.codigos (
  id uuid primary key,
  creado timestamptz not null default now(),
  cuenta_id uuid not null references public.cuentas(id) on delete cascade,
  canal text not null check (canal in ('correo','sms')),
  destino_cifrado text not null,
  codigo_hash text not null,
  expira timestamptz not null,
  intentos int not null default 0,
  usado boolean not null default false
);
create index if not exists codigos_cuenta on public.codigos (cuenta_id);

alter table public.registros add column if not exists cuenta_id uuid references public.cuentas(id) on delete set null;
alter table public.registros add column if not exists perfil_pendiente jsonb;
alter table public.registros add column if not exists cambios_en timestamptz;
-- Fotos/videos nuevos de un perfil publicado: ocultos hasta que el administrador los apruebe.
alter table public.archivos add column if not exists pendiente boolean not null default false;
create index if not exists registros_cuenta on public.registros (cuenta_id);

-- Cuentas del panel de administración (usuario + contraseña).
create table if not exists public.administradores (
  id uuid primary key,
  creado timestamptz not null default now(),
  usuario text not null unique,
  clave_hash text not null,
  correo text,
  recibe_avisos boolean not null default true,
  activo boolean not null default true,
  debe_cambiar_clave boolean not null default false,
  ultimo_ingreso timestamptz
);
-- Recargas de saldo por Bre-B (la modelo sube el comprobante; el administrador confirma).
create table if not exists public.recargas (
  id uuid primary key,
  creado timestamptz not null default now(),
  registro_id uuid not null references public.registros(id) on delete cascade,
  monto int not null check (monto > 0),
  referencia text not null,
  banco text not null default '',
  comprobante_ruta text not null,
  comprobante_mime text not null,
  estado text not null default 'pendiente' check (estado in ('pendiente','confirmada','rechazada')),
  revisado_en timestamptz,
  motivo text
);
create index if not exists recargas_registro on public.recargas (registro_id);
create index if not exists recargas_estado on public.recargas (estado);

-- Reseñas de clientes: ninguna se publica hasta que el administrador la aprueba.
create table if not exists public.resenas (
  id uuid primary key,
  creado timestamptz not null default now(),
  registro_id uuid not null references public.registros(id) on delete cascade,
  autor text not null,
  calificacion int not null check (calificacion between 1 and 5),
  texto text not null,
  estado text not null default 'pendiente' check (estado in ('pendiente','aprobada','rechazada')),
  revisado_en timestamptz,
  ip text
);
create index if not exists resenas_registro on public.resenas (registro_id);
create index if not exists resenas_estado on public.resenas (estado);
-- Clientes registrados con alias y correo para escribir reseñas. El correo se guarda cifrado.
create table if not exists public.clientes (
  id uuid primary key,
  creado timestamptz not null default now(),
  alias text not null,
  correo_huella text not null unique,
  correo_cifrado text not null,
  version_privacidad text not null,
  ip text
);
-- Códigos para confirmar el correo del cliente. El cliente se crea solo cuando escribe el código correcto.
create table if not exists public.codigos_clientes (
  id uuid primary key,
  creado timestamptz not null default now(),
  dia text not null,
  correo_huella text not null,
  codigo_hash text not null,
  expira timestamptz not null,
  intentos int not null default 0,
  usado boolean not null default false,
  ip text
);
create index if not exists codigos_clientes_dia on public.codigos_clientes (dia);
create index if not exists codigos_clientes_correo on public.codigos_clientes (correo_huella);
alter table public.resenas add column if not exists cliente_id uuid references public.clientes(id) on delete set null;
create index if not exists resenas_cliente on public.resenas (cliente_id);
-- Cada modelo decide si recibe reseñas.
alter table public.registros add column if not exists acepta_resenas boolean not null default true;

-- Sex shops: tiendas registradas sin cuenta. Separadas de los perfiles de personas; logo y fotos del negocio opcionales.
create table if not exists public.tiendas (
  id uuid primary key,
  creado timestamptz not null default now(),
  estado text not null default 'pendiente' check (estado in ('pendiente','aprobado','rechazado','retirado')),
  slug text not null unique,
  datos jsonb not null,
  contacto_cifrado text not null,
  consentimientos jsonb not null,
  logo_ruta text,
  logo_mime text,
  revisado_en timestamptz,
  revisado_por text,
  publicado_en timestamptz,
  motivo text,
  ip text,
  user_agent text
);
-- Las tiendas se publican al registrarse, sin aprobación previa.
alter table public.tiendas drop constraint if exists tienda_aprobada_requiere_revision;
create index if not exists tiendas_estado on public.tiendas (estado);
create index if not exists tiendas_ip on public.tiendas (ip);

-- Clubes y reservados: establecimientos, no personas; logo y fotos del local opcionales. Los del registro público quedan pendientes de revisión.
create table if not exists public.clubes (
  id uuid primary key,
  creado timestamptz not null default now(),
  estado text not null default 'pendiente',
  slug text not null unique,
  datos jsonb not null,
  creado_por text not null
);
alter table public.clubes add column if not exists contacto_cifrado text;
alter table public.clubes add column if not exists consentimientos jsonb not null default '[]';
alter table public.clubes add column if not exists logo_ruta text;
alter table public.clubes add column if not exists logo_mime text;
alter table public.clubes add column if not exists ip text;
alter table public.clubes add column if not exists user_agent text;
alter table public.clubes alter column estado set default 'pendiente';
alter table public.clubes drop constraint if exists clubes_estado_check;
alter table public.clubes add constraint clubes_estado_check check (estado in ('pendiente','publicado','oculto'));
-- Fotos de negocios: [{id, tipo, ruta, mime, aprobada}]. Solo se muestran las aprobadas por el administrador.
alter table public.tiendas add column if not exists fotos jsonb not null default '[]';
alter table public.clubes add column if not exists fotos jsonb not null default '[]';
create index if not exists clubes_estado on public.clubes (estado);

alter table public.clubes enable row level security;
alter table public.tiendas enable row level security;
alter table public.registros enable row level security;
alter table public.archivos enable row level security;
alter table public.consentimientos enable row level security;
alter table public.reportes enable row level security;
alter table public.bitacora enable row level security;
alter table public.cuentas enable row level security;
alter table public.codigos enable row level security;
alter table public.administradores enable row level security;
alter table public.recargas enable row level security;
alter table public.resenas enable row level security;
alter table public.clientes enable row level security;
alter table public.codigos_clientes enable row level security;

-- Quitar cualquier permiso a los roles públicos (anon/authenticated).
revoke all on public.registros, public.archivos, public.consentimientos, public.reportes, public.bitacora, public.cuentas, public.codigos, public.recargas, public.resenas, public.clientes, public.codigos_clientes, public.administradores, public.tiendas, public.clubes from anon, authenticated;

-- Almacenamiento privado (sin acceso público). Límite 100 MB por archivo.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('privado', 'privado', false, 104857600,
        array['image/jpeg','image/png','image/webp','video/mp4','video/quicktime','application/octet-stream'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
