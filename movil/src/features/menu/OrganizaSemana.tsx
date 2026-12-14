// Inicio: burbuja «Organiza tu semana». Enseña de un vistazo cómo va la semana (fotos de los próximos platos,
// cuántas comidas en casa y fuera, y el recordatorio de hoy para aprovechar) y abre la pantalla «Tu semana»
// (`app/semana.tsx`), donde se marca lo que no se come en casa y se contestan las ideas para aprovechar.
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, shadow, space } from '../../theme';
import { aprovecharSemana, type Propuesta } from './aprovechar';
import { sumarDias } from './fechas';
import { fotoPequena } from './fotos';
import { cargarHoras, comidaPasada, type Horas } from './pasada';
import { diasDeLaSemana, recordatorio } from './semanaTextos';
import type { Comida } from './tipos';

export function OrganizaSemana({ comidas, hoy }: { comidas: Comida[]; hoy: string }) {
  const [propuestas, setPropuestas] = useState<Propuesta[]>([]);
  const [aceptadas, setAceptadas] = useState<Propuesta[]>([]);
  const [horas, setHoras] = useState<Horas>({});
  useFocusEffect(
    useCallback(() => {
      let vivo = true;
      cargarHoras()
        .then((h) => vivo && setHoras(h))
        .catch(() => {});
      aprovecharSemana()
        .then((r) => {
          if (!vivo) return;
          setPropuestas(r.propuestas);
          setAceptadas(r.aceptadas);
        })
        .catch(() => {});
      return () => {
        vivo = false;
      };
    }, []),
  );

  const dias = useMemo(() => diasDeLaSemana(hoy), [hoy]);
  const principales = comidas.filter((c) => dias.includes(c.fecha) && !comidaPasada(c, horas) && (c.tipo_comida === 'almuerzo' || c.tipo_comida === 'cena'));
  if (!principales.length) return null;
  const fuera = principales.filter((c) => c.fuera).length;
  const fotos = principales.filter((c) => !c.fuera && fotoPequena(c.receta)).slice(0, 4);
  const aviso = aceptadas.map((p) => recordatorio(p, hoy)).find(Boolean);
  const resumen = `${principales.length - fuera} comidas en casa${fuera ? ` · ${fuera} fuera` : ''}`;

  return (
    <Pressable onPress={() => router.push('/semana')} accessibilityRole="button" accessibilityLabel={`Organiza tu semana. ${resumen}`} style={({ pressed }) => [s.burbuja, pressed && { transform: [{ scale: 0.98 }] }]}>
      <View style={s.arriba}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={s.etiqueta}>TU SEMANA</Text>
          <Text style={s.titulo}>Organiza tu semana</Text>
          <Text style={s.resumen}>{resumen}</Text>
        </View>
        <View style={s.fotos}>
          {fotos.map((c, i) => (
            <Image key={c.id} source={{ uri: fotoPequena(c.receta)! }} style={[s.foto, { marginLeft: i ? -18 : 0, zIndex: 10 - i }]} />
          ))}
        </View>
      </View>
      {aviso ? (
        <View style={s.aviso}>
          <Text style={s.avisoTexto} numberOfLines={2}>
            {aviso}
          </Text>
        </View>
      ) : null}
      <View style={s.botones}>
        <View style={s.boton}>
          <Text style={s.botonTexto}>📅 Organizar mi semana</Text>
        </View>
        {propuestas.length ? (
          <View style={s.ideas}>
            <Text style={s.ideasTexto}>
              🍳 {propuestas.length} {propuestas.length === 1 ? 'idea' : 'ideas'}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  burbuja: { backgroundColor: colors.olive, borderRadius: radius.xl, padding: space.lg, gap: space.md, ...shadow },
  arriba: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  etiqueta: { fontSize: 11, fontWeight: '800', letterSpacing: 1, color: 'rgba(255,255,255,0.7)' },
  titulo: { fontSize: 20, fontWeight: '800', color: '#fff' },
  resumen: { fontSize: 14, color: 'rgba(255,255,255,0.85)' },
  fotos: { flexDirection: 'row' },
  foto: { width: 48, height: 48, borderRadius: 24, borderWidth: 3, borderColor: colors.olive, backgroundColor: colors.leaf },
  aviso: { backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: radius.md, padding: space.md },
  avisoTexto: { fontSize: 14, lineHeight: 20, color: '#fff' },
  botones: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  boton: { flex: 1, backgroundColor: '#fff', borderRadius: radius.pill, paddingVertical: 12, alignItems: 'center' },
  botonTexto: { fontSize: 15, fontWeight: '800', color: colors.oliveInk },
  ideas: { backgroundColor: colors.lemon, borderRadius: radius.pill, paddingVertical: 12, paddingHorizontal: 14 },
  ideasTexto: { fontSize: 14, fontWeight: '800', color: colors.ink },
});

