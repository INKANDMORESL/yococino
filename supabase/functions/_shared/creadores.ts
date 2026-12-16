// Programa de creadores (ver migración 20261215120000_creadores.sql): comisiones, resumen y correos al dueño.
import type { Cliente } from './http.ts';

export const COMISION_EUR = 5;
export const MINIMO_COBRO_EUR = 50;
export const TARJETA_AMAZON_EUR = 50;
// Versión del contrato (web/creadores/contrato.html, data-version). Si cambia, todos tienen que volver a aceptarlo.
export const CONTRATO_VERSION = '2026-12-16';

// Solo la suscripción anual cuenta (decisión del dueño).
export const esAnual = (producto: string | null | undefined) => /year|anual/i.test(producto ?? '');

export const codigoValido = (c: string) => /^[A-Z0-9]{4,15}$/.test(c);
export const limpiarCodigo = (c: unknown) => String(c ?? '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');

interface EventoPago {
  id?: string;
  type?: string;
  environment?: string;
  product_id?: string;
  new_product_id?: string;
  price_in_purchased_currency?: number | null;
  cancel_reason?: string | null;
}

// Con cada aviso de RevenueCat: si el cliente entró con el código de un creador y paga la anual (de verdad, no de
// prueba), se apunta la comisión (una por cliente, espera 30 días). Si hay reembolso, se anula la que aún espera.
export async function apuntarComision(admin: Cliente, e: EventoPago, clienteId: string): Promise<void> {
  if (e.environment === 'SANDBOX') return;
  const reembolso = Number(e.price_in_purchased_currency ?? 0) < 0 || e.cancel_reason === 'CUSTOMER_SUPPORT';
  if (reembolso) {
    await admin.from('comisiones').update({ estado: 'anulada' }).eq('cliente_id', clienteId).eq('estado', 'retenida');
    return;
  }
  if (!['INITIAL_PURCHASE', 'PRODUCT_CHANGE', 'RENEWAL'].includes(String(e.type))) return;
  const producto = (e.type === 'PRODUCT_CHANGE' && e.new_product_id) || e.product_id || '';
  if (!esAnual(producto)) return;
  const { data: perfil } = await admin.from('profiles').select('codigo_creador').eq('id', clienteId).maybeSingle();
  const codigo = perfil?.codigo_creador as string | null;
  if (!codigo) return;
  const { data: creador } = await admin.from('creadores').select('id, estado, nombre').ilike('codigo', codigo).maybeSingle();
  if (!creador || creador.id === clienteId || creador.estado === 'rechazado') return;
  const { error } = await admin
    .from('comisiones')
    .upsert(
      { creador_id: creador.id, cliente_id: clienteId, evento_id: e.id ?? null, producto, importe: COMISION_EUR },
      { onConflict: 'cliente_id', ignoreDuplicates: true },
    );
  if (error) console.error('creadores: no se apuntó la comisión:', error.message);
}

export interface Resumen {
  usos: number; // cuentas que entraron con su código
  anuales: number; // clientes que han pagado la anual (comisiones no anuladas)
  ganado: number; // total de comisiones no anuladas
  esperando: number; // aún en los 30 días de espera
  disponible: number; // se puede pedir
  en_pago: number; // pedido, pendiente de pagar
  pagado: number;
  proxima_disponible: string | null; // cuándo deja de esperar la próxima
}

export async function resumenCreador(admin: Cliente, creador: { id: string; codigo: string }): Promise<Resumen> {
  const [{ count }, { data: com }] = await Promise.all([
    admin.from('profiles').select('id', { count: 'exact', head: true }).ilike('codigo_creador', creador.codigo),
    admin.from('comisiones').select('importe, estado, disponible_desde').eq('creador_id', creador.id),
  ]);
  const ahora = Date.now();
  const r: Resumen = { usos: count ?? 0, anuales: 0, ganado: 0, esperando: 0, disponible: 0, en_pago: 0, pagado: 0, proxima_disponible: null };
  for (const c of (com ?? []) as { importe: number; estado: string; disponible_desde: string }[]) {
    if (c.estado === 'anulada') continue;
    const imp = Number(c.importe) || 0;
    r.anuales += 1;
    r.ganado += imp;
    if (c.estado === 'pagada') r.pagado += imp;
    else if (c.estado === 'en_pago') r.en_pago += imp;
    else if (Date.parse(c.disponible_desde) <= ahora) r.disponible += imp;
    else {
      r.esperando += imp;
      if (!r.proxima_disponible || c.disponible_desde < r.proxima_disponible) r.proxima_disponible = c.disponible_desde;
    }
  }
  return r;
}

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

// Correo al dueño (mismos secretos que los avisos de pagos: RESEND_API_KEY, AVISOS_EMAIL, AVISOS_REMITENTE).
export async function avisarDueno(asunto: string, filas: [string, string][]): Promise<void> {
  const clave = Deno.env.get('RESEND_API_KEY');
  const para = Deno.env.get('AVISOS_EMAIL');
  if (!clave || !para) return;
  try {
    const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;color:#1E1E1C">
      <h2 style="margin:0 0 12px">${esc(asunto)}</h2>
      <table style="border-collapse:collapse">${filas.map(([k, v]) => `<tr><td style="padding:4px 16px 4px 0;color:#666">${esc(k)}</td><td style="padding:4px 0"><b>${esc(v)}</b></td></tr>`).join('')}</table>
      <p style="margin-top:16px"><a href="https://admin.yococino.app">Ver Creadores en el panel</a></p></div>`;
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${clave}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: Deno.env.get('AVISOS_REMITENTE') || 'Yococino <onboarding@resend.dev>', to: para.split(',').map((x) => x.trim()).filter(Boolean), subject: asunto, html }),
    });
    if (!r.ok) console.error('creadores: el correo no salió:', r.status);
  } catch (err) {
    console.error('creadores: el correo no salió:', err instanceof Error ? err.message : String(err));
  }
}
