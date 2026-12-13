// Presupuesto de comida por persona y semana: barra de 20 a 80 € (de 5 en 5) y, del todo a la derecha, «Me da igual».
import { Text, View } from 'react-native';
import { BarraDeslizante } from '../../components';
import { colors, space, type } from '../../theme';

const MIN = 20;
const MAX = 80;
const ME_DA_IGUAL = MAX + 5; // última posición de la barra
const AJUSTADO = 30; // por debajo es difícil comer variado y equilibrado

export const textoPresupuesto = (v: number | null) => (v === null ? 'Me da igual' : `${v} € por semana`);

export function Presupuesto({ valor, cambiar }: { valor: number | null; cambiar: (v: number | null) => void }) {
  const posicion = valor === null ? ME_DA_IGUAL : Math.min(MAX, Math.max(MIN, valor));
  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Text style={type.heading}>¿Cuánto quieres gastar en comida?</Text>
      </View>
      <Text style={type.small}>Por persona y semana, más o menos. Ajustaremos los platos para que tu menú no se pase.</Text>
      <Text style={{ fontSize: 26, fontWeight: '800', color: colors.olive, textAlign: 'center', marginTop: space.sm }}>{textoPresupuesto(valor)}</Text>
      <BarraDeslizante
        valor={posicion}
        min={MIN}
        max={ME_DA_IGUAL}
        paso={5}
        cambiar={(v) => cambiar(v >= ME_DA_IGUAL ? null : v)}
        etiqueta="Presupuesto de comida por persona y semana"
        textoValor={textoPresupuesto(valor)}
      />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={type.small}>{MIN} €</Text>
        <Text style={type.small}>Me da igual</Text>
      </View>
      {valor !== null && valor < AJUSTADO ? (
        <Text style={[type.small, { color: colors.rose }]}>
          Es un presupuesto muy ajustado. Haremos el menú más económico posible sin dejar de ser equilibrado, aunque alguna semana se pase un poco.
        </Text>
      ) : (
        <Text style={type.small}>Los precios son aproximados: cambian según el supermercado y la temporada.</Text>
      )}
    </View>
  );
}
