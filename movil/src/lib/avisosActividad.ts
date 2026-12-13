// Aviso de actividad: los días con sesión, a las 9:40, «Hoy toca moverse» (si aún no está hecha).
// Notificaciones locales: se reprograman al abrir Inicio con el plan de la semana y se quita la del día
// al marcar la sesión como hecha.
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const CANAL = 'avisos-actividad';
const PREFIJO = 'actividad-';

async function permiso(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CANAL, {
        name: 'Avisos de actividad',
        importance: Notifications.AndroidImportance.DEFAULT,
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      });
    }
    // El permiso se pide en Inicio (avisos de cocina); aquí solo se usa si ya está dado.
    return (await Notifications.getPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

export async function programarAvisosActividad(sesiones: { fecha: string; titulo: string; minutos: number; hecha: boolean }[]) {
  if (!(await permiso())) return;
  const todos = await Notifications.getAllScheduledNotificationsAsync().catch(() => []);
  await Promise.all(todos.filter((n) => n.identifier.startsWith(PREFIJO)).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier).catch(() => {})));
  const ahora = new Date();
  for (const s of sesiones) {
    if (s.hecha) continue;
    const [a, m, d] = s.fecha.split('-').map(Number);
    const cuando = new Date(a, m - 1, d, 9, 40, 0);
    if (cuando <= ahora) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: PREFIJO + s.fecha,
      content: { title: '🏃 Hoy toca moverse', body: `${s.titulo} · unos ${s.minutos} minutos. ¡Tú puedes! 💪`, data: { url: '/actividad' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: cuando, channelId: CANAL },
    }).catch(() => {});
  }
}

export async function quitarAvisoActividad(fecha: string) {
  await Notifications.cancelScheduledNotificationAsync(PREFIJO + fecha).catch(() => {});
}
