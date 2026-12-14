// Comidas que ya han pasado (misma regla que movil/src/features/menu/pasada.ts): días anteriores, hechas y, hoy,
// las que ya pasó su hora (hora de la toma + 1 h, hora de España). Se usan para no proponer aprovechamientos que
// ya no se pueden hacer.
export const HORA_TOMA: Record<string, number> = { desayuno: 8 * 60, media_manana: 11 * 60, almuerzo: 14 * 60, merienda: 17 * 60 + 30, cena: 21 * 60 };
export const MARGEN_MIN = 60;

export interface Horas {
  comida?: string | null;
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

export interface Ahora {
  hoy: string; // AAAA-MM-DD en España
  minutos: number; // minutos desde medianoche en España
}

export function ahoraEspana(d = new Date()): Ahora {
  const p = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
  const [fecha, hora] = p.split(' ');
  const [h, m] = hora.split(':').map(Number);
  return { hoy: fecha, minutos: h * 60 + m };
}

export function tomaPasada(c: { fecha: string; tipo_comida: string; hecha?: boolean | null }, ahora: Ahora, horas?: Horas): boolean {
  if (c.fecha < ahora.hoy) return true;
  if (c.fecha > ahora.hoy) return false;
  if (c.hecha) return true;
  return ahora.minutos > horaDeToma(c.tipo_comida, horas) + MARGEN_MIN;
}
