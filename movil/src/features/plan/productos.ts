// Productos de la tienda (Google Play; App Store cuando esté). Una sola suscripción con cuatro planes:
// Peques no se vende suelto, va siempre con Premium («Premium + Peques»), así es imposible tener uno sin el otro
// y al cancelar se cancela todo junto. Para la persona se enseña como «Peques +1 €/mes».
export const SUSCRIPCION = 'yococino_premium';

export type Periodo = 'anual' | 'mensual';

export const PLANES_TIENDA: Record<Periodo, { solo: string; conPeques: string; precio: number; precioConPeques: number }> = {
  mensual: { solo: 'yococinopremiummes', conPeques: 'yococinopequesmes', precio: 5.99, precioConPeques: 6.99 },
  anual: { solo: 'yococinopremiumyear', conPeques: 'yococinopequesyear', precio: 39.99, precioConPeques: 49.99 },
};

// Descuento por código de creador: solo Premium anual (sin Peques) y solo el primer año.
// Google Play: oferta «creador» del plan yococinopremiumyear, con elegibilidad «la decide el desarrollador» y la etiqueta
// rc-ignore-offer (para que RevenueCat no se la ponga a todo el mundo). App Store: oferta de códigos de oferta
// para nuevos suscriptores con un código personalizado por creador (el mismo que su código de Yococino).
export const OFERTA_CREADOR = 'creador';
export const PRECIO_CREADOR = 34.99;
export const APP_STORE_ID = '6828504877';

// Oferta de Navidad 2026: Premium anual (sin Peques) a 19,99 € el primer año, hasta el 31/12/2026 (hora de España).
// Google Play: oferta «navidad» del plan yococinopremiumyear (elegibilidad «la decide el desarrollador», etiqueta
// rc-ignore-offer, pago único 19,99 € 1 año): la app la compra a propósito y deja de ofrecerla al acabar la fecha.
// App Store: oferta introductoria de yococinopremiumyear (España, pago por adelantado, 1 año, 19,99 €, termina el 31/12):
// la aplica el App Store solo a quien nunca se ha suscrito.
// La app solo la enseña si la tienda la tiene de verdad (ofertaNavidadDisponible en pagos.ts).
export const OFERTA_NAVIDAD = 'navidad';
export const PRECIO_NAVIDAD = 19.99;
export const FIN_NAVIDAD = '2026-12-31T23:59:59+01:00';
export const ofertaNavidadEnFecha = () => Date.now() <= Date.parse(FIN_NAVIDAD);

export const euros = (n: number) => `${n.toFixed(2).replace('.', ',')} €`;
