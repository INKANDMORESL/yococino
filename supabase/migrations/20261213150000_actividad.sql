-- Actividad física (versión 1.2): cuánto, dónde y a qué nivel quiere moverse cada persona, y lo que va haciendo.
alter table public.profiles add column if not exists deporte_dias smallint not null default 0;
alter table public.profiles add column if not exists deporte_lugar text check (deporte_lugar in ('casa', 'gimnasio', 'fuera'));
alter table public.profiles add column if not exists deporte_nivel text check (deporte_nivel in ('moverse', 'suave', 'medio', 'intenso'));

-- Sesiones y retos hechos (para el progreso y los logros). Solo cuenta lo que hace la propia persona.
create table if not exists public.actividad_hecha (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  fecha date not null,
  sesion text not null, -- clave de la sesión o del reto («fuerza-a», «caminar-20»…)
  minutos smallint,
  created_at timestamptz not null default now(),
  unique (user_id, fecha, sesion)
);
create index if not exists actividad_hecha_usuario on public.actividad_hecha (user_id, fecha);
alter table public.actividad_hecha enable row level security;
drop policy if exists "veo mi actividad" on public.actividad_hecha;
create policy "veo mi actividad" on public.actividad_hecha for select to authenticated using (user_id = auth.uid());
drop policy if exists "apunto mi actividad" on public.actividad_hecha;
create policy "apunto mi actividad" on public.actividad_hecha for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "quito mi actividad" on public.actividad_hecha;
create policy "quito mi actividad" on public.actividad_hecha for delete to authenticated using (user_id = auth.uid());
revoke all on public.actividad_hecha from anon, authenticated;
grant select, insert, delete on public.actividad_hecha to authenticated;
grant all on public.actividad_hecha to service_role;
