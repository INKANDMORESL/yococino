-- Organiza tu semana: comidas y cenas que la persona no come en casa. Va aparte de «comidas» para que no se
-- pierda si el menú se rehace (cambio de alergias, objetivo…): se cruza por fecha y toma.
create table if not exists public.fuera_casa (
  user_id uuid not null references auth.users (id) on delete cascade,
  fecha date not null,
  tipo_comida text not null check (tipo_comida in ('almuerzo', 'cena')),
  creado_at timestamptz not null default now(),
  primary key (user_id, fecha, tipo_comida)
);
alter table public.fuera_casa enable row level security;
drop policy if exists "mis fuera de casa: ver" on public.fuera_casa;
create policy "mis fuera de casa: ver" on public.fuera_casa for select using (auth.uid() = user_id);
drop policy if exists "mis fuera de casa: poner" on public.fuera_casa;
create policy "mis fuera de casa: poner" on public.fuera_casa for insert with check (auth.uid() = user_id);
drop policy if exists "mis fuera de casa: quitar" on public.fuera_casa;
create policy "mis fuera de casa: quitar" on public.fuera_casa for delete using (auth.uid() = user_id);
grant select, insert, delete on public.fuera_casa to authenticated;
