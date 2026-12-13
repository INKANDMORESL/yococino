// Categorías del recetario por ingrediente principal (carne, pescado…), para los filtros de la pestaña Recetas.
// Se deducen del nombre del plato y de sus ingredientes, sin IA. Sin dependencias de Deno: se prueban en reglas_test.ts.
import { contieneAlimento, normalizar } from './texto.ts';
import { seHaceEnAirfryer } from './aparatos.ts';

export const SUBCATEGORIAS: Record<string, Record<string, string[]>> = {
  carne: {
    pollo: ['pollo', 'pechuga de pollo', 'muslo de pollo', 'contramuslo'],
    pavo: ['pavo', 'pechuga de pavo'],
    ternera: ['ternera', 'buey', 'vaca', 'añojo', 'carne picada'],
    cerdo: ['cerdo', 'lomo de cerdo', 'lomo adobado', 'cinta de lomo', 'panceta', 'chorizo', 'jamon serrano', 'jamon iberico', 'jamon cocido', 'secreto iberico', 'presa iberica', 'costilla', 'morcilla'],
    cordero: ['cordero'],
    conejo: ['conejo'],
  },
  pescado: {
    blanco: ['merluza', 'bacalao', 'pescadilla', 'rape', 'lubina', 'dorada', 'lenguado', 'gallo', 'rodaballo', 'abadejo', 'corvina', 'pescado blanco'],
    azul: ['salmon', 'atun', 'sardina', 'boqueron', 'caballa', 'bonito', 'trucha', 'anchoa', 'jurel', 'emperador', 'pez espada', 'pescado azul'],
  },
};

const GRUPOS: Record<string, string[]> = {
  marisco: ['gamba', 'langostino', 'mejillon', 'almeja', 'calamar', 'sepia', 'pulpo', 'chipiron', 'berberecho', 'navaja', 'vieira', 'cigala', 'marisco'],
  huevos: ['huevo', 'clara de huevo'],
  legumbres: ['lenteja', 'garbanzo', 'alubia', 'judion', 'frijol', 'edamame', 'hummus', 'soja texturizada'],
  pasta_arroz: ['pasta', 'espagueti', 'macarron', 'tallarin', 'fideo', 'lasaña', 'arroz', 'cuscus', 'ñoqui', 'quinoa'],
};

export const CATEGORIAS = ['carne', 'pescado', 'marisco', 'huevos', 'legumbres', 'vegetal', 'pasta_arroz', 'airfryer'] as const;
export type Categoria = (typeof CATEGORIAS)[number];

// "Jamón de pavo" no es cerdo y "lomo de salmón" no es carne: se quitan antes de buscar.
const quitarConfusiones = (t: string) => t.replace(/jamon de pavo/g, 'pavo').replace(/lomos? de (salmon|bacalao|atun|merluza|bonito|rape)/g, '$1');

const hay = (texto: string, palabras: string[]) => palabras.some((p) => contieneAlimento(texto, p));

export function categoriasDe(r: { nombre: string; ingredientes?: { nombre: string }[] | null; aparatos?: string[] | null; nota_airfryer?: string | null }): { categorias: Categoria[]; sub: string[] } {
  const texto = quitarConfusiones(normalizar([r.nombre, ...(r.ingredientes ?? []).map((i) => i.nombre)].join(' | ')));
  const categorias = new Set<Categoria>();
  const sub: string[] = [];
  for (const [cat, subs] of Object.entries(SUBCATEGORIAS)) {
    for (const [s, palabras] of Object.entries(subs)) {
      if (hay(texto, palabras)) {
        categorias.add(cat as Categoria);
        sub.push(s);
      }
    }
  }
  for (const [cat, palabras] of Object.entries(GRUPOS)) if (hay(texto, palabras)) categorias.add(cat as Categoria);
  if (!categorias.has('carne') && !categorias.has('pescado') && !categorias.has('marisco')) categorias.add('vegetal');
  // Se hace en airfryer (plato de airfryer o de horno con su nota para airfryer).
  if (seHaceEnAirfryer(r.aparatos, r.nota_airfryer)) categorias.add('airfryer');
  return { categorias: [...categorias], sub };
}

// Ingredientes principales de un plato, para no repetirlos en la comida y la cena del mismo día
// (pollo y pollo, garbanzos y lentejas…). Se miran primero en el nombre del plato; si el nombre no dice nada,
// en los ingredientes (así el caldo de pollo de unas lentejas no cuenta como pollo).
export function principalesDe(r: { nombre: string; ingredientes?: { nombre: string }[] | null }): Set<string> {
  const delNombre = categoriasDe({ nombre: r.nombre });
  const dice = delNombre.sub.length > 0 || delNombre.categorias.some((c) => c !== 'vegetal');
  const c = dice ? delNombre : categoriasDe({ nombre: r.nombre, ingredientes: r.ingredientes });
  const principales = new Set<string>(c.sub);
  for (const g of ['legumbres', 'huevos', 'marisco', 'pasta_arroz']) if ((c.categorias as string[]).includes(g)) principales.add(g);
  for (const cat of ['carne', 'pescado']) {
    const subs = Object.keys(SUBCATEGORIAS[cat]);
    if ((c.categorias as string[]).includes(cat) && !c.sub.some((s) => subs.includes(s))) principales.add(cat);
  }
  return principales;
}

export const compartenPrincipal = (a: Set<string>, b: Set<string>) => [...a].some((x) => b.has(x));
