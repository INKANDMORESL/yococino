// Tarjeta de Inicio: la primera vez que se abre la app cada semana propone aprovechar
// (sofrito de más para mañana, congelar la mitad para la semana que viene). Se contesta Sí o No.
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Aparecer, Boton } from '../../components';
import { borrarCache } from '../../lib/cache';
import { colors, radius, space, type } from '../../theme';
import { cuandoTexto, propuestasSemana, responderPropuesta, type Propuesta } from './aprovechar';

function texto(p: Propuesta): { pregunta: string; detalle: string } {
  const cuandoOrigen = cuandoTexto(p.origen.fecha, p.origen.tipo);
  const cuandoDestino = cuandoTexto(p.destino.fecha, p.destino.tipo);
  if (p.tipo === 'congelar') {
    return {
      detalle: `${cuandoOrigen.charAt(0).toUpperCase() + cuandoOrigen.slice(1)} toca «${p.origen.receta.nombre}». Si haces el doble y congelas la mitad, ${cuandoDestino} ya tendrás la cena hecha (en lugar de «${p.destino.receta.nombre}»).`,
      pregunta: '¿Lo congelamos para la semana que viene?',
    };
  }
  const base = p.base_nombre ?? 'la base';
  return {
    detalle: `${cuandoOrigen.charAt(0).toUpperCase() + cuandoOrigen.slice(1)}, al preparar «${p.origen.receta.nombre}», haz el doble de ${base}. La mitad te sirve para «${p.destino.receta.nombre}» ${cuandoDestino} y te ahorras ese paso.`,
    pregunta: `¿Vas a comer en casa ${cuandoDestino}?`,
  };
}

export function AprovecharSemana() {
  const [lista, setLista] = useState<Propuesta[]>([]);
  const [ocupado, setOcupado] = useState(false);
  useFocusEffect(
    useCallback(() => {
      let vivo = true;
      propuestasSemana()
        .then((l) => vivo && setLista(l))
        .catch(() => {});
      return () => {
        vivo = false;
      };
    }, []),
  );
  const p = lista[0];
  if (!p) return null;
  const { pregunta, detalle } = texto(p);
  const contestar = async (si: boolean) => {
    setOcupado(true);
    try {
      await responderPropuesta(p.id, si);
      // La compra cambia (el doble de algo, o nada que comprar ese día).
      ['compra:hoy', 'compra:3d', 'compra:semana'].forEach(borrarCache);
      setLista((l) => l.slice(1));
    } catch {
      setLista((l) => l.slice(1));
    } finally {
      setOcupado(false);
    }
  };
  return (
    <Aparecer>
      <View style={s.caja}>
        <Text style={s.titulo}>{p.tipo === 'congelar' ? '❄️ Cocina una vez, come dos' : '🍳 Cocina una vez, come dos'}</Text>
        <Text style={type.body}>{detalle}</Text>
        <Text style={s.pregunta}>{pregunta}</Text>
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <View style={{ flex: 1 }}>
            <Boton texto={p.tipo === 'congelar' ? 'Sí, lo congelo' : 'Sí'} onPress={() => contestar(true)} desactivado={ocupado} />
          </View>
          <View style={{ flex: 1 }}>
            <Boton texto="No" variante="suave" onPress={() => contestar(false)} desactivado={ocupado} />
          </View>
        </View>
        {lista.length > 1 ? <Text style={[type.small, { textAlign: 'center' }]}>Hay {lista.length - 1} idea más para esta semana.</Text> : null}
      </View>
    </Aparecer>
  );
}

const s = StyleSheet.create({
  caja: { backgroundColor: colors.lemonSoft, borderRadius: radius.lg, padding: space.lg, gap: space.md },
  titulo: { fontSize: 18, fontWeight: '800', color: colors.ink },
  pregunta: { fontSize: 16, fontWeight: '700', color: colors.ink },
});
