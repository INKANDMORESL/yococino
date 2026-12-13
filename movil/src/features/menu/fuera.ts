// «Organiza tu semana»: comidas y cenas que la persona no come en casa. No se borra el plato: se guarda aparte
// (tabla fuera_casa, por fecha y toma) y la compra, lo que comes, los avisos y los aprovechamientos lo saltan.
import { supabase } from '../../lib/supabase';
import { borrarCache } from '../../lib/cache';

export const TOMAS_FUERA = ['almuerzo', 'cena'] as const;
export const claveFuera = (fecha: string, tipo: string) => `${fecha}|${tipo}`;

export async function cargarFuera(desde: string, hasta?: string): Promise<Set<string>> {
  let q = supabase.from('fuera_casa').select('fecha, tipo_comida').gte('fecha', desde);
  if (hasta) q = q.lte('fecha', hasta);
  const { data } = await q;
  return new Set((data ?? []).map((f: { fecha: string; tipo_comida: string }) => claveFuera(f.fecha, f.tipo_comida)));
}

export async function ponerFuera(userId: string, fecha: string, tipos: string[], fuera: boolean): Promise<void> {
  const validos = tipos.filter((t) => (TOMAS_FUERA as readonly string[]).includes(t));
  if (!validos.length) return;
  const { error } = fuera
    ? await supabase.from('fuera_casa').upsert(validos.map((tipo_comida) => ({ user_id: userId, fecha, tipo_comida })), { ignoreDuplicates: true })
    : await supabase.from('fuera_casa').delete().eq('fecha', fecha).in('tipo_comida', validos);
  if (error) throw new Error('No se ha podido guardar. Revisa tu conexión.');
  // Cambia lo que hay que comprar.
  ['compra:hoy', 'compra:3d', 'compra:semana'].forEach(borrarCache);
}

export const estaFuera = (fuera: Set<string>, c: { fecha?: string | null; tipo_comida?: string | null }) =>
  !!c.fecha && !!c.tipo_comida && fuera.has(claveFuera(c.fecha, c.tipo_comida));
