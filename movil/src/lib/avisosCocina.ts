// Avisos de cocina en el móvil (notificaciones locales, sin servidor): pocos y útiles.
// - Como mucho 3 cada 7 días y nunca dos días seguidos; entre las 9:00 y las 22:00.
// - Qué se avisa, por orden de importancia:
//   1. aprovechar: «Hoy, al hacer el sofrito, haz el doble para mañana» (cuando se dijo que sí);
//   2. sacar del congelador la noche antes lo que se congeló;
//   3. la víspera de algo que hay que dejar en remojo;
//   4. recetas largas o de horno: «Si quieres comer a las 14:00, te recomiendo empezar ya 😊».
// - Aparte, una vez: «Te quedan 2 días de prueba» a media mañana.
// - Oferta de Navidad (hasta el 31/12, solo a quien no es premium y si la tienda la tiene): el 23/12 por la tarde y
//   el 31/12 por la mañana («último día»). Respetan el interruptor de avisos de Perfil.
// Se reprograman cada vez que se abre Inicio (se borran los anteriores y se ponen los de los próximos 7 días).
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { aprovechadosDe, type Aprovechado } from '../features/menu/aprovechar';
import { sumarDias } from '../features/menu/fechas';
import { FIN_NAVIDAD } from '../features/plan/productos';
import { supabase } from './supabase';
import { cargarFuera, estaFuera } from '../features/menu/fuera';

const CANAL = 'avisos-cocina';
const MAX_SEMANA = 3;
const NOMBRE_BASE: Record<string, string> = {
  sofrito: 'el sofrito',
  caldo: 'el caldo',
  salsa_tomate: 'la salsa de tomate',
  legumbres_cocidas: 'las legumbres',
  arroz_cocido: 'el arroz',
  patata_cocida: 'la patata',
  verduras_asadas: 'las verduras asadas',
  pollo_cocinado: 'el pollo',
  huevo_cocido: 'los huevos cocidos',
};

interface ComidaAviso {
  id: number;
  fecha: string;
  tipo_comida: string;
  hecha: boolean;
  receta: { nombre: string; minutos: number | null; aparatos: string[] | null; pasos: string[] | null } | null;
}

interface Candidato {
  fecha: string; // día en que suena
  cuando: Date;
  prioridad: number;
  titulo: string;
  texto: string;
}

const enHora = (fecha: string, hhmm: string, menosMinutos = 0) => {
  const [a, m, d] = fecha.split('-').map(Number);
  const [h, mi] = hhmm.split(':').map(Number);
  const f = new Date(a, m - 1, d, h || 14, mi || 0, 0);
  f.setMinutes(f.getMinutes() - menosMinutos);
  // Nunca antes de las 9:00 ni después de las 22:00.
  if (f.getHours() < 9) f.setHours(9, 0, 0, 0);
  if (f.getHours() >= 22) f.setHours(21, 30, 0, 0);
  return f;
};

async function permiso(pedir: boolean): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CANAL, {
        name: 'Avisos de cocina',
        importance: Notifications.AndroidImportance.DEFAULT,
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      });
    }
    const actual = await Notifications.getPermissionsAsync();
    if (actual.granted) return true;
    if (!pedir || !actual.canAskAgain) return false;
    return (await Notifications.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

async function borrarProgramados() {
  const todos = await Notifications.getAllScheduledNotificationsAsync().catch(() => []);
  await Promise.all(
    todos
      .filter((n) => n.identifier.startsWith('cocina-') || n.identifier.startsWith('oferta-') || n.identifier === 'prueba-2-dias')
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier).catch(() => {})),
  );
}

