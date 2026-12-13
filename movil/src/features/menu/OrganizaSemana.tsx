// Inicio: «Organiza tu semana». Los próximos 7 días con la comida y la cena; al tocar una se puede marcar
// «No como en casa» (no se borra: sale de la compra, de lo que comes y de los avisos) o ver la receta.
// Debajo, «Cocina una vez, come dos»: las ideas para aprovechar (Sí / No) y lo que ya has aceptado
// (qué cocinar de más hoy o mañana). Sale abierta al empezar la semana o si hay algo que contestar.
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Boton } from '../../components';
import { borrarCache } from '../../lib/cache';
import { useAuth } from '../../lib/auth';
import { colors, radius, shadow, space, type } from '../../theme';
import { aprovecharSemana, cuandoTexto, responderPropuesta, type Propuesta } from './aprovechar';
import { deISO, nombreDia, sumarDias } from './fechas';
import { ponerFuera } from './fuera';
import type { Comida } from './tipos';

const TOMAS = [
  { tipo: 'almuerzo', icono: '☀️', texto: 'Comida' },
  { tipo: 'cena', icono: '🌙', texto: 'Cena' },
] as const;

const mayus = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function textoPropuesta(p: Propuesta): { pregunta: string; detalle: string } {
  const cuandoOrigen = cuandoTexto(p.origen.fecha, p.origen.tipo);
  const cuandoDestino = cuandoTexto(p.destino.fecha, p.destino.tipo);
  if (p.tipo === 'congelar') {
    return {
      detalle: `${mayus(cuandoOrigen)} toca «${p.origen.receta.nombre}». Si haces el doble y congelas la mitad, ${cuandoDestino} ya tendrás la cena hecha (en lugar de «${p.destino.receta.nombre}»).`,
      pregunta: '¿Lo congelamos para la semana que viene?',
    };
  }
  const base = p.base_nombre ?? 'la base';
  return {
    detalle: `${mayus(cuandoOrigen)}, al preparar «${p.origen.receta.nombre}», haz el doble de ${base}. La mitad te sirve para «${p.destino.receta.nombre}» ${cuandoDestino} y te ahorras ese paso.`,
    pregunta: `¿Vas a comer en casa ${cuandoDestino}?`,
  };
}

function recordatorio(p: Propuesta, hoy: string): string | null {
  const manana = sumarDias(hoy, 1);
  const base = p.base_nombre ?? 'la base';
  const destino = cuandoTexto(p.destino.fecha, p.destino.tipo);
  if (p.origen.fecha === hoy || p.origen.fecha === manana) {
    const cuando = p.origen.fecha === hoy ? 'Hoy' : 'Mañana';
    return p.tipo === 'congelar'
      ? `❄️ ${cuando}: haz el doble de «${p.origen.receta.nombre}» y congela la mitad para ${destino}.`
      : `🍳 ${cuando}: con «${p.origen.receta.nombre}», haz el doble de ${base} y guarda la mitad para ${destino}.`;
  }
  if (p.destino.fecha === hoy || p.destino.fecha === manana) {
    const cuando = p.destino.fecha === hoy ? 'Hoy' : 'Mañana';
    return p.tipo === 'congelar'
      ? `❄️ ${cuando} cenas lo que congelaste: ${p.destino.fecha === manana ? 'pásalo esta noche a la nevera' : 'caliéntalo bien hasta que humee'}.`
      : `♻️ ${cuando}: para «${p.destino.receta.nombre}», saca de la nevera ${base === 'la base' ? base : `el ${base}`} que guardaste.`;
  }
  return null;
}

