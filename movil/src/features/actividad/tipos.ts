// Actividad física: tipos compartidos.
export type Lugar = 'casa' | 'gimnasio' | 'fuera';
export type NivelDeporte = 'moverse' | 'suave' | 'medio' | 'intenso';
export type TipoEjercicio = 'fuerza' | 'movilidad' | 'cardio' | 'equilibrio' | 'estiramiento';

export interface Ejercicio {
  id: string;
  nombre: string;
  tipo: TipoEjercicio;
  lugares: Lugar[];
  niveles: NivelDeporte[];
  impacto: boolean;
  material: string | null;
  dosis: { reps?: number; segundos?: number; lados?: boolean };
  pasos: string[];
  consejo: string;
  edadMax: number | null;
}

export interface PerfilActividad {
  edad: number;
  dias: number; // 0 = de momento no
  lugar: Lugar;
  nivel: NivelDeporte;
}

export interface EjercicioSesion {
  ejercicio: Ejercicio;
  series: number;
  dosis: string; // «3 series de 10» / «2 series de 30 segundos por lado»
}

export interface Sesion {
  clave: string; // se guarda en actividad_hecha (una por día)
  fecha: string;
  titulo: string;
  minutos: number;
  ejercicios: EjercicioSesion[];
}

export const MEDIA = 'https://yococino.app/ejercicios';
export const gifDe = (id: string) => `${MEDIA}/${id}.gif`;
export const videoDe = (id: string) => `${MEDIA}/${id}.mp4`;
export const portadaDe = (id: string) => `${MEDIA}/${id}.jpg`;
