# Reels verticales (1080x1920, 30 fps) de las novedades de la 1.2: «Organiza tu semana» y «Actividad».
# Pantallas de la app de pantallas_12.py dentro de un móvil, textos animados, toques con el dedo y la voz de
# redes/clips/<semana|actividad>-leda.wav con música suave (nsqc-musica.mp3).
# Uso: python3 redes/video_novedades.py semana|actividad [--fotogramas]
import subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pantallas_12 as P
from video_disponible import (ARENA, CREMA, FPS, H, ICONO, LIMON, MED, OLIVA, TINTA, TIT, W, fondo, poner, rebote,
                              redondear, suave, texto_centrado, tiendas)

RAIZ = Path(__file__).resolve().parent.parent
CLIPS = RAIZ / 'redes' / 'clips'
SALIDA = RAIZ / 'redes' / 'reels'

# ---------- Móvil ----------
ANCHO_MOVIL = 700
BORDE = 16
_mascara = {}

def movil(pantalla, ancho=ANCHO_MOVIL):
    pw = ancho - 2 * BORDE
    p = pantalla.resize((pw, round(pantalla.height * pw / pantalla.width)), Image.LANCZOS)
    alto = p.height + 2 * BORDE
    marco = Image.new('RGBA', (ancho, alto), (0, 0, 0, 0))
    d = ImageDraw.Draw(marco)
    d.rounded_rectangle((0, 0, ancho - 1, alto - 1), 74, fill=(22, 24, 22, 255))
    marco.alpha_composite(redondear(p, 60), (BORDE, BORDE))
    d.rounded_rectangle((ancho // 2 - 58, BORDE + 10, ancho // 2 + 58, BORDE + 40), 15, fill=(10, 10, 10, 255))
    return marco

def a_movil(x, y, mx, my, ancho=ANCHO_MOVIL):
    """Punto de la captura (1284 px de ancho) → punto del vídeo con el móvil en (mx, my)."""
    k = (ancho - 2 * BORDE) / 1284
    return mx + BORDE + x * k, my + BORDE + y * k

def toque(im, x, y, tt):
    if 0 <= tt <= 0.7:
        r = 34 + 34 * tt
        a = int(230 * (1 - tt / 0.7))
        capa = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(capa).ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 255, a // 2), outline=(29, 42, 35, a), width=6)
        im.alpha_composite(capa)

def rotulo(im, t, texto, sub=None, y=120):
    a = suave(t / 0.45)
    capa = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(capa)
    fin = texto_centrado(d, y + (1 - a) * 36, texto, TIT(70), TINTA + (255,), inter=1.1)
    if sub:
        texto_centrado(d, fin + 14 + (1 - a) * 36, sub, MED(38), (95, 110, 98, 255))
    capa.putalpha(capa.split()[3].point(lambda v: int(v * a)))
    im.alpha_composite(capa)

def escena_movil(t, pant, texto, sub=None, y_movil=440, entra=True):
    im = fondo()
    rotulo(im, t, texto, sub)
    k = suave(t / 0.55) if entra else 1
    tel = movil(pant)
    x = W / 2 - tel.width / 2
    y = y_movil + (1 - k) * 600
    poner(im, tel, x, y)
    return im, x, y

def mezcla(a, b, k):
    return Image.blend(a, b, max(0.0, min(1.0, k))) if k > 0 else a

# ---------- Comunes ----------
def intro(etiqueta, titulo, sub):
    def f(t, dur):
        im = fondo()
        k = rebote(t / 0.7)
        lado = int(260 * max(0.01, k))
        logo = redondear(ICONO.resize((lado, lado), Image.LANCZOS), int(lado * 0.24))
        poner(im, logo, W / 2 - lado / 2, 520 - lado / 2)
        a = suave((t - 0.35) / 0.5)
        capa = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(capa)
        wt = d.textlength(etiqueta, font=MED(36)) + 70
        d.rounded_rectangle((W / 2 - wt / 2, 760, W / 2 + wt / 2, 830), 35, fill=LIMON + (255,))
        d.text((W / 2, 773), etiqueta, font=MED(36), fill=TINTA + (255,), anchor='ma')
        fin = texto_centrado(d, 890 + (1 - a) * 40, titulo, TIT(104), TINTA + (255,), inter=1.05)
        texto_centrado(d, fin + 30 + (1 - a) * 40, sub, MED(42), (95, 110, 98, 255), inter=1.3)
        capa.putalpha(capa.split()[3].point(lambda v: int(v * a)))
        im.alpha_composite(capa)
        return im
    return f

def cierre(titulo, sub):
    def f(t, dur):
        im = fondo()
        k = rebote(t / 0.6)
        lado = int(220 * max(0.01, k))
        logo = redondear(ICONO.resize((lado, lado), Image.LANCZOS), int(lado * 0.24))
        poner(im, logo, W / 2 - lado / 2, 400 - lado / 2)
        a = suave((t - 0.3) / 0.5)
        capa = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        dc = ImageDraw.Draw(capa)
        dc.text((W / 2, 560), 'yococino', font=TIT(84), fill=OLIVA + (255,), anchor='ma')
        fin = texto_centrado(dc, 740, titulo, TIT(96), TINTA + (255,), inter=1.05)
        texto_centrado(dc, fin + 40, sub, MED(40), (90, 104, 94, 255), inter=1.35)
        capa.putalpha(capa.split()[3].point(lambda v: int(v * a)))
        im.alpha_composite(capa)
        tiendas(im, 1380, t - 0.6)
        a2 = suave((t - 1.2) / 0.5)
        ImageDraw.Draw(im).text((W / 2, 1600), 'yococino.app', font=MED(44), fill=OLIVA + (int(255 * a2),), anchor='ma')
        return im
    return f

# ---------- Vídeo 1: Organiza tu semana ----------
class Semana:
    def __init__(self):
        self.inicio, self.c_inicio = P.inicio()
        self.inicio_pulsado, _ = P.inicio(pulsada=True)
        self.sem0, _ = P.semana_captura()
        self.y_viernes = P.semana_posicion('#d4') - 150
        self.scrolls = {}
        self.fuera = P.semana_captura(fuera={('Viernes 18', 'Comida')}, scroll=int(self.y_viernes))
        self.y_idea = P.semana_posicion('.idea') - 70
        self.idea, self.c_idea = P.semana_captura(scroll=int(self.y_idea))
        self.idea_si, _ = P.semana_captura(scroll=int(self.y_idea), idea_si=True)
        self.r_origen0, _ = P.receta('origen', nota=False)
        self.r_origen, self.c_origen = P.receta('origen')
        self.r_destino0, _ = P.receta('destino', nota=False)
        self.r_destino, self.c_destino = P.receta('destino')

    def scroll(self, y):
        y = int(round(y / 6) * 6)
        if y not in self.scrolls:
            self.scrolls[y] = P.semana_captura(scroll=y)[0]
        return self.scrolls[y]

    def e_toque_fuera(self, t, dur):
        # 0.6 toque en la burbuja → 1.1 se abre «Tu semana» → 1.6-2.6 baja hasta el viernes → 2.9 toque «En casa»
        if t < 1.1:
            pant = self.inicio_pulsado if 0.6 <= t < 0.9 else self.inicio
        elif t < 1.6:
            k = suave((t - 1.1) / 0.4)
            pant = self.inicio.copy()
            pant.paste(self.sem0, (0, int((1 - k) * pant.height)))
        elif t < 2.9:
            pant = self.scroll(self.y_viernes * suave((t - 1.6) / 1.0))
        else:
            pant = self.scroll(self.y_viernes) if t < 3.0 else self.fuera[0]
        im, mx, my = escena_movil(t, pant, '¿Comes fuera algún día?', 'Márcalo y no entra en la compra' if t > 3.0 else 'Toca «Organizar mi semana»')
        bx, by, bw, bh = self.c_inicio['.boton']
        toque(im, *a_movil(bx + bw / 2, by + bh / 2, mx, my), t - 0.6)
        ix, iy, iw, ih = self.fuera[1]['#p4a .int']
        toque(im, *a_movil(ix + iw / 2, iy + ih / 2, mx, my), t - 2.9)
        return im

    def e_aprovechar(self, t, dur):
        pant = self.idea_si if t >= 3.3 else self.idea
        im, mx, my = escena_movil(t, pant, 'Cocina una vez, come dos', 'Haz el doble y te sirve para otro día')
        sx, sy, sw, sh = self.c_idea['.idea .si']
        toque(im, *a_movil(sx + sw / 2, sy + sh / 2, mx, my), t - 3.2)
        return im

    def e_origen(self, t, dur):
        pant = mezcla(self.r_origen0, self.r_origen, (t - 0.9) / 0.5)
        im, mx, my = escena_movil(t, pant, 'Te lo recuerda en el paso exacto', 'Separa la mitad del sofrito')
        return im

    def e_destino(self, t, dur):
        pant = mezcla(self.r_destino0, self.r_destino, (t - 0.5) / 0.5)
        im, mx, my = escena_movil(t, pant, 'Y al día siguiente…', 'Sácalo de la nevera y listo', entra=False)
        return im

def plan_semana():
    s = Semana()
    return 'semana', [
        (intro('Novedad en Yococino', 'Organiza tu semana', 'Comidas fuera, cocinar de más y aprovechar'), 3.1),
        (s.e_toque_fuera, 5.9),
        (s.e_aprovechar, 5.2),
        (s.e_origen, 3.0),
        (s.e_destino, 2.5),
        (cierre('Actualiza\nYococino', 'Y organiza tu semana en un momento'), 3.9),
    ]

# ---------- Vídeo 2: Actividad ----------
class Actividad:
    def __init__(self):
        self.enc = [P.encuesta(-1, -1, -1)[0], P.encuesta(3, -1, -1)[0], P.encuesta(3, 0, -1)[0], P.encuesta(3, 0, 1)[0]]
        self.ini, self.c_ini = P.inicio(actividad_resaltada=True)
        self.ses, self.c_ses = P.sesion()
        self.act = [P.actividad(progreso=p, logros=l)[0] for p, l in ((0.05, 0), (0.35, 1), (0.66, 2), (0.66, 3))]
        self.prog = [P.progreso(k)[0] for k in (0.0, 0.2, 0.4, 0.6, 0.8, 1.0)]

    def e_encuesta(self, t, dur):
        i = 0 if t < 0.9 else 1 if t < 2.0 else 2 if t < 3.2 else 3
        im, mx, my = escena_movil(t, self.enc[i], 'Elige cómo quieres moverte', 'Días, lugar y nivel')
        return im

    def e_inicio(self, t, dur):
        im, mx, my = escena_movil(t, self.ini, 'Tu plan de la semana', 'Adaptado a tu edad, en Inicio')
        ax, ay, aw, ah = self.c_ini['.act']
        toque(im, *a_movil(ax + aw / 2, ay + ah / 2, mx, my), t - 1.6)
        return im

    def e_sesion(self, t, dur):
        pant = self.ses.copy()
        gx, gy, gw, gh = (int(v) for v in self.c_ses['#gif'])
        fr = P.fotograma('sentadilla-silla', t, gw)
        pant.paste(fr.crop((0, (gw - gh) // 2, gw, (gw - gh) // 2 + gh)) if gh < gw else fr, (gx, gy))
        im, mx, my = escena_movil(t, pant, 'Cada ejercicio, con su vídeo', 'Para hacerlo bien', entra=False)
        return im

    def e_retos(self, t, dur):
        i = min(3, int(t / 0.8))
        im, mx, my = escena_movil(t, self.act[i], 'Retos para caminar', 'Y logros que vas ganando')
        return im

    def e_progreso(self, t, dur):
        i = min(5, int(t / 0.25))
        im, mx, my = escena_movil(t, self.prog[i], 'Tu actividad y tu peso', 'En Progreso')
        return im

def plan_actividad():
    a = Actividad()
    return 'actividad', [
        (intro('Novedad en Yococino', 'Ahora también\nte mueves', 'Ejercicios y retos a tu medida'), 3.4),
        (a.e_encuesta, 5.2),
        (a.e_inicio, 2.6),
        (a.e_sesion, 3.0),
        (a.e_retos, 4.1),
        (a.e_progreso, 2.3),
        (cierre('Actualiza\nYococino', 'Y empieza a moverte hoy'), 3.5),
    ]

# ---------- Montaje ----------
def render(nombre, escenas, solo_fotogramas=False):
    SALIDA.mkdir(parents=True, exist_ok=True)
    if solo_fotogramas:
        for n, (f, dur) in enumerate(escenas):
            for frac in (0.2, 0.55, 0.95):
                f(dur * frac, dur).convert('RGB').save(f'/tmp/{nombre}-{n}-{int(frac * 100)}.jpg', quality=85)
        return
    mudo = Path(f'/tmp/{nombre}-mudo.mp4')
    if '--solo-audio' in sys.argv and mudo.exists():
        return mezclar(nombre, escenas, mudo)
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                          '-c:v', 'libx264', '-crf', '19', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', str(mudo)], stdin=subprocess.PIPE)
    for f, dur in escenas:
        for i in range(round(dur * FPS)):
            t = i / FPS
            fr = f(t, dur).convert('RGB')
            fade = min(1.0, t / 0.18, (dur - t) / 0.18)
            if fade < 1:
                fr = Image.blend(Image.new('RGB', (W, H), CREMA), fr, max(0.0, fade))
            p.stdin.write(fr.tobytes())
    p.stdin.close()
    if p.wait() != 0:
        sys.exit('falló el vídeo')
    return mezclar(nombre, escenas, mudo)

def mezclar(nombre, escenas, mudo):
    total = sum(d for _, d in escenas)
    voz = CLIPS / f'{nombre}-leda.wav'
    # La voz de la IA acaba con un ruido fuerte (los últimos ~0,25 s): se corta y se apaga suave.
    largo = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(voz)], capture_output=True, text=True).stdout)
    fin = largo - 0.3
    musica = CLIPS / 'nsqc-musica.mp3'
    final = SALIDA / f'novedad-{nombre}.mp4'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(mudo), '-i', str(voz), '-stream_loop', '-1', '-i', str(musica), '-filter_complex',
                    f"[1:a]atrim=0:{fin:.3f},afade=out:st={fin - 0.12:.3f}:d=0.12,volume=0.8,adeclip,adeclick=w=55:o=75:t=2,highpass=f=80,lowpass=f=10000,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120,aresample=48000,pan=stereo|c0=c0|c1=c0,apad[vz];"
                    f"[2:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.10,afade=in:d=0.6,afade=out:st={total - 1.2:.2f}:d=1.2[mu];"
                    f"[vz][mu]amix=inputs=2:duration=longest:normalize=0,volume=1.5,alimiter=limit=0.84:attack=3:release=60,atrim=0:{total:.2f}[a]",
                    '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-t', f'{total:.2f}', str(final)], check=True)
    return final

if __name__ == '__main__':
    cual = sys.argv[1]
    nombre, escenas = plan_semana() if cual == 'semana' else plan_actividad()
    print(render(nombre, escenas, '--fotogramas' in sys.argv))
