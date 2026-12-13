# Ejemplo de ejercicio animado con el estilo de Yococino: «Sentadilla a la silla».
# Saca un GIF en bucle (una repetición, para la ficha del ejercicio) y un vídeo explicativo con 3 repeticiones.
# Dibujo plano, colores de la app (src/theme.ts) y letra Inter, como las capturas de la tienda.
import math
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

AQUI = Path(__file__).parent
F = '/usr/share/fonts/opentype/inter/'
TIT = lambda t: ImageFont.truetype(F + 'InterDisplay-ExtraBold.otf', t)
MED = lambda t: ImageFont.truetype(F + 'Inter-Medium.otf', t)
SEMI = lambda t: ImageFont.truetype(F + 'Inter-SemiBold.otf', t)

BG = '#FBFAF6'; INK = '#1D2A23'; INK2 = '#4A564F'; OLIVE = '#4D6B3C'; OLIVE_INK = '#3C5530'
LEAF = '#F2F5EC'; LEMON = '#EFC94C'; LEMON_SOFT = '#FBF1CC'; ROSE = '#C2614F'; LINE = '#E6E2D6'
PIEL = '#E8B994'; PELO = '#3B2F28'; PANTALON = '#2F3E36'; SILLA = '#C9A27A'; SILLA_OSC = '#A7825C'

S = 2  # se dibuja al doble y se reduce (bordes suaves)


def lerp(a, b, t):
    return a + (b - a) * t


def suave(t):
    return 0.5 - 0.5 * math.cos(math.pi * max(0, min(1, t)))


def palo(d, a, b, w, color):
    d.line([a, b], fill=color, width=int(w))
    r = w / 2
    for p in (a, b):
        d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=color)


def figura(d, cx, suelo, t, k):
    """t: 0 de pie, 1 abajo (rozando la silla). k: escala."""
    tobillo = (cx, suelo - 14 * k)
    ang_tibia = math.radians(lerp(3, 30, t))
    L_tibia, L_muslo, L_tronco, L_brazo = 118 * k, 120 * k, 150 * k, 118 * k
    rodilla = (tobillo[0] + L_tibia * math.sin(ang_tibia), tobillo[1] - L_tibia * math.cos(ang_tibia))
    ang_muslo = math.radians(lerp(2, 92, t))
    cadera = (rodilla[0] - L_muslo * math.sin(ang_muslo), rodilla[1] - L_muslo * math.cos(ang_muslo))
    ang_tronco = math.radians(lerp(2, 38, t))
    hombro = (cadera[0] + L_tronco * math.sin(ang_tronco), cadera[1] - L_tronco * math.cos(ang_tronco))
    cabeza = (hombro[0] + 52 * k * math.sin(ang_tronco), hombro[1] - 52 * k * math.cos(ang_tronco))
    ang_brazo = math.radians(lerp(8, 82, t))
    mano = (hombro[0] + L_brazo * math.sin(ang_brazo), hombro[1] + L_brazo * math.cos(ang_brazo))
    punta = (tobillo[0] + 46 * k, suelo - 6 * k)
    # pierna (pantalón), zapato, tronco (camiseta), brazo, cabeza
    palo(d, cadera, rodilla, 44 * k, PANTALON)
    palo(d, rodilla, tobillo, 38 * k, PANTALON)
    palo(d, (tobillo[0] - 8 * k, suelo - 10 * k), punta, 26 * k, OLIVE_INK)
    palo(d, cadera, hombro, 66 * k, OLIVE)
    palo(d, hombro, mano, 30 * k, OLIVE)
    palo(d, (lerp(hombro[0], mano[0], 0.62), lerp(hombro[1], mano[1], 0.62)), mano, 26 * k, PIEL)
    r = 36 * k
    d.ellipse([cabeza[0] - r, cabeza[1] - r, cabeza[0] + r, cabeza[1] + r], fill=PIEL)
    # pelo: media luna detrás
    d.pieslice([cabeza[0] - r - 2 * k, cabeza[1] - r - 4 * k, cabeza[0] + r + 2 * k, cabeza[1] + r - 4 * k], 150, 330, fill=PELO)
    # ojo
    ojo = (cabeza[0] + 18 * k, cabeza[1] - 2 * k)
    d.ellipse([ojo[0] - 4 * k, ojo[1] - 4 * k, ojo[0] + 4 * k, ojo[1] + 4 * k], fill=INK)
    return cadera


