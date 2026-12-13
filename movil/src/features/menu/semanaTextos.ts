// Textos de «Organiza tu semana»: ideas para aprovechar (pregunta y detalle) y recordatorios de hoy y mañana.
import { cuandoTexto, type Propuesta } from './aprovechar';
import { deISO, sumarDias } from './fechas';

const mayus = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export function textoPropuesta(p: Propuesta): { pregunta: string; detalle: string } {
  const cuandoOrigen = cuandoTexto(p.origen.fecha, p.origen.tipo);
  const cuandoDestino = cuandoTexto(p.destino.fecha, p.destino.tipo);
  if (p.tipo === 'congelar') {
    return {
      detalle: `${mayus(cuandoOrigen)} toca «${p.origen.receta.nombre}». Si haces el doble y congelas la mitad, ${cuandoDestino} ya tendrás la cena hecha (en lugar de «${p.destino.receta.nombre}»).`,
      pregunta: '¿Lo congelamos para la semana que viene?',
    };
  }
  const base = p.base_nombre ?? 'la base';
  return {
    detalle: `${mayus(cuandoOrigen)}, al preparar «${p.origen.receta.nombre}», haz el doble de ${base}. La mitad te sirve para «${p.destino.receta.nombre}» ${cuandoDestino} y te ahorras ese paso.`,
    pregunta: `¿Vas a comer en casa ${cuandoDestino}?`,
  };
}

export function recordatorio(p: Propuesta, hoy: string): string | null {
  const manana = sumarDias(hoy, 1);
  const base = p.base_nombre ?? 'la base';
  const destino = cuandoTexto(p.destino.fecha, p.destino.tipo);
  if (p.origen.fecha === hoy || p.origen.fecha === manana) {
    const cuando = p.origen.fecha === hoy ? 'Hoy' : 'Mañana';
    return p.tipo === 'congelar'
      ? `❄️ ${cuando}: haz el doble de «${p.origen.receta.nombre}» y congela la mitad para ${destino}.`
      : `🍳 ${cuando}: con «${p.origen.receta.nombre}», haz el doble de ${base} y guarda la mitad para ${destino}.`;
  }
  if (p.destino.fecha === hoy || p.destino.fecha === manana) {
    const cuando = p.destino.fecha === hoy ? 'Hoy' : 'Mañana';
    return p.tipo === 'congelar'
      ? `❄️ ${cuando} cenas lo que congelaste: ${p.destino.fecha === manana ? 'pásalo esta noche a la nevera' : 'caliéntalo bien hasta que humee'}.`
      : `♻️ ${cuando}: para «${p.destino.receta.nombre}», saca de la nevera ${base === 'la base' ? base : `el ${base}`} que guardaste.`;
  }
  return null;
}

// Días que enseña «Tu semana»: siempre de lunes a domingo. El domingo ya es la semana que viene.
export function diasDeLaSemana(hoy: string): string[] {
  const manana = sumarDias(hoy, 1);
  const lunes = sumarDias(manana, -((deISO(manana).getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
}

// Lo ya aceptado, en una línea (para la lista de «Tu semana»).
export function textoAceptada(p: Propuesta): string {
  const base = p.base_nombre ?? 'la base';
  const origen = cuandoTexto(p.origen.fecha, p.origen.tipo);
  const destino = cuandoTexto(p.destino.fecha, p.destino.tipo);
  return p.tipo === 'congelar'
    ? `❄️ ${mayus(origen)} haces el doble de «${p.origen.receta.nombre}» y congelas la mitad para ${destino}.`
    : `🍳 ${mayus(origen)}, con «${p.origen.receta.nombre}», haces el doble de ${base} para «${p.destino.receta.nombre}» ${destino}.`;
}
