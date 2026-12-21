// Suscripción: qué incluye y cuánto cuesta. Los pagos (App Store / Google Play) se conectarán más adelante.
import { EnlaceLegal } from '../src/features/cuenta/Legal';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppState, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Aparecer, Aviso, Boton, Casilla } from '../src/components';
import { PLANES_TIENDA, PRECIO_CREADOR, PRECIO_NAVIDAD, euros } from '../src/features/plan/productos';
import { useOfertaNavidad } from '../src/features/plan/ofertaNavidad';
import { cargarPlan, diasRestantes, usePlan, type Plan } from '../src/features/plan/plan';
import { comprar, comprarConCodigo, comprarOfertaNavidad, gestionarSuscripcion, pagosDisponibles, restaurarCompras } from '../src/lib/pagos';
import { supabase } from '../src/lib/supabase';
import { volver } from '../src/lib/volver';
import { colors, radius, shadow, space, type } from '../src/theme';

const PLANES = [
  { clave: 'anual', nombre: 'Premium anual', precio: '39,99 €', periodo: 'al año', detalle: 'Menos de 3,40 € al mes', etiqueta: 'Ahorra un 44 %' },
  { clave: 'mensual', nombre: 'Premium mensual', precio: '5,99 €', periodo: 'al mes', detalle: 'Sin compromiso', etiqueta: null },
] as const;

const INCLUYE = [
  ['📅', 'Tu menú siempre 30 días por delante, hecho para ti'],
  ['🔁', 'Cambia platos e ingredientes cuando quieras'],
  ['🧺', 'Cocina con lo que tienes en la nevera'],
  ['🛒', 'Lista de la compra automática para toda la casa'],
  ['📈', 'Tu progreso y el de tu familia'],
  ['📖', 'Todo el recetario, siempre adaptado a tus alergias'],
];

interface MiSuscripcion {
  peques: boolean;
  producto: string | null;
  plan_anual: boolean;
}

// Tras pagar, RevenueCat avisa al servidor en unos segundos: se espera a que el plan salga como premium.
async function esperarPremium(): Promise<Plan | null> {
  for (let i = 0; i < 12; i++) {
    // Se pide al servidor que pregunte a RevenueCat (por si el aviso tarda o llega con datos incompletos).
    if (i % 3 === 0) await supabase.functions.invoke('pagos-revenuecat', { body: { accion: 'sincronizar' } }).catch(() => null);
    const p = await cargarPlan().catch(() => null);
    if (p?.estado === 'premium') return p;
    await new Promise((r) => setTimeout(r, 1500));
  }
  return null;
}

