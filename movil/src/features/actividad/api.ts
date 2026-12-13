// Actividad: perfil (días, lugar, nivel y edad) y lo hecho (tabla actividad_hecha).
import { supabase } from '../../lib/supabase';
import type { Lugar, NivelDeporte, PerfilActividad } from './tipos';

const edadDe = (nacimiento: string | null) => {
  if (!nacimiento) return 40;
  const n = new Date(`${nacimiento}T12:00:00`);
  const hoy = new Date();
  let edad = hoy.getFullYear() - n.getFullYear();
  if (hoy.getMonth() < n.getMonth() || (hoy.getMonth() === n.getMonth() && hoy.getDate() < n.getDate())) edad--;
  return edad;
};

export async function cargarPerfilActividad(): Promise<PerfilActividad> {
  const { data } = await supabase.from('profiles').select('fecha_nacimiento, deporte_dias, deporte_lugar, deporte_nivel').maybeSingle();
  return {
    edad: edadDe((data?.fecha_nacimiento as string | null) ?? null),
    dias: Number(data?.deporte_dias ?? 0),
    lugar: ((data?.deporte_lugar as Lugar | null) ?? 'casa') as Lugar,
    nivel: ((data?.deporte_nivel as NivelDeporte | null) ?? 'suave') as NivelDeporte,
  };
}

export interface Hecha {
  fecha: string;
  sesion: string;
  minutos: number | null;
}

export async function cargarHechas(desde: string): Promise<Hecha[]> {
  const { data, error } = await supabase.from('actividad_hecha').select('fecha, sesion, minutos').gte('fecha', desde).order('fecha');
  if (error) throw new Error('No hemos podido cargar tu actividad.');
  return (data ?? []) as Hecha[];
}

export async function apuntarHecha(userId: string, fecha: string, sesion: string, minutos: number) {
  const { error } = await supabase.from('actividad_hecha').upsert({ user_id: userId, fecha, sesion, minutos }, { onConflict: 'user_id,fecha,sesion', ignoreDuplicates: true });
  if (error) throw new Error('No se ha podido guardar. Revisa tu conexión.');
}

export async function quitarHecha(fecha: string, sesion: string) {
  const { error } = await supabase.from('actividad_hecha').delete().eq('fecha', fecha).eq('sesion', sesion);
  if (error) throw new Error('No se ha podido guardar. Revisa tu conexión.');
}