export async function programarAvisos(opciones: { hoy: string; finPrueba: string | null; pedirPermiso: boolean; ofertaNavidad?: boolean }) {
  const { data: perfil } = await supabase.from('profiles').select('avisos_cocina, hora_comida, hora_cena').maybeSingle();
  await borrarProgramados();
  if (perfil?.avisos_cocina === false) return;
  if (!(await permiso(opciones.pedirPermiso))) return;
  const horaComida = (perfil?.hora_comida as string) || '14:00';
  const horaCena = (perfil?.hora_cena as string) || '21:00';
  const ahora = new Date();
  const { hoy } = opciones;

  const finOferta = new Date(FIN_NAVIDAD);
  // Aviso de fin de prueba: 2 días antes, a las 11:00.
  let diaAvisoPrueba: string | null = null;
  if (opciones.finPrueba) {
    const cuando = enHora(sumarDias(opciones.finPrueba, -2), '11:00');
    if (cuando > ahora) {
      diaAvisoPrueba = sumarDias(opciones.finPrueba, -2);
      const conOferta = !!opciones.ofertaNavidad && cuando <= finOferta;
      await Notifications.scheduleNotificationAsync({
        identifier: 'prueba-2-dias',
        content: {
          title: 'Te quedan 2 días de prueba 🍋',
          body: conOferta
            ? 'Hasta el 31 de diciembre, Premium anual a 19,99 € el primer año: tu menú, la lista de la compra y todas las recetas.'
            : 'Suscríbete para seguir con tu menú del mes, la lista de la compra y todas las recetas.',
          data: { tipo: 'prueba', url: '/suscripcion' },
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: cuando, channelId: CANAL },
      }).catch(() => {});
    }
  }

  // Oferta de Navidad: dos avisos con fecha fija (no el mismo día que el de fin de prueba).
  if (opciones.ofertaNavidad) {
    const avisosOferta = [
      { id: 'oferta-navidad-1', dia: '2026-12-23', hora: '19:30', titulo: '🎄 Yococino a mitad de precio', texto: 'Premium anual a 19,99 € el primer año. Tu menú hecho y la compra resuelta todo 2027. Solo hasta el 31 de diciembre.' },
      { id: 'oferta-navidad-2', dia: '2026-12-31', hora: '11:00', titulo: '⏳ Último día de la oferta', texto: 'Hoy es el último día para tener Premium anual a 19,99 € el primer año. Empieza 2027 con tu menú listo.' },
    ];
    for (const o of avisosOferta) {
      const cuando = enHora(o.dia, o.hora);
      if (cuando <= ahora || cuando > finOferta || o.dia === diaAvisoPrueba) continue;
      await Notifications.scheduleNotificationAsync({
        identifier: o.id,
        content: { title: o.titulo, body: o.texto, data: { tipo: 'oferta', url: '/suscripcion' } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: cuando, channelId: CANAL },
      }).catch(() => {});
    }
  }

  const { data } = await supabase
    .from('comidas')
    .select('id, fecha, tipo_comida, hecha, receta:recetas(nombre, minutos, aparatos, pasos)')
    .gte('fecha', hoy)
    .lte('fecha', sumarDias(hoy, 7))
    .in('tipo_comida', ['almuerzo', 'cena'])
    .order('fecha');
  const fuera = await cargarFuera(hoy, sumarDias(hoy, 7)).catch(() => new Set<string>());
  const comidas = ((data ?? []) as unknown as ComidaAviso[]).filter((c) => c.receta && !c.hecha && !estaFuera(fuera, c));
  const aprovechados = await aprovechadosDe(comidas.map((c) => c.id)).catch(() => new Map<number, Aprovechado[]>());
  const horaDe = (tipo: string) => (tipo === 'cena' ? horaCena : horaComida);
  const candidatos: Candidato[] = [];
  for (const c of comidas) {
    const r = c.receta!;
    const minutos = Math.max(20, r.minutos ?? 30);
    for (const a of aprovechados.get(c.id) ?? []) {
      if (a.papel === 'origen') {
        candidatos.push({
          fecha: c.fecha,
          cuando: enHora(c.fecha, horaDe(c.tipo_comida), minutos + 10),
          prioridad: 1,
          titulo: a.tipo === 'congelar' ? '❄️ Hoy cocina el doble' : '🍳 Hoy haz el doble',
          texto:
            a.tipo === 'congelar'
              ? `Al preparar «${r.nombre}», haz el doble y congela la mitad para la semana que viene.`
              : `Al preparar «${r.nombre}», haz el doble de ${NOMBRE_BASE[a.base ?? ''] ?? 'la base'} y guarda la mitad para «${a.otra.nombre}».`,
        });
      } else if (a.tipo === 'congelar') {
        const vispera = sumarDias(c.fecha, -1);
        candidatos.push({
          fecha: vispera,
          cuando: enHora(vispera, '21:00'),
          prioridad: 2,
          titulo: '❄️ Saca la cena de mañana',
          texto: `Mañana cenas «${r.nombre}», el que congelaste. Pásalo del congelador a la nevera esta noche.`,
        });
      }
    }
    const pasos = (r.pasos ?? []).join(' ').toLowerCase();
    if (/en remojo|a remojo|remojar/.test(pasos)) {
      const vispera = sumarDias(c.fecha, -1);
      candidatos.push({
        fecha: vispera,
        cuando: enHora(vispera, '20:30'),
        prioridad: 3,
        titulo: '💧 Para mañana',
        texto: `Mañana toca «${r.nombre}»: déjalo en remojo esta noche.`,
      });
    } else if (minutos >= 45 || (r.aparatos ?? []).includes('horno')) {
      const hora = horaDe(c.tipo_comida);
      candidatos.push({
        fecha: c.fecha,
        cuando: enHora(c.fecha, hora, minutos + 5),
        prioridad: 4,
        titulo: `¡Hola! Hoy toca ${r.nombre}`,
        texto: `Si quieres ${c.tipo_comida === 'cena' ? 'cenar' : 'comer'} a las ${hora}, te recomiendo empezar ya 😊`,
      });
    }
  }
  // Los más importantes primero; como mucho 3 y nunca dos días seguidos (ni dos el mismo día).
  const elegidos: Candidato[] = [];
  for (const cand of candidatos.filter((x) => x.cuando > ahora).sort((a, b) => a.prioridad - b.prioridad || a.cuando.getTime() - b.cuando.getTime())) {
    if (elegidos.length >= MAX_SEMANA) break;
    if (elegidos.some((e) => Math.abs(new Date(`${e.fecha}T12:00:00`).getTime() - new Date(`${cand.fecha}T12:00:00`).getTime()) < 1.5 * 86_400_000)) continue;
    elegidos.push(cand);
  }
  for (const [i, e] of elegidos.entries()) {
    await Notifications.scheduleNotificationAsync({
      identifier: `cocina-${i}`,
      content: { title: e.titulo, body: e.texto, data: { tipo: 'cocina', url: '/inicio' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: e.cuando, channelId: CANAL },
    }).catch(() => {});
  }
}
