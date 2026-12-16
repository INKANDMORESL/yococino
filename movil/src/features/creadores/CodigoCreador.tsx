// Perfil: «¿Tienes un código?» durante los 7 primeros días de la cuenta, si aún no se ha puesto ninguno.
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Aviso, Boton, Campo, Tarjeta } from '../../components';
import { useAuth } from '../../lib/auth';
import { supabase } from '../../lib/supabase';
import { space, type } from '../../theme';
import { aplicarCodigo } from './codigo';

export function CodigoCreador() {
  const { sesion } = useAuth();
  const [actual, setActual] = useState<string | null | undefined>(undefined);
  const [codigo, setCodigo] = useState('');
  const [aviso, setAviso] = useState<{ texto: string; ok: boolean } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const alta = sesion?.user.created_at ? Date.parse(sesion.user.created_at) : 0;
  const reciente = Date.now() - alta < 7 * 86400000;

  useEffect(() => {
    if (!sesion || !reciente) return;
    supabase
      .from('profiles')
      .select('codigo_creador')
      .maybeSingle()
      .then(({ data }) => setActual((data as { codigo_creador?: string | null } | null)?.codigo_creador ?? null));
  }, [sesion, reciente]);

  if (!sesion || !reciente || actual === undefined) return null;
  if (actual && !aviso) return null;

  const enviar = async () => {
    setOcupado(true);
    const r = await aplicarCodigo(codigo);
    setOcupado(false);
    setAviso({ texto: r.mensaje, ok: r.ok });
    if (r.ok) setActual(codigo);
  };

  return (
    <Tarjeta style={{ gap: space.md }}>
      <Text style={type.heading}>🎁 ¿Tienes un código?</Text>
      {actual ? <Text style={type.small}>Código {actual} aplicado: al suscribirte a Premium anual tendrás 5 € de descuento el primer año.</Text> : (
        <>
          <Text style={type.small}>Si te ha recomendado Yococino alguien con un código, escríbelo aquí: tendrás 5 € de descuento el primer año de Premium anual.</Text>
          <View style={s.fila}>
            <Campo etiqueta="Código" grande={false} value={codigo} onChangeText={setCodigo} autoCapitalize="characters" autoCorrect={false} placeholder="Ej.: LUCIA" />
          </View>
          <Boton texto="Aplicar código" onPress={enviar} cargando={ocupado} desactivado={codigo.trim().length < 4} />
        </>
      )}
      {aviso ? <Aviso texto={aviso.texto} tono={aviso.ok ? 'hoja' : 'rosa'} /> : null}
    </Tarjeta>
  );
}

const s = StyleSheet.create({ fila: { flexDirection: 'row' } });
