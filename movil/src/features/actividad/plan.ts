// Plan de actividad de la semana, sin IA: días repartidos, sesiones según el lugar, el nivel y la edad.
// - Con más años: nada de impacto (saltos, carrera) y más movilidad y equilibrio.
// - «Solo moverme un poco»: retos de caminar con un par de ejercicios suaves.
// - Las sesiones cambian cada semana (se eligen con una semilla de la semana) y alternan piernas y brazos.
import { EJERCICIOS } from './ejercicios';
import type { Ejercicio, EjercicioSesion, NivelDeporte, PerfilActividad, Sesion, TipoEjercicio } from './tipos';

// Días de la semana (0 = lunes) para cada número de días.
const REPARTO: Record<number, number[]> = { 1: [2], 2: [1, 4], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5] };

const deISO = (s: string) => {
  const [a, m, d] = s.split('-').map(Number);
  return new Date(a, m - 1, d);
};
const aISO = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const lunesDe = (fecha: string) => {
  const d = deISO(fecha);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return aISO(d);
};
const masDias = (fecha: string, n: number) => {
  const d = deISO(fecha);
  d.setDate(d.getDate() + n);
  return aISO(d);
};

function azar(semilla: string) {
  let h = 2166136261;
  for (const c of semilla) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

function barajar<T>(lista: T[], r: () => number): T[] {
  const c = [...lista];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

export function apto(e: Ejercicio, p: PerfilActividad): boolean {
  if (!e.lugares.includes(p.lugar)) return false;
  if (!e.niveles.includes(p.nivel)) return false;
  if (e.impacto && (p.edad >= 55 || p.nivel === 'moverse' || p.nivel === 'suave')) return false;
  if (e.edadMax !== null && p.edad > e.edadMax) return false;
  return true;
}

const SERIES: Record<NivelDeporte, number> = { moverse: 1, suave: 2, medio: 3, intenso: 3 };
const ESCALA: Record<NivelDeporte, number> = { moverse: 0.8, suave: 0.8, medio: 1, intenso: 1.25 };

function dosisDe(e: Ejercicio, nivel: NivelDeporte, series: number): { texto: string; segundos: number } {
  const lados = e.dosis.lados ? ' por lado' : '';
  const veces = series > 1 ? `${series} series de ` : '';
  if (e.dosis.reps) {
    const reps = Math.max(5, Math.round((e.dosis.reps * ESCALA[nivel]) / 2) * 2);
    return { texto: `${veces}${reps} repeticiones${lados}`, segundos: series * reps * 3 * (e.dosis.lados ? 2 : 1) };
  }
  const s = e.dosis.segundos ?? 30;
  if (s >= 120) return { texto: `${Math.round(s / 60)} minutos`, segundos: s };
  const seg = Math.round((s * ESCALA[nivel]) / 5) * 5;
  return { texto: `${veces}${seg} segundos${lados}`, segundos: series * seg * (e.dosis.lados ? 2 : 1) };
}

// Minutos de caminar del reto según la edad y el nivel.
export function minutosCaminar(p: PerfilActividad): number {
  const base = p.edad >= 70 ? 15 : p.edad >= 60 ? 20 : 25;
  return p.nivel === 'moverse' ? base : base + 10;
}

function sesion(p: PerfilActividad, fecha: string, n: number, r: () => number): Sesion {
  const aptos = EJERCICIOS.filter((e) => apto(e, p));
  const de = (tipos: TipoEjercicio[], cuantos: number, excluir: string[] = []) =>
    barajar(
      aptos.filter((e) => tipos.includes(e.tipo) && !excluir.includes(e.id) && e.id !== 'caminar' && e.id !== 'trotar'),
      r,
    ).slice(0, cuantos);
  const lista: Ejercicio[] = [];
  let titulo: string;
  const caminar = EJERCICIOS.find((e) => e.id === 'caminar')!;
  if (p.nivel === 'moverse') {
    // Reto de caminar y un par de ejercicios suaves.
    titulo = `Reto: camina ${minutosCaminar(p)} minutos`;
    lista.push(caminar, ...de(['movilidad', 'equilibrio'], 1), ...de(['estiramiento'], 1));
  } else if (p.lugar === 'fuera') {
    const trotar = aptos.find((e) => e.id === 'trotar');
    titulo = n % 2 === 0 ? 'Paseo activo y fuerza' : trotar ? 'Trote suave y estiramientos' : 'Paseo largo y movilidad';
    lista.push(...de(['movilidad'], 1), n % 2 === 1 && trotar ? trotar : caminar, ...de(['fuerza'], 2), ...de(['estiramiento'], 1));
  } else {
    // Sesiones A (más piernas y equilibrio) y B (más brazos, tronco y cardio), alternas.
    const piernas = ['sentadilla', 'sentadilla-silla', 'zancada-atras', 'puente-gluteo', 'talones', 'pierna-lateral', 'sentadilla-copa', 'peso-muerto-rumano', 'extension-rodilla'];
    const fuerza = aptos.filter((e) => e.tipo === 'fuerza');
    const deFuerza = (dePiernas: boolean, cuantos: number) =>
      barajar(
        fuerza.filter((e) => piernas.includes(e.id) === dePiernas),
        r,
      ).slice(0, cuantos);
    const cuantos = p.nivel === 'suave' ? 3 : 4;
    const a = n % 2 === 0;
    titulo = a ? 'Fuerza de piernas y equilibrio' : 'Fuerza de brazos y tronco';
    const principal = [...deFuerza(a, cuantos - 1), ...deFuerza(!a, 1)];
    lista.push(...de(['movilidad'], 1), ...principal, ...de(a ? ['equilibrio'] : ['cardio'], 1), ...de(['estiramiento'], 1));
    if (lista.length < 4) lista.push(...de(['fuerza', 'movilidad', 'equilibrio'], 4 - lista.length, lista.map((e) => e.id)));
  }
  const unicos = lista.filter((e, i) => lista.findIndex((x) => x.id === e.id) === i);
  let segundos = 0;
  const ejercicios: EjercicioSesion[] = unicos.map((e) => {
    const series = e.id === 'caminar' || e.id === 'trotar' || e.tipo === 'estiramiento' || e.tipo === 'movilidad' ? 1 : SERIES[p.nivel];
    const d = e.id === 'caminar' ? { texto: `${minutosCaminar(p)} minutos`, segundos: minutosCaminar(p) * 60 } : dosisDe(e, p.nivel, series);
    segundos += d.segundos + series * 40;
    return { ejercicio: e, series, dosis: d.texto };
  });
  return { clave: p.nivel === 'moverse' ? 'reto-caminar' : `sesion-${n % 2 === 0 ? 'a' : 'b'}`, fecha, titulo, minutos: Math.max(10, Math.round(segundos / 60 / 5) * 5), ejercicios };
}

// Sesiones de la semana de «fecha» (lunes a domingo).
export function semana(p: PerfilActividad, fecha: string): Sesion[] {
  if (!p.dias) return [];
  const lunes = lunesDe(fecha);
  const r = azar(`${lunes}|${p.lugar}|${p.nivel}|${p.edad}`);
  return (REPARTO[Math.min(6, Math.max(1, p.dias))] ?? REPARTO[3]).map((dia, n) => sesion(p, masDias(lunes, dia), n, r));
}

export const DIAS_SEMANA = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
export const diasDeLaSemana = (fecha: string) => {
  const lunes = lunesDe(fecha);
  return DIAS_SEMANA.map((letra, i) => ({ letra, fecha: masDias(lunes, i) }));
};
