-- Contrato de colaboración publicitaria (web/creadores/contrato.html): al aprobar a un creador, lo primero que
-- ve en su panel es el contrato; hasta que lo acepta no ve su código y el código no funciona en la app.
alter table public.creadores add column if not exists contrato_version text;
alter table public.creadores add column if not exists contrato_at timestamptz;
alter table public.creadores add column if not exists contrato_ip text;
-- Identificación de quien firma (protegida, como los datos de cobro).
alter table public.creadores_pago add column if not exists nombre_legal text;
alter table public.creadores_pago add column if not exists documento text;

create or replace function public.aplicar_codigo(p_codigo text)
returns text
language plpgsql volatile security definer set search_path = public as $$
declare
  yo uuid := auth.uid();
  c public.creadores%rowtype;
  alta timestamptz;
begin
  if yo is null then return 'no_existe'; end if;
  select * into c from public.creadores
    where upper(codigo) = upper(trim(p_codigo)) and estado = 'activo' and contrato_at is not null;
  if not found then return 'no_existe'; end if;
  if c.id = yo then return 'propio'; end if;
  if exists (select 1 from public.profiles where id = yo and codigo_creador is not null) then return 'ya_tiene'; end if;
  select created_at into alta from auth.users where id = yo;
  if alta < now() - interval '7 days' then return 'tarde'; end if;
  if exists (select 1 from public.suscripciones where user_id = yo) then return 'ya_pago'; end if;
  update public.profiles set codigo_creador = upper(c.codigo), codigo_creador_at = now() where id = yo;
  return 'ok';
end;
$$;
revoke all on function public.aplicar_codigo(text) from public, anon;
grant execute on function public.aplicar_codigo(text) to authenticated;
