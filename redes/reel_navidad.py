# Reel vertical de la oferta de Navidad 2026 (1080x1920, 30 fps, 14 s): colores de Yococino (crema, oliva, limón),
# nieve suave, fotos de platos de la app, precio 19,99 € el primer año y botones de las tiendas.
# Música: redes/clips/nsqc-musica.mp3. Salida: web/videos/navidad-2026.mp4 y su portada .jpg.
# Uso: python3 redes/reel_navidad.py [--fotogramas]
import math, random, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from video_disponible import (ARENA, CREMA, FPS, H, ICONO, LIMON, MED, OLIVA, TINTA, TIT, W, poner, rebote,
                              redondear, suave, texto_centrado, tiendas)

RAIZ = Path(__file__).resolve().parent.parent
FOTOS = RAIZ / 'redes' / 'fotos-muestra'
SALIDA = RAIZ / 'web' / 'videos'
MUSICA = RAIZ / 'redes' / 'clips' / 'nsqc-musica.mp3'
OLIVA_OSC = (60, 85, 48)
GRIS = (95, 110, 98)

random.seed(7)
COPOS = [(random.uniform(0, W), random.uniform(0, H), random.uniform(5, 13), random.uniform(40, 110), random.uniform(0, 6.28)) for _ in range(70)]

def nieve(im, t, color=(255, 255, 255), alfa=200):
    capa = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(capa)
    for x, y, r, v, f in COPOS:
        yy = (y + v * t) % (H + 40) - 20
        xx = x + 18 * math.sin(t * 1.3 + f)
        d.ellipse((xx - r, yy - r, xx + r, yy + r), fill=color + (alfa,))
    im.alpha_composite(capa)

def arbol(d, cx, base, alto, color=OLIVA, estrella=LIMON):
    """Árbol de Navidad sencillo: tres triángulos, tronco y estrella."""
    ancho = alto * 0.75
    for i in range(3):
        top = base - alto + i * alto * 0.26
        bot = base - alto * 0.62 + i * alto * 0.28
        w = ancho * (0.55 + i * 0.22) / 2
        d.polygon([(cx, top), (cx - w, bot), (cx + w, bot)], fill=color)
    d.rectangle((cx - alto * 0.06, base - alto * 0.08, cx + alto * 0.06, base + alto * 0.02), fill=(120, 90, 60))
    r, ri = alto * 0.09, alto * 0.04
    pts = []
    for k in range(10):
        a = -math.pi / 2 + k * math.pi / 5
        rr = r if k % 2 == 0 else ri
        pts.append((cx + rr * math.cos(a), base - alto - r * 0.2 + rr * math.sin(a)))
    d.polygon(pts, fill=estrella)

def fondo_crema():
    im = Image.new('RGBA', (W, H), CREMA + (255,))
    d = ImageDraw.Draw(im)
    d.ellipse((-300, 1300, 700, 2300), fill=ARENA + (255,))
    d.ellipse((640, -260, 1420, 520), fill=(236, 241, 228, 255))
    return im

def fondo_oliva():
    im = Image.new('RGBA', (W, H), OLIVA + (255,))
    d = ImageDraw.Draw(im)
    d.ellipse((-340, 1350, 760, 2400), fill=OLIVA_OSC + (255,))
    d.ellipse((600, -300, 1440, 520), fill=(88, 120, 70, 255))
    return im

def texto(im, t, y, cadena, fuente, color, retraso=0.0, inter=1.1):
    a = suave((t - retraso) / 0.45)
    if a <= 0:
        return y
    capa = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fin = texto_centrado(ImageDraw.Draw(capa), y + (1 - a) * 36, cadena, fuente, color + (255,), inter=inter)
    capa.putalpha(capa.split()[3].point(lambda v: int(v * a)))
    im.alpha_composite(capa)
    return fin

