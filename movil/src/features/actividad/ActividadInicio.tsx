// Inicio: ventanita con la actividad de la semana, justo debajo del saludo. Al tocarla se abre la actividad.
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, space, type } from '../../theme';
import { hoyISO } from '../menu/fechas';
import { diasDeLaSemana } from './plan';
import { resumenSemana, useActividad } from './useActividad';

export function ActividadInicio() {
  const { datos } = useActividad();
  if (!datos) return null;
  const abrir = () => router.push('/actividad');
  if (!datos.perfil.dias) {
    return (
      <Pressable onPress={abrir} accessibilityRole="button" style={s.caja}>
        <Text style={{ fontSize: 26 }}>🏃</Text>
        <View style={{ flex: 1 }}>
          <Text style={s.titulo}>¿Te animas a moverte?</Text>
          <Text style={type.small}>Ejercicios y retos a tu medida, con vídeos.</Text>
        </View>
        <Text style={s.flecha}>›</Text>
      </Pressable>
    );
  }
  const r = resumenSemana(datos);
  const hoy = hoyISO();
  const dias = diasDeLaSemana(hoy);
  const texto = r.deHoy ? (r.hecha(r.deHoy) ? '¡Hoy ya está! 🎉' : `Hoy: ${r.deHoy.titulo} · ${r.deHoy.minutos} min`) : r.proxima ? `Próxima: ${r.proxima.titulo}` : '¡Semana completa! 🏅';
  return (
    <Pressable onPress={abrir} accessibilityRole="button" accessibilityLabel={`Tu actividad esta semana: ${r.hechas} de ${r.total}. ${texto}`} style={s.caja}>
      <View style={{ flex: 1, gap: 6 }}>
        <View style={s.fila}>
          <Text style={s.titulo}>🏃 Tu actividad esta semana</Text>
          <Text style={s.cuenta}>
            {r.hechas}/{r.total}
          </Text>
        </View>
        <View style={s.dias}>
          {dias.map((d) => {
            const ses = datos.sesiones.find((x) => x.fecha === d.fecha);
            const hecha = ses && r.hecha(ses);
            return (
              <View key={d.fecha} style={[s.dia, ses && s.diaPlan, hecha && s.diaHecho, d.fecha === hoy && s.diaHoy]}>
                <Text style={[s.diaTexto, hecha && { color: '#fff' }]}>{hecha ? '✓' : d.letra}</Text>
              </View>
            );
          })}
        </View>
        <Text style={type.small} numberOfLines={1}>
          {texto}
        </Text>
      </View>
      <Text style={s.flecha}>›</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  caja: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.leafSoft, borderRadius: radius.lg, padding: space.md },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  titulo: { fontSize: 15, fontWeight: '700', color: colors.ink },
  cuenta: { fontSize: 15, fontWeight: '800', color: colors.olive },
  dias: { flexDirection: 'row', gap: 6 },
  dia: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  diaPlan: { borderWidth: 2, borderColor: colors.olive },
  diaHecho: { backgroundColor: colors.olive, borderColor: colors.olive },
  diaHoy: { borderWidth: 2, borderColor: colors.lemon },
  diaTexto: { fontSize: 12, fontWeight: '700', color: colors.ink2 },
  flecha: { fontSize: 24, color: colors.muted },
});
