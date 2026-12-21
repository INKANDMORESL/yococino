// Pagos con RevenueCat (Google Play y App Store). La clave pública de RevenueCat llega en la compilación
// (variables de GitHub REVENUECAT_ANDROID_KEY / REVENUECAT_IOS_KEY). Sin clave, los pagos siguen «llegarán pronto».
// La compra se une a la cuenta de Yococino (id de Supabase) y RevenueCat avisa al servidor (función
// pagos-revenuecat), que es quien decide si la persona es premium.
import { Linking, Platform } from 'react-native';
import Purchases, { INTRO_ELIGIBILITY_STATUS, PRODUCT_CATEGORY, type PurchasesStoreProduct } from 'react-native-purchases';
import { APP_STORE_ID, OFERTA_CREADOR, OFERTA_NAVIDAD, PLANES_TIENDA, PRECIO_NAVIDAD, SUSCRIPCION, ofertaNavidadEnFecha, type Periodo } from '../features/plan/productos';

const clave = Platform.OS === 'android' ? process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY : process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY;
export const pagosDisponibles = !!clave;

let configurado = false;
// Se llama al iniciar sesión: la compra queda unida a la cuenta de Yococino (id de Supabase).
export async function iniciarPagos(userId: string) {
  if (!clave) return;
  try {
    if (!configurado) {
      Purchases.configure({ apiKey: clave, appUserID: userId });
      configurado = true;
    } else {
      await Purchases.logIn(userId);
    }
  } catch {
    // Sin pagos no se rompe nada: la app sigue funcionando.
  }
}

export async function cerrarPagos() {
  if (!configurado) return;
  try {
    await Purchases.logOut();
  } catch {
    // nada
  }
}

export type ResultadoCompra = 'ok' | 'cancelada' | 'no_disponible' | 'error' | 'tienda_abierta';

const idPlan = (periodo: Periodo, conPeques: boolean) => {
  const p = PLANES_TIENDA[periodo];
  return conPeques ? p.conPeques : p.solo;
};

// En Google Play cada plan básico es un producto «suscripcion:plan» (yococino_premium:yococinopremiummes).
// En el App Store cada plan es su propio producto con el mismo nombre (yococinopremiummes), en un grupo.
async function productoDe(plan: string): Promise<PurchasesStoreProduct | null> {
  const productos = await Purchases.getProducts(Platform.OS === 'ios' ? [plan] : [SUSCRIPCION], PRODUCT_CATEGORY.SUBSCRIPTION);
  return productos.find((p) => p.identifier === `${SUSCRIPCION}:${plan}` || p.identifier === plan) ?? null;
}

// Compra (o cambio de plan: por ejemplo, añadir Peques a quien ya tiene Premium).
export async function comprar(periodo: Periodo, conPeques: boolean, planActual?: string | null): Promise<ResultadoCompra> {
  if (!configurado) return 'no_disponible';
  try {
    const producto = await productoDe(idPlan(periodo, conPeques));
    if (!producto) return 'no_disponible';
    const anterior = planActual?.split(':')[0] === SUSCRIPCION ? planActual : null;
    const cambio = Platform.OS === 'android' && anterior && anterior !== producto.identifier ? { oldProductIdentifier: anterior } : null;
    const { customerInfo } = await Purchases.purchaseStoreProduct(producto, cambio);
    return customerInfo.entitlements.active.premium ? 'ok' : 'error';
  } catch (e) {
    if ((e as { userCancelled?: boolean })?.userCancelled) return 'cancelada';
    return 'error';
  }
}

// Primer año de Premium anual con el descuento del código de creador.
// Android: se compra la oferta «creador» del plan anual. iPhone: se abre el App Store con el código ya escrito
// (código de oferta de Apple); al volver a la app se comprueba si ya es premium.
export async function comprarConCodigo(codigo: string): Promise<ResultadoCompra> {
  if (!configurado) return 'no_disponible';
  try {
    if (Platform.OS === 'ios') {
      await Linking.openURL(`https://apps.apple.com/redeem?ctx=offercodes&id=${APP_STORE_ID}&code=${encodeURIComponent(codigo)}`);
      return 'tienda_abierta';
    }
    const producto = await productoDe(PLANES_TIENDA.anual.solo);
    const opcion = producto?.subscriptionOptions?.find((o) => o.id.split(':').pop() === OFERTA_CREADOR);
    if (!opcion) return 'no_disponible';
    const { customerInfo } = await Purchases.purchaseSubscriptionOption(opcion);
    return customerInfo.entitlements.active.premium ? 'ok' : 'error';
  } catch (e) {
    if ((e as { userCancelled?: boolean })?.userCancelled) return 'cancelada';
    return 'error';
  }
}

