-- Programa de creadores (influencers): cada creador tiene un código; quien lo escribe al crear su cuenta tiene
-- 14 días de prueba en vez de 7, y el creador gana 5 € por cada cliente con su código que paga la suscripción
-- ANUAL (decisión del dueño: la mensual no cuenta). La comisión espera 30 días (reembolsos) antes de poder
-- cobrarse; se cobra al llegar a 50 €: transferencia (autónomos, con factura) o tarjeta regalo de Amazon de 50 €.
-- Todo se lee y escribe desde la Edge Function `creadores` (web yococino.app/creadores) y `admin` (panel):
-- ninguna tabla se abre a la app ni a la web directamente.

-- Días de prueba de más (código de creador).
alter table public.pruebas add column if not exists dias_extra integer not null default 0;

create table if not exists public.creadores (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null,
  red text not null default 'instagram',          -- instagram, tiktok, youtube, otra
  usuario_red text not null,                       -- @usuario o enlace
  seguidores text,
  codigo text not null,                            -- en mayúsculas, A-Z y 0-9
  estado text not null default 'pendiente' check (estado in ('pendiente', 'activo', 'rechazado', 'pausado')),
  forma_pago text not null default 'amazon' check (forma_pago in ('amazon', 'transferencia')),
  nota_admin text,
  condiciones_at timestamptz not null default now(),
  aprobado_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists creadores_codigo_unico on public.creadores (upper(codigo));

-- Datos para pagar (solo autónomos con transferencia). Aparte, para no mezclarlos con lo demás.
create table if not exists public.creadores_pago (
  creador_id uuid primary key references public.creadores (id) on delete cascade,
  nombre_fiscal text,
  nif text,
  direccion text,
  iban text,
  updated_at timestamptz not null default now()
);

-- Código usado por cada cliente (uno por cuenta).
alter table public.profiles add column if not exists codigo_creador text;
alter table public.profiles add column if not exists codigo_creador_at timestamptz;

create table if not exists public.pagos_creadores (
  id bigint generated always as identity primary key,
  creador_id uuid not null references public.creadores (id) on delete cascade,
  importe numeric(8, 2) not null,
  metodo text not null check (metodo in ('amazon', 'transferencia')),
  estado text not null default 'solicitado' check (estado in ('solicitado', 'pagado', 'anulado')),
  nota text,
  solicitado_at timestamptz not null default now(),
  pagado_at timestamptz
);

create table if not exists public.comisiones (
  id bigint generated always as identity primary key,
  creador_id uuid not null references public.creadores (id) on delete cascade,
  cliente_id uuid not null references auth.users (id) on delete cascade,
  evento_id text,
  producto text,
  importe numeric(6, 2) not null default 5,
  estado text not null default 'retenida' check (estado in ('retenida', 'anulada', 'en_pago', 'pagada')),
  disponible_desde timestamptz not null default (now() + interval '30 days'),
  pago_id bigint references public.pagos_creadores (id) on delete set null,
  created_at timestamptz not null default now()
);
-- Una comisión por cliente, como mucho.
create unique index if not exists comisiones_cliente_unico on public.comisiones (cliente_id);
create index if not exists comisiones_creador on public.comisiones (creador_id);

alter table public.creadores enable row level security;
alter table public.creadores_pago enable row level security;
alter table public.pagos_creadores enable row level security;
alter table public.comisiones enable row level security;
revoke all on public.creadores, public.creadores_pago, public.pagos_creadores, public.comisiones from anon, authenticated;
grant all on public.creadores, public.creadores_pago, public.pagos_creadores, public.comisiones to service_role;

-- La prueba dura lo de siempre + los días extra.
create or replace function public.estado_plan(p_user uuid)
returns table (estado text, fin_prueba date)
language plpgsql stable security definer set search_path = public as $$
declare
  hoy date := (now() at time zone 'Europe/Madrid')::date;
  dias integer;
  activos boolean;
  inicio_prueba date;
  extra integer;
begin
  select coalesce(a.planes_activos, true), coalesce(a.dias_prueba, 7) into activos, dias from public.ajustes_planes a where a.id = 1;
  activos := coalesce(activos, true);
  dias := coalesce(dias, 7);
  select p.inicio, coalesce(p.dias_extra, 0) into inicio_prueba, extra from public.pruebas p where p.user_id = p_user;
  dias := dias + coalesce(extra, 0);
  if not activos
     or exists (select 1 from public.admins where user_id = p_user)
     or exists (select 1 from public.suscripciones s where s.user_id = p_user and s.activa_hasta > now()) then
    return query select 'premium'::text, null::date;
    return;
  end if;
  if inicio_prueba is null then
    return query select 'prueba'::text, hoy + (dias - 1);
  elsif hoy <= inicio_prueba + (dias - 1) then
    return query select 'prueba'::text, inicio_prueba + (dias - 1);
  else
    return query select 'caducada'::text, inicio_prueba + (dias - 1);
  end if;
end;
$$;
revoke all on function public.estado_plan(uuid) from public, anon, authenticated;
grant execute on function public.estado_plan(uuid) to service_role;

-- Desde la app: aplicar un código de creador a la cuenta de quien llama. Solo una vez, en los primeros 7 días
-- de la cuenta, sin haber pagado nunca, con un creador activo y que no sea el propio creador.
-- Devuelve 'ok', 'no_existe', 'ya_tiene', 'tarde', 'propio' o 'ya_pago'.
create or replace function public.aplicar_codigo(p_codigo text)
returns text
language plpgsql volatile security definer set search_path = public as $$
declare
  yo uuid := auth.uid();
  c public.creadores%rowtype;
  alta timestamptz;
begin
  if yo is null then return 'no_existe'; end if;
  select * into c from public.creadores where upper(codigo) = upper(trim(p_codigo)) and estado = 'activo';
  if not found then return 'no_existe'; end if;
  if c.id = yo then return 'propio'; end if;
  if exists (select 1 from public.profiles where id = yo and codigo_creador is not null) then return 'ya_tiene'; end if;
  select created_at into alta from auth.users where id = yo;
  if alta < now() - interval '7 days' then return 'tarde'; end if;
  if exists (select 1 from public.suscripciones where user_id = yo) then return 'ya_pago'; end if;
  update public.profiles set codigo_creador = upper(c.codigo), codigo_creador_at = now() where id = yo;
  insert into public.pruebas (user_id, dias_extra) values (yo, 7)
    on conflict (user_id) do update set dias_extra = greatest(public.pruebas.dias_extra, 7);
  return 'ok';
end;
$$;
revoke all on function public.aplicar_codigo(text) from public, anon;
grant execute on function public.aplicar_codigo(text) to authenticated;
