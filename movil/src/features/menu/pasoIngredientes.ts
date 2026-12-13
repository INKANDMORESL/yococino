// Qué ingredientes nombra cada paso, para enseñar su cantidad debajo del texto (sin tener que subir a la lista).
// Primero se busca el nombre completo («aceite de oliva»); si no está, su palabra principal («el aceite»).
// Lo que va «al gusto» (sal, pimienta…) no se enseña.
import { normalizar } from '../../lib/texto';
import type { Ingrediente } from './tipos';

// Palabras que no sirven para reconocer un ingrediente por sí solas.
const GENERICAS = new Set([
  'de', 'del', 'la', 'el', 'los', 'las', 'en', 'con', 'y', 'para', 'sin', 'al', 'a',
  'fresco', 'fresca', 'frescos', 'frescas', 'picado', 'picada', 'molido', 'molida', 'virgen', 'extra',
  'natural', 'entero', 'entera', 'grande', 'grandes', 'pequeno', 'pequena', 'mediano', 'mediana', 'cocido', 'cocida',
  'seco', 'seca', 'secos', 'secas', 'rojo', 'roja', 'verde', 'blanco', 'blanca', 'negro', 'negra', 'dulce', 'tierno', 'tierna',
  'troceado', 'troceada', 'rallado', 'rallada', 'congelado', 'congelada', 'bajo', 'baja', 'desnatado', 'semidesnatado', 'integral',
]);

const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Encuentra la forma (admite plural) como palabra entera; devuelve la posición o -1.
function posicion(texto: string, forma: string): number {
  const formas = new Set([forma, forma.replace(/es$/, ''), forma.replace(/s$/, ''), forma.replace(/ces$/, 'z')].filter((f) => f.length >= 3));
  let mejor = -1;
  for (const f of formas) {
    const m = new RegExp(`(^| )${escapar(f)}(s|es)?( |$)`).exec(texto);
    if (m && (mejor < 0 || m.index < mejor)) mejor = m.index;
  }
  return mejor;
}

export function ingredientesDelPaso<T extends Pick<Ingrediente, 'nombre' | 'cantidad' | 'unidad'>>(paso: string, ingredientes: T[]): T[] {
  const texto = ` ${normalizar(paso)} `;
  const encontrados: { ing: T; pos: number }[] = [];
  for (const ing of ingredientes) {
    if (ing.cantidad === null || ing.cantidad === undefined || ing.unidad === 'al gusto') continue;
    const nombre = normalizar(ing.nombre);
    if (!nombre) continue;
    let pos = posicion(texto, nombre);
    // Si no sale entero, su primera palabra con significado («pimiento») o la última («pechuga de pollo» → «pollo»).
    const utiles = nombre.split(' ').filter((p) => p.length >= 3 && !GENERICAS.has(p));
    for (const palabra of [utiles[0], utiles[utiles.length - 1]]) {
      if (pos >= 0 || !palabra) break;
      pos = posicion(texto, palabra);
    }
    if (pos >= 0) encontrados.push({ ing, pos });
  }
  return encontrados.sort((a, b) => a.pos - b.pos).map((e) => e.ing);
}
