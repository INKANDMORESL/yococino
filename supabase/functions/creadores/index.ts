// creadores: la web de los creadores (yococino.app/creadores). Con la sesión del creador (su cuenta de Yococino).
// Acciones: yo (su ficha, resumen, pagos y últimas comisiones), registrar, guardarPago, solicitarPago.
// Nunca se enseña quién es cada cliente: solo números.
import { crearClientes, fallo, responder, servir, type Cliente } from '../_shared/http.ts';
import { avisarDueno, codigoValido, CONTRATO_VERSION, limpiarCodigo, MINIMO_COBRO_EUR, resumenCreador, TARJETA_AMAZON_EUR } from '../_shared/creadores.ts';

type Datos = Record<string, unknown>;
const texto = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);
const ocultarIban = (iban: string | null | undefined) => (iban ? `•••• ${iban.replace(/\s/g, '').slice(-4)}` : null);
const ibanValido = (iban: string) => /^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(iban);

async function ficha(admin: Cliente, id: string) {
  const { data } = await admin.from('creadores').select('*').eq('id', id).maybeSingle();
  return data as { id: string; nombre: string; codigo: string; estado: string; forma_pago: string; red: string; usuario_red: string; contrato_version: string | null; contrato_at: string | null } | null;
}

async function yo(admin: Cliente, id: string, email: string) {
  const c = await ficha(admin, id);
  if (!c) return { creador: null, email };
  const [resumen, pago, pagos, com] = await Promise.all([
    resumenCreador(admin, c),
    admin.from('creadores_pago').select('nombre_fiscal, nif, direccion, iban').eq('creador_id', id).maybeSingle(),
    admin.from('pagos_creadores').select('id, importe, metodo, estado, solicitado_at, pagado_at').eq('creador_id', id).order('solicitado_at', { ascending: false }).limit(20),
    admin.from('comisiones').select('importe, estado, disponible_desde, created_at').eq('creador_id', id).order('created_at', { ascending: false }).limit(30),
  ]);
  const p = pago.data as { nombre_fiscal: string | null; nif: string | null; direccion: string | null; iban: string | null } | null;
  // Aprobado pero sin el contrato aceptado (o con una versión anterior): primero el contrato, y sin código.
  const contratoPendiente = c.estado === 'activo' && c.contrato_version !== CONTRATO_VERSION;
  return {
    email,
    contrato_pendiente: contratoPendiente,
    contrato_version: CONTRATO_VERSION,
    creador: { nombre: c.nombre, codigo: contratoPendiente ? '' : c.codigo, estado: c.estado, forma_pago: c.forma_pago, red: c.red, usuario_red: c.usuario_red, contrato_at: c.contrato_at },
    datos_pago: p ? { nombre_fiscal: p.nombre_fiscal, nif: p.nif, direccion: p.direccion, iban: ocultarIban(p.iban) } : null,
    resumen,
    minimo: MINIMO_COBRO_EUR,
    pagos: pagos.data ?? [],
    comisiones: com.data ?? [],
  };
}

