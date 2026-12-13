-- Versión 1.2: olla exprés, aprovechar bases y congelar, precios y presupuesto semanal, avisos de cocina.

-- ---------- Recetas ----------
-- Revisión por lotes con IA (sembrar-recetas, acción «repasar»): null = sin revisar.
alter table public.recetas add column if not exists revision_12_at timestamptz;
-- Pasos para hacerla en olla exprés (solo las que tiene sentido); null o vacío = no se adapta.
alter table public.recetas add column if not exists pasos_olla jsonb;
-- Bases que se pueden hacer de más y aprovechar otro día: [{ base: 'sofrito', paso: 0, ingredientes: ['cebolla', ...] }].
alter table public.recetas add column if not exists bases jsonb not null default '[]';
-- Se puede congelar el plato terminado (y cuántos meses aguanta).
alter table public.recetas add column if not exists congelable boolean;
alter table public.recetas add column if not exists meses_congelado smallint;
-- Coste aproximado por ración en euros (precios medios de supermercado en España).
alter table public.recetas add column if not exists coste_racion numeric(6, 2);
alter table public.recetas add column if not exists coste_at timestamptz;

-- ---------- Precios medios de los ingredientes ----------
create table if not exists public.precios_ingredientes (
  nombre_norm text primary key,
  nombre text not null,
  eur_kg numeric(8, 2), -- € por kg (o por litro en líquidos)
  g_ud numeric(8, 1), -- gramos que pesa una unidad (para los que van por unidades)
  actualizado_at timestamptz not null default now()
);
alter table public.precios_ingredientes enable row level security;
revoke all on public.precios_ingredientes from anon, authenticated;
grant all on public.precios_ingredientes to service_role;

-- ---------- Perfil ----------
-- Presupuesto de comida por persona y semana en euros; null = me da igual.
alter table public.profiles add column if not exists presupuesto_semana numeric(6, 2);
-- Avisos de cocina en el móvil y horas de comer y cenar.
alter table public.profiles add column if not exists avisos_cocina boolean not null default true;
alter table public.profiles add column if not exists hora_comida text not null default '14:00';
alter table public.profiles add column if not exists hora_cena text not null default '21:00';
-- Proponer aprovechar bases y congelar cada semana.
alter table public.profiles add column if not exists aprovechar boolean not null default true;

-- ---------- Aprovechar y congelar ----------
-- Propuestas de cada semana: hacer de más en «origen» y usarlo en «destino».
-- tipo 'base' (sofrito, caldo…) o 'congelar' (el plato entero, para la semana siguiente).
create table if not exists public.aprovechamientos (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  semana date not null, -- lunes de la semana en que se propone
  tipo text not null check (tipo in ('base', 'congelar')),
  base text, -- 'sofrito', 'caldo'… (solo en tipo 'base')
  origen_comida_id bigint not null references public.comidas (id) on delete cascade,
  destino_comida_id bigint not null references public.comidas (id) on delete cascade,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'si', 'no')),
  created_at timestamptz not null default now(),
  respondido_at timestamptz,
  unique (origen_comida_id, destino_comida_id)
);
create index if not exists aprovechamientos_usuario on public.aprovechamientos (user_id, semana);
alter table public.aprovechamientos enable row level security;
drop policy if exists "veo mis aprovechamientos" on public.aprovechamientos;
create policy "veo mis aprovechamientos" on public.aprovechamientos for select to authenticated using (user_id = auth.uid());
drop policy if exists "respondo mis aprovechamientos" on public.aprovechamientos;
create policy "respondo mis aprovechamientos" on public.aprovechamientos for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.aprovechamientos from anon, authenticated;
grant select on public.aprovechamientos to authenticated;
grant update (estado, respondido_at) on public.aprovechamientos to authenticated;
grant all on public.aprovechamientos to service_role;
