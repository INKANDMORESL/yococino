// Coste aproximado de las recetas con precios medios de supermercado en España (tabla precios_ingredientes).
// Sin dependencias de Deno: se prueba en reglas_test.ts.

export interface Precio {
  eur_kg: number | null; // € por kg (o por litro)
  g_ud: number | null; // gramos de una unidad
}

// Gramos (o ml) que supone una cantidad en la unidad de la receta.
export function gramosDe(cantidad: number | null, unidad: string | null, gUd: number | null): number {
  if (cantidad === null || cantidad === undefined || !(cantidad > 0)) return 0;
  switch (unidad) {
    case 'g':
    case 'ml':
      return cantidad;
    case 'kg':
    case 'l':
      return cantidad * 1000;
    case 'ud':
      return cantidad * (gUd && gUd > 0 ? gUd : 100);
    case 'cda':
      return cantidad * 15;
    case 'cdta':
      return cantidad * 5;
    case 'pizca':
      return cantidad * 0.5;
    default:
      return 0; // «al gusto»
  }
}

export function costeIngrediente(cantidad: number | null, unidad: string | null, precio: Precio | undefined): number {
  if (!precio?.eur_kg) return 0;
  return (gramosDe(cantidad, unidad, precio.g_ud) / 1000) * precio.eur_kg;
}

// Coste de una ración en euros, redondeado a céntimos.
export function costeRacion(
  ingredientes: { nombre: string; cantidad: number | null; unidad: string | null }[],
  raciones: number | null,
  precioDe: (nombre: string) => Precio | undefined,
): number {
  const total = ingredientes.reduce((s, i) => s + costeIngrediente(i.cantidad, i.unidad, precioDe(i.nombre)), 0);
  return Math.round((total / Math.max(1, raciones ?? 1)) * 100) / 100;
}

// Presupuesto: barra de 20 a 80 € por persona y semana (de 5 en 5); null = «me da igual».
export const PRESUPUESTO_MIN = 20;
export const PRESUPUESTO_MAX = 80;
// Por debajo de esto es difícil comer variado y equilibrado: se avisa y se hace el menú más barato que siga siendo sano.
export const PRESUPUESTO_AJUSTADO = 30;

export const presupuestoValido = (v: unknown): number | null => {
  const n = Number(v);
  return v === null || v === undefined || v === '' || !Number.isFinite(n) ? null : Math.min(PRESUPUESTO_MAX, Math.max(PRESUPUESTO_MIN, Math.round(n)));
};

// Coste típico de una ración cuando aún no se sabe el de la receta.
export const COSTE_TIPICO: Record<string, number> = { desayuno: 0.8, media_manana: 0.5, almuerzo: 2.5, merienda: 0.6, cena: 2.2, otro: 1.5 };
