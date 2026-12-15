// Código de creador (programa de influencers): queda vinculado al creador, que gana una comisión si la persona
// se suscribe luego al plan anual (no da días de prueba de más). Se escribe al crear la cuenta (antes de que exista: se
// guarda en el móvil y se aplica al entrar) o en Perfil los 7 primeros días. Función SQL aplicar_codigo.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../../lib/supabase';

const CLAVE = 'yococino:codigo-creador';
export const limpiarCodigo = (c: string) => c.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');

const MENSAJES: Record<string, string> = {
  ok: '¡Código aplicado! Gracias por venir de su parte.',
  no_existe: 'Ese código no existe. Revisa que esté bien escrito.',
  ya_tiene: 'Tu cuenta ya tiene un código.',
  tarde: 'Los códigos solo se pueden usar en los 7 primeros días de la cuenta.',
  propio: 'No puedes usar tu propio código.',
  ya_pago: 'Los códigos son para cuentas nuevas antes de suscribirse.',
};

export async function aplicarCodigo(codigo: string): Promise<{ ok: boolean; mensaje: string; resultado: string }> {
  const c = limpiarCodigo(codigo);
  if (c.length < 4) return { ok: false, mensaje: MENSAJES.no_existe, resultado: 'no_existe' };
  const { data, error } = await supabase.rpc('aplicar_codigo', { p_codigo: c });
  if (error) return { ok: false, mensaje: 'No se ha podido comprobar el código. Revisa tu conexión.', resultado: 'error' };
  const r = String(data);
  return { ok: r === 'ok', mensaje: MENSAJES[r] ?? MENSAJES.no_existe, resultado: r };
}

export async function dejarCodigoPendiente(codigo: string): Promise<void> {
  const c = limpiarCodigo(codigo);
  try {
    if (c) await AsyncStorage.setItem(CLAVE, c);
    else await AsyncStorage.removeItem(CLAVE);
  } catch {
    // Si no se puede guardar, se puede poner luego en Perfil.
  }
}

// Al entrar: si se escribió un código al crear la cuenta, se aplica una vez (salvo fallo de conexión).
export async function aplicarCodigoPendiente(): Promise<void> {
  const c = await AsyncStorage.getItem(CLAVE).catch(() => null);
  if (!c) return;
  const r = await aplicarCodigo(c);
  if (r.resultado !== 'error') await AsyncStorage.removeItem(CLAVE).catch(() => {});
}
