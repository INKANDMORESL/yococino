-- Último acceso real de cada cuenta para el panel. auth.users.last_sign_in_at solo cambia al iniciar sesión
-- (contraseña, Google, Apple), y quien ya tiene la sesión abierta en el móvil no vuelve a iniciarla: al abrir la
-- app solo se renueva la sesión (auth.sessions.updated_at / refreshed_at). Solo para el servidor (service_role).
create or replace function public.ultimos_accesos()
returns table (user_id uuid, ultimo timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select s.user_id, max(greatest(s.created_at, s.updated_at)) as ultimo
  from auth.sessions s
  group by s.user_id
$$;

revoke all on function public.ultimos_accesos() from public, anon, authenticated;
grant execute on function public.ultimos_accesos() to service_role;
