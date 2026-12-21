-- Correos promocionales enviados (una fila por campaña y persona), para no mandar dos veces el mismo.
-- Solo lo usa la función admin con la clave de servicio: RLS activado y sin políticas.
create table if not exists public.envios_promocion (
  campana text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  enviado_at timestamptz not null default now(),
  primary key (campana, user_id)
);
alter table public.envios_promocion enable row level security;