def pastilla(im, t, y, cadena, fondo_c, color, retraso=0.0, talla=40):
    a = suave((t - retraso) / 0.45)
    if a <= 0:
        return
    f = TIT(talla)
    d0 = ImageDraw.Draw(im)
    ancho = d0.textlength(cadena, font=f) + 80
    p = Image.new('RGBA', (int(ancho), talla + 44), (0, 0, 0, 0))
    d = ImageDraw.Draw(p)
    d.rounded_rectangle((0, 0, p.width - 1, p.height - 1), p.height // 2, fill=fondo_c + (255,))
    d.text((p.width / 2, p.height / 2), cadena, font=f, fill=color + (255,), anchor='mm')
    p.putalpha(p.split()[3].point(lambda v: int(v * a)))
    poner(im, p, W / 2 - p.width / 2, y + (1 - a) * 30, con_sombra=False)

_fotos = {}
def foto(n, lado):
    k = (n, lado)
    if k not in _fotos:
        f = Image.open(FOTOS / f'{n}.jpg').convert('RGB')
        m = min(f.size)
        f = f.crop(((f.width - m) // 2, (f.height - m) // 2, (f.width + m) // 2, (f.height + m) // 2)).resize((lado, lado), Image.LANCZOS)
        _fotos[k] = redondear(f, 44)
    return _fotos[k]

# ---------- Escenas ----------

def e_intro(t):
    im = fondo_oliva()
    nieve(im, t, alfa=150)
    d = ImageDraw.Draw(im)
    k = rebote(t / 0.7)
    if k > 0.02:
        arbol(d, W / 2 - 300, 760, 260 * k, color=(118, 150, 96), estrella=LIMON)
        arbol(d, W / 2 + 300, 760, 260 * k, color=(118, 150, 96), estrella=LIMON)
    lado = int(280 * max(0.01, rebote((t - 0.15) / 0.7)))
    logo = redondear(ICONO.resize((lado, lado), Image.LANCZOS), int(lado * 0.24))
    poner(im, logo, W / 2 - lado / 2, 620 - lado / 2)
    fin = texto(im, t, 860, 'Oferta de Navidad', TIT(104), (255, 255, 255), retraso=0.5)
    texto(im, t, fin + 20, 'en Yococino', MED(52), LIMON, retraso=0.75)
    return im

def e_platos(t):
    im = fondo_crema()
    nieve(im, t, color=(220, 228, 210), alfa=170)
    fin = texto(im, t, 170, 'Tu menú hecho.\nLa compra, resuelta.', TIT(84), TINTA)
    texto(im, t, fin + 24, 'Recetas caseras para todo 2027', MED(44), GRIS, retraso=0.3)
    lado = 440
    pos = [(80, 620), (560, 660), (80, 1110), (560, 1150)]
    for i, (n, (x, y)) in enumerate(zip((68, 1329, 1721, 699), pos)):
        k = suave((t - 0.35 - i * 0.18) / 0.55)
        if k <= 0:
            continue
        f = foto(n, lado).copy()
        f.putalpha(f.split()[3].point(lambda v: int(v * k)))
        poner(im, f, x, y + (1 - k) * 80)
    return im

def e_precio(t):
    im = fondo_crema()
    nieve(im, t, color=(220, 228, 210), alfa=170)
    d = ImageDraw.Draw(im)
    k = rebote(t / 0.6)
    if k > 0.02:
        arbol(d, W / 2, 470, 300 * k)
    fin = texto(im, t, 560, 'Premium anual', TIT(76), TINTA, retraso=0.2)
    # Precio de antes, tachado.
    a = suave((t - 0.45) / 0.4)
    if a > 0:
        capa = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        dc = ImageDraw.Draw(capa)
        f = MED(64)
        dc.text((W / 2, fin + 40), '39,99 €', font=f, fill=GRIS + (255,), anchor='ma')
        ancho = dc.textlength('39,99 €', font=f)
        yt = fin + 40 + 38
        dc.line((W / 2 - ancho / 2 - 10, yt, W / 2 - ancho / 2 - 10 + (ancho + 20) * a, yt), fill=(194, 97, 79, 255), width=8)
        capa.putalpha(capa.split()[3].point(lambda v: int(v * min(1, a * 2))))
        im.alpha_composite(capa)
    # Precio nuevo, con rebote.
    b = rebote((t - 0.9) / 0.6)
    if b > 0.02:
        f = TIT(int(210 * b))
        capa = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(capa).text((W / 2, fin + 270), '19,99 €', font=f, fill=OLIVA + (255,), anchor='mm')
        im.alpha_composite(capa)
    fin2 = texto(im, t, fin + 400, 'el primer año', MED(54), TINTA, retraso=1.2)
    texto(im, t, fin2 + 10, 'Menos de 1,70 € al mes', MED(42), GRIS, retraso=1.4)
    pastilla(im, t, fin2 + 120, 'Solo hasta el 31 de diciembre', LIMON, TINTA, retraso=1.7, talla=46)
    return im

def e_final(t):
    im = fondo_oliva()
    nieve(im, t, alfa=150)
    lado = int(230 * max(0.01, rebote(t / 0.6)))
    logo = redondear(ICONO.resize((lado, lado), Image.LANCZOS), int(lado * 0.24))
    poner(im, logo, W / 2 - lado / 2, 470 - lado / 2)
    fin = texto(im, t, 660, 'Abre Yococino y toca\nla oferta de Navidad', TIT(78), (255, 255, 255), retraso=0.2)
    texto(im, t, fin + 24, '¿Aún no la tienes? Descárgala gratis', MED(44), LIMON, retraso=0.45)
    tiendas(im, fin + 170, max(0.0, t - 0.6))
    texto(im, t, fin + 360, 'Solo Premium anual, para nuevos suscriptores.\nDespués, 39,99 € al año.', MED(30), (225, 235, 220), retraso=0.9)
    return im

ESCENAS = [(e_intro, 3.0), (e_platos, 3.6), (e_precio, 4.2), (e_final, 3.4)]
FUNDIDO = 0.3

def fotograma(t):
    inicio = 0.0
    for i, (f, dur) in enumerate(ESCENAS):
        if t < inicio + dur or i == len(ESCENAS) - 1:
            im = f(t - inicio)
            if i + 1 < len(ESCENAS) and t > inicio + dur - FUNDIDO:
                sig = ESCENAS[i + 1][0](0.0)
                im = Image.blend(im, sig, (t - (inicio + dur - FUNDIDO)) / FUNDIDO)
            return im.convert('RGB')
        inicio += dur

def main():
    total = sum(d for _, d in ESCENAS)
    SALIDA.mkdir(parents=True, exist_ok=True)
    if '--fotogramas' in sys.argv:
        for s in (1.8, 5.0, 9.6, 13.2):
            fotograma(s).save(f'/tmp/claude-0/navidad-{s}.jpg', quality=88)
        return
    mp4 = SALIDA / 'navidad-2026.mp4'
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
           '-i', str(MUSICA), '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p',
           '-c:a', 'aac', '-b:a', '160k', '-af', f'afade=t=in:d=0.6,afade=t=out:st={total - 1.2}:d=1.2', '-t', str(total),
           '-movflags', '+faststart', str(mp4)]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(int(total * FPS)):
        p.stdin.write(fotograma(i / FPS).tobytes())
    p.stdin.close()
    p.wait()
    fotograma(9.6).save(SALIDA / 'navidad-2026.jpg', quality=90)
    print(mp4)

if __name__ == '__main__':
    main()
