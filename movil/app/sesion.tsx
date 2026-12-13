// Sesión de actividad de un día: cada ejercicio con su animación, cuánto hacer, cómo se hace, un consejo
// y el vídeo explicativo. Al terminar se marca como hecha (cuenta para el reto y los logros).
import { router, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BarraPestanasSuelta } from '../src/components/BarraPestanas';
import { Aparecer, Aviso, Boton } from '../src/components';
import { apuntarHecha, quitarHecha } from '../src/features/actividad/api';
import { quitarAvisoActividad } from '../src/lib/avisosActividad';
import { logros } from '../src/features/actividad/logros';
import { gifDe, videoDe } from '../src/features/actividad/tipos';
import { resumenSemana, useActividad } from '../src/features/actividad/useActividad';
import { nombreDia } from '../src/features/menu/fechas';
import { useAuth } from '../src/lib/auth';
import { colors, radius, shadow, space, type } from '../src/theme';

export default function SesionPantalla() {
  const { fecha } = useLocalSearchParams<{ fecha?: string }>();
  const { datos, recargar } = useActividad();
  const { sesion: cuenta } = useAuth();
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const volver = () => (router.canGoBack() ? router.back() : router.navigate('/actividad'));
  const sesion = datos?.sesiones.find((x) => x.fecha === fecha);
  const hecha = !!(datos && sesion && resumenSemana(datos).hecha(sesion));

  const marcar = async () => {
    if (!cuenta || !sesion || !datos) return;
    setGuardando(true);
    setAviso(null);
    try {
      const antes = logros(datos.hechas, datos.perfil.dias).filter((l) => l.conseguido).length;
      if (hecha) await quitarHecha(sesion.fecha, sesion.clave);
      else {
        await apuntarHecha(cuenta.user.id, sesion.fecha, sesion.clave, sesion.minutos);
        quitarAvisoActividad(sesion.fecha).catch(() => {});
      }
      await recargar();
      if (!hecha) {
        const despues = logros([...datos.hechas, { fecha: sesion.fecha }], datos.perfil.dias).filter((l) => l.conseguido);
        const nuevo = despues.length > antes ? despues[despues.length - 1] : null;
        setAviso(nuevo ? `🎉 ¡Muy bien! Nuevo logro: ${nuevo.emoji} ${nuevo.titulo}` : '🎉 ¡Muy bien! Sesión hecha.');
      }
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'No se ha podido guardar.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <View style={s.pantalla}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView contentContainerStyle={s.contenido}>
          <Pressable onPress={volver} accessibilityRole="button" accessibilityLabel="Volver" style={s.volver}>
            <Text style={s.flechaVolver}>‹</Text>
          </Pressable>
          {!sesion ? (
            <Text style={type.body}>Esta sesión ya no está en tu plan de la semana.</Text>
          ) : (
            <>
              <Aparecer>
                <Text style={s.cuando}>{nombreDia(sesion.fecha).toUpperCase()}</Text>
                <Text style={type.display}>{sesion.titulo}</Text>
                <Text style={[type.body, { marginTop: 2 }]}>
                  Unos {sesion.minutos} minutos · {sesion.ejercicios.length} ejercicios · descansa un poco entre series
                </Text>
              </Aparecer>
              {sesion.ejercicios.map((e, i) => (
                <View key={e.ejercicio.id} style={s.ejercicio}>
                  <Image source={{ uri: gifDe(e.ejercicio.id) }} style={s.gif} contentFit="cover" autoplay accessibilityLabel={`Cómo se hace: ${e.ejercicio.nombre}`} />
                  <View style={{ padding: space.lg, gap: space.sm }}>
                    <Text style={s.numero}>{i + 1}</Text>
                    <Text style={s.nombre}>{e.ejercicio.nombre}</Text>
                    <View style={s.dosis}>
                      <Text style={s.dosisTexto}>{e.dosis}</Text>
                    </View>
                    {e.ejercicio.pasos.map((p) => (
                      <Text key={p} style={type.body}>
                        • {p}
                      </Text>
                    ))}
                    <Text style={[type.small, { marginTop: space.xs }]}>💡 {e.ejercicio.consejo}</Text>
                    <Pressable onPress={() => WebBrowser.openBrowserAsync(videoDe(e.ejercicio.id)).catch(() => {})} accessibilityRole="button" style={s.video}>
                      <Text style={s.videoTexto}>▶ Ver vídeo explicativo</Text>
                    </Pressable>
                  </View>
                </View>
              ))}
              {aviso ? <Aviso tono="hoja" texto={aviso} /> : null}
              <Boton texto={guardando ? 'Un momento…' : hecha ? '✓ Hecha (toca para desmarcar)' : '¡Sesión hecha!'} variante={hecha ? 'suave' : undefined} onPress={marcar} desactivado={guardando} />
              <Text style={[type.small, { textAlign: 'center' }]}>Si notas dolor o mareo, para. Hazlo a tu ritmo.</Text>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
      <BarraPestanasSuelta />
    </View>
  );
}

const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colors.bg },
  contenido: { padding: space.xl, gap: space.xl, paddingBottom: 120 },
  volver: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line },
  flechaVolver: { fontSize: 26, lineHeight: 28, color: colors.ink, marginTop: -2 },
  cuando: { fontSize: 12, fontWeight: '800', color: colors.olive, letterSpacing: 0.5 },
  ejercicio: { backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden', ...shadow },
  gif: { width: '100%', aspectRatio: 1, backgroundColor: colors.bg },
  numero: { fontSize: 13, fontWeight: '800', color: colors.muted },
  nombre: { fontSize: 20, fontWeight: '800', color: colors.ink },
  dosis: { alignSelf: 'flex-start', backgroundColor: colors.lemonSoft, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 },
  dosisTexto: { fontSize: 14, fontWeight: '700', color: colors.ink },
  video: { alignSelf: 'flex-start', marginTop: space.sm, backgroundColor: colors.leafSoft, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  videoTexto: { fontSize: 14, fontWeight: '700', color: colors.oliveInk },
});
