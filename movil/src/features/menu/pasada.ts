// Comidas que ya han pasado: las de días anteriores, las ya hechas y, hoy, las que ya pasó su hora (hora de la
// toma + 1 h). No cuentan para la lista de la compra ni para «Organiza tu semana». La hora de la comida y de la
// cena es la que la persona eligió en Perfil (avisos de cocina); las demás tomas, una hora orientativa.
// Misma regla en el servidor: supabase/functions/_shared/pasada.ts.
import { supabase } from '../../lib/supabase';
import { aISO } from './fechas';

export const HORA_TOMA: Record<string, number> = { desayuno: 8 * 60, media_manana: 11 * 60, almuerzo: 14 * 60, merienda: 17 * 60 + 30, cena: 21 * 60 };
export const MARGEN_MIN = 60;

export interface Horas {
  comida?: string | null; // «14:00»
  cena?: string | null;
}

const aMinutos = (h?: string | null) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(h ?? '');
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

export function horaDeToma(tipo: string, horas?: Horas): number {
  if (tipo === 'almuerzo') return aMinutos(horas?.comida) ?? HORA_TOMA.almuerzo;
  if (tipo === 'cena') return aMinutos(horas?.cena) ?? HORA_TOMA.cena;
  return HORA_TOMA[tipo] ?? 13 * 60;
}

export function comidaPasada(c: { fecha?: string; tipo_comida?: string; hecha?: boolean }, horas?: Horas, ahora = new Date()): boolean {
  if (!c.fecha) return false;
  const hoy = aISO(ahora);
  if (c.fecha < hoy) return true;
  if (c.fecha > hoy) return false;
  if (c.hecha) return true;
  return ahora.getHours() * 60 + ahora.getMinutes() > horaDeToma(c.tipo_comida ?? '', horas) + MARGEN_MIN;
}

let cache: Horas | null = null;
export async function cargarHoras(): Promise<Horas> {
  if (cache) return cache;
  const { data } = await supabase.from('profiles').select('hora_comida, hora_cena').maybeSingle();
  cache = { comida: (data?.hora_comida as string) ?? null, cena: (data?.hora_cena as string) ?? null };
  return cache;
}
// Al cambiar las horas en Perfil.
export const olvidarHoras = () => {
  cache = null;
};
