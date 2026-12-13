// Datos de actividad para Inicio, Progreso y la pantalla de actividad (con caché para que se vea al momento).
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { guardarCache, leerCache } from '../../lib/cache';
import { hoyISO, sumarDias } from '../menu/fechas';
import { cargarHechas, cargarPerfilActividad, type Hecha } from './api';
import { lunesDe, semana } from './plan';
import type { PerfilActividad, Sesion } from './tipos';

export interface DatosActividad {
  perfil: PerfilActividad;
  hechas: Hecha[];
  sesiones: Sesion[]; // las de esta semana
}

export function useActividad() {
  const [datos, setDatos] = useState<DatosActividad | null>(leerCache<DatosActividad>('actividad') ?? null);
  const recargar = useCallback(async () => {
    const hoy = hoyISO();
    const [perfil, hechas] = await Promise.all([cargarPerfilActividad(), cargarHechas(sumarDias(lunesDe(hoy), -7 * 26))]);
    setDatos(guardarCache('actividad', { perfil, hechas, sesiones: semana(perfil, hoy) }));
  }, []);
  useFocusEffect(
    useCallback(() => {
      recargar().catch(() => {});
    }, [recargar]),
  );
  return { datos, recargar };
}

// Hechas esta semana y la sesión que toca hoy (o la próxima).
export function resumenSemana(d: DatosActividad) {
  const hoy = hoyISO();
  const lunes = lunesDe(hoy);
  const hechasSemana = d.hechas.filter((h) => h.fecha >= lunes);
  const hecha = (s: Sesion) => hechasSemana.some((h) => h.fecha === s.fecha && h.sesion === s.clave);
  const deHoy = d.sesiones.find((s) => s.fecha === hoy);
  const proxima = d.sesiones.find((s) => s.fecha >= hoy && !hecha(s));
  return { hechas: d.sesiones.filter(hecha).length, total: d.sesiones.length, deHoy, proxima, hecha };
}
