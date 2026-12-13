// Tu actividad: la semana (días y sesiones), el reto, la sesión de hoy, los logros y el aviso de seguridad.
// El plan se hace en el móvil, sin IA, con los días, el lugar y el nivel de Perfil y la edad.
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BarraPestanasSuelta } from '../src/components/BarraPestanas';
import { Aparecer, Aviso, Boton } from '../src/components';
import { logros } from '../src/features/actividad/logros';
import { diasDeLaSemana, minutosCaminar } from '../src/features/actividad/plan';
import { portadaDe, type Sesion } from '../src/features/actividad/tipos';
import { resumenSemana, useActividad } from '../src/features/actividad/useActividad';
import { hoyISO, nombreDia } from '../src/features/menu/fechas';
import { colors, radius, shadow, space, type } from '../src/theme';

export default function Actividad() {
  const { datos } = useActividad();
  const hoy = hoyISO();
  const volver = () => (router.canGoBack() ? router.back() : router.navigate('/inicio'));
  return (
    <View style={s.pantalla}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView contentContainerStyle={s.contenido}>
          <Pressable onPress={volver} accessibilityRole="button" accessibilityLabel="Volver" style={s.volver}>
            <Text style={s.flechaVolver}>‹</Text>
          </Pressable>
          <Aparecer>
            <Text style={type.display}>Tu actividad</Text>
            <Text style={[type.body, { marginTop: 2 }]}>Muévete a tu ritmo: ejercicios y retos a tu medida.</Text>
          </Aparecer>
          {!datos ? null : !datos.perfil.dias ? (
            <View style={s.caja}>
              <Text style={{ fontSize: 40, textAlign: 'center' }}>🏃</Text>
              <Text style={[type.title, { textAlign: 'center' }]}>¿Empezamos?</Text>
              <Text style={[type.body, { textAlign: 'center' }]}>
                Dinos cuántos días quieres moverte, dónde y a qué nivel, y te preparamos un plan con vídeos de cada ejercicio.
              </Text>
              <Boton texto="Elegir mis días" onPress={() => router.navigate('/perfil')} />
              <Text style={[type.small, { textAlign: 'center' }]}>Está en Perfil → Actividad física.</Text>
            </View>
          ) : (
            <Contenido />
          )}
        </ScrollView>
      </SafeAreaView>
      <BarraPestanasSuelta />
    </View>
  );

  function Contenido() {
    if (!datos) return null;
    const r = resumenSemana(datos);
    const lista = logros(datos.hechas, datos.perfil.dias);
    const reto =
      datos.perfil.nivel === 'moverse'
        ? `Camina ${minutosCaminar(datos.perfil)} minutos ${datos.perfil.dias} ${datos.perfil.dias === 1 ? 'día' : 'días'} esta semana`
        : `Haz tus ${datos.perfil.dias} ${datos.perfil.dias === 1 ? 'sesión' : 'sesiones'} esta semana`;
    const destacada = r.deHoy && !r.hecha(r.deHoy) ? r.deHoy : r.proxima;
    return (
      <View style={{ gap: space.xl }}>
        <View style={s.caja}>
          <Text style={s.seccion}>🎯 Reto de la semana</Text>
          <Text style={type.body}>{reto}</Text>
          <View style={s.barra}>
            <View style={[s.relleno, { width: `${r.total ? Math.round((r.hechas / r.total) * 100) : 0}%` }]} />
          </View>
          <Text style={type.small}>{r.hechas === r.total ? '¡Reto conseguido! 🏅' : `${r.hechas} de ${r.total} hechas`}</Text>
          <View style={s.dias}>
            {diasDeLaSemana(hoy).map((d) => {
              const ses = datos.sesiones.find((x) => x.fecha === d.fecha);
              const hecha = ses && r.hecha(ses);
              return (
                <Pressable
                  key={d.fecha}
                  disabled={!ses}
                  onPress={() => ses && router.push({ pathname: '/sesion', params: { fecha: ses.fecha } })}
                  style={[s.dia, ses && s.diaPlan, hecha && s.diaHecho, d.fecha === hoy && s.diaHoy]}
                >
                  <Text style={[s.diaTexto, hecha && { color: '#fff' }]}>{hecha ? '✓' : d.letra}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {destacada ? <TarjetaSesion sesion={destacada} hoy={hoy} hecha={r.hecha(destacada)} /> : null}

        <View style={{ gap: space.md }}>
          <Text style={s.seccion}>Esta semana</Text>
          {datos.sesiones
            .filter((x) => x !== destacada)
            .map((x) => (
              <Pressable key={x.fecha} onPress={() => router.push({ pathname: '/sesion', params: { fecha: x.fecha } })} style={s.fila}>
                <View style={[s.punto, r.hecha(x) && s.puntoHecho]}>
                  <Text style={{ color: '#fff', fontWeight: '800' }}>{r.hecha(x) ? '✓' : ''}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.filaTitulo}>{nombreDia(x.fecha)}</Text>
                  <Text style={type.small}>
                    {x.titulo} · {x.minutos} min
                  </Text>
                </View>
                <Text style={s.flecha}>›</Text>
              </Pressable>
            ))}
        </View>

        <View style={{ gap: space.md }}>
          <Text style={s.seccion}>Tus logros</Text>
          <View style={s.logros}>
            {lista.map((l) => (
              <View key={l.id} style={[s.logro, !l.conseguido && { opacity: 0.35 }]}>
                <Text style={{ fontSize: 30 }}>{l.emoji}</Text>
                <Text style={s.logroTitulo}>{l.titulo}</Text>
                <Text style={[type.small, { textAlign: 'center', fontSize: 12 }]}>{l.detalle}</Text>
              </View>
            ))}
          </View>
        </View>

        <Aviso
          tono="hoja"
          texto="Muévete sin dolor: si notas dolor, mareo o te falta mucho el aire, para. Si tienes alguna lesión o enfermedad, consulta antes con tu médico o un profesional del ejercicio."
        />
        <Boton texto="Cambiar días, lugar o nivel" variante="linea" onPress={() => router.navigate('/perfil')} />
      </View>
    );
  }
}

function TarjetaSesion({ sesion, hoy, hecha }: { sesion: Sesion; hoy: string; hecha: boolean }) {
  return (
    <Pressable onPress={() => router.push({ pathname: '/sesion', params: { fecha: sesion.fecha } })} style={s.sesion}>
      <Text style={s.sesionCuando}>{sesion.fecha === hoy ? 'HOY TOCA' : `PRÓXIMA · ${nombreDia(sesion.fecha).toUpperCase()}`}</Text>
      <Text style={type.title}>{sesion.titulo}</Text>
      <Text style={type.small}>
        {sesion.minutos} min · {sesion.ejercicios.length} ejercicios
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        {sesion.ejercicios.map((e) => (
          <View key={e.ejercicio.id} style={s.mini}>
            <Image source={{ uri: portadaDe(e.ejercicio.id) }} style={s.miniFoto} contentFit="cover" />
            <Text style={s.miniTexto} numberOfLines={2}>
              {e.ejercicio.nombre}
            </Text>
          </View>
        ))}
      </ScrollView>
      <Boton texto={hecha ? 'Ver la sesión' : 'Empezar'} onPress={() => router.push({ pathname: '/sesion', params: { fecha: sesion.fecha } })} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colors.bg },
  contenido: { padding: space.xl, gap: space.xl, paddingBottom: 120 },
  volver: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line },
  flechaVolver: { fontSize: 26, lineHeight: 28, color: colors.ink, marginTop: -2 },
  caja: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, gap: space.md, ...shadow },
  seccion: { fontSize: 19, fontWeight: '800', color: colors.ink },
  barra: { height: 12, borderRadius: 6, backgroundColor: colors.line, overflow: 'hidden' },
  relleno: { height: 12, borderRadius: 6, backgroundColor: colors.olive },
  dias: { flexDirection: 'row', justifyContent: 'space-between' },
  dia: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  diaPlan: { borderWidth: 2, borderColor: colors.olive },
  diaHecho: { backgroundColor: colors.olive },
  diaHoy: { borderWidth: 3, borderColor: colors.lemon },
  diaTexto: { fontSize: 14, fontWeight: '800', color: colors.ink2 },
  sesion: { backgroundColor: colors.leafSoft, borderRadius: radius.lg, padding: space.lg, gap: space.md },
  sesionCuando: { fontSize: 12, fontWeight: '800', color: colors.olive, letterSpacing: 0.5 },
  mini: { width: 104, gap: 4 },
  miniFoto: { width: 104, height: 104, borderRadius: radius.md, backgroundColor: colors.surface },
  miniTexto: { fontSize: 12, fontWeight: '600', color: colors.ink },
  fila: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.md, ...shadow },
  punto: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: colors.olive, alignItems: 'center', justifyContent: 'center' },
  puntoHecho: { backgroundColor: colors.olive },
  filaTitulo: { fontSize: 16, fontWeight: '700', color: colors.ink },
  flecha: { fontSize: 24, color: colors.muted },
  logros: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  logro: { width: '31%', backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.sm, alignItems: 'center', gap: 2, ...shadow },
  logroTitulo: { fontSize: 13, fontWeight: '800', color: colors.ink, textAlign: 'center' },
});
