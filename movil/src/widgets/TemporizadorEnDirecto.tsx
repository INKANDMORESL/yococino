// Actividad en directo de iPhone: el temporizador de la receta en grande en la pantalla de bloqueo y en la isla
// dinámica, con la cuenta atrás que lleva el propio sistema (no gasta batería ni necesita la app abierta).
import { HStack, Text, VStack } from '@expo/ui/swift-ui';
import { font, foregroundStyle } from '@expo/ui/swift-ui/modifiers';
import { createLiveActivity, type LiveActivityEnvironment } from 'expo-widgets';

export type PropsTemporizador = { receta: string; paso: number; inicio: number; fin: number };

const TemporizadorEnDirecto = (p: PropsTemporizador, entorno: LiveActivityEnvironment) => {
  'widget';
  const verde = entorno.isLuminanceReduced ? '#FFFFFF' : '#4D6B3C';
  const intervalo = { lower: new Date(p.inicio), upper: new Date(p.fin) };
  return {
    banner: (
      <HStack>
        <VStack>
          <Text modifiers={[font({ size: 15, weight: 'semibold' })]}>{`⏱️ ${p.receta}`}</Text>
          <Text modifiers={[font({ size: 13 }), foregroundStyle('#7A847E')]}>{`Paso ${p.paso} · Yococino`}</Text>
        </VStack>
        <Text timerInterval={intervalo} countsDown modifiers={[font({ size: 40, weight: 'bold' }), foregroundStyle(verde)]} />
      </HStack>
    ),
    compactLeading: <Text>⏱️</Text>,
    compactTrailing: <Text timerInterval={intervalo} countsDown modifiers={[foregroundStyle(verde)]} />,
    minimal: <Text>⏱️</Text>,
    expandedLeading: <Text modifiers={[font({ size: 15, weight: 'semibold' })]}>{`Paso ${p.paso}`}</Text>,
    expandedTrailing: <Text timerInterval={intervalo} countsDown modifiers={[font({ size: 28, weight: 'bold' }), foregroundStyle(verde)]} />,
    expandedBottom: <Text modifiers={[font({ size: 14 })]}>{p.receta}</Text>,
  };
};

export default createLiveActivity('TemporizadorEnDirecto', TemporizadorEnDirecto);
