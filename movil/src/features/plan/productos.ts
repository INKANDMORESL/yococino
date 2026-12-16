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

export const euros = (n: number) => `${n.toFixed(2).replace('.', ',')} €`;
