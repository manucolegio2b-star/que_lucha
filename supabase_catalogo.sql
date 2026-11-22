-- ¡Qué lucha!! 2.0 · Catálogo (categorías y productos que se manejan desde el panel)
-- Ejecutar UNA VEZ en Supabase: SQL Editor > New query > pegar todo > Run.
-- Se puede volver a ejecutar sin problema: no borra nada de lo que ya hayas creado.
-- No toca los pedidos ni nada de la web actual.

-- 1) Categorías
create table if not exists public.categorias (
  id           uuid primary key default gen_random_uuid(),
  creado       timestamptz not null default now(),
  slug         text not null unique,          -- nombre corto para la dirección (calendarios, tazas…)
  nombre       text not null,
  descripcion  text not null default '',
  fotos        text[] not null default '{}',  -- fotos de la tarjeta (van cambiando solas)
  foto_entera  boolean not null default false, -- true = la foto se ve entera, sin recortar
  enlace       text,                          -- si tiene, la tarjeta lleva a esa página (calendarios, cojines)
  precio_texto text,                          -- ej. "Desde 1 €" (vacío = se calcula solo)
  boton        text,                          -- texto del botón (vacío = "Ver productos")
  orden        int not null default 0,
  visible      boolean not null default true
);

-- 2) Productos
create table if not exists public.productos (
  id           uuid primary key default gen_random_uuid(),
  creado       timestamptz not null default now(),
  categoria    uuid not null references public.categorias(id) on delete restrict,
  nombre       text not null,
  descripcion  text not null default '',
  precio       numeric(8,2) not null default 0,
  fotos        text[] not null default '{}',
  foto_entera  boolean not null default false,
  campos       jsonb not null default '[]',   -- lo que se pide al cliente (textos, fotos, opciones)
  etiqueta     text,                          -- cartelito: "Nuevo", "Unidades limitadas"…
  visible      boolean not null default true,
  agotado      boolean not null default false,
  destacado    boolean not null default false, -- sale en la portada
  orden        int not null default 0
);
create index if not exists productos_categoria on public.productos(categoria);

-- 3) Permisos: los clientes solo ven lo visible; el panel (con sesión) lo hace todo
alter table public.categorias enable row level security;
alter table public.productos  enable row level security;
drop policy if exists "todos ven categorias visibles" on public.categorias;
drop policy if exists "admin categorias"              on public.categorias;
drop policy if exists "todos ven productos visibles"  on public.productos;
drop policy if exists "admin productos"               on public.productos;
create policy "todos ven categorias visibles" on public.categorias for select to anon using (visible);
create policy "admin categorias" on public.categorias for all to authenticated using (true) with check (true);
create policy "todos ven productos visibles"  on public.productos  for select to anon using (visible);
create policy "admin productos"  on public.productos  for all to authenticated using (true) with check (true);
grant select on public.categorias, public.productos to anon;
grant select, insert, update, delete on public.categorias, public.productos to authenticated;

-- 4) Almacén público de fotos del catálogo (las fotos de clientes siguen en "fotos", privado)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('catalogo', 'catalogo', true, 6291456, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true;
drop policy if exists "admin sube catalogo"    on storage.objects;
drop policy if exists "admin cambia catalogo"  on storage.objects;
drop policy if exists "admin borra catalogo"   on storage.objects;
drop policy if exists "admin lista catalogo"   on storage.objects;
create policy "admin sube catalogo"   on storage.objects for insert to authenticated with check (bucket_id = 'catalogo');
create policy "admin cambia catalogo" on storage.objects for update to authenticated using (bucket_id = 'catalogo');
create policy "admin borra catalogo"  on storage.objects for delete to authenticated using (bucket_id = 'catalogo');
create policy "admin lista catalogo"  on storage.objects for select to authenticated using (bucket_id = 'catalogo');

-- 5) Categorías de partida (las mismas que hay ahora en la web). Solo se crean si no existen.
insert into public.categorias (slug, nombre, descripcion, fotos, foto_entera, enlace, precio_texto, boton, orden) values
 ('calendarios', 'Calendarios de pared', 'Cada mes, una razón para sonreír. Con tus propias fotos.',
   array['img/ejemplo-quelucha.jpg','disenos/raton/miniatura.jpg','disenos/nido/miniatura.jpg','disenos/conejo/miniatura.jpg','disenos/colores/miniatura.jpg'],
   true, 'pedir.html', 'Desde 1 €', 'Pedir calendario', 10),
 ('cojines', 'Cojines personalizados', 'Cojín blanco de 40 × 40 cm. Jubilación, nacimiento, parejas o con tus fotos.',
   array['img/cojines/jubilacion.jpg','img/cojines/perrito_nina.jpg','img/ejemplo-cojin-fotos-collage.jpg','img/cojines/erizo.jpg','img/cojines/conejo.jpg','img/ejemplo-cojin-fotos-una.jpg','img/cojines/animales.jpg','img/cojines/perrito_nino.jpg','img/cojines/acuarela.jpg','img/cojines/pareja_marco.jpg','img/cojines/pareja_love.jpg'],
   false, 'cojines.html', '19,50 €', 'Ver cojines', 20),
 ('llaveros', 'Llaveros de cinta', 'Pequeños detalles, grandes emociones.', '{}', false, null, null, null, 30),
 ('tazas', 'Tazas', 'Para las pausas que nos dan fuerza.', '{}', false, null, null, null, 40)
on conflict (slug) do nothing;
