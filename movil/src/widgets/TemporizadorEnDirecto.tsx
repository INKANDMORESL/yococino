// Actividad en directo de iPhone: el temporizador de la receta en grande en la pantalla de bloqueo y en la isla
// dinámica, con la cuenta atrás que lleva el propio sistema (no gasta batería ni necesita la app abierta).
// Al llegar a cero (staleDate = fin) cambia a «¡Tiempo!»; la app la quita al abrirse. Al tocarla se abre la receta.
import { HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { font, foregroundStyle, frame, lineLimit, monospacedDigit, padding } from '@expo/ui/swift-ui/modifiers';
import { createLiveActivity, type LiveActivityEnvironment } from 'expo-widgets';

export type PropsTemporizador = { receta: string; paso: number; inicio: number; fin: number };

const TemporizadorEnDirecto = (p: PropsTemporizador, entorno: LiveActivityEnvironment) => {
  'widget';
  const verde = entorno.isLuminanceReduced ? '#FFFFFF' : '#8DB86B';
  const gris = '#A9B2AC';
  const listo = entorno.isStale === true;
  const intervalo = { lower: new Date(p.inicio), upper: new Date(p.fin) };
  return {
    banner: (
      <HStack spacing={12} modifiers={[padding({ horizontal: 18, vertical: 14 })]}>
        <VStack alignment="leading" spacing={3}>
          <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(gris)]}>{listo ? `✅ Paso ${p.paso} listo` : `⏱️ Paso ${p.paso}`}</Text>
          <Text modifiers={[font({ size: 16, weight: 'semibold' }), lineLimit(2)]}>{p.receta}</Text>
          <Text modifiers={[font({ size: 12 }), foregroundStyle(gris)]}>Yococino</Text>
        </VStack>
        <Spacer />
        {listo ? <Text modifiers={[font({ size: 26, weight: 'bold' }), foregroundStyle(verde)]}>¡Tiempo!</Text> : <Text timerInterval={intervalo} countsDown modifiers={[font({ size: 44, weight: 'bold', design: 'rounded' }), monospacedDigit(), foregroundStyle(verde), frame({ width: 130, alignment: 'trailing' })]} />}
      </HStack>
    ),
    compactLeading: <Text>⏱️</Text>,
    compactTrailing: listo ? <Text modifiers={[foregroundStyle(verde)]}>✅</Text> : <Text timerInterval={intervalo} countsDown modifiers={[monospacedDigit(), foregroundStyle(verde), frame({ width: 52 })]} />,
    minimal: <Text>{listo ? '✅' : '⏱️'}</Text>,
    expandedLeading: <Text modifiers={[font({ size: 15, weight: 'semibold' }), padding({ leading: 6 })]}>{`⏱️ Paso ${p.paso}`}</Text>,
    expandedTrailing: listo ? <Text modifiers={[font({ size: 18, weight: 'bold' }), foregroundStyle(verde)]}>¡Tiempo!</Text> : <Text timerInterval={intervalo} countsDown modifiers={[font({ size: 30, weight: 'bold', design: 'rounded' }), monospacedDigit(), foregroundStyle(verde)]} />,
    expandedBottom: <Text modifiers={[font({ size: 14 }), lineLimit(1), foregroundStyle(gris)]}>{p.receta}</Text>,
  };
};

export default createLiveActivity('TemporizadorEnDirecto', TemporizadorEnDirecto);
