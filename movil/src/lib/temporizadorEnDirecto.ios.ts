// iPhone: arranca, para y quita la Actividad en directo del temporizador (una por receta y paso).
import TemporizadorEnDirecto from '../widgets/TemporizadorEnDirecto';

type Instancia = ReturnType<typeof TemporizadorEnDirecto.start>;
const activas = new Map<string, Instancia>();

export function empezarEnDirecto(clave: string, receta: string, paso: number, segundos: number): boolean {
  try {
    terminarEnDirecto(clave);
    const inicio = Date.now();
    const instancia = TemporizadorEnDirecto.start({ receta, paso, inicio, fin: inicio + segundos * 1000 }, 'yococino://', new Date(inicio + segundos * 1000 + 60_000));
    activas.set(clave, instancia);
    return true;
  } catch {
    return false; // Actividades en directo desactivadas o iOS antiguo: queda la notificación normal.
  }
}

export function terminarEnDirecto(clave: string) {
  const instancia = activas.get(clave);
  activas.delete(clave);
  try {
    void instancia?.end('immediate');
  } catch {
    // Ya no estaba.
  }
}
