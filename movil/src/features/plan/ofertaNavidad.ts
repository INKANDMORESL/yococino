// ¿Se puede enseñar la oferta de Navidad? Solo si la tienda la tiene y la persona no es premium.
import { useEffect, useState } from 'react';
import { ofertaNavidadDisponible } from '../../lib/pagos';
import type { Plan } from './plan';

export function useOfertaNavidad(plan: Plan | null): boolean {
  const [hay, setHay] = useState(false);
  const pedir = !!plan && plan.estado !== 'premium';
  useEffect(() => {
    if (!pedir) return setHay(false);
    let vivo = true;
    ofertaNavidadDisponible().then((ok) => vivo && setHay(ok));
    return () => {
      vivo = false;
    };
  }, [pedir]);
  return pedir && hay;
}
