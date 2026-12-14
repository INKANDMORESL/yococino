// «Tu semana» (se abre desde la burbuja de Inicio). Arriba, lo que toca hoy y mañana para aprovechar y las
// ideas nuevas (con las fotos de los dos platos y Sí / No). Debajo, día a día, la comida y la cena con su foto:
// al tocar «En casa» pasa a «Fuera» (no se compra, no cuenta en lo que comes ni en los avisos); la foto abre la receta.
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Aparecer, Aviso } from '../src/components';
import { BarraPestanasSuelta } from '../src/components/BarraPestanas';
import { borrarCache } from '../src/lib/cache';
import { useAuth } from '../src/lib/auth';
import { cargarComidas } from '../src/features/menu/api';
import { aprovecharSemana, deshacerAprovechamiento, responderPropuesta, type Propuesta } from '../src/features/menu/aprovechar';
import { hoyISO, nombreDia, sumarDias } from '../src/features/menu/fechas';
import { fotoPequena } from '../src/features/menu/fotos';
import { ponerFuera } from '../src/features/menu/fuera';
import { cargarHoras, comidaPasada, type Horas } from '../src/features/menu/pasada';
import { diasDeLaSemana, recordatorio, textoAceptada, textoPropuesta } from '../src/features/menu/semanaTextos';
import { TIPOS, type Comida } from '../src/features/menu/tipos';
import { colors, radius, shadow, space, type } from '../src/theme';

const TOMAS = [
  { tipo: 'almuerzo', texto: 'Comida' },
  { tipo: 'cena', texto: 'Cena' },
] as const;

function Foto({ receta, estilo, apagada }: { receta: Comida['receta'] | Propuesta['origen']['receta']; estilo: object; apagada?: boolean }) {
  const uri = fotoPequena(receta);
  return (
    <View style={[estilo, { backgroundColor: colors.leaf, overflow: 'hidden' }]}>
      {uri ? <Image source={{ uri }} style={[StyleSheet.absoluteFill, apagada && { opacity: 0.35 }]} resizeMode="cover" /> : null}
    </View>
  );
}

