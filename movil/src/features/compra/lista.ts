// Junta los ingredientes de varias comidas en una lista de la compra.
import { mayuscula, normalizar } from '../../lib/texto';
import { enPiezas } from '../menu/piezas';
import { multiplicador, type Aprovechado } from '../menu/aprovechar';

export const SECCIONES: { clave: string; texto: string; emoji: string }[] = [
  { clave: 'fruta_verdura', texto: 'Frutas y verduras', emoji: '🥦' },
  { clave: 'carne_pescado', texto: 'Carne, pescado y huevos', emoji: '🥩' },
  { clave: 'lacteos', texto: 'Lácteos', emoji: '🥛' },
  { clave: 'cereales', texto: 'Pan, cereales y pasta', emoji: '🍞' },
  { clave: 'despensa', texto: 'Despensa', emoji: '🥫' },
  { clave: 'congelados', texto: 'Congelados', emoji: '🧊' },
];

export interface IngredienteCompra {
  nombre: string;
  cantidad: number | null;
  unidad: string | null;
  seccion: string | null;
}

export interface ComidaConIngredientes {
  id?: number;
  fecha?: string;
  tipo_comida?: string;
  hecha?: boolean;
  factor: number;
  cambios?: Record<string, string> | null; // ingredientes cambiados con «Equivalente»: { merluza: 'rosada' }
  receta: {
    id?: number;
    nombre?: string;
    coste_racion?: number | null;
    bases?: { base: string; ingredientes: string[] }[] | null;
    ingredientes: IngredienteCompra[];
  } | null;
  // Cocina una vez, come dos: lo que se hace de más (el doble) o ya está hecho (nada que comprar).
  aprovecha?: Aprovechado[];
}

export interface Articulo {
  clave: string;
  nombre: string;
  cantidad: number | null;
  unidad: string;
  seccion: string;
  platos: number;
}

const UNIDADES_SUMABLES = new Set(['g', 'ml', 'ud', 'cda', 'cdta', 'pizca']);

// Raciones de la casa: la tuya (ajustada a tu plan con el factor), una ración normal por cada otro adulto
// y algo más de media por cada peque (orientativo: los peques comen según su hambre).
export const RACION_PEQUE = 0.6;
export interface Comensales {
  adultos: number;
  peques: number;
}

export function agruparCompra(comidas: ComidaConIngredientes[], casa: Comensales = { adultos: 1, peques: 0 }): Articulo[] {
  const otros = Math.max(0, casa.adultos - 1) + Math.max(0, casa.peques) * RACION_PEQUE;
  const mapa = new Map<string, Articulo>();
  for (const c of comidas) {
    for (const original of c.receta?.ingredientes ?? []) {
      const cambiado = c.cambios?.[normalizar(original.nombre)];
      const i = cambiado ? { ...original, nombre: cambiado } : original;
      const nombre = normalizar(i.nombre);
      if (!nombre) continue;
      const veces = multiplicador(original.nombre, c.aprovecha ?? [], c.receta?.bases);
      if (veces === 0) continue; // ya está hecho otro día
      const unidad = i.unidad && UNIDADES_SUMABLES.has(i.unidad) ? i.unidad : 'al gusto';
      const clave = `${nombre}|${unidad}`;
      const cantidad = unidad === 'al gusto' || i.cantidad === null ? null : i.cantidad * ((c.factor || 1) + otros) * veces;
      const previo = mapa.get(clave);
      if (previo) {
        previo.platos += 1;
        if (cantidad !== null) previo.cantidad = (previo.cantidad ?? 0) + cantidad;
      } else {
        mapa.set(clave, {
          clave,
          nombre: mayuscula(i.nombre.trim()),
          cantidad,
          unidad,
          seccion: SECCIONES.some((s) => s.clave === i.seccion) ? (i.seccion as string) : 'despensa',
          platos: 1,
        });
      }
    }
  }
  return [...mapa.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

// Coste aproximado de la compra (precios medios de supermercado): ración de cada receta por los que coméis.
export function costeCompra(comidas: ComidaConIngredientes[], casa: Comensales = { adultos: 1, peques: 0 }): number | null {
  const otros = Math.max(0, casa.adultos - 1) + Math.max(0, casa.peques) * RACION_PEQUE;
  let total = 0;
  let conPrecio = 0;
  for (const c of comidas) {
    const coste = c.receta?.coste_racion;
    if (coste === null || coste === undefined) continue;
    conPrecio++;
    const congelar = (c.aprovecha ?? []).find((a) => a.tipo === 'congelar');
    const veces = congelar ? (congelar.papel === 'origen' ? 2 : 0) : 1;
    total += Number(coste) * ((c.factor || 1) + otros) * veces;
  }
  // Sin precios aún (recetas recién creadas): mejor no enseñar un total engañoso.
  return conPrecio && conPrecio >= comidas.filter((c) => c.receta).length * 0.8 ? Math.round(total) : null;
}

// Cantidad para comprar: se redondea hacia arriba (no se compra medio huevo).
export function cantidadCompra(a: Articulo): string {
  if (a.cantidad === null) return '';
  const v = a.cantidad;
  // Lo que se compra por piezas: «2 (300 g)», redondeando hacia arriba a medias piezas.
  if (a.unidad === 'g') {
    const piezas = enPiezas(a.nombre, v, true);
    if (piezas) return piezas;
  }
  if (a.unidad === 'g' || a.unidad === 'ml') {
    if (v >= 1000) return `${(Math.ceil(v / 50) * 50 / 1000).toLocaleString('es-ES', { maximumFractionDigits: 2 })} ${a.unidad === 'g' ? 'kg' : 'l'}`;
    return `${v >= 50 ? Math.ceil(v / 10) * 10 : Math.ceil(v)} ${a.unidad}`;
  }
  if (a.unidad === 'ud') {
    const n = Math.ceil(v - 0.15);
    return `${Math.max(1, n)} ${n === 1 ? 'unidad' : 'unidades'}`;
  }
  if (a.unidad === 'pizca') return '';
  return `${Math.ceil(v)} ${a.unidad}`;
}
