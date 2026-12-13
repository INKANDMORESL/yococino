// Android y web: no hay Actividades en directo (Android usa la notificación fija con la cuenta atrás).
export function empezarEnDirecto(_clave: string, _receta: string, _paso: number, _segundos: number): boolean {
  return false;
}
export function terminarEnDirecto(_clave: string) {}
export function limpiarEnDirecto() {}
