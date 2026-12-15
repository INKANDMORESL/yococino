-- Decisión del dueño: el código de creador NO da días de prueba de más (la prueba sigue siendo de 7 días).
-- El código solo sirve para que el creador cobre su comisión. Se quitan los días extra ya dados.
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
  return 'ok';
end;
$$;
revoke all on function public.aplicar_codigo(text) from public, anon;
grant execute on function public.aplicar_codigo(text) to authenticated;

update public.pruebas set dias_extra = 0 where dias_extra <> 0;
