// Compartir una receta (WhatsApp, mensajes, email…) con sus ingredientes y pasos, en texto.
import { Platform, Share, type View } from 'react-native';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import type { ComponentRef, RefObject } from 'react';
import { cantidadTexto } from './cantidades';
import type { Receta } from './tipos';

// Enlace que abre la receta en la app (o lleva a descargarla).
export const enlaceReceta = (r: Receta) => `https://yococino.app/receta.html?id=${r.id}&n=${encodeURIComponent(r.nombre)}`;

export function textoReceta(r: Receta): string {
  const ingredientes = (r.ingredientes ?? [])
    .map((i) => {
      const c = cantidadTexto(i.cantidad, i.unidad);
      return `• ${i.nombre}${c ? ` (${c})` : ''}`;
    })
    .join('\n');
  const pasos = (r.pasos ?? []).map((p, n) => `${n + 1}. ${p}`).join('\n');
  return [
    `🍽️ ${r.nombre}`,
    r.descripcion ?? '',
    r.minutos ? `⏱ ${r.minutos} min · 1 ración` : '',
    ingredientes ? `\nIngredientes:\n${ingredientes}` : '',
    pasos ? `\nPreparación:\n${pasos}` : '',
    `\nÁbrela en Yococino 👉 ${enlaceReceta(r)}`,
  ]
    .filter(Boolean)
    .join('\n');
}

// Devuelve 'copiada' si no hay menú de compartir (por ejemplo, en algunos navegadores) y se ha copiado el texto.
export async function compartirReceta(r: Receta): Promise<'compartida' | 'copiada' | 'cancelada'> {
  const texto = textoReceta(r);
  if (Platform.OS === 'web') {
    const nav = (globalThis as { navigator?: Navigator }).navigator;
    if (nav?.share) {
      try {
        await nav.share({ title: r.nombre, text: texto });
        return 'compartida';
      } catch {
        return 'cancelada';
      }
    }
    await nav?.clipboard?.writeText(texto);
    return 'copiada';
  }
  const res = await Share.share({ message: texto, title: r.nombre });
  return res.action === Share.dismissedAction ? 'cancelada' : 'compartida';
}

// Con foto: se captura la tarjeta (foto del plato, nombre y yococino.app) y se comparte como imagen.
// En iPhone va la imagen con un texto corto y el enlace; en Android, la imagen. En la web, el texto.
export async function compartirConFoto(tarjeta: RefObject<ComponentRef<typeof View> | null>, r: Receta): Promise<'compartida' | 'copiada' | 'cancelada'> {
  if (Platform.OS === 'web' || !tarjeta.current) return compartirReceta(r);
  const uri = await captureRef(tarjeta.current as never, { format: 'jpg', quality: 0.9, result: 'tmpfile' });
  if (Platform.OS === 'ios') {
    const res = await Share.share({ url: uri, message: `🍽️ ${r.nombre}\nLa receta completa en Yococino 👉 ${enlaceReceta(r)}` });
    return res.action === Share.dismissedAction ? 'cancelada' : 'compartida';
  }
  if (!(await Sharing.isAvailableAsync())) return compartirReceta(r);
  await Sharing.shareAsync(uri, { mimeType: 'image/jpeg', dialogTitle: r.nombre, UTI: 'public.jpeg' });
  return 'compartida';
}