export default function Suscripcion() {
  const planInicial = usePlan();
  const [planNuevo, setPlanNuevo] = useState<Plan | null>(null);
  const plan = planNuevo ?? planInicial;
  const [mia, setMia] = useState<MiSuscripcion | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [codigo, setCodigo] = useState<string | null>(null);
  const esperandoTienda = useRef(false);
  useEffect(() => {
    supabase
      .from('profiles')
      .select('codigo_creador')
      .maybeSingle()
      .then(({ data }) => setCodigo((data as { codigo_creador?: string | null } | null)?.codigo_creador ?? null));
  }, []);
  useEffect(() => {
    supabase
      .from('suscripciones')
      .select('peques, producto, plan_anual')
      .maybeSingle()
      .then(({ data }) => setMia((data as MiSuscripcion | null) ?? null));
  }, [planNuevo]);

  const tras = async (r: Awaited<ReturnType<typeof comprar>>) => {
    if (r === 'cancelada') return;
    if (r === 'tienda_abierta') {
      esperandoTienda.current = true;
      return setAviso('Termina la compra en el App Store (el código ya va escrito) y vuelve aquí: se activará sola.');
    }
    if (r === 'no_disponible') return setAviso('La tienda aún no está lista. Vuelve a intentarlo en un rato.');
    if (r === 'error') return setAviso('No se ha podido completar el pago. Si te ha llegado el cobro, se activará solo en unos minutos; si no, vuelve a intentarlo.');
    setAviso('¡Gracias! Activando tu suscripción…');
    const p = await esperarPremium();
    if (p) {
      setPlanNuevo(p);
      setAviso('¡Listo! Ya tienes Yococino completo.');
    } else setAviso('Pago recibido. Tu suscripción se activará en unos minutos.');
  };
  const suscribirme = async () => {
    if (!pagosDisponibles) return setAviso('Muy pronto podrás suscribirte desde la app. Te avisaremos en cuanto esté disponible.');
    setOcupado(true);
    setAviso(null);
    try {
      await tras(await (conNavidad ? comprarOfertaNavidad() : conDescuento && codigo ? comprarConCodigo(codigo) : comprar(elegido, conPeques, mia?.producto)));
    } finally {
      setOcupado(false);
    }
  };
  const anadirPeques = async () => {
    setOcupado(true);
    setAviso(null);
    try {
      await tras(await comprar(mia?.plan_anual ? 'anual' : 'mensual', true, mia?.producto));
    } finally {
      setOcupado(false);
    }
  };
  const restaurar = async () => {
    setOcupado(true);
    setAviso(null);
    try {
      if (await restaurarCompras()) {
        setAviso('Hemos encontrado tu suscripción. Activándola…');
        const p = await esperarPremium();
        if (p) setPlanNuevo(p);
        setAviso(p ? '¡Listo! Ya tienes Yococino completo.' : 'Tu suscripción se activará en unos minutos.');
      } else setAviso('No hemos encontrado ninguna suscripción con esta cuenta de la tienda.');
    } finally {
      setOcupado(false);
    }
  };
  const [aviso, setAviso] = useState<string | null>(null);
  const [elegido, setElegido] = useState<'anual' | 'mensual'>('anual');
  const [conPeques, setConPeques] = useState(false);
  const tienda = PLANES_TIENDA[elegido];
  // Descuento del código de creador: primer año de Premium anual (sin Peques), solo para quien nunca se ha suscrito.
  // Oferta de Navidad (hasta el 31/12): Premium anual sin Peques a 19,99 € el primer año, para quien nunca se ha
  // suscrito. Es mejor que el código de creador, así que manda sobre él.
  const navidadAqui = useOfertaNavidad(plan) && !mia;
  const codigoValeAqui = !navidadAqui && !!codigo && !mia && plan?.estado !== 'premium';
  const conNavidad = navidadAqui && elegido === 'anual' && !conPeques;
  const conDescuento = conNavidad || (codigoValeAqui && elegido === 'anual' && !conPeques);
  const precioAnualRebajado = navidadAqui ? PRECIO_NAVIDAD : PRECIO_CREADOR;
  const rebajaAnual = navidadAqui || codigoValeAqui;
  const total = conNavidad ? PRECIO_NAVIDAD : conDescuento ? PRECIO_CREADOR : conPeques ? tienda.precioConPeques : tienda.precio;
  // iPhone: al volver del App Store tras canjear el código, se comprueba si ya es premium.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (estado) => {
      if (estado !== 'active' || !esperandoTienda.current) return;
      esperandoTienda.current = false;
      setAviso('Comprobando tu suscripción…');
      esperarPremium().then((p) => {
        if (p) {
          setPlanNuevo(p);
          setAviso('¡Listo! Ya tienes Yococino completo.');
        } else setAviso('Si has terminado la compra, tu suscripción se activará en unos minutos.');
      });
    });
    return () => sub.remove();
  }, []);
  const quedan = diasRestantes(plan);

  return (
    <SafeAreaView style={s.pantalla} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={s.contenido}>
        <Pressable onPress={() => volver()} accessibilityRole="button" accessibilityLabel="Volver" hitSlop={8} style={s.volver}>
          <Text style={s.flecha}>‹</Text>
        </Pressable>

        <Aparecer>
          <Text style={type.display}>Yococino completo</Text>
          <Text style={[type.body, { marginTop: space.xs }]}>
            {plan?.estado === 'premium'
              ? 'Ya tienes la suscripción. ¡Gracias!'
              : plan?.estado === 'caducada'
                ? 'Tu prueba gratis ha terminado. Suscríbete para seguir con tu menú.'
                : `Estás en la prueba gratis${quedan ? ` (${quedan === 1 ? 'queda 1 día' : `quedan ${quedan} días`})` : ''}.`}
          </Text>
        </Aparecer>

        <View style={s.caja}>
          {INCLUYE.map(([emoji, texto]) => (
            <View key={texto} style={s.fila}>
              <Text style={{ fontSize: 22 }}>{emoji}</Text>
              <Text style={[type.body, { flex: 1, color: colors.ink }]}>{texto}</Text>
            </View>
          ))}
        </View>

        <View style={{ gap: space.md }}>
          {PLANES.map((p) => {
            const activo = elegido === p.clave;
            return (
              <Pressable
                key={p.clave}
                onPress={() => setElegido(p.clave)}
                accessibilityRole="radio"
                accessibilityState={{ checked: activo }}
                style={[s.plan, activo && s.planActivo]}
              >
                <View style={[s.radio, activo && s.radioActivo]}>{activo ? <View style={s.punto} /> : null}</View>
                <View style={{ flex: 1 }}>
                  <View style={s.planFila}>
                    <Text style={s.planNombre}>{p.nombre}</Text>
                    {p.etiqueta ? (
                      <View style={s.etiqueta}>
                        <Text style={s.etiquetaTexto}>{p.clave === 'anual' && navidadAqui ? '🎄 Oferta de Navidad' : p.etiqueta}</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={type.small}>
                    {p.clave === 'anual' && navidadAqui
                      ? 'Primer año a mitad de precio. Solo hasta el 31 de diciembre'
                      : p.clave === 'anual' && codigoValeAqui
                        ? `Primer año con el código ${codigo}`
                        : p.detalle}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  {p.clave === 'anual' && rebajaAnual ? <Text style={s.tachado}>{p.precio}</Text> : null}
                  <Text style={s.planPrecio}>{p.clave === 'anual' && rebajaAnual ? euros(precioAnualRebajado) : p.precio}</Text>
                  <Text style={type.small}>{p.clave === 'anual' && rebajaAnual ? 'el primer año' : p.periodo}</Text>
                </View>
              </Pressable>
            );
          })}
          <View style={s.caja}>
            <Casilla marcada={conPeques} onPress={() => setConPeques(!conPeques)}>
              Añadir Peques: versión para niños de cada receta ({elegido === 'anual' ? '+10 € al año' : '+1 € al mes'})
            </Casilla>
            {navidadAqui && elegido === 'anual' && conPeques ? (
              <Text style={type.small}>La oferta de Navidad es solo para Premium anual sin Peques.</Text>
            ) : codigoValeAqui && elegido === 'anual' && conPeques ? (
              <Text style={type.small}>El descuento del código {codigo} es solo para Premium anual sin Peques.</Text>
            ) : null}
          </View>
          <Text style={[type.small, { textAlign: 'center' }]}>
            Suscripción con renovación automática: «Yococino Premium» (o «Premium + Peques»), {elegido === 'anual' ? '1 año' : '1 mes'} por{' '}
            {euros(total)}. Se cobra al confirmar la compra y se renueva cada {elegido === 'anual' ? 'año' : 'mes'}{' '}
            {conDescuento ? `por ${euros(tienda.precio)} (el descuento es solo el primer año)` : 'al mismo precio'}, salvo que la
            canceles al menos 24 horas antes de que termine el periodo, desde los ajustes de tu cuenta de {Platform.OS === 'ios' ? 'App Store' : 'Google Play'}.
          </Text>
          <Text style={[type.small, { textAlign: 'center' }]}>
            <EnlaceLegal pagina="condiciones" texto="Condiciones de uso (EULA)" /> · <EnlaceLegal pagina="privacidad" texto="Política de privacidad" />
          </Text>
        </View>

        {aviso ? <Aviso tono="hoja" texto={aviso} /> : null}
        {plan?.estado !== 'premium' ? (
          <Boton
            texto={ocupado ? 'Un momento…' : `Suscribirme por ${euros(total)} ${conDescuento ? 'el primer año' : elegido === 'anual' ? 'al año' : 'al mes'}`}
            onPress={suscribirme}
            desactivado={ocupado}
          />
        ) : pagosDisponibles && mia ? (
          <View style={{ gap: space.md }}>
            {!mia.peques ? (
              <Boton
                texto={ocupado ? 'Un momento…' : `Añadir Peques (${mia.plan_anual ? '+10 € al año' : '+1 € al mes'})`}
                variante="suave"
                onPress={anadirPeques}
                desactivado={ocupado}
              />
            ) : (
              <Text style={[type.small, { textAlign: 'center' }]}>Tienes Premium con Peques.</Text>
            )}
            <Boton texto="Cambiar o cancelar mi suscripción" variante="linea" onPress={gestionarSuscripcion} />
          </View>
        ) : null}
        {pagosDisponibles && plan?.estado !== 'premium' ? (
          <Pressable onPress={restaurar} accessibilityRole="button" style={s.enlace} disabled={ocupado}>
            <Text style={s.enlaceTexto}>Ya pagué antes: recuperar mi suscripción</Text>
          </Pressable>
        ) : null}
        <Pressable onPress={() => router.navigate('/inicio')} accessibilityRole="button" style={s.enlace}>
          <Text style={s.enlaceTexto}>Ahora no</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colors.bg },
  contenido: { padding: space.xl, gap: space.xl, paddingBottom: space.xxl },
  volver: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  flecha: { fontSize: 28, lineHeight: 30, color: colors.ink, marginTop: -2 },
  caja: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, gap: space.md, ...shadow },
  fila: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  plan: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, borderWidth: 2, borderColor: colors.line },
  planActivo: { borderColor: colors.olive, backgroundColor: colors.leafSoft },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#D5D2C6', alignItems: 'center', justifyContent: 'center' },
  radioActivo: { borderColor: colors.olive },
  punto: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.olive },
  planFila: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' },
  planNombre: { fontSize: 18, fontWeight: '800', color: colors.ink },
  planPrecio: { fontSize: 22, fontWeight: '800', color: colors.ink },
  tachado: { fontSize: 14, color: colors.muted, textDecorationLine: 'line-through' },
  etiqueta: { backgroundColor: colors.lemon, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  etiquetaTexto: { fontSize: 12, fontWeight: '800', color: colors.ink },
  enlace: { alignSelf: 'center', padding: space.md },
  enlaceTexto: { color: colors.muted, fontWeight: '700', fontSize: 15 },
});
