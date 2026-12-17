-- Uso de la app (qué pantallas y funciones se usan), para saber qué gusta y qué mejorar.
-- Una fila por persona, día y evento con el número de veces. Nunca datos de salud ni contenido: solo el nombre del
-- evento (p. ej. «pantalla_compra», «favorita»). Se borra a los 180 días. Solo se escribe con apuntar_uso().
create table if not exists public.uso_app (
  user_id uuid not null references auth.users (id) on delete cascade,
  dia date not null default ((now() at time zone 'Europe/Madrid')::date),
  evento text not null check (evento ~ '^[a-z0-9_]{2,40}$'),
  veces integer not null default 1,
  primary key (user_id, dia, evento)
);
alter table public.uso_app enable row level security;
create index if not exists uso_app_dia_idx on public.uso_app (dia);

create or replace function public.apuntar_uso(evento text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or evento is null or evento !~ '^[a-z0-9_]{2,40}$' then
    return;
  end if;
  insert into public.uso_app (user_id, dia, evento)
  values (auth.uid(), (now() at time zone 'Europe/Madrid')::date, evento)
  on conflict (user_id, dia, evento) do update set veces = public.uso_app.veces + 1;
  -- Limpieza ligera: lo de hace más de 180 días.
  if random() < 0.01 then
    delete from public.uso_app where dia < (now() at time zone 'Europe/Madrid')::date - 180;
  end if;
end;
$$;

revoke all on function public.apuntar_uso(text) from public, anon;
grant execute on function public.apuntar_uso(text) to authenticated;