def silla(d, x, suelo, k):
    alto_asiento = 152 * k
    ancho = 150 * k
    asiento_y = suelo - alto_asiento
    d.rounded_rectangle([x - ancho, asiento_y - 16 * k, x + 14 * k, asiento_y + 10 * k], radius=10 * k, fill=SILLA)
    for px in (x - ancho + 14 * k, x - 6 * k):
        d.rounded_rectangle([px - 8 * k, asiento_y, px + 8 * k, suelo], radius=6 * k, fill=SILLA_OSC)
    d.rounded_rectangle([x - ancho - 4 * k, asiento_y - 175 * k, x - ancho + 18 * k, asiento_y], radius=10 * k, fill=SILLA_OSC)
    return asiento_y


def fondo(W, H):
    im = Image.new('RGB', (W * S, H * S), BG)
    d = ImageDraw.Draw(im)
    k = S * W / 1080
    d.ellipse([W * S * 0.5 - 420 * k, H * S * 0.30, W * S * 0.5 + 420 * k, H * S * 0.30 + 840 * k], fill=LEAF)
    d.ellipse([W * S * 0.78, -160 * k, W * S * 0.78 + 380 * k, 220 * k], fill=LEMON_SOFT)
    return im


def texto_centrado(d, y, txt, fuente, color, W):
    d.text((W * S / 2, y), txt, font=fuente, fill=color, anchor='ma')


def cuadro(base, t, rep, total, rotulo, W, H, intro=1.0):
    im = base.copy()
    d = ImageDraw.Draw(im)
    k = S * W / 1080
    # etiqueta y título
    et = 'FUERZA · NIVEL SUAVE'
    f = SEMI(int(26 * k))
    w = d.textlength(et, font=f)
    x0 = W * S / 2 - w / 2 - 24 * k
    d.rounded_rectangle([x0, 70 * k, x0 + w + 48 * k, 70 * k + 52 * k], radius=26 * k, fill=LEAF, outline=None)
    d.text((W * S / 2, 70 * k + 26 * k), et, font=f, fill=OLIVE, anchor='mm')
    texto_centrado(d, 146 * k, 'Sentadilla a la silla', TIT(int(64 * k)), INK, W)
    # escena
    suelo = H * S - 330 * k
    d.rounded_rectangle([W * S * 0.12, suelo, W * S * 0.88, suelo + 10 * k], radius=5 * k, fill=LINE)
    cx = W * S / 2 + 30 * k
    silla(d, cx - 70 * k, suelo, k)
    figura(d, cx, suelo, t, k)
    # contador de repeticiones
    if rep:
        f2 = TIT(int(34 * k))
        txt = f'{rep} / {total}'
        w2 = d.textlength(txt, font=f2)
        d.rounded_rectangle([W * S - 70 * k - w2 - 44 * k, 230 * k, W * S - 70 * k, 230 * k + 64 * k], radius=32 * k, fill=LEMON)
        d.text((W * S - 70 * k - w2 / 2 - 22 * k, 230 * k + 32 * k), txt, font=f2, fill=INK, anchor='mm')
    # rótulo del paso
    if rotulo:
        f3 = SEMI(int(36 * k))
        caja = [80 * k, H * S - 270 * k, W * S - 80 * k, H * S - 120 * k]
        d.rounded_rectangle(caja, radius=36 * k, fill='#FFFFFF', outline=LINE, width=int(3 * k))
        d.text((W * S / 2, (caja[1] + caja[3]) / 2), rotulo, font=f3, fill=INK, anchor='mm')
    # barra de progreso
    if total:
        y = H * S - 70 * k
        d.rounded_rectangle([200 * k, y, W * S - 200 * k, y + 14 * k], radius=7 * k, fill=LINE)
        hecho = (rep - 1 + (1 if t < 0.02 and rep else 0)) / total if rep else 0
        d.rounded_rectangle([200 * k, y, 200 * k + max(14 * k, (W * S - 400 * k) * hecho), y + 14 * k], radius=7 * k, fill=OLIVE)
    return im.resize((W, H), Image.LANCZOS)


