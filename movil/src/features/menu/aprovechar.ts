// Cocina una vez, come dos: propuestas de la semana (sofrito de más para mañana, congelar la mitad…).
// El servidor (función «aprovechar») las calcula sin IA; aquí se piden, se contestan y se aplican a la receta y la compra.
import { supabase } from '../../lib/supabase';
import { normalizar } from '../../lib/texto';
import { diaLargo } from './fechas';
import { cargarFuera, estaFuera } from './fuera';

export interface Propuesta {
  id: number;
  tipo: 'base' | 'congelar';
  base: string | null;
  base_nombre: string | null;
  origen: { fecha: string; tipo: string; receta: { id: number; nombre: string; imagen?: string | null; imagen_mini?: string | null } };
  destino: { fecha: string; tipo: string; receta: { id: number; nombre: string; imagen?: string | null; imagen_mini?: string | null } };
}

// Pendientes de contestar y aceptadas que aún no han pasado (sin las de comidas fuera de casa).
export async function aprovecharSemana(): Promise<{ propuestas: Propuesta[]; aceptadas: Propuesta[] }> {
  const { data, error } = await supabase.functions.invoke('aprovechar', { body: { accion: 'semana' } });
  if (error) throw error;
  return { propuestas: (data?.propuestas ?? []) as Propuesta[], aceptadas: (data?.aceptadas ?? []) as Propuesta[] };
}

// «Ya no lo voy a hacer»: cantidades normales otra vez y, si era congelar, vuelve la cena que había.
export async function deshacerAprovechamiento(id: number): Promise<void> {
  const { error } = await supabase.functions.invoke('aprovechar', { body: { accion: 'deshacer', id } });
  if (error) throw error;
}

export async function responderPropuesta(id: number, si: boolean): Promise<void> {
  const { error } = await supabase.functions.invoke('aprovechar', { body: { accion: 'responder', id, si } });
  if (error) throw error;
}

const TOMA: Record<string, string> = { almuerzo: 'a mediodía', cena: 'en la cena' };
export const cuandoTexto = (fecha: string, tipo: string) => {
  const d = diaLargo(fecha);
  return `${d === 'hoy' || d === 'mañana' ? d : `el ${d}`} ${TOMA[tipo] ?? ''}`.trim();
};

// Aprovechamientos aceptados en los que entra una comida (como origen o como destino).
export interface Aprovechado {
  id: number;
  tipo: 'base' | 'congelar';
  base: string | null;
  papel: 'origen' | 'destino';
  otra: { fecha: string; tipo: string; nombre: string };
}

type Fila = {
  id: number;
  tipo: 'base' | 'congelar';
  base: string | null;
  origen_comida_id: number;
  destino_comida_id: number;
  origen: { fecha: string; tipo_comida: string; receta: { nombre: string } | null } | null;
  destino: { fecha: string; tipo_comida: string; receta: { nombre: string } | null } | null;
};

export async function aprovechadosDe(comidaIds: number[]): Promise<Map<number, Aprovechado[]>> {
  const res = new Map<number, Aprovechado[]>();
  if (!comidaIds.length) return res;
  const lista = comidaIds.join(',');
  const { data } = await supabase
    .from('aprovechamientos')
    .select(
      'id, tipo, base, origen_comida_id, destino_comida_id, origen:comidas!origen_comida_id(fecha, tipo_comida, receta:recetas(nombre)), destino:comidas!destino_comida_id(fecha, tipo_comida, receta:recetas(nombre))',
    )
    .eq('estado', 'si')
    .or(`origen_comida_id.in.(${lista}),destino_comida_id.in.(${lista})`);
  const filas = (data ?? []) as unknown as Fila[];
  const fechas = filas.flatMap((f) => [f.origen?.fecha, f.destino?.fecha]).filter((x): x is string => !!x).sort();
  const fuera = fechas.length ? await cargarFuera(fechas[0], fechas[fechas.length - 1]).catch(() => new Set<string>()) : new Set<string>();
  for (const f of filas) {
    // Si una de las dos comidas es fuera de casa, no se aprovecha (ni el doble ni el «ya lo tienes»).
    if ((f.origen && estaFuera(fuera, f.origen)) || (f.destino && estaFuera(fuera, f.destino))) continue;
    const poner = (id: number, a: Aprovechado) => res.set(id, [...(res.get(id) ?? []), a]);
    if (f.destino && comidaIds.includes(f.origen_comida_id)) {
      poner(f.origen_comida_id, { id: f.id, tipo: f.tipo, base: f.base, papel: 'origen', otra: { fecha: f.destino.fecha, tipo: f.destino.tipo_comida, nombre: f.destino.receta?.nombre ?? '' } });
    }
    if (f.origen && comidaIds.includes(f.destino_comida_id)) {
      poner(f.destino_comida_id, { id: f.id, tipo: f.tipo, base: f.base, papel: 'destino', otra: { fecha: f.origen.fecha, tipo: f.origen.tipo_comida, nombre: f.origen.receta?.nombre ?? '' } });
    }
  }
  return res;
}

// Cuánto de cada ingrediente hay que comprar y cocinar en esta comida:
// 2 = se hace el doble (origen), 0 = ya está hecho (destino), 1 = normal.
export function multiplicador(
  nombre: string,
  aprovechados: Aprovechado[],
  bases: { base: string; ingredientes: string[] }[] | null | undefined,
): number {
  const n = normalizar(nombre);
  let m = 1;
  for (const a of aprovechados) {
    if (a.tipo === 'congelar') m = a.papel === 'origen' ? 2 : 0;
    else {
      const b = (bases ?? []).find((x) => x.base === a.base);
      if (b && b.ingredientes.some((i) => normalizar(i) === n)) m = a.papel === 'origen' ? 2 : 0;
    }
  }
  return m;
}
