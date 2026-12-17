// Uso de la app: cuenta qué pantallas y funciones se usan (solo el nombre del evento, nunca datos de salud ni
// contenido) para saber qué gusta y qué mejorar. Se envía sin esperar y, si falla, no pasa nada.
import { supabase } from './supabase';

export function apuntarUso(evento: string) {
  if (!/^[a-z0-9_]{2,40}$/.test(evento)) return;
  supabase
    .rpc('apuntar_uso', { evento })
    .then(
      () => undefined,
      () => undefined,
    );
}

// Nombre corto de cada pantalla a partir de la ruta (sin ids ni parámetros).
export function pantallaDeRuta(ruta: string): string | null {
  const limpia = ruta.split('?')[0].replace(/^\/+|\/+$/g, '');
  if (!limpia) return null;
  const primera = limpia.split('/')[0];
  const nombre = primera.replace(/[^a-z0-9_]/gi, '_').toLowerCase();
  return nombre ? `pantalla_${nombre}`.slice(0, 40) : null;
}
