// Aprovechar: bases que se hacen de más un día y se usan otro (sofrito, caldo…) y platos que se congelan.
// Sin dependencias de Deno: se prueban en reglas_test.ts.

export const BASES = {
  sofrito: { nombre: 'sofrito', dias: 3 },
  caldo: { nombre: 'caldo', dias: 3 },
  salsa_tomate: { nombre: 'salsa de tomate', dias: 4 },
  legumbres_cocidas: { nombre: 'legumbres cocidas', dias: 3 },
  arroz_cocido: { nombre: 'arroz cocido', dias: 1 },
  patata_cocida: { nombre: 'patata cocida', dias: 2 },
  verduras_asadas: { nombre: 'verduras asadas', dias: 3 },
  pollo_cocinado: { nombre: 'pollo cocinado', dias: 2 },
  huevo_cocido: { nombre: 'huevos cocidos', dias: 4 },
} as const;
export type Base = keyof typeof BASES;
export const esBase = (b: unknown): b is Base => typeof b === 'string' && b in BASES;

// Base de una receta (lo guarda el repaso con IA en recetas.bases).
export interface BaseReceta {
  base: Base;
  paso: number; // paso (desde 0) en el que se prepara
  ingredientes: string[]; // ingredientes de la receta que se usan en la base
}

export const basesValidas = (v: unknown): BaseReceta[] =>
  Array.isArray(v)
    ? v
        .filter((b) => b && esBase(b.base) && Number.isInteger(b.paso) && b.paso >= 0)
        .map((b) => ({ base: b.base as Base, paso: b.paso as number, ingredientes: Array.isArray(b.ingredientes) ? b.ingredientes.map(String).slice(0, 12) : [] }))
    : [];

const diaNum = (f: string) => Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10)) / 86_400_000;
export const diasEntre = (a: string, b: string) => Math.round(diaNum(b) - diaNum(a));

// Lunes de la semana de una fecha (AAAA-MM-DD).
export function lunesDe(fecha: string): string {
  const d = new Date(`${fecha}T12:00:00Z`);
  const dia = (d.getUTCDay() + 6) % 7; // lunes = 0
  d.setUTCDate(d.getUTCDate() - dia);
  return d.toISOString().slice(0, 10);
}

export interface ComidaPlan {
  id: number;
  fecha: string;
  tipo: string;
  receta: { id: number; bases?: BaseReceta[] | null; congelable?: boolean | null };
}

export interface Propuesta {
  tipo: 'base' | 'congelar';
  base: Base | null;
  origen: number; // id de la comida en la que se hace de más
  destino: number; // id de la comida en la que se aprovecha
}

const principal = (t: string) => t === 'almuerzo' || t === 'cena';

// Propuestas de una semana, sin IA:
// - base: la misma base en dos comidas principales a 1 o 2 días (o el mismo día, de comida a cena), dentro de lo que aguanta;
// - congelar: un plato congelable de esta semana se hace el doble y la mitad se cena la semana siguiente.
// Cada comida entra como mucho en una propuesta. Como mucho 2 de cada tipo por semana.
export function proponerAprovechamientos(
  comidas: ComidaPlan[],
  semana: string,
  // ¿Poner esta receta en esa comida repetiría el ingrediente principal de la otra comida del día?
  chocaDia?: (destino: ComidaPlan, recetaId: number) => boolean,
): Propuesta[] {
  const lista = comidas.filter((c) => principal(c.tipo)).sort((a, b) => a.fecha.localeCompare(b.fecha) || (a.tipo === 'almuerzo' ? -1 : 1));
  const usadas = new Set<number>();
  const propuestas: Propuesta[] = [];
  const finSemana = new Date(`${semana}T12:00:00Z`);
  finSemana.setUTCDate(finSemana.getUTCDate() + 6);
  const domingo = finSemana.toISOString().slice(0, 10);
  const enSemana = (f: string) => f >= semana && f <= domingo;

  let bases = 0;
  for (const o of lista) {
    if (bases >= 2 || !enSemana(o.fecha) || usadas.has(o.id)) continue;
    for (const b of basesValidas(o.receta.bases)) {
      const d = lista.find(
        (x) =>
          x.id !== o.id &&
          !usadas.has(x.id) &&
          x.receta.id !== o.receta.id &&
          (x.fecha > o.fecha || (x.fecha === o.fecha && o.tipo === 'almuerzo' && x.tipo === 'cena')) &&
          diasEntre(o.fecha, x.fecha) <= Math.min(2, BASES[b.base].dias) &&
          basesValidas(x.receta.bases).some((y) => y.base === b.base),
      );
      if (d) {
        propuestas.push({ tipo: 'base', base: b.base, origen: o.id, destino: d.id });
        usadas.add(o.id).add(d.id);
        bases++;
        break;
      }
    }
  }

  // Congelar: el plato se hace el doble y la mitad se cena la semana siguiente, el mismo día de la semana
  // (o uno de al lado); esa cena se cambia por este plato al decir que sí.
  let congelar = 0;
  for (const o of lista) {
    if (congelar >= 2 || !enSemana(o.fecha) || usadas.has(o.id) || !o.receta.congelable) continue;
    const d = [7, 6, 8]
      .map((n) => lista.find((x) => !usadas.has(x.id) && x.tipo === 'cena' && x.receta.id !== o.receta.id && diasEntre(o.fecha, x.fecha) === n && (!chocaDia || !chocaDia(x, o.receta.id))))
      .find(Boolean);
    if (d) {
      propuestas.push({ tipo: 'congelar', base: null, origen: o.id, destino: d.id });
      usadas.add(o.id).add(d.id);
      congelar++;
    }
  }
  return propuestas;
}

// ¿Esta comida forma parte de un «cocina una vez, come dos» aceptado? (entonces no se cambia el plato
// ni sus ingredientes, para no romper el doble ni lo que se guardó o congeló).
// deno-lint-ignore no-explicit-any
export async function comidaAprovechada(admin: any, userId: string, comidaId: number): Promise<boolean> {
  const { count } = await admin
    .from('aprovechamientos')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('estado', 'si')
    .or(`origen_comida_id.eq.${comidaId},destino_comida_id.eq.${comidaId}`);
  return (count ?? 0) > 0;
}

export const MENSAJE_APROVECHADA = 'Este plato forma parte de «Cocina una vez, come dos» (lo haces de más o ya lo tienes guardado), así que no se puede cambiar.';
