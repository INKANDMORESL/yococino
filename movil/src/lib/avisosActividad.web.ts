// En la web no hay notificaciones de actividad.
export async function programarAvisosActividad(_sesiones: { fecha: string; titulo: string; minutos: number; hecha: boolean }[]) {}
export async function quitarAvisoActividad(_fecha: string) {}
