import { Text, View } from 'react-native';
import { Aparecer, Chip, Opcion } from '../../../components';
import { space, type } from '../../../theme';
import { OPCIONES, type Actividad, type LugarDeporte, type NivelDeporte } from '../modelo';
import { ps } from './estilos';
import type { PasoProps } from './tipos';

export function PasoActividad({ e, cambiar }: PasoProps) {
  const dias = e.deporteDias ?? 0;
  return (
    <View style={ps.columna}>
      {OPCIONES.actividad.map((o, i) => (
        <Aparecer key={o.valor} retraso={60 * (i + 1)}>
          <Opcion texto={o.texto} detalle={o.detalle} elegida={e.actividad === o.valor} onPress={() => cambiar({ actividad: o.valor as Actividad })} />
        </Aparecer>
      ))}

      <Aparecer retraso={300} style={{ gap: space.md, marginTop: space.lg }}>
        <Text style={type.heading}>¿Cuántos días a la semana quieres moverte?</Text>
        <Text style={type.small}>Te prepararemos ejercicios y retos a tu medida, con vídeos de cómo se hacen.</Text>
        <View style={ps.chips}>
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <Chip key={n} texto={`${n} ${n === 1 ? 'día' : 'días'}`} elegido={dias === n} onPress={() => cambiar({ deporteDias: n })} />
          ))}
          <Chip texto="De momento no" elegido={dias === 0} onPress={() => cambiar({ deporteDias: 0 })} />
        </View>
      </Aparecer>

      {dias > 0 ? (
        <>
          <Aparecer style={{ gap: space.md, marginTop: space.md }}>
            <Text style={type.heading}>¿Dónde?</Text>
            <View style={ps.chips}>
              {OPCIONES.deporteLugar.map((o) => (
                <Chip key={o.valor} texto={o.texto} elegido={e.deporteLugar === o.valor} onPress={() => cambiar({ deporteLugar: o.valor as LugarDeporte })} />
              ))}
            </View>
          </Aparecer>
          <Aparecer style={{ gap: space.md, marginTop: space.md }}>
            <Text style={type.heading}>¿Cuánto quieres moverte?</Text>
            {OPCIONES.deporteNivel.map((o) => (
              <Opcion key={o.valor} texto={o.texto} detalle={o.detalle} elegida={e.deporteNivel === o.valor} onPress={() => cambiar({ deporteNivel: o.valor as NivelDeporte })} />
            ))}
          </Aparecer>
        </>
      ) : null}
    </View>
  );
}