const acciones: Record<string, (admin: Cliente, d: Datos, id: string, email: string, ip: string) => Promise<unknown>> = {
  yo: (admin, _d, id, email) => yo(admin, id, email),

  async registrar(admin, d, id, email) {
    if (await ficha(admin, id)) throw new Error('Ya estás registrado.');
    if (d.acepta !== true) throw new Error('Tienes que aceptar las condiciones del programa.');
    if (d.mayor_edad !== true) throw new Error('El programa es solo para mayores de 18 años.');
    const nombre = texto(d.nombre, 80);
    const usuarioRed = texto(d.usuario_red, 120);
    const red = ['instagram', 'tiktok', 'youtube', 'otra'].includes(String(d.red)) ? String(d.red) : 'instagram';
    const codigo = limpiarCodigo(d.codigo);
    if (nombre.length < 2) throw new Error('Escribe tu nombre.');
    if (usuarioRed.length < 2) throw new Error('Escribe tu usuario o el enlace de tu perfil.');
    if (!codigoValido(codigo)) throw new Error('El código debe tener de 4 a 15 letras o números, sin espacios.');
    const { data: usado } = await admin.from('creadores').select('id').ilike('codigo', codigo).maybeSingle();
    if (usado) throw new Error('Ese código ya lo tiene otra persona. Prueba con otro.');
    const forma = d.forma_pago === 'transferencia' ? 'transferencia' : 'amazon';
    const { error } = await admin.from('creadores').insert({
      id,
      nombre,
      red,
      usuario_red: usuarioRed,
      seguidores: texto(d.seguidores, 40) || null,
      codigo,
      forma_pago: forma,
    });
    if (error) throw new Error(/duplicate|unique/i.test(error.message) ? 'Ese código ya lo tiene otra persona. Prueba con otro.' : 'No se ha podido guardar. Inténtalo de nuevo.');
    await avisarDueno(`🎥 Nuevo creador pendiente de aprobar: ${nombre}`, [
      ['Nombre', nombre],
      ['Email', email],
      ['Red', `${red}: ${usuarioRed}`],
      ['Seguidores', texto(d.seguidores, 40) || '—'],
      ['Código pedido', codigo],
      ['Cobro', forma === 'transferencia' ? 'Transferencia (autónomo)' : 'Tarjeta de Amazon'],
    ]);
    return yo(admin, id, email);
  },

  // Acepta el contrato de colaboración publicitaria (versión actual), con nombre completo y DNI/NIE/NIF.
  async aceptarContrato(admin, d, id, email, ip) {
    const c = await ficha(admin, id);
    if (!c || c.estado !== 'activo') throw new Error('Tu cuenta de creador aún no está aprobada.');
    if (d.version !== CONTRATO_VERSION) throw new Error('El contrato ha cambiado. Recarga la página y vuelve a leerlo.');
    if (d.acepta !== true) throw new Error('Tienes que marcar que aceptas el contrato.');
    const nombre = texto(d.nombre_legal, 120);
    const documento = texto(d.documento, 20).toUpperCase().replace(/[\s-]/g, '');
    if (nombre.split(' ').filter(Boolean).length < 2) throw new Error('Escribe tu nombre y apellidos completos (o la razón social).');
    if (!/^([0-9]{8}[A-Z]|[XYZ][0-9]{7}[A-Z]|[A-Z][0-9]{7}[0-9A-Z])$/.test(documento)) throw new Error('El DNI, NIE o NIF no parece correcto.');
    const { error: e1 } = await admin.from('creadores_pago').upsert({ creador_id: id, nombre_legal: nombre, documento, updated_at: new Date().toISOString() }, { onConflict: 'creador_id' });
    if (e1) throw e1;
    const ahora = new Date().toISOString();
    const { error } = await admin.from('creadores').update({ contrato_version: CONTRATO_VERSION, contrato_at: ahora, contrato_ip: ip || null }).eq('id', id);
    if (error) throw error;
    // Regalo: un año de suscripción (con Peques), salvo que ya pague una suscripción de la tienda.
    const { data: sus } = await admin.from('suscripciones').select('producto, activa_hasta').eq('user_id', id).maybeSingle();
    const pagaYa = sus && sus.producto && sus.producto !== 'regalo' && sus.activa_hasta && new Date(sus.activa_hasta) > new Date();
    let regalo = 'no (ya paga)';
    if (!pagaYa) {
      const hasta = new Date();
      hasta.setFullYear(hasta.getFullYear() + 1);
      const fin = sus?.activa_hasta && new Date(sus.activa_hasta) > hasta ? sus.activa_hasta : hasta.toISOString();
      const { error: e3 } = await admin.from('suscripciones').upsert({ user_id: id, plan_anual: true, peques: true, producto: 'regalo', activa_hasta: fin, updated_at: ahora });
      if (e3) throw e3;
      regalo = `sí, hasta ${new Date(fin).toLocaleDateString('es-ES')}`;
    }
    await avisarDueno(`✍️ ${c.nombre} ha firmado el contrato de creador`, [
      ['Creador', `${c.nombre} (${c.codigo})`],
      ['Email', email],
      ['Nombre legal', nombre],
      ['Versión', CONTRATO_VERSION],
      ['Año gratis', regalo],
      ['Fecha', new Date(ahora).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' })],
    ]);
    return yo(admin, id, email);
  },

  async guardarPago(admin, d, id, email) {
    const c = await ficha(admin, id);
    if (!c) throw new Error('Primero regístrate.');
    const forma = d.forma_pago === 'transferencia' ? 'transferencia' : 'amazon';
    const { error } = await admin.from('creadores').update({ forma_pago: forma }).eq('id', id);
    if (error) throw error;
    if (forma === 'transferencia') {
      const fila: Record<string, unknown> = {
        creador_id: id,
        nombre_fiscal: texto(d.nombre_fiscal, 120) || null,
        nif: texto(d.nif, 20).toUpperCase() || null,
        direccion: texto(d.direccion, 200) || null,
        updated_at: new Date().toISOString(),
      };
      const iban = texto(d.iban, 40).toUpperCase().replace(/\s/g, '');
      // El IBAN solo se cambia si escriben uno nuevo (en la web solo se ven los 4 últimos números).
      if (iban) {
        if (!ibanValido(iban)) throw new Error('El IBAN no parece correcto. Escríbelo entero, empezando por ES.');
        fila.iban = iban;
      }
      const { error: e2 } = await admin.from('creadores_pago').upsert(fila, { onConflict: 'creador_id' });
      if (e2) throw e2;
    }
    return yo(admin, id, email);
  },

  async solicitarPago(admin, _d, id, email) {
    const c = await ficha(admin, id);
    if (!c || c.estado !== 'activo') throw new Error('Tu cuenta de creador no está activa.');
    if (c.contrato_version !== CONTRATO_VERSION) throw new Error('Antes tienes que aceptar el contrato.');
    const { data: com } = await admin
      .from('comisiones')
      .select('id, importe')
      .eq('creador_id', id)
      .eq('estado', 'retenida')
      .lte('disponible_desde', new Date().toISOString())
      .order('disponible_desde');
    const lista = (com ?? []) as { id: number; importe: number }[];
    const disponible = lista.reduce((t, x) => t + Number(x.importe), 0);
    if (disponible < MINIMO_COBRO_EUR) throw new Error(`Puedes pedir el cobro al llegar a ${MINIMO_COBRO_EUR} € disponibles.`);
    let elegidas = lista;
    if (c.forma_pago === 'amazon') {
      // Tarjeta de 50 €: se cobran comisiones hasta llegar justo a 50 € (lo demás sigue disponible).
      elegidas = [];
      let suma = 0;
      for (const x of lista) {
        if (suma + Number(x.importe) > TARJETA_AMAZON_EUR) break;
        elegidas.push(x);
        suma += Number(x.importe);
      }
    } else {
      const { data: p } = await admin.from('creadores_pago').select('nombre_fiscal, nif, iban').eq('creador_id', id).maybeSingle();
      if (!p?.nombre_fiscal || !p?.nif || !p?.iban) throw new Error('Para cobrar por transferencia, completa tu nombre fiscal, NIF e IBAN.');
    }
    const importe = elegidas.reduce((t, x) => t + Number(x.importe), 0);
    const { data: pago, error } = await admin.from('pagos_creadores').insert({ creador_id: id, importe, metodo: c.forma_pago }).select('id').single();
    if (error) throw error;
    const { error: e2 } = await admin.from('comisiones').update({ estado: 'en_pago', pago_id: pago.id }).in('id', elegidas.map((x) => x.id));
    if (e2) throw e2;
    await avisarDueno(`💶 ${c.nombre} pide cobrar ${importe} € (${c.forma_pago === 'amazon' ? 'tarjeta de Amazon' : 'transferencia'})`, [
      ['Creador', `${c.nombre} (${c.codigo})`],
      ['Email', email],
      ['Importe', `${importe} €`],
      ['Forma', c.forma_pago === 'amazon' ? 'Tarjeta regalo de Amazon (envíasela a su email)' : 'Transferencia (con su factura)'],
    ]);
    return yo(admin, id, email);
  },
};

async function manejar(req: Request): Promise<Response> {
  const { usuario, admin } = crearClientes(req);
  const { data: auth } = await usuario.auth.getUser();
  const user = auth?.user;
  if (!user) return fallo(401, 'no_autenticado', 'Vuelve a entrar.');
  const cuerpo = (await req.json().catch(() => ({}))) as { accion?: string } & Datos;
  const accion = acciones[String(cuerpo.accion)];
  if (!accion) return fallo(400, 'accion', 'Acción desconocida.');
  try {
    const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim().slice(0, 64);
    return responder({ ok: true, datos: await accion(admin, cuerpo, user.id, user.email ?? '', ip) });
  } catch (e) {
    return fallo(400, 'datos', e instanceof Error ? e.message : 'No se ha podido hacer.');
  }
}

servir('creadores', manejar, 'No se ha podido completar la acción.');
