// Web de creadores: entrar / crear cuenta, registrarse en el programa y panel con código, números y cobros.
// Usa la cuenta de Yococino (Supabase) y la función «creadores». config.js lo escribe GitHub al publicar.
(function () {
  const cfg = window.YOCOCINO || {};
  const app = document.getElementById('app');
  if (!cfg.url || !cfg.clave) {
    app.innerHTML = '<div class="cr-aviso error">La página aún no está configurada. Vuelve a intentarlo en un rato.</div>';
    return;
  }
  const sb = window.supabase.createClient(cfg.url, cfg.clave, { auth: { persistSession: true, storageKey: 'yococino-creadores' } });
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const euros = (n) => `${Number(n || 0).toLocaleString('es-ES', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} €`;
  const fecha = (iso) => (iso ? new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
  const irAqui = () => document.getElementById('entrar').scrollIntoView({ behavior: 'smooth' });

  async function pedir(accion, datos = {}) {
    const { data, error } = await sb.functions.invoke('creadores', { body: { accion, ...datos } });
    if (error) {
      let mensaje = 'No se ha podido completar. Inténtalo de nuevo.';
      try {
        mensaje = (await error.context.json()).mensaje || mensaje;
      } catch (_) { /* sin cuerpo */ }
      throw new Error(mensaje);
    }
    return data.datos;
  }

  // ---------- Entrar o crear cuenta ----------
  function pantallaCuenta(modo = 'crear', aviso = '', esError = false) {
    app.innerHTML = `
      <form class="cr-caja" id="f-cuenta">
        <div class="cr-pestanas"><button type="button" data-m="crear" class="${modo === 'crear' ? 'on' : ''}">Crear cuenta</button><button type="button" data-m="entrar" class="${modo === 'entrar' ? 'on' : ''}">Ya tengo cuenta</button></div>
        <h2>${modo === 'crear' ? 'Únete al programa' : 'Entra en tu panel'}</h2>
        <p class="cr-peq" style="margin:0">${modo === 'crear' ? 'Si ya usas Yococino, puedes entrar con la misma cuenta.' : 'Con el email y la contraseña de tu cuenta.'}</p>
        <label>Email<input type="email" name="email" autocomplete="username" required></label>
        <label>Contraseña<input type="password" name="contrasena" minlength="8" autocomplete="${modo === 'crear' ? 'new-password' : 'current-password'}" required></label>
        ${aviso ? `<div class="cr-aviso ${esError ? 'error' : ''}">${esc(aviso)}</div>` : ''}
        <button class="boton" type="submit">${modo === 'crear' ? 'Crear cuenta' : 'Entrar'}</button>
        ${modo === 'entrar' ? '<a href="#" id="olvido" class="cr-peq">He olvidado mi contraseña</a>' : ''}
      </form>`;
    app.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => pantallaCuenta(b.dataset.m)));
    const olvido = document.getElementById('olvido');
    if (olvido) {
      olvido.onclick = async (ev) => {
        ev.preventDefault();
        const email = String(new FormData(document.getElementById('f-cuenta')).get('email') || '').trim();
        if (!email) return pantallaCuenta('entrar', 'Escribe tu email y vuelve a pulsar «He olvidado mi contraseña».', true);
        await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
        pantallaCuenta('entrar', 'Te hemos enviado un email para cambiar la contraseña.');
      };
    }
    document.getElementById('f-cuenta').onsubmit = async (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      const email = String(f.get('email')).trim();
      const password = String(f.get('contrasena'));
      const boton = ev.target.querySelector('button[type=submit]');
      boton.disabled = true;
      if (modo === 'entrar') {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) return pantallaCuenta('entrar', /confirm/i.test(error.message) ? 'Antes tienes que confirmar tu email: revisa tu correo.' : 'Email o contraseña incorrectos.', true);
        return iniciar();
      }
      const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } });
      if (error) return pantallaCuenta('crear', /registered|exists/i.test(error.message) ? 'Ese email ya tiene cuenta: entra con «Ya tengo cuenta».' : 'No se ha podido crear la cuenta. Revisa los datos.', true);
      if (data.session) return iniciar();
      pantallaCuenta('entrar', 'Te hemos enviado un email para confirmar tu cuenta. Confírmala y vuelve aquí para entrar.');
    };
  }

  // ---------- Registro en el programa ----------
  function pantallaRegistro(email, aviso = '') {
    app.innerHTML = `
      <form class="cr-caja" id="f-registro">
        <h2>Tus datos de creador</h2>
        <p class="cr-peq" style="margin:0">Cuenta: ${esc(email)} · <a href="#" id="salir">Cerrar sesión</a></p>
        <label>Tu nombre<input type="text" name="nombre" maxlength="80" required></label>
        <div class="cr-fila">
          <label>Red principal<select name="red"><option value="instagram">Instagram</option><option value="tiktok">TikTok</option><option value="youtube">YouTube</option><option value="otra">Otra</option></select></label>
          <label>Seguidores (aprox.)<input type="text" name="seguidores" maxlength="40" placeholder="Ej.: 12.000"></label>
        </div>
        <label>Tu usuario o el enlace a tu perfil<input type="text" name="usuario_red" maxlength="120" placeholder="@tuusuario" required></label>
        <label>El código que quieres<input type="text" name="codigo" maxlength="15" placeholder="Ej.: LUCIA" style="text-transform:uppercase" required>
          <span class="cr-peq" style="font-weight:500">De 4 a 15 letras o números, sin espacios. Es lo que dirás en tus vídeos.</span></label>
        <label>¿Cómo prefieres cobrar?<select name="forma_pago"><option value="amazon">Tarjeta regalo de Amazon de 50 €</option><option value="transferencia">Transferencia (soy autónomo/a y hago factura)</option></select></label>
        <label class="cr-check"><input type="checkbox" name="mayor_edad" required> Soy mayor de 18 años.</label>
        <label class="cr-check"><input type="checkbox" name="acepta" required> He leído y acepto las <a href="condiciones.html" target="_blank">condiciones del programa</a>, incluida la obligación de indicar que es publicidad (#publi).</label>
        ${aviso ? `<div class="cr-aviso error">${esc(aviso)}</div>` : ''}
        <button class="boton" type="submit">Enviar solicitud</button>
      </form>`;
    document.getElementById('salir').onclick = salir;
    document.getElementById('f-registro').onsubmit = async (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      const boton = ev.target.querySelector('button[type=submit]');
      boton.disabled = true;
      try {
        const datos = await pedir('registrar', {
          nombre: f.get('nombre'),
          red: f.get('red'),
          seguidores: f.get('seguidores'),
          usuario_red: f.get('usuario_red'),
          codigo: f.get('codigo'),
          forma_pago: f.get('forma_pago'),
          mayor_edad: f.get('mayor_edad') === 'on',
          acepta: f.get('acepta') === 'on',
        });
        panel(datos);
      } catch (e) {
        pantallaRegistro(email, e.message);
      }
    };
  }

  // ---------- Contrato (lo primero al ser aprobado) ----------
  async function pantallaContrato(d, aviso = '') {
    let texto = '<p>No se ha podido cargar el contrato. <a href="contrato.html" target="_blank">Ábrelo aquí</a>.</p>';
    try {
      const html = await (await fetch('contrato.html?v=' + encodeURIComponent(d.contrato_version))).text();
      const art = new DOMParser().parseFromString(html, 'text/html').getElementById('contrato');
      if (art) texto = art.innerHTML;
    } catch (_) { /* se queda el enlace */ }
    app.innerHTML = `
      <form class="cr-caja" id="f-contrato">
        <p class="cr-peq" style="margin:0">Hola, ${esc(d.creador.nombre)} · ${esc(d.email)} · <a href="#" id="salir">Cerrar sesión</a></p>
        <h2>🎉 ¡Te hemos aprobado! Antes de empezar, lee y acepta el contrato</h2>
        <p class="cr-peq" style="margin:0">Cuando lo aceptes verás tu código, empezará a funcionar en la app y tendrás <b>un año de Yococino gratis</b> en tu cuenta. Puedes <a href="contrato.html" target="_blank">abrirlo o imprimirlo aquí</a>.</p>
        <div class="cr-contrato legal">${texto}</div>
        <div class="cr-fila">
          <label>Nombre y apellidos completos (o razón social)<input type="text" name="nombre_legal" maxlength="120" autocomplete="name" required></label>
          <label>DNI, NIE o NIF<input type="text" name="documento" maxlength="20" style="text-transform:uppercase" required></label>
        </div>
        <label class="cr-check"><input type="checkbox" name="acepta" required> He leído y acepto el contrato de colaboración publicitaria (versión ${esc(d.contrato_version)}).</label>
        ${aviso ? `<div class="cr-aviso error">${esc(aviso)}</div>` : ''}
        <button class="boton" type="submit">Aceptar el contrato</button>
      </form>`;
    document.getElementById('salir').onclick = salir;
    document.getElementById('f-contrato').onsubmit = async (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      ev.target.querySelector('button[type=submit]').disabled = true;
      try {
        panel(await pedir('aceptarContrato', { version: d.contrato_version, nombre_legal: f.get('nombre_legal'), documento: f.get('documento'), acepta: f.get('acepta') === 'on' }), '¡Contrato aceptado! Ya tienes un año de Yococino gratis y puedes compartir tu código.');
      } catch (e) {
        pantallaContrato(d, e.message);
      }
    };
  }

  // ---------- Panel ----------
  function panel(d, aviso = '', esError = false) {
    if (d.contrato_pendiente) return pantallaContrato(d);
    const c = d.creador;
    const r = d.resumen;
    const cabecera = `<p class="cr-peq" style="margin:0">Hola, ${esc(c.nombre)} · ${esc(d.email)} · <a href="#" id="salir">Cerrar sesión</a></p>`;
    if (c.estado !== 'activo') {
      const textos = {
        pendiente: ['Estamos revisando tu solicitud', `Te avisaremos por email en 1-2 días. El código que has pedido es <b>${esc(c.codigo)}</b>; puede que lo ajustemos si hace falta.`],
        rechazado: ['Tu solicitud no ha sido aceptada', 'Gracias por tu interés. Si crees que es un error, escríbenos a info@yococino.app.'],
        pausado: ['Tu cuenta de creador está en pausa', 'Escríbenos a info@yococino.app si tienes dudas.'],
      };
      const [t, p] = textos[c.estado] || textos.pendiente;
      app.innerHTML = `<div class="cr-caja">${cabecera}<h2>${t}</h2><p style="margin:0">${p}</p></div>`;
      document.getElementById('salir').onclick = salir;
      return;
    }
    const minimo = d.minimo || 50;
    const progreso = Math.min(100, Math.round((r.disponible / minimo) * 100));
    const puedeCobrar = r.disponible >= minimo;
    const dp = d.datos_pago || {};
    const estadoPago = { solicitado: 'En curso', pagado: 'Pagado', anulado: 'Anulado' };
    const estadoCom = (x) => (x.estado === 'anulada' ? 'Anulada (reembolso)' : x.estado === 'pagada' ? 'Cobrada' : x.estado === 'en_pago' ? 'En cobro' : new Date(x.disponible_desde) <= new Date() ? 'Disponible' : `Disponible el ${fecha(x.disponible_desde)}`);
    app.innerHTML = `
      <div class="cr-caja">
        ${cabecera}
        <p class="cr-peq" style="margin:0">Contrato aceptado el ${fecha(c.contrato_at)} · <a href="contrato.html" target="_blank">Ver contrato</a></p>
        <div class="cr-codigo"><div><span class="cr-peq">Tu código</span><br><b id="codigo">${esc(c.codigo)}</b></div><button class="boton claro" id="copiar" type="button">Copiar código</button></div>
        <p class="cr-peq" style="margin:0">Quien escriba <b>${esc(c.codigo)}</b> al crear su cuenta en la app queda vinculado a ti y tiene 5 € de descuento el primer año del plan anual. Ganas ${euros(5)} por cada persona con tu código que se suscriba al plan anual. Recuerda indicar que es publicidad (#publi).</p>
        ${aviso ? `<div class="cr-aviso ${esError ? 'error' : ''}">${esc(aviso)}</div>` : ''}
        <div class="cr-numeros">
          <div class="cr-num"><b>${r.usos}</b><span>cuentas con tu código</span></div>
          <div class="cr-num"><b>${r.anuales}</b><span>suscripciones anuales</span></div>
          <div class="cr-num"><b>${euros(r.ganado)}</b><span>ganado en total</span></div>
          <div class="cr-num"><b>${euros(r.pagado)}</b><span>cobrado</span></div>
        </div>
      </div>

      <div class="cr-caja" style="margin-top:18px">
        <h2>Cobrar</h2>
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px"><span><b>${euros(r.disponible)}</b> disponibles de ${euros(minimo)} para cobrar</span>
          <span class="cr-peq">${r.esperando ? `${euros(r.esperando)} esperando (30 días por si hay reembolsos)` : ''}${r.en_pago ? ` · ${euros(r.en_pago)} en cobro` : ''}</span></div>
        <div class="cr-barra"><div style="width:${progreso}%"></div></div>
        <button class="boton" id="cobrar" type="button" ${puedeCobrar ? '' : 'disabled'}>${c.forma_pago === 'amazon' ? 'Pedir mi tarjeta de Amazon de 50 €' : `Pedir transferencia de ${euros(r.disponible)}`}</button>
        <p class="cr-peq" style="margin:0">${c.forma_pago === 'amazon' ? 'Te enviaremos el código de la tarjeta regalo de Amazon a tu email.' : 'Te pediremos la factura por email y haremos la transferencia a tu IBAN.'}</p>
        ${d.pagos.length ? `<table class="cr-tabla"><tr><th>Pedido</th><th>Importe</th><th>Forma</th><th>Estado</th></tr>${d.pagos.map((p) => `<tr><td>${fecha(p.solicitado_at)}</td><td>${euros(p.importe)}</td><td>${p.metodo === 'amazon' ? 'Amazon' : 'Transferencia'}</td><td>${estadoPago[p.estado] || p.estado}${p.pagado_at ? ` (${fecha(p.pagado_at)})` : ''}</td></tr>`).join('')}</table>` : ''}
      </div>

      <form class="cr-caja" id="f-pago" style="margin-top:18px">
        <h2>Cómo cobras</h2>
        <label>Forma de cobro<select name="forma_pago"><option value="amazon" ${c.forma_pago === 'amazon' ? 'selected' : ''}>Tarjeta regalo de Amazon de 50 €</option><option value="transferencia" ${c.forma_pago === 'transferencia' ? 'selected' : ''}>Transferencia (autónomo/a, con factura)</option></select></label>
        <div id="fiscal" style="display:${c.forma_pago === 'transferencia' ? 'flex' : 'none'};flex-direction:column;gap:14px">
          <div class="cr-fila"><label>Nombre fiscal<input type="text" name="nombre_fiscal" maxlength="120" value="${esc(dp.nombre_fiscal || '')}"></label>
          <label>NIF<input type="text" name="nif" maxlength="20" value="${esc(dp.nif || '')}"></label></div>
          <label>Dirección fiscal<input type="text" name="direccion" maxlength="200" value="${esc(dp.direccion || '')}"></label>
          <label>IBAN<input type="text" name="iban" maxlength="40" placeholder="${dp.iban ? esc(`Guardado: ${dp.iban} (escribe uno nuevo para cambiarlo)`) : 'ES00 0000 0000 0000 0000 0000'}"></label>
        </div>
        <button class="boton claro" type="submit">Guardar</button>
      </form>

      ${d.comisiones.length ? `<div class="cr-caja" style="margin-top:18px"><h2>Tus suscripciones</h2><table class="cr-tabla"><tr><th>Fecha</th><th>Importe</th><th>Estado</th></tr>${d.comisiones.map((x) => `<tr><td>${fecha(x.created_at)}</td><td>${euros(x.importe)}</td><td>${estadoCom(x)}</td></tr>`).join('')}</table></div>` : ''}`;
    document.getElementById('salir').onclick = salir;
    document.getElementById('copiar').onclick = async () => {
      try {
        await navigator.clipboard.writeText(c.codigo);
        document.getElementById('copiar').textContent = '¡Copiado!';
      } catch (_) { /* sin portapapeles */ }
    };
    const fp = document.getElementById('f-pago');
    fp.forma_pago.onchange = () => (document.getElementById('fiscal').style.display = fp.forma_pago.value === 'transferencia' ? 'flex' : 'none');
    fp.onsubmit = async (ev) => {
      ev.preventDefault();
      const f = new FormData(fp);
      try {
        panel(await pedir('guardarPago', Object.fromEntries(f.entries())), 'Guardado.');
      } catch (e) {
        panel(d, e.message, true);
      }
    };
    const cobrar = document.getElementById('cobrar');
    cobrar.onclick = async () => {
      if (!confirm(c.forma_pago === 'amazon' ? '¿Pedir tu tarjeta regalo de Amazon de 50 €?' : `¿Pedir la transferencia de ${euros(r.disponible)}?`)) return;
      cobrar.disabled = true;
      try {
        panel(await pedir('solicitarPago'), 'Hecho: hemos recibido tu petición. Te escribiremos por email.');
      } catch (e) {
        panel(d, e.message, true);
      }
    };
  }

  async function salir(ev) {
    if (ev) ev.preventDefault();
    await sb.auth.signOut();
    pantallaCuenta('entrar');
  }

  async function iniciar() {
    const { data } = await sb.auth.getSession();
    if (!data.session) return pantallaCuenta('crear');
    try {
      const d = await pedir('yo');
      if (!d.creador) pantallaRegistro(d.email);
      else panel(d);
    } catch (e) {
      app.innerHTML = `<div class="cr-aviso error">${esc(e.message)}</div>`;
    }
  }

  document.getElementById('ir-entrar').onclick = (ev) => {
    ev.preventDefault();
    irAqui();
  };
  // Al volver del email de confirmación o de cambio de contraseña, Supabase deja la sesión en la dirección.
  sb.auth.onAuthStateChange((evento) => {
    if (evento === 'PASSWORD_RECOVERY') {
      const nueva = prompt('Escribe tu nueva contraseña (mínimo 8 caracteres):');
      if (nueva && nueva.length >= 8) sb.auth.updateUser({ password: nueva }).then(() => iniciar());
    }
  });
  iniciar().then(() => {
    if (location.hash === '#entrar' || /access_token|code=/.test(location.href)) irAqui();
  });
})();
