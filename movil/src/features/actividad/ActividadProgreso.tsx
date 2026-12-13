// Progreso: tu actividad (sesiones de las últimas semanas y logros). Al tocarla se abre la actividad.
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, shadow, space, type } from '../../theme';
import { hoyISO, sumarDias } from '../menu/fechas';
import { logros } from './logros';
import { lunesDe } from './plan';
import { useActividad } from './useActividad';

const SEMANAS = 8;

export function ActividadProgreso() {
  const { datos } = useActividad();
  if (!datos) return null;
  const lunes = lunesDe(hoyISO());
  const semanas = Array.from({ length: SEMANAS }, (_, i) => sumarDias(lunes, -7 * (SEMANAS - 1 - i)));
  const porSemana = semanas.map((s) => datos.hechas.filter((h) => h.fecha >= s && h.fecha < sumarDias(s, 7)).length);
  const max = Math.max(datos.perfil.dias, ...porSemana, 1);
  const conseguidos = logros(datos.hechas, datos.perfil.dias).filter((l) => l.conseguido);
  const minutos = datos.hechas.filter((h) => h.fecha >= semanas[0]).reduce((s, h) => s + (h.minutos ?? 0), 0);
  return (
    <Pressable onPress={() => router.push('/actividad')} accessibilityRole="button" style={s.caja}>
      <View style={s.fila}>
        <Text style={s.titulo}>🏃 Tu actividad</Text>
        <Text style={s.ver}>Ver ›</Text>
      </View>
      {!datos.perfil.dias && !datos.hechas.length ? (
        <Text style={type.body}>Aún no te has puesto un plan para moverte. Toca para empezar.</Text>
      ) : (
        <>
          <View style={s.barras}>
            {porSemana.map((n, i) => (
              <View key={semanas[i]} style={s.columna}>
                <View style={s.pista}>
                  <View style={[s.barra, { height: `${(n / max) * 100}%` }, i === SEMANAS - 1 && { backgroundColor: colors.lemon }]} />
                </View>
                <Text style={s.etiqueta}>{n}</Text>
              </View>
            ))}
          </View>
          <Text style={type.small}>
            Sesiones por semana (las últimas {SEMANAS}) · {Math.round(minutos)} minutos en total
          </Text>
          {conseguidos.length ? (
            <Text style={type.body}>
              Logros: {conseguidos.map((l) => l.emoji).join(' ')} <Text style={type.small}>({conseguidos.length})</Text>
            </Text>
          ) : null}
        </>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  caja: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, gap: space.md, ...shadow },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  titulo: { fontSize: 18, fontWeight: '800', color: colors.ink },
  ver: { fontSize: 14, fontWeight: '700', color: colors.olive },
  barras: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, height: 90 },
  columna: { flex: 1, alignItems: 'center', gap: 4, height: '100%' },
  pista: { flex: 1, width: '70%', justifyContent: 'flex-end', backgroundColor: colors.leafSoft, borderRadius: 6, overflow: 'hidden' },
  barra: { width: '100%', backgroundColor: colors.olive, borderRadius: 6 },
  etiqueta: { fontSize: 12, fontWeight: '700', color: colors.ink2 },
});
