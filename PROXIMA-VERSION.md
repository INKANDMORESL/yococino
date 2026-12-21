# Próxima versión de la app (Android e iPhone)

Versión 1.1.0 lanzada el 8/11/2026 (Android e iPhone) con todo lo que había aquí: receta que no pierde lo marcado,
alarma que suena con la app abierta, apartado de dulces y su buscador, aviso de las casillas en el registro,
enlace de confirmación por la web, idioma español en iPhone, paquete de pantalla actualizado y versión para tablet (columna centrada; iPad activado).

Versión 1.2.0 lanzada y aprobada el 14/12/2026 (Android e iPhone) con:
- Cantidades de cada ingrediente debajo de cada paso de la receta.
- Botón «Olla exprés» en las recetas (o partes) que se pueden hacer en olla, con sus pasos.
- Presupuesto semanal por persona (barra deslizante, «Me da igual») en la encuesta y en Perfil; el menú lo respeta.
- Precio aproximado por ración en las recetas, filtro «💰 Económicas» y coste aproximado de la lista de la compra.
- «Cocina una vez, come dos»: al abrir la app, cada semana pregunta si aprovechar bases (sofrito, caldo…) o congelar la mitad; ajusta cantidades.
- No se repite el ingrediente principal entre comida y cena del mismo día; «menos X» como mucho una vez cada 2 semanas.
- Compartir recetas con foto.
- Temporizador en grande en la pantalla de bloqueo del iPhone (Live Activity).
- Avisos de cocina (como mucho 3 por semana, nunca seguidos) y aviso «te quedan 2 días de prueba». Se pueden apagar en Perfil.
- «Organiza tu semana» en Inicio: marcar comidas o días fuera de casa (no se compran), ideas para aprovechar y qué cocinar de más hoy o mañana; recordatorios dentro de los pasos («separa la mitad», «saca de la nevera»).
- Enlace de cada receta compartida que la abre en la app (yococino.app/receta.html).
- Actividad física: días, lugar y nivel en la encuesta y en Perfil; plan semanal adaptado a la edad, ejercicios con animación y vídeo, retos y logros; tarjeta en Inicio y en Progreso.

Versión 1.3 (en preparación; lo de pantallas ya ha llegado con actualización rápida):
- Mensajes más claros al pedir el enlace de recuperar contraseña dos veces seguidas («Ya te hemos enviado un enlace…») o si falla el envío (`mensajeError` en `src/lib/auth.tsx`). Pendiente de actualización rápida.
- Código de creador: casilla al crear la cuenta y en Perfil (7 primeros días); sin días de prueba de más. Da 5 € de descuento el primer año de Premium anual (sin Peques): oferta «creador» en Google Play y código de oferta de Apple por creador (Google Play: oferta «creador» creada y activa el 16/12/2026, 34,99 € pago único 1 año, etiquetas rc-ignore-offer y creador; Apple: oferta de códigos «Creadores 5 EUR primer ano» creada el 16/12/2026 en Premium anual (nuevos suscriptores, España, pago por adelantado 1 año 34,99 €; añadir un código personalizado por creador al aprobarlo: App Store Connect → Premium anual → Precios de suscripción → Códigos de oferta); la parte de la app enviada por actualización rápida el 16/12/2026 a Android e iPhone).
- Google Play: oferta «navidad» activa desde el 21/12/2026 en Premium anual (`yococinopremiumyear`): pago único 1 año 19,99 € (16,52 € + IVA), elegibilidad del desarrollador, solo España, etiquetas `rc-ignore-offer` y `navidad`. La app aún no la ofrece (hay que programarlo, y en iPhone crear el equivalente en App Store Connect).
- Lista de la compra: «Hoy» solo con lo que queda por cocinar hoy; «Próximos 3 días» y «Próximos 7 días» empiezan mañana (sin hoy). Lo que ya ha pasado (su hora + 1 h) o está hecho no se compra.
- «Organiza tu semana»: las comidas de hoy que ya han pasado no cuentan, no se pueden marcar como fuera y no se proponen para aprovechar (esto último ya funciona desde el servidor).

Al lanzarla:
1. Subir "version" en movil/app.json (la tienda pide un número mayor).
2. «App Android» y «App iPhone» en GitHub Actions.
3. Android: Producción → nueva versión con el .aab nuevo. iPhone: nueva versión en App Store Connect con la compilación nueva.
Nada de actualizaciones rápidas (OTA) mientras haya una versión en revisión: llegarían también a los revisores.

- Medición de uso (pantallas y funciones) pendiente de actualización rápida.
