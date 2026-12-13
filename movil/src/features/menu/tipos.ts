export type TipoComida = 'desayuno' | 'media_manana' | 'almuerzo' | 'merienda' | 'cena' | 'otro';

export const TIPOS: Record<TipoComida, { texto: string; emoji: string; fondo: string }> = {
  desayuno: { texto: 'Desayuno', emoji: '☕', fondo: '#FBF1CC' },
  media_manana: { texto: 'Media mañana', emoji: '🍎', fondo: '#F6E5E1' },
  almuerzo: { texto: 'Almuerzo', emoji: '🍲', fondo: '#E6EDDC' },
  merienda: { texto: 'Merienda', emoji: '🥜', fondo: '#F2EADF' },
  cena: { texto: 'Cena', emoji: '🥗', fondo: '#E3EFF1' },
  otro: { texto: 'Dulce o extra', emoji: '🍰', fondo: '#F0EEE7' },
};

export interface Ingrediente {
  orden: number;
  nombre: string;
  cantidad: number | null;
  unidad: string | null;
  nota: string | null;
  seccion: string | null;
}

export interface Nutricion {
  kcal?: number | null;
  proteinas?: number | null;
  hidratos?: number | null;
  grasas?: number | null;
  fibra?: number | null;
}

export interface Receta {
  id: number;
  nombre: string;
  descripcion: string | null;
  tipo_comida: TipoComida;
  nivel: 'facil' | 'medio' | 'elaborado';
  minutos: number | null;
  raciones: number;
  pasos: string[];
  consejos: string[];
  sustituciones: string[];
  nutricion: Nutricion | null;
  alergenos: string[];
  etiquetas: string[];
  imagen: string | null;
  imagen_mini?: string | null;
  ingredientes: Ingrediente[];
  // Solo en las recetas guardadas de redes: vídeo original (reproductor oficial), enlace y autor.
  nota_airfryer?: string | null;
  avisos?: string[] | null; // alto contenido en azúcar, grasas… (especiales de temporada)
  solo_especial?: boolean;
  dulce?: boolean; // bizcochos, tartas, postres…: nunca en el menú diario
  aparatos?: string[] | null;
  origen_url?: string | null;
  origen_autor?: string | null;
  // Versión 1.2
  pasos_olla?: string[] | null; // pasos para hacerla en olla exprés (solo las que tiene sentido)
  coste_racion?: number | null; // € por ración, aproximado
  congelable?: boolean | null;
  meses_congelado?: number | null;
  bases?: { base: string; paso: number; ingredientes: string[] }[] | null;
}

export interface Comida {
  id: number;
  fecha: string;
  orden: number;
  tipo_comida: TipoComida;
  receta_id: number | null;
  factor: number;
  kcal: number | null;
  hecha: boolean;
  fuera?: boolean; // «No como en casa» (Organiza tu semana)
  aprovechada?: boolean; // en un «cocina una vez, come dos» aceptado: no se cambia
  cambios?: Record<string, string> | null; // ingredientes cambiados con «Equivalente» en la lista de la compra
  receta: { id: number; nombre: string; minutos: number | null; descripcion: string | null; imagen: string | null; imagen_mini?: string | null } | null;
}

export const NOMBRE_ALERGENO: Record<string, string> = {
  gluten: 'gluten',
  crustaceos: 'crustáceos',
  huevos: 'huevo',
  pescado: 'pescado',
  cacahuetes: 'cacahuete',
  soja: 'soja',
  lacteos: 'lácteos',
  frutos_cascara: 'frutos secos',
  apio: 'apio',
  mostaza: 'mostaza',
  sesamo: 'sésamo',
  sulfitos: 'sulfitos',
  altramuces: 'altramuces',
  moluscos: 'moluscos',
};

export const NIVEL: Record<Receta['nivel'], string> = { facil: 'Fácil', medio: 'Media', elaborado: 'Elaborada' };
