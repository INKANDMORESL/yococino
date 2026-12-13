-- «Ya no lo voy a hacer»: al congelar se guarda el plato que había en la cena de destino para poder devolverlo.
alter table public.aprovechamientos add column if not exists destino_receta_original bigint;
alter table public.aprovechamientos add column if not exists destino_kcal_original numeric;
