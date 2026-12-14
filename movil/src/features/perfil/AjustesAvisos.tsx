// Perfil: avisos de cocina (pocos y útiles), horas de comer y cenar, y las ideas semanales para aprovechar.
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Switch, Text, View } from 'react-native';
import { Chip } from '../../components';
import { useAuth } from '../../lib/auth';
import { programarAvisos } from '../../lib/avisosCocina';
import { supabase } from '../../lib/supabase';
import { olvidarHoras } from '../menu/pasada';
import { colors, space, type } from '../../theme';
import { hoyISO } from '../menu/fechas';

const HORAS_COMIDA = ['13:00', '13:30', '14:00', '14:30', '15:00', '15:30'];
const HORAS_CENA = ['20:00', '20:30', '21:00', '21:30', '22:00'];

interface Ajustes {
  avisos_cocina: boolean;
  hora_comida: string;
  hora_cena: string;
  aprovechar: boolean;
}

export function AjustesAvisos() {
  const { sesion } = useAuth();
  const [a, setA] = useState<Ajustes | null>(null);
  useEffect(() => {
    supabase
      .from('profiles')
      .select('avisos_cocina, hora_comida, hora_cena, aprovechar')
      .maybeSingle()
      .then(({ data }) => data && setA({ avisos_cocina: data.avisos_cocina !== false, hora_comida: data.hora_comida || '14:00', hora_cena: data.hora_cena || '21:00', aprovechar: data.aprovechar !== false }));
  }, []);
  if (!a || !sesion) return null;
  const guardar = async (cambio: Partial<Ajustes>) => {
    const nuevo = { ...a, ...cambio };
    setA(nuevo);
    const { error } = await supabase.from('profiles').update(cambio).eq('id', sesion.user.id);
    if (error) setA(a);
    else if ('avisos_cocina' in cambio || 'hora_comida' in cambio || 'hora_cena' in cambio) {
      olvidarHoras();
      programarAvisos({ hoy: hoyISO(), finPrueba: null, pedirPermiso: cambio.avisos_cocina === true }).catch(() => {});
    }
  };
  return (
    <View>
      {Platform.OS !== 'web' ? (
        <View style={[s.fila, s.separador]}>
          <View style={s.icono}>
            <Text style={{ fontSize: 18 }}>🔔</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.titulo}>Avisos de cocina</Text>
            <Text style={type.small}>Como mucho 2 o 3 a la semana: cuándo empezar una receta larga, dejar algo en remojo…</Text>
          </View>
          <Switch
            value={a.avisos_cocina}
            accessibilityLabel="Avisos de cocina"
            trackColor={{ true: colors.olive, false: colors.line }}
            onValueChange={(v) => guardar({ avisos_cocina: v })}
          />
        </View>
      ) : null}
      {a.avisos_cocina && Platform.OS !== 'web' ? (
        <View style={[s.horas, s.separador]}>
          <Text style={type.label}>¿A qué hora sueles comer?</Text>
          <View style={s.chips}>
            {HORAS_COMIDA.map((h) => (
              <Chip key={h} texto={h} elegido={a.hora_comida === h} onPress={() => guardar({ hora_comida: h })} />
            ))}
          </View>
          <Text style={type.label}>¿Y cenar?</Text>
          <View style={s.chips}>
            {HORAS_CENA.map((h) => (
              <Chip key={h} texto={h} elegido={a.hora_cena === h} onPress={() => guardar({ hora_cena: h })} />
            ))}
          </View>
        </View>
      ) : null}
      <View style={[s.fila, s.separador]}>
        <View style={s.icono}>
          <Text style={{ fontSize: 18 }}>🍳</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.titulo}>Cocina una vez, come dos</Text>
          <Text style={type.small}>Cada semana, ideas para hacer de más un día y aprovecharlo otro (o congelarlo).</Text>
        </View>
        <Switch
          value={a.aprovechar}
          accessibilityLabel="Ideas para aprovechar"
          trackColor={{ true: colors.olive, false: colors.line }}
          onValueChange={(v) => guardar({ aprovechar: v })}
        />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
  separador: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  icono: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.leafSoft, alignItems: 'center', justifyContent: 'center' },
  titulo: { fontSize: 16, fontWeight: '600', color: colors.ink },
  horas: { gap: space.sm, paddingVertical: space.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
