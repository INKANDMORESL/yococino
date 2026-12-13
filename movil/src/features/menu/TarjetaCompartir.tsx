// Imagen para compartir una receta: la foto del plato con su nombre, el tiempo y «yococino.app».
// Se pinta fuera de la pantalla y se captura como JPG (react-native-view-shot) para mandarla por WhatsApp, Instagram…
import { forwardRef, type ComponentRef } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme';
import { NIVEL } from './tipos';
import type { Receta } from './tipos';

export const ANCHO_TARJETA = 360;
export const ALTO_TARJETA = 450;

export const TarjetaCompartir = forwardRef<ComponentRef<typeof View>, { receta: Receta; foto: string; listo: () => void }>(function TarjetaCompartir({ receta, foto, listo }, ref) {
  const detalles = [receta.minutos ? `⏱ ${receta.minutos} min` : null, NIVEL[receta.nivel]].filter(Boolean).join('  ·  ');
  return (
    <View ref={ref} collapsable={false} style={s.tarjeta}>
      <Image source={{ uri: foto }} style={s.foto} resizeMode="cover" onLoadEnd={listo} />
      <View style={s.banda}>
        <Text style={s.nombre} numberOfLines={3}>
          {receta.nombre}
        </Text>
        {detalles ? <Text style={s.detalles}>{detalles}</Text> : null}
        <View style={s.pie}>
          <Text style={s.marca}>yococino</Text>
          <Text style={s.web}>Receta completa en yococino.app</Text>
        </View>
      </View>
    </View>
  );
});

const s = StyleSheet.create({
  tarjeta: { width: ANCHO_TARJETA, height: ALTO_TARJETA, backgroundColor: colors.bg, overflow: 'hidden' },
  foto: { width: ANCHO_TARJETA, height: ALTO_TARJETA * 0.66 },
  banda: { flex: 1, backgroundColor: colors.olive, paddingHorizontal: 18, paddingTop: 12, paddingBottom: 10, justifyContent: 'space-between' },
  nombre: { color: '#fff', fontSize: 21, fontWeight: '800', lineHeight: 25, letterSpacing: -0.3 },
  detalles: { color: colors.lemonSoft, fontSize: 13, fontWeight: '600' },
  pie: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  marca: { color: '#fff', fontSize: 18, fontWeight: '800', letterSpacing: -0.4 },
  web: { color: 'rgba(255,255,255,0.85)', fontSize: 11, fontWeight: '600' },
});
