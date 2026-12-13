// Al tocar un aviso (cocina, fin de prueba…), se abre la pantalla que dice el aviso.
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';

export function useAbrirAviso() {
  const respuesta = Notifications.useLastNotificationResponse();
  const visto = useRef<string | null>(null);
  useEffect(() => {
    const id = respuesta?.notification.request.identifier;
    const url = respuesta?.notification.request.content.data?.url;
    if (!id || id === visto.current || typeof url !== 'string') return;
    visto.current = id;
    // Un momento para que la app termine de arrancar.
    setTimeout(() => router.push(url as never), 400);
  }, [respuesta]);
}