# Una repetición: baja 1,4 s, abajo 0,4 s, sube 1,2 s, arriba 0,4 s.
FASES = [(1.4, 'baja'), (0.4, 'abajo'), (1.2, 'sube'), (0.4, 'arriba')]
ROTULOS = {'baja': 'Baja despacio, cuenta hasta 3', 'abajo': 'Roza la silla sin sentarte', 'sube': 'Sube empujando con los talones', 'arriba': 'Espalda recta, mirada al frente'}
DUR_REP = sum(d for d, _ in FASES)


def estado(tr):
    acc = 0
    for dur, nombre in FASES:
        if tr < acc + dur:
            u = (tr - acc) / dur
            t = {'baja': suave(u), 'abajo': 1, 'sube': 1 - suave(u), 'arriba': 0}[nombre]
            return t, nombre
        acc += dur
    return 0, 'arriba'


def gif():
    W = H = 720
    base = fondo(W, H)
    fps = 20
    frames = []
    for i in range(int(DUR_REP * fps)):
        t, fase = estado(i / fps)
        frames.append(cuadro(base, t, 0, 0, ROTULOS[fase], W, H))
    pal = [f.convert('P', palette=Image.ADAPTIVE, colors=64) for f in frames]
    pal[0].save(AQUI / 'sentadilla-silla.gif', save_all=True, append_images=pal[1:], duration=int(1000 / fps), loop=0, disposal=2)


def tarjeta(W, H, titulo, texto, fondo_color=LEAF):
    im = Image.new('RGB', (W * S, H * S), BG)
    d = ImageDraw.Draw(im)
    k = S * W / 1080
    d.rounded_rectangle([90 * k, H * S * 0.28, W * S - 90 * k, H * S * 0.72], radius=48 * k, fill=fondo_color)
    texto_centrado(d, H * S * 0.33, titulo, TIT(int(56 * k)), OLIVE_INK, W)
    f = MED(int(38 * k))
    palabras, lineas, actual = texto.split(), [], ''
    for p in palabras:
        prueba = (actual + ' ' + p).strip()
        if d.textlength(prueba, font=f) > W * S - 300 * k:
            lineas.append(actual)
            actual = p
        else:
            actual = prueba
    lineas.append(actual)
    y = H * S * 0.33 + 110 * k
    for l in lineas:
        texto_centrado(d, y, l, f, INK, W)
        y += 54 * k
    return im.resize((W, H), Image.LANCZOS)


def final(W, H):
    im = Image.new('RGB', (W * S, H * S), OLIVE)
    d = ImageDraw.Draw(im)
    k = S * W / 1080
    texto_centrado(d, H * S * 0.40, 'yococino', TIT(int(110 * k)), '#FFFFFF', W)
    texto_centrado(d, H * S * 0.40 + 150 * k, 'Come bien. Muévete a tu ritmo.', MED(int(40 * k)), LEMON_SOFT, W)
    return im.resize((W, H), Image.LANCZOS)


def video():
    W = H = 1080
    fps = 30
    base = fondo(W, H)
    salida = AQUI / 'sentadilla-silla.mp4'
    p = subprocess.Popen(
        ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(fps), '-i', '-',
         '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', str(salida)],
        stdin=subprocess.PIPE,
    )
    escribir = lambda im, n: [p.stdin.write(im.tobytes()) for _ in range(n)]
    # presentación: de pie, con el primer consejo
    escribir(cuadro(base, 0, 0, 0, 'Pies a la anchura de las caderas', W, H), int(1.8 * fps))
    reps = 3
    for rep in range(1, reps + 1):
        for i in range(int(DUR_REP * fps)):
            t, fase = estado(i / fps)
            escribir(cuadro(base, t, rep, reps, ROTULOS[fase], W, H), 1)
    escribir(cuadro(base, 0, reps, reps, '¡Muy bien! Haz 10 a tu ritmo', W, H), int(1.6 * fps))
    escribir(tarjeta(W, H, 'Consejo', 'Si te cuesta, siéntate del todo y levántate apoyando las manos en los muslos. Si notas dolor, para.'), int(3.2 * fps))
    escribir(final(W, H), int(2 * fps))
    p.stdin.close()
    p.wait()


if __name__ == '__main__':
    gif()
    video()
    print('ok')
