// Logros de actividad: se calculan con lo hecho (sin servidor).
import { lunesDe } from './plan';

export interface Logro {
  id: string;
  emoji: string;
  titulo: string;
  detalle: string;
  conseguido: boolean;
}

export function logros(hechas: { fecha: string }[], diasPorSemana: number): Logro[] {
  const total = hechas.length;
  const porSemana = new Map<string, number>();
  for (const h of hechas) porSemana.set(lunesDe(h.fecha), (porSemana.get(lunesDe(h.fecha)) ?? 0) + 1);
  const semanaCompleta = [...porSemana.values()].some((n) => n >= Math.max(1, diasPorSemana));
  // Racha: semanas seguidas (hasta la actual) con al menos una sesión.
  const semanas = [...porSemana.keys()].sort();
  let racha = 0;
  let mejor = 0;
  let anterior: number | null = null;
  for (const s of semanas) {
    const t = new Date(`${s}T12:00:00`).getTime();
    racha = anterior !== null && Math.round((t - anterior) / (7 * 86_400_000)) === 1 ? racha + 1 : 1;
    mejor = Math.max(mejor, racha);
    anterior = t;
  }
  const l = (id: string, emoji: string, titulo: string, detalle: string, conseguido: boolean): Logro => ({ id, emoji, titulo, detalle, conseguido });
  return [
    l('primera', '🌱', 'Primer paso', 'Tu primera sesión', total >= 1),
    l('semana', '🏅', 'Semana completa', 'Todas las sesiones de una semana', semanaCompleta),
    l('cinco', '💪', '5 sesiones', 'Ya es un hábito', total >= 5),
    l('racha4', '🔥', '4 semanas seguidas', 'Sin dejarlo ni una semana', mejor >= 4),
    l('diez', '⭐', '10 sesiones', '¡Vas genial!', total >= 10),
    l('veinticinco', '🏆', '25 sesiones', 'Constancia de campeón', total >= 25),
    l('cincuenta', '👑', '50 sesiones', 'Imparable', total >= 50),
  ];
}
