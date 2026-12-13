// iPhone: arranca, para y quita la Actividad en directo del temporizador (una por receta y paso).
// Se apunta en el móvil qué actividad es de qué temporizador (id → clave y fin), para poder quitarla aunque
// la app se haya cerrado entre medias. Al abrir o volver a la app se quitan las que ya han terminado.
import AsyncStorage from '@react-native-async-storage/async-storage';
import TemporizadorEnDirecto from '../widgets/TemporizadorEnDirecto';

type Registro = Record<string, { clave: string; fin: number }>;
const CLAVE = 'temporizadores-en-directo';
let registro: Registro = {};
let cargado: Promise<void> | null = null;

const cargar = () =>
  (cargado ??= AsyncStorage.getItem(CLAVE)
    .then((t) => {
      registro = { ...(t ? (JSON.parse(t) as Registro) : {}), ...registro };
    })
    .catch(() => {}));
const guardar = () => AsyncStorage.setItem(CLAVE, JSON.stringify(registro)).catch(() => {});
void cargar();

const instancias = () => {
  try {
    return TemporizadorEnDirecto.getInstances();
  } catch {
    return [];
  }
};

function quitarSi(debeIrse: (id: string, dato: Registro[string] | undefined) => boolean) {
  for (const a of instancias()) {
    let id = '';
    try {
      id = a.getId();
    } catch {
      id = '';
    }
    if (!debeIrse(id, registro[id])) continue;
    try {
      void a.end('immediate').catch(() => {});
    } catch {
      // Ya no estaba.
    }
    delete registro[id];
  }
  void guardar();
}

// clave = `${idReceta}-${paso}`; al tocar la actividad se abre esa receta.
export function empezarEnDirecto(clave: string, receta: string, paso: number, segundos: number): boolean {
  try {
    terminarEnDirecto(clave);
    const inicio = Date.now();
    const fin = inicio + segundos * 1000;
    const idReceta = clave.slice(0, clave.lastIndexOf('-'));
    const a = TemporizadorEnDirecto.start({ receta, paso, inicio, fin }, `yococino://receta/${idReceta}`, new Date(fin));
    registro[a.getId()] = { clave, fin };
    void guardar();
    return true;
  } catch {
    return false; // Actividades en directo desactivadas o iOS antiguo: queda la notificación normal.
  }
}

export function terminarEnDirecto(clave: string) {
  // Solo las que existen ahora: la que se arranque justo después no se toca.
  const ahora = new Set(instancias().map((a) => a.getId()));
  const debeIrse = (id: string, d: Registro[string] | undefined) => ahora.has(id) && (!d || d.clave === clave);
  quitarSi(debeIrse);
  void cargar().then(() => quitarSi(debeIrse));
}

// Al abrir la app o volver a ella: quita las que ya han terminado o que no se sabe de qué son.
export function limpiarEnDirecto() {
  void cargar().then(() => {
    const ahora = Date.now();
    quitarSi((_id, d) => !d || d.fin <= ahora);
    const vivos = new Set(instancias().map((a) => a.getId()));
    for (const id of Object.keys(registro)) if (!vivos.has(id)) delete registro[id];
    void guardar();
  });
}
