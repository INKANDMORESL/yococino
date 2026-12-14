// aprovechar: propuestas de la semana para cocinar una vez y comer dos (sin IA, no cuesta nada).
// - accion 'semana': la primera vez que se abre la app cada semana se calculan las propuestas (sofrito del jueves
//   para las lentejas del viernes, congelar la mitad del guiso para cenarlo la semana siguiente…) y se devuelven
//   las que faltan por contestar.
// - accion 'responder' { id, si }: guarda la respuesta. Al congelar, esa cena de la semana siguiente pasa a ser
//   el mismo plato (lo que se congeló).
import { BASES, lunesDe, proponerAprovechamientos, type ComidaPlan } from '../_shared/aprovechar.ts';
import { compartenPrincipal, principalesDe } from '../_shared/categorias.ts';
import { crearClientes, fallo, hoyEspana, responder, servir, sumarDias } from '../_shared/http.ts';
import { ahoraEspana, tomaPasada } from '../_shared/pasada.ts';

type FilaComida = {
  id: number;
  fecha: string;
  tipo_comida: string;
  hecha: boolean;
  factor: number | null;
  receta: { id: number; nombre: string; kcal: number | null; bases: unknown; congelable: boolean | null; ingredientes: { nombre: string }[] | null } | null;
};

async function aprovechar(req: Request): Promise<Response> {
  const { usuario, admin } = crearClientes(req);
  const { data: auth } = await usuario.auth.getUser();
  const user = auth?.user;
  if (!user) return fallo(401, 'no_autenticado', 'Vuelve a entrar en tu cuenta.');
  const cuerpo = (await req.json().catch(() => ({}))) as { accion?: string; id?: number; si?: boolean };
  const hoy = hoyEspana();

  if (cuerpo.accion === 'responder') {
    const { data: p } = await admin
      .from('aprovechamientos')
      .select('id, tipo, estado, origen_comida_id, destino_comida_id')
      .eq('id', Number(cuerpo.id))
      .eq('user_id', user.id)
      .maybeSingle();
    if (!p) return fallo(404, 'no_existe', 'Esta propuesta ya no está.');
    const si = cuerpo.si === true;
    if (si && p.tipo === 'congelar') {
      // La cena de la semana siguiente pasa a ser lo que se congela (mismo plato, misma ración del destino).
      const { data: o } = await admin.from('comidas').select('receta_id, receta:recetas(kcal)').eq('id', p.origen_comida_id).eq('user_id', user.id).maybeSingle();
      const { data: d } = await admin.from('comidas').select('id, fecha, hecha, factor, receta_id, kcal').eq('id', p.destino_comida_id).eq('user_id', user.id).maybeSingle();
      if (!o || !d || d.hecha || d.fecha < hoy) return fallo(409, 'tarde', 'Esta propuesta ya no se puede hacer.');
      const kcal = Number((o.receta as { kcal?: number } | null)?.kcal ?? 0);
      await admin
        .from('comidas')
        .update({ receta_id: o.receta_id, ...(kcal ? { kcal: Math.round(kcal * Number(d.factor ?? 1)) } : {}) })
        .eq('id', d.id)
        .eq('user_id', user.id);
      // Para poder deshacerlo: el plato que había esa noche.
      await admin.from('aprovechamientos').update({ destino_receta_original: d.receta_id, destino_kcal_original: d.kcal }).eq('id', p.id);
    }
    await admin.from('aprovechamientos').update({ estado: si ? 'si' : 'no', respondido_at: new Date().toISOString() }).eq('id', p.id);
    return responder({ ok: true });
  }

  if (cuerpo.accion === 'deshacer') {
    // «Ya no lo voy a hacer»: vuelve a la normalidad (cantidades normales y, si se congelaba, la cena de antes).
    const { data: p } = await admin
      .from('aprovechamientos')
      .select('id, tipo, estado, destino_comida_id, destino_receta_original, destino_kcal_original')
      .eq('id', Number(cuerpo.id))
      .eq('user_id', user.id)
      .maybeSingle();
    if (!p) return fallo(404, 'no_existe', 'Esto ya no está.');
    if (p.tipo === 'congelar' && p.destino_receta_original) {
      const { data: d } = await admin.from('comidas').select('id, fecha, hecha').eq('id', p.destino_comida_id).eq('user_id', user.id).maybeSingle();
      if (d && !d.hecha && d.fecha >= hoy) {
        await admin
          .from('comidas')
          .update({ receta_id: p.destino_receta_original, ...(p.destino_kcal_original != null ? { kcal: p.destino_kcal_original } : {}) })
          .eq('id', d.id)
          .eq('user_id', user.id);
      }
    }
    await admin.from('aprovechamientos').update({ estado: 'no', respondido_at: new Date().toISOString() }).eq('id', p.id);
    return responder({ ok: true });
  }

  // Semana: se calcula una vez (si ya hay propuestas de esta semana, no se vuelve a proponer).
  // El domingo ya se organiza la semana que viene.
  const semana = lunesDe(sumarDias(hoy, 1));
  // Comidas y cenas fuera de casa («Organiza tu semana»): ni se proponen ni se cuentan.
  const { data: fueraFilas } = await admin.from('fuera_casa').select('fecha, tipo_comida').eq('user_id', user.id).gte('fecha', hoy);
  const fuera = new Set((fueraFilas ?? []).map((f: { fecha: string; tipo_comida: string }) => `${f.fecha}|${f.tipo_comida}`));
  const estaFuera = (c: { fecha: string; tipo_comida: string } | null) => !!c && fuera.has(`${c.fecha}|${c.tipo_comida}`);
  const { data: perfil } = await admin.from('profiles').select('aprovechar, hora_comida, hora_cena').eq('id', user.id).maybeSingle();
  if (perfil?.aprovechar === false) return responder({ ok: true, propuestas: [] });
  // Lo que ya ha pasado hoy (su hora + 1 h) no se propone ni se recuerda: ya no se puede cocinar de más.
  const ahora = ahoraEspana();
  const horas = { comida: perfil?.hora_comida as string | null, cena: perfil?.hora_cena as string | null };
  const pasada = (c: { fecha: string; tipo_comida: string; hecha?: boolean | null } | null) => !!c && tomaPasada(c, ahora, horas);
  const { count } = await admin.from('aprovechamientos').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('semana', semana);
  if (!count) {
    const { data, error } = await admin
      .from('comidas')
      .select('id, fecha, tipo_comida, hecha, factor, receta:recetas(id, nombre, kcal, bases, congelable, ingredientes(nombre))')
      .eq('user_id', user.id)
      .gte('fecha', hoy)
      .lte('fecha', sumarDias(semana, 15))
      .eq('hecha', false);
    if (error) throw error;
    // Las comidas que ya están en un aprovechamiento (aceptado o por contestar), por ejemplo la cena que se
    // congeló la semana pasada, no se vuelven a proponer.
    const { data: ocupadas } = await admin
      .from('aprovechamientos')
      .select('origen_comida_id, destino_comida_id')
      .eq('user_id', user.id)
      .in('estado', ['si', 'pendiente']);
    const yaUsadas = new Set((ocupadas ?? []).flatMap((a: { origen_comida_id: number; destino_comida_id: number }) => [a.origen_comida_id, a.destino_comida_id]));
    const filas = ((data ?? []) as unknown as FilaComida[]).filter((c) => c.receta && !estaFuera(c) && !yaUsadas.has(c.id) && !pasada(c));
    const delDia = new Map<string, FilaComida[]>();
    for (const c of filas) delDia.set(c.fecha, [...(delDia.get(c.fecha) ?? []), c]);
    const recetaPorId = new Map(filas.map((c) => [c.receta!.id, c.receta!]));
    const planes: ComidaPlan[] = filas.map((c) => ({
      id: c.id,
      fecha: c.fecha,
      tipo: c.tipo_comida,
      receta: { id: c.receta!.id, bases: c.receta!.bases as never, congelable: c.receta!.congelable },
    }));
    // No se congela para un día en el que la otra comida principal ya lleva lo mismo (pollo y pollo…).
    const chocaDia = (destino: ComidaPlan, recetaId: number) => {
      const receta = recetaPorId.get(recetaId);
      if (!receta) return true;
      const p = principalesDe(receta);
      return (delDia.get(destino.fecha) ?? []).some((c) => c.id !== destino.id && (c.tipo_comida === 'almuerzo' || c.tipo_comida === 'cena') && compartenPrincipal(p, principalesDe(c.receta!)));
    };
    const propuestas = proponerAprovechamientos(planes, semana, chocaDia);
    if (propuestas.length) {
      await admin.from('aprovechamientos').upsert(
        propuestas.map((p) => ({ user_id: user.id, semana, tipo: p.tipo, base: p.base, origen_comida_id: p.origen, destino_comida_id: p.destino })),
        { onConflict: 'origen_comida_id,destino_comida_id', ignoreDuplicates: true },
      );
    }
  }

  const { data: filasSemana } = await admin
    .from('aprovechamientos')
    .select(
      'id, tipo, base, estado, origen:comidas!origen_comida_id(fecha, tipo_comida, receta:recetas(id, nombre, imagen, imagen_mini)), destino:comidas!destino_comida_id(fecha, tipo_comida, receta:recetas(id, nombre, imagen, imagen_mini))',
    )
    .eq('user_id', user.id)
    .in('estado', ['pendiente', 'si'])
    .gte('semana', sumarDias(semana, -7))
    .order('id');
  type Parte = { fecha: string; tipo_comida: string; receta: { id: number; nombre: string } | null } | null;
  type Fila = { id: number; tipo: string; base: string | null; estado: string; origen: Parte; destino: Parte };
  const forma = (p: Fila) => ({
    id: p.id,
    tipo: p.tipo,
    base: p.base,
    base_nombre: p.base && p.base in BASES ? BASES[p.base as keyof typeof BASES].nombre : null,
    origen: { fecha: p.origen!.fecha, tipo: p.origen!.tipo_comida, receta: p.origen!.receta },
    destino: { fecha: p.destino!.fecha, tipo: p.destino!.tipo_comida, receta: p.destino!.receta },
  });
  const validas = ((filasSemana ?? []) as unknown as Fila[]).filter(
    (p) => p.origen?.receta && p.destino?.receta && !pasada(p.destino) && !estaFuera(p.origen) && !estaFuera(p.destino),
  );
  const lista = validas.filter((p) => p.estado === 'pendiente' && !pasada(p.origen)).map(forma);
  // Las aceptadas que aún no han pasado, para recordarlas en «Organiza tu semana».
  const aceptadas = validas.filter((p) => p.estado === 'si').map(forma);
  return responder({ ok: true, propuestas: lista, aceptadas });
}

servir('aprovechar', aprovechar, 'No hemos podido preparar las ideas para aprovechar esta semana.');