export function OrganizaSemana({ comidas, hoy, onCambio }: { comidas: Comida[]; hoy: string; onCambio: () => unknown }) {
  const { sesion } = useAuth();
  const dias = useMemo(() => Array.from({ length: 7 }, (_, i) => sumarDias(hoy, i)), [hoy]);
  const [propuestas, setPropuestas] = useState<Propuesta[]>([]);
  const [aceptadas, setAceptadas] = useState<Propuesta[]>([]);
  const [abierta, setAbierta] = useState<boolean | null>(null);
  const [elegida, setElegida] = useState<string | null>(null); // `${fecha}|${tipo}`
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const cargar = useCallback(() => {
    let vivo = true;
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
  }, []);
  useFocusEffect(cargar);

  // Abierta al empezar la semana (domingo por la tarde o lunes) o si hay ideas por contestar.
  useEffect(() => {
    if (abierta !== null) return;
    const d = deISO(hoy).getDay();
    const inicioSemana = d === 1 || (d === 0 && new Date().getHours() >= 16);
    if (inicioSemana || propuestas.length) setAbierta(true);
  }, [hoy, propuestas.length, abierta]);

  const principales = comidas.filter((c) => dias.includes(c.fecha) && (c.tipo_comida === 'almuerzo' || c.tipo_comida === 'cena'));
  if (!principales.length) return null;
  const fueraN = principales.filter((c) => c.fuera).length;
  const recordatorios = aceptadas.map((p) => recordatorio(p, hoy)).filter((x): x is string => !!x);
  const resumen = [`${principales.length - fueraN} en casa`, fueraN ? `${fueraN} fuera` : null, aceptadas.length ? `${aceptadas.length} para aprovechar` : null]
    .filter(Boolean)
    .join(' · ');

  const cambiarFuera = async (fecha: string, tipos: string[], fuera: boolean) => {
    if (!sesion) return;
    setOcupado(true);
    setAviso(null);
    try {
      await ponerFuera(sesion.user.id, fecha, tipos, fuera);
      setElegida(null);
      await onCambio();
      cargar();
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'No se ha podido guardar.');
    } finally {
      setOcupado(false);
    }
  };

  const contestar = async (p: Propuesta, si: boolean) => {
    setOcupado(true);
    try {
      await responderPropuesta(p.id, si);
      ['compra:hoy', 'compra:3d', 'compra:semana'].forEach(borrarCache);
      await onCambio();
    } catch {
      // Si ya no vale, simplemente desaparece.
    } finally {
      setOcupado(false);
      cargar();
    }
  };

  return (
    <View style={s.caja}>
      <Pressable onPress={() => setAbierta(!abierta)} accessibilityRole="button" accessibilityState={{ expanded: !!abierta }} style={s.cabecera}>
        <View style={{ flex: 1 }}>
          <Text style={s.titulo}>📅 Organiza tu semana</Text>
          <Text style={type.small}>{resumen}</Text>
        </View>
        <Text style={s.flecha}>{abierta ? '⌃' : '⌄'}</Text>
      </Pressable>

      {!abierta && recordatorios.length ? <Text style={s.recordatorio}>{recordatorios[0]}</Text> : null}

      {abierta ? (
        <View style={{ gap: space.md }}>
          <Text style={type.small}>Toca una comida si ese día no comes en casa: no se compra y no cuenta en lo que comes.</Text>
          {dias.map((fecha) => {
            const delDia = TOMAS.map((t) => ({ ...t, comida: principales.find((c) => c.fecha === fecha && c.tipo_comida === t.tipo) })).filter((t) => t.comida);
            if (!delDia.length) return null;
            const todoFuera = delDia.every((t) => t.comida!.fuera);
            return (
              <View key={fecha} style={s.dia}>
                <Text style={s.diaNombre}>{nombreDia(fecha)}</Text>
                {delDia.map((t) => {
                  const c = t.comida!;
                  const clave = `${fecha}|${t.tipo}`;
                  const abiertaEsta = elegida === clave;
                  return (
                    <View key={t.tipo}>
                      <Pressable
                        onPress={() => setElegida(abiertaEsta ? null : clave)}
                        accessibilityRole="button"
                        accessibilityLabel={`${t.texto} del ${nombreDia(fecha)}: ${c.receta?.nombre ?? ''}${c.fuera ? ', fuera de casa' : ''}`}
                        style={[s.comida, c.fuera && s.comidaFuera, abiertaEsta && s.comidaElegida]}
                      >
                        <Text style={s.toma}>
                          {t.icono} {t.texto}
                        </Text>
                        <Text style={[s.plato, c.fuera && s.platoFuera]} numberOfLines={1}>
                          {c.fuera ? `Fuera de casa · ${c.receta?.nombre ?? ''}` : c.receta?.nombre ?? 'Sin plato'}
                        </Text>
                      </Pressable>
                      {abiertaEsta ? (
                        <View style={s.opciones}>
                          <Pressable onPress={() => cambiarFuera(fecha, [t.tipo], !c.fuera)} disabled={ocupado} accessibilityRole="button" style={s.opcion}>
                            <Text style={s.opcionTexto}>{c.fuera ? '🏠 Vuelvo a comer en casa' : '🚶 No como en casa'}</Text>
                          </Pressable>
                          {!todoFuera && delDia.length > 1 && !c.fuera ? (
                            <Pressable onPress={() => cambiarFuera(fecha, delDia.map((x) => x.tipo), true)} disabled={ocupado} accessibilityRole="button" style={s.opcion}>
                              <Text style={s.opcionTexto}>📅 Todo el día fuera</Text>
                            </Pressable>
                          ) : null}
                          {c.receta_id ? (
                            <Pressable
                              onPress={() => router.push({ pathname: '/receta/[id]', params: { id: String(c.receta_id), comida: String(c.id) } })}
                              accessibilityRole="button"
                              style={s.opcion}
                            >
                              <Text style={s.opcionTexto}>📖 Ver receta</Text>
                            </Pressable>
                          ) : null}
                        </View>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            );
          })}
          {aviso ? <Text style={[type.small, { color: colors.rose }]}>{aviso}</Text> : null}

          {recordatorios.length || propuestas.length ? (
            <View style={s.aprovechar}>
              <Text style={s.subtitulo}>🍳 Cocina una vez, come dos</Text>
              {recordatorios.map((r) => (
                <Text key={r} style={type.body}>
                  {r}
                </Text>
              ))}
              {propuestas.slice(0, 1).map((p) => {
                const { pregunta, detalle } = textoPropuesta(p);
                return (
                  <View key={p.id} style={{ gap: space.sm }}>
                    <Text style={type.body}>{detalle}</Text>
                    <Text style={s.pregunta}>{pregunta}</Text>
                    <View style={{ flexDirection: 'row', gap: space.md }}>
                      <View style={{ flex: 1 }}>
                        <Boton texto={p.tipo === 'congelar' ? 'Sí, lo congelo' : 'Sí'} onPress={() => contestar(p, true)} desactivado={ocupado} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Boton texto="No" variante="suave" onPress={() => contestar(p, false)} desactivado={ocupado} />
                      </View>
                    </View>
                    {propuestas.length > 1 ? <Text style={[type.small, { textAlign: 'center' }]}>Hay {propuestas.length - 1} idea más para esta semana.</Text> : null}
                  </View>
                );
              })}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  caja: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, gap: space.md, ...shadow },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  titulo: { fontSize: 18, fontWeight: '800', color: colors.ink },
  flecha: { fontSize: 22, color: colors.olive, fontWeight: '800' },
  recordatorio: { fontSize: 14, color: colors.ink, backgroundColor: colors.lemonSoft, borderRadius: radius.md, padding: space.md },
  dia: { gap: 6 },
  diaNombre: { fontSize: 13, fontWeight: '800', color: colors.olive, letterSpacing: 0.3 },
  comida: { flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: colors.bg, borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: 10 },
  comidaFuera: { opacity: 0.6 },
  comidaElegida: { borderWidth: 2, borderColor: colors.olive },
  toma: { fontSize: 13, fontWeight: '700', color: colors.muted, width: 78 },
  plato: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.ink },
  platoFuera: { textDecorationLine: 'line-through', color: colors.muted },
  opciones: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: 6 },
  opcion: { backgroundColor: colors.leafSoft, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  opcionTexto: { fontSize: 14, fontWeight: '700', color: colors.oliveInk },
  aprovechar: { backgroundColor: colors.lemonSoft, borderRadius: radius.md, padding: space.md, gap: space.sm },
  subtitulo: { fontSize: 16, fontWeight: '800', color: colors.ink },
  pregunta: { fontSize: 16, fontWeight: '700', color: colors.ink },
});