export default function SemanaPantalla() {
  const { sesion } = useAuth();
  const hoy = hoyISO();
  const dias = useMemo(() => diasDeLaSemana(hoy), [hoy]);
  const [comidas, setComidas] = useState<Comida[] | null>(null);
  const [propuestas, setPropuestas] = useState<Propuesta[]>([]);
  const [aceptadas, setAceptadas] = useState<Propuesta[]>([]);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [horas, setHoras] = useState<Horas>({});
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    const [c, a, h] = await Promise.all([
      cargarComidas(dias[0], dias[dias.length - 1]).catch(() => [] as Comida[]),
      aprovecharSemana().catch(() => ({ propuestas: [], aceptadas: [] })),
      cargarHoras().catch(() => ({})),
    ]);
    setHoras(h);
    setComidas(c);
    setPropuestas(a.propuestas);
    setAceptadas(a.aceptadas);
  }, [dias]);
  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  const volver = () => (router.canGoBack() ? router.back() : router.navigate('/inicio'));
  const principales = (comidas ?? []).filter((c) => c.tipo_comida === 'almuerzo' || c.tipo_comida === 'cena');
  // Lo que ya ha pasado (hoy, pasada su hora, o ya hecho) no cuenta ni se puede marcar como fuera.
  const pasada = (c: Comida) => comidaPasada(c, horas);
  const futuras = principales.filter((c) => !pasada(c));
  const fueraN = futuras.filter((c) => c.fuera).length;
  // Todo lo aceptado: lo de hoy y mañana con su recordatorio; lo demás, en una línea. Siempre con «Ya no».
  const recordatorios = aceptadas.map((p) => ({ p, texto: recordatorio(p, hoy) ?? textoAceptada(p) }));

  const cambiar = async (fecha: string, tipos: string[], fuera: boolean, clave: string) => {
    if (!sesion) return;
    setOcupado(clave);
    setError(null);
    // Se ve al momento; si falla, se vuelve atrás.
    setComidas((l) => (l ?? []).map((c) => (c.fecha === fecha && tipos.includes(c.tipo_comida) ? { ...c, fuera } : c)));
    try {
      await ponerFuera(sesion.user.id, fecha, tipos, fuera);
      const a = await aprovecharSemana().catch(() => null);
      if (a) {
        setPropuestas(a.propuestas);
        setAceptadas(a.aceptadas);
      }
    } catch (e) {
      setComidas((l) => (l ?? []).map((c) => (c.fecha === fecha && tipos.includes(c.tipo_comida) ? { ...c, fuera: !fuera } : c)));
      setError(e instanceof Error ? e.message : 'No se ha podido guardar.');
    } finally {
      setOcupado(null);
    }
  };

  const contestar = async (p: Propuesta, si: boolean) => {
    setOcupado(`p${p.id}`);
    try {
      await responderPropuesta(p.id, si);
      ['compra:hoy', 'compra:3d', 'compra:semana'].forEach(borrarCache);
    } catch {
      // Si ya no vale, desaparece al recargar.
    } finally {
      await cargar();
      setOcupado(null);
    }
  };

  const deshacer = async (p: Propuesta) => {
    setOcupado(`d${p.id}`);
    try {
      await deshacerAprovechamiento(p.id);
      ['compra:hoy', 'compra:3d', 'compra:semana'].forEach(borrarCache);
    } catch {
      setError('No se ha podido deshacer. Revisa tu conexión.');
    } finally {
      await cargar();
      setOcupado(null);
    }
  };

  const abrirReceta = (c: Comida) => {
    if (c.receta_id) router.push({ pathname: '/receta/[id]', params: { id: String(c.receta_id), comida: String(c.id) } });
  };

  const idea = propuestas[0];
  const textoIdea = idea ? textoPropuesta(idea) : null;

  return (
    <View style={s.pantalla}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView contentContainerStyle={s.contenido}>
          <View style={s.cabecera}>
            <Pressable onPress={volver} accessibilityRole="button" accessibilityLabel="Volver" style={s.volver}>
              <Text style={s.flechaVolver}>‹</Text>
            </Pressable>
          </View>
          <Aparecer>
            <Text style={type.display}>Tu semana</Text>
            <Text style={[type.body, { marginTop: 2 }]}>
              {comidas ? `${futuras.length - fueraN} comidas en casa${fueraN ? ` · ${fueraN} fuera` : ''}` : 'Cargando…'}
            </Text>
          </Aparecer>

          {recordatorios.length ? (
            <View style={{ gap: space.md }}>
              <Text style={s.seccion}>Cocinas una vez, comes dos</Text>
              {recordatorios.map(({ p, texto }) => (
                <View key={p.id} style={s.recordatorio}>
                  <View style={s.pareja}>
                    <Foto receta={p.origen.receta} estilo={s.parejaFoto} />
                    <Text style={s.parejaFlecha}>→</Text>
                    <Foto receta={p.destino.receta} estilo={s.parejaFoto} />
                  </View>
                  <View style={{ flex: 1, gap: 8 }}>
                    <Text style={[type.body, { color: colors.ink }]}>{texto}</Text>
                    <Pressable onPress={() => deshacer(p)} disabled={!!ocupado} accessibilityRole="button" hitSlop={6} style={s.yaNo}>
                      <Text style={s.yaNoTexto}>{ocupado === `d${p.id}` ? 'Deshaciendo…' : 'Ya no lo voy a hacer'}</Text>
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          {idea && textoIdea ? (
            <View style={s.idea}>
              <Text style={s.ideaEtiqueta}>COCINA UNA VEZ, COME DOS</Text>
              <View style={s.ideaFotos}>
                <View style={{ flex: 1, gap: 6 }}>
                  <Foto receta={idea.origen.receta} estilo={s.ideaFoto} />
                  <Text style={s.ideaPlato} numberOfLines={2}>
                    {idea.origen.receta.nombre}
                  </Text>
                  <Text style={type.small}>{nombreDia(idea.origen.fecha)}</Text>
                </View>
                <View style={s.ideaFlecha}>
                  <Text style={{ fontSize: 22 }}>{idea.tipo === 'congelar' ? '❄️' : '🍳'}</Text>
                </View>
                <View style={{ flex: 1, gap: 6 }}>
                  <Foto receta={idea.destino.receta} estilo={s.ideaFoto} />
                  <Text style={s.ideaPlato} numberOfLines={2}>
                    {idea.destino.receta.nombre}
                  </Text>
                  <Text style={type.small}>{nombreDia(idea.destino.fecha)}</Text>
                </View>
              </View>
              <Text style={type.body}>{textoIdea.detalle}</Text>
              <Text style={s.ideaPregunta}>{textoIdea.pregunta}</Text>
              <View style={{ flexDirection: 'row', gap: space.md }}>
                <Pressable onPress={() => contestar(idea, true)} disabled={!!ocupado} accessibilityRole="button" style={[s.ideaBoton, { backgroundColor: colors.olive }]}>
                  <Text style={[s.ideaBotonTexto, { color: '#fff' }]}>{idea.tipo === 'congelar' ? 'Sí, lo congelo' : 'Sí'}</Text>
                </Pressable>
                <Pressable onPress={() => contestar(idea, false)} disabled={!!ocupado} accessibilityRole="button" style={[s.ideaBoton, { backgroundColor: '#fff' }]}>
                  <Text style={s.ideaBotonTexto}>No</Text>
                </Pressable>
              </View>
              {propuestas.length > 1 ? <Text style={[type.small, { textAlign: 'center' }]}>Después, {propuestas.length - 1} idea más.</Text> : null}
            </View>
          ) : null}

          {error ? <Aviso tono="rosa" texto={error} /> : null}

          <View style={{ gap: space.sm }}>
            <Text style={s.seccion}>Día a día</Text>
            <Text style={type.small}>¿Algún día no comes en casa? Toca «En casa» y pasa a «Fuera»: no se compra y no cuenta en lo que comes.</Text>
          </View>

          {comidas === null ? <ActivityIndicator color={colors.olive} /> : null}
          {dias.map((fecha, n) => {
            const delDia = TOMAS.map((t) => ({ ...t, comida: principales.find((c) => c.fecha === fecha && c.tipo_comida === t.tipo) })).filter((t) => t.comida);
            if (!delDia.length) return null;
            const pendientes = delDia.filter((t) => !pasada(t.comida!));
            const todoFuera = pendientes.length > 0 && pendientes.every((t) => t.comida!.fuera);
            const pasado = pendientes.length === 0;
            return (
              <Aparecer key={fecha} retraso={n * 40}>
                <View style={[s.dia, pasado && { opacity: 0.55 }]}>
                  <View style={s.diaCabecera}>
                    <Text style={s.diaNombre}>{nombreDia(fecha)}</Text>
                    {pasado ? <Text style={type.small}>Ya pasó</Text> : <Pressable
                      onPress={() => cambiar(fecha, pendientes.map((t) => t.tipo), !todoFuera, `${fecha}|dia`)}
                      disabled={!!ocupado}
                      accessibilityRole="button"
                      hitSlop={8}
                    >
                      <Text style={s.diaAccion}>{todoFuera ? 'Vuelvo a estar en casa' : 'Todo el día fuera'}</Text>
                    </Pressable>}
                  </View>
                  <View style={s.platos}>
                    {delDia.map((t) => {
                      const c = t.comida!;
                      const clave = `${fecha}|${t.tipo}`;
                      const emoji = TIPOS[c.tipo_comida]?.emoji ?? '🍽️';
                      return (
                        <View key={t.tipo} style={[s.plato, c.fuera && s.platoFuera, !pasado && pasada(c) && { opacity: 0.55 }]}>
                          <Pressable onPress={() => abrirReceta(c)} accessibilityRole="button" accessibilityLabel={`${t.texto}: ${c.receta?.nombre ?? ''}. Ver receta`}>
                            <View>
                              <Foto receta={c.receta} estilo={s.platoFoto} apagada={c.fuera} />
                              <View style={s.toma}>
                                <Text style={s.tomaTexto}>
                                  {emoji} {t.texto}
                                </Text>
                              </View>
                              {c.fuera ? (
                                <View style={s.selloFuera}>
                                  <Text style={s.selloTexto}>Fuera de casa</Text>
                                </View>
                              ) : null}
                            </View>
                            <Text style={[s.platoNombre, c.fuera && { color: colors.muted }]} numberOfLines={2}>
                              {c.receta?.nombre ?? 'Sin plato'}
                            </Text>
                          </Pressable>
                          {pasada(c) ? (
                            pasado ? null : <Text style={[type.small, s.yaPaso]}>Ya pasó</Text>
                          ) : <Pressable
                            onPress={() => cambiar(fecha, [t.tipo], !c.fuera, clave)}
                            disabled={!!ocupado}
                            accessibilityRole="switch"
                            accessibilityState={{ checked: !c.fuera }}
                            accessibilityLabel={c.fuera ? 'Fuera de casa. Toca para comer en casa' : 'En casa. Toca si no comes en casa'}
                            style={[s.interruptor, c.fuera ? s.interruptorFuera : s.interruptorCasa]}
                          >
                            {ocupado === clave ? (
                              <ActivityIndicator size="small" color={c.fuera ? colors.ink2 : '#fff'} />
                            ) : (
                              <Text style={[s.interruptorTexto, !c.fuera && { color: '#fff' }]}>{c.fuera ? '🚶 Fuera' : '🏠 En casa'}</Text>
                            )}
                          </Pressable>}
                        </View>
                      );
                    })}
                  </View>
                </View>
              </Aparecer>
            );
          })}
        </ScrollView>
      </SafeAreaView>
      <BarraPestanasSuelta />
    </View>
  );
}

const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colors.bg },
  contenido: { padding: space.xl, gap: space.xl, paddingBottom: 120 },
  cabecera: { flexDirection: 'row' },
  volver: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line },
  flechaVolver: { fontSize: 26, lineHeight: 28, color: colors.ink, marginTop: -2 },
  seccion: { fontSize: 20, fontWeight: '800', color: colors.ink },
  yaPaso: { textAlign: 'center', paddingVertical: space.sm },
  recordatorio: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.lemonSoft, borderRadius: radius.lg, padding: space.md },
  yaNo: { alignSelf: 'flex-start', backgroundColor: '#fff', borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 },
  yaNoTexto: { fontSize: 13, fontWeight: '800', color: colors.oliveInk },
  pareja: { flexDirection: 'row', alignItems: 'center' },
  parejaFoto: { width: 46, height: 46, borderRadius: 23 },
  parejaFlecha: { fontSize: 16, fontWeight: '800', color: colors.olive, marginHorizontal: 4 },
  idea: { backgroundColor: colors.lemonSoft, borderRadius: radius.xl, padding: space.lg, gap: space.md },
  ideaEtiqueta: { fontSize: 12, fontWeight: '800', letterSpacing: 1, color: colors.oliveInk },
  ideaFotos: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  ideaFoto: { width: '100%', aspectRatio: 1.15, borderRadius: radius.lg },
  ideaPlato: { fontSize: 14, fontWeight: '700', color: colors.ink },
  ideaFlecha: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', marginBottom: 40 },
  ideaPregunta: { fontSize: 17, fontWeight: '800', color: colors.ink },
  ideaBoton: { flex: 1, borderRadius: radius.pill, paddingVertical: 14, alignItems: 'center' },
  ideaBotonTexto: { fontSize: 16, fontWeight: '800', color: colors.oliveInk },
  dia: { gap: space.md },
  diaCabecera: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  diaNombre: { fontSize: 18, fontWeight: '800', color: colors.ink },
  diaAccion: { fontSize: 14, fontWeight: '700', color: colors.olive },
  platos: { flexDirection: 'row', gap: space.md },
  plato: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden', ...shadow },
  platoFuera: { backgroundColor: colors.leafSoft },
  platoFoto: { width: '100%', aspectRatio: 1.25 },
  toma: { position: 'absolute', top: 8, left: 8, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  tomaTexto: { fontSize: 12, fontWeight: '800', color: colors.ink },
  selloFuera: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  selloTexto: { fontSize: 14, fontWeight: '800', color: colors.ink, backgroundColor: '#fff', borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6, overflow: 'hidden' },
  platoNombre: { fontSize: 14, fontWeight: '700', color: colors.ink, paddingHorizontal: space.md, paddingTop: space.sm, minHeight: 50 },
  interruptor: { margin: space.md, marginTop: space.sm, borderRadius: radius.pill, paddingVertical: 9, alignItems: 'center' },
  interruptorCasa: { backgroundColor: colors.olive },
  interruptorFuera: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line },
  interruptorTexto: { fontSize: 14, fontWeight: '800', color: colors.ink2 },
});