// Oferta de Navidad (Premium anual a 19,99 € el primer año, hasta el 31/12): ¿la tiene la tienda para esta persona?
// Android: el plan anual tiene la oferta «navidad». iPhone: el producto anual tiene precio de introducción de 19,99 €
// y el App Store dice que esta persona puede usarlo (nunca se ha suscrito). Si no, la app no la enseña.
let navidadCache: Promise<boolean> | null = null;
export function ofertaNavidadDisponible(): Promise<boolean> {
  if (!configurado || !ofertaNavidadEnFecha()) return Promise.resolve(false);
  navidadCache ??= (async () => {
    try {
      const plan = PLANES_TIENDA.anual.solo;
      const producto = await productoDe(plan);
      if (!producto) return false;
      if (Platform.OS === 'ios') {
        if (!producto.introPrice || Math.abs(producto.introPrice.price - PRECIO_NAVIDAD) > 0.01) return false;
        const eleg = await Purchases.checkTrialOrIntroductoryPriceEligibility([plan]);
        return eleg[plan]?.status !== INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_INELIGIBLE;
      }
      return !!producto.subscriptionOptions?.some((o) => o.id.split(':').pop() === OFERTA_NAVIDAD);
    } catch {
      return false;
    }
  })();
  const pendiente = navidadCache;
  // Si falla (sin conexión), se vuelve a preguntar la próxima vez.
  pendiente.then((ok) => {
    if (!ok && navidadCache === pendiente) navidadCache = null;
  });
  return pendiente;
}

// Compra de Premium anual con la oferta de Navidad. En iPhone el App Store aplica solo el precio de introducción.
export async function comprarOfertaNavidad(): Promise<ResultadoCompra> {
  if (!configurado) return 'no_disponible';
  try {
    const producto = await productoDe(PLANES_TIENDA.anual.solo);
    if (!producto) return 'no_disponible';
    if (Platform.OS === 'ios') {
      const { customerInfo } = await Purchases.purchaseStoreProduct(producto);
      return customerInfo.entitlements.active.premium ? 'ok' : 'error';
    }
    const opcion = producto.subscriptionOptions?.find((o) => o.id.split(':').pop() === OFERTA_NAVIDAD);
    if (!opcion) return 'no_disponible';
    const { customerInfo } = await Purchases.purchaseSubscriptionOption(opcion);
    return customerInfo.entitlements.active.premium ? 'ok' : 'error';
  } catch (e) {
    if ((e as { userCancelled?: boolean })?.userCancelled) return 'cancelada';
    return 'error';
  }
}

// Recupera una suscripción comprada antes (otro móvil, reinstalación). true = tiene premium.
export async function restaurarCompras(): Promise<boolean> {
  if (!configurado) return false;
  try {
    const info = await Purchases.restorePurchases();
    return !!info.entitlements.active.premium;
  } catch {
    return false;
  }
}

// Abre la pantalla de la tienda para cambiar o cancelar la suscripción.
// En Android, RevenueCat no tiene esta pantalla: se abre directamente la página de suscripciones de Google Play.
export async function gestionarSuscripcion() {
  try {
    if (Platform.OS === 'android') {
      await Linking.openURL(`https://play.google.com/store/account/subscriptions?sku=${SUSCRIPCION}&package=app.yococino`);
      return;
    }
    await Purchases.showManageSubscriptions();
  } catch {
    await Linking.openURL(Platform.OS === 'ios' ? 'https://apps.apple.com/account/subscriptions' : 'https://play.google.com/store/account/subscriptions').catch(() => {});
  }
}
