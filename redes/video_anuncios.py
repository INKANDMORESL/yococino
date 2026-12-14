# Anuncios de Meta (1080x1920, 30 fps) para quien aún no tiene Yococino: «comida» (menú del mes, receta paso a
# paso, cambiar un plato) y «semana» (tu semana, comer fuera, lista de la compra, cocinar de más).
# Voz: redes/clips/anuncio-<nombre>-leda.wav (plan redes/audio/anuncios-meta.json). Salida: redes/reels/anuncio-<nombre>.mp4
# Uso: python3 redes/video_anuncios.py comida|semana [--fotogramas]
import subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pantallas_12 as P
import pantallas_anuncio as A
import video_novedades as V
from video_disponible import CREMA, FPS, H, MED, OLIVA, TINTA, TIT, W, fondo, poner, redondear, suave, texto_centrado

FOTOS = [1486, 1353, 1721, 58, 903, 1345, 1046, 68, 208, 823, 821, 690, 61, 59, 1329, 1477, 699, 977, 797, 1362, 1760]
_ft = {}

def ft(i, lado):
    if (i, lado) not in _ft:
        im = Image.open(P.FOTOS / f'{i}.jpg').convert('RGB')
        c = min(im.size)
        im = im.crop(((im.width - c) // 2, (im.height - c) // 2, (im.width + c) // 2, (im.height + c) // 2)).resize((lado, lado), Image.LANCZOS)
        _ft[(i, lado)] = redondear(im, 44)
    return _ft[(i, lado)]

def gancho(titulo, sub):
    """Columnas de platos que se deslizan y una tarjeta con la pregunta."""
    lado, hueco = 330, 24
    def f(t, dur):
        im = fondo()
        for col in range(3):
            x = (W - 3 * lado - 2 * hueco) / 2 + col * (lado + hueco)
            vel = (60, -45, 70)[col]
            y0 = -200 + col * 120 + vel * t - (0 if vel > 0 else 300)
            for k in range(7):
                i = FOTOS[(col * 7 + k) % len(FOTOS)]
                y = y0 + k * (lado + hueco) - (lado + hueco)
                poner(im, ft(i, lado), x, y)
        a = suave((t - 0.15) / 0.45)
        capa = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(capa)
        y = 1260 + (1 - a) * 60
        d.rounded_rectangle((70, y, W - 70, y + 470), 56, fill=CREMA + (245,))
        fin = texto_centrado(d, y + 60, titulo, TIT(86), TINTA + (255,), inter=1.05)
        texto_centrado(d, fin + 26, sub, MED(40), (95, 110, 98, 255), inter=1.3)
        capa.putalpha(capa.split()[3].point(lambda v: int(v * a)))
        im.alpha_composite(capa)
        return im
    return f

CIERRE = V.cierre('Descárgala\ngratis', 'Prueba 7 días sin compromiso')

# ---------- Comida ----------
class Comida:
    def __init__(self):
        self.alto_menu = 3000
        self.menus = {}
        self.rec = [A.receta(k)[0] for k in range(7)]
        _, self.c_rec = A.receta(0)
        self.rec_paso = A.receta(6, scroll=330)
        self.rec_pulsa = A.receta(6, pulsa_reloj=True, scroll=330)[0]
        self.relojes = {}
        self.camb = {k: A.cambiar(hoja=k)[0] for k in (0, 0.25, 0.5, 0.75, 1.0)}
        _, self.c_camb = A.cambiar(hoja=0)
        _, self.c_camb1 = A.cambiar(hoja=1.0)
        self.camb_sel = A.cambiar(sel=A.ALTS[0])[0]

    def menu(self, y):
        y = int(round(y / 8) * 8)
        if y not in self.menus:
            self.menus[y] = A.menu(y)
        return self.menus[y]

    def e_menu(self, t, dur):
        pant = self.menu(1150 * suave((t - 1.0) / (dur - 1.6)))
        im, mx, my = V.escena_movil(t, pant, 'Tu menú de todo el mes', 'Casero, sano y a tu gusto')
        return im

    def e_receta(self, t, dur):
        # 0.5-2.0 se marcan ingredientes; 2.2 baja al paso; 2.7 toca el temporizador; 3.0 cuenta atrás
        if t < 2.2:
            pant = self.rec[max(0, min(6, int((t - 0.5) / 0.22) + 1 if t >= 0.5 else 0))]
        elif t < 2.7:
            y = int(round(330 * suave((t - 2.2) / 0.45) / 10) * 10)
            if ('s', y) not in self.relojes:
                self.relojes[('s', y)] = A.receta(6, scroll=y)[0]
            pant = self.relojes[('s', y)]
        elif t < 3.0:
            pant = self.rec_pulsa
        else:
            s = 2100 - int((t - 3.0) * 1)
            if s not in self.relojes:
                self.relojes[s] = A.receta(6, reloj=s, scroll=330)[0]
            pant = self.relojes[s]
        im, mx, my = V.escena_movil(t, pant, 'Paso a paso', 'Con cantidades y temporizador')
        for k in range(6):
            x, y, w, h = self.c_rec['#ings .ing']
            V.toque(im, *V.a_movil(x + 60, y + h / 2 + k * h, mx, my), t - 0.5 - k * 0.22)
        bx, by, bw, bh = self.rec_paso[1]['#btreloj'] if '#btreloj' in self.rec_paso[1] else (0, 0, 0, 0)
        if bw:
            V.toque(im, *V.a_movil(bx + bw / 2, by + bh / 2, mx, my), t - 2.7)
        return im

    def e_cambiar(self, t, dur):
        # 0.4 toca «¿No te apetece?» → sube la hoja → 1.7 elige otro plato
        if t < 0.7:
            pant = self.camb[0]
        elif t < 1.1:
            pant = self.camb[min(1.0, round((t - 0.7) / 0.4 * 4) / 4)]
        elif t < 1.8:
            pant = self.camb[1.0]
        else:
            pant = self.camb_sel
        im, mx, my = V.escena_movil(t, pant, '¿No te apetece?', 'Cámbialo con un toque')
        x, y, w, h = self.c_camb['#noap']
        V.toque(im, *V.a_movil(x + w / 2, y + h / 2, mx, my), t - 0.4)
        x, y, w, h = self.c_camb1[f'#a{A.ALTS[0]}']
        V.toque(im, *V.a_movil(x + w / 2, y + h / 2, mx, my), t - 1.7)
        return im

def plan_comida():
    c = Comida()
    return 'comida', [
        (gancho('¿Hoy qué\ncomemos?', 'Yococino te lo pone fácil'), 2.6),
        (c.e_menu, 6.0),
        (c.e_receta, 4.4),
        (c.e_cambiar, 2.9),
        (CIERRE, 4.1),
    ]

# ---------- Semana ----------
class Semana:
    def __init__(self):
        self.y_dias = P.semana_posicion('#d0') - 140
        self.y_viernes = P.semana_posicion('#d4') - 150
        self.scrolls = {}
        self.fuera = P.semana_captura(fuera={('Viernes 18', 'Comida')}, scroll=int(self.y_viernes))
        self.y_idea = P.semana_posicion('.idea') - 70
        self.idea, self.c_idea = P.semana_captura(scroll=int(self.y_idea))
        self.idea_si, _ = P.semana_captura(scroll=int(self.y_idea), idea_si=True)
        self.compra = {(r, m): A.compra(r, m)[0] for r, m in ((0, 0), (1, 0), (2, 0), (2, 1), (2, 2), (2, 3))}
        _, self.c_compra = A.compra(2, 0)

    def scroll(self, y):
        y = int(round(y / 6) * 6)
        if y not in self.scrolls:
            self.scrolls[y] = P.semana_captura(scroll=y)[0]
        return self.scrolls[y]

    def e_semana(self, t, dur):
        pant = self.scroll(self.y_dias + (self.y_viernes - self.y_dias) * suave((t - 0.8) / (dur - 1.0)))
        im, mx, my = V.escena_movil(t, pant, 'Tu semana, de un vistazo', 'Comidas y cenas con foto')
        return im

    def e_fuera(self, t, dur):
        pant = self.scroll(self.y_viernes) if t < 0.9 else self.fuera[0]
        im, mx, my = V.escena_movil(t, pant, '¿Comes fuera?', 'Márcalo y no entra en la compra', entra=False)
        ix, iy, iw, ih = self.fuera[1]['#p4a .int']
        V.toque(im, *V.a_movil(ix + iw / 2, iy + ih / 2, mx, my), t - 0.8)
        return im

    def e_compra(self, t, dur):
        r = 0 if t < 0.8 else 1 if t < 1.3 else 2
        m = 0 if t < 2.0 else min(3, int((t - 2.0) / 0.35) + 1)
        im, mx, my = V.escena_movil(t, self.compra[(r, m)], 'La lista de la compra', 'Se hace sola, con lo que vas a cocinar')
        x, y, w, h = self.c_compra['#r2']
        for k, tt in ((1, 0.8), (2, 1.3)):
            V.toque(im, *V.a_movil(x - (2 - k) * w - (2 - k) * 12 + w / 2, y + h / 2, mx, my), t - tt)
        for k in range(3):
            ax, ay, aw, ah = self.c_compra[f'#art{k}']
            V.toque(im, *V.a_movil(ax + 60, ay + ah / 2, mx, my), t - 2.0 - k * 0.35)
        return im

    def e_aprovechar(self, t, dur):
        pant = self.idea_si if t >= 1.7 else self.idea
        im, mx, my = V.escena_movil(t, pant, 'Cocina una vez, come dos', 'Lo que haces de más, para mañana')
        sx, sy, sw, sh = self.c_idea['.idea .si']
        V.toque(im, *V.a_movil(sx + sw / 2, sy + sh / 2, mx, my), t - 1.6)
        return im

def plan_semana():
    s = Semana()
    return 'semana', [
        (gancho('¿Qué comemos\nesta semana?', 'Organízala en un minuto'), 2.8),
        (s.e_semana, 3.2),
        (s.e_fuera, 2.6),
        (s.e_compra, 3.8),
        (s.e_aprovechar, 2.9),
        (CIERRE, 4.1),
    ]

def mezclar(nombre, escenas, mudo):
    total = sum(d for _, d in escenas)
    voz = V.CLIPS / f'anuncio-{nombre}-leda.wav'
    largo = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(voz)], capture_output=True, text=True).stdout)
    fin = largo - 0.3
    final = V.SALIDA / f'anuncio-{nombre}.mp4'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(mudo), '-i', str(voz), '-stream_loop', '-1', '-i', str(V.CLIPS / 'nsqc-musica.mp3'), '-filter_complex',
                    f"[1:a]atrim=0:{fin:.3f},afade=out:st={fin - 0.12:.3f}:d=0.12,volume=0.8,adeclip,adeclick=w=55:o=75:t=2,highpass=f=80,lowpass=f=10000,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120,aresample=48000,pan=stereo|c0=c0|c1=c0,apad[vz];"
                    f"[2:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.10,afade=in:d=0.6,afade=out:st={total - 1.2:.2f}:d=1.2[mu];"
                    f"[vz][mu]amix=inputs=2:duration=longest:normalize=0,volume=1.5,alimiter=limit=0.84:attack=3:release=60,atrim=0:{total:.2f}[a]",
                    '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-t', f'{total:.2f}', str(final)], check=True)
    return final

if __name__ == '__main__':
    V.mezclar = mezclar
    nombre, escenas = plan_comida() if sys.argv[1] == 'comida' else plan_semana()
    print(V.render(f'anuncio-{nombre}', escenas, '--fotogramas' in sys.argv) if '--fotogramas' in sys.argv else V.render(nombre, escenas))
