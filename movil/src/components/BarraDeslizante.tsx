// Barra deslizante: se arrastra de izquierda a derecha (o se toca en un punto) para elegir un valor por pasos.
// Hecha con PanResponder (sin librerías nativas): funciona igual en iPhone, Android y web.
import { useRef, useState } from 'react';
import { PanResponder, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { colors, shadow } from '../theme';

interface Props {
  valor: number;
  min: number;
  max: number;
  paso: number;
  cambiar: (v: number) => void;
  etiqueta: string; // para lectores de pantalla
  textoValor: string;
}

const BOLA = 30;

export function BarraDeslizante({ valor, min, max, paso, cambiar, etiqueta, textoValor }: Props) {
  const [ancho, setAncho] = useState(0);
  const anchoRef = useRef(0);
  const ultimo = useRef(valor);
  ultimo.current = valor;
  const desdeX = (x: number) => {
    const w = anchoRef.current - BOLA;
    if (w <= 0) return ultimo.current;
    const proporcion = Math.min(1, Math.max(0, (x - BOLA / 2) / w));
    return Math.round((min + proporcion * (max - min)) / paso) * paso;
  };
  const mover = (x: number) => {
    const v = desdeX(x);
    if (v !== ultimo.current) {
      ultimo.current = v;
      cambiar(v);
    }
  };
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => mover(e.nativeEvent.locationX),
      onPanResponderMove: (e) => mover(e.nativeEvent.locationX),
    }),
  ).current;
  const proporcion = (valor - min) / (max - min);
  const x = Math.max(0, (ancho - BOLA) * proporcion);
  return (
    <View
      onLayout={(e: LayoutChangeEvent) => {
        anchoRef.current = e.nativeEvent.layout.width;
        setAncho(e.nativeEvent.layout.width);
      }}
      style={s.zona}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={etiqueta}
      accessibilityValue={{ text: textoValor }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => cambiar(Math.min(max, Math.max(min, valor + (e.nativeEvent.actionName === 'increment' ? paso : -paso))))}
      {...pan.panHandlers}
    >
      <View pointerEvents="none" style={s.pista}>
        <View style={[s.relleno, { width: x + BOLA / 2 }]} />
      </View>
      <View pointerEvents="none" style={[s.bola, { left: x }]} />
    </View>
  );
}

const s = StyleSheet.create({
  zona: { height: 44, justifyContent: 'center' },
  pista: { height: 10, borderRadius: 5, backgroundColor: colors.line, overflow: 'hidden', marginHorizontal: 0 },
  relleno: { height: 10, backgroundColor: colors.olive },
  bola: { position: 'absolute', width: BOLA, height: BOLA, borderRadius: BOLA / 2, backgroundColor: '#fff', borderWidth: 3, borderColor: colors.olive, top: 7, ...shadow },
});
