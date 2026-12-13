# Genera los ejercicios animados de Yococino a partir de catalogo.py:
#  - web/ejercicios/<id>.gif (bucle de una repetición, para la ficha), <id>.mp4 (vídeo explicativo) y <id>.jpg (portada);
#  - movil/src/features/actividad/ejercicios.ts (los datos para la app).
# Uso: python3 generar.py [--muestra] [id ...]
import json
import math
import subprocess
import sys
from pathlib import Path
from PIL import Image, ImageDraw

from figura import (BG, INK, LEAF, LEMON, LEMON_SOFT, LINE, MUTED, OLIVE, OLIVE_INK, PARED, SILLA, SILLA_OSC, ESTERILLA, MED, SEMI, TIT,
                    colocar, dibujar, mezcla, suave)
from catalogo import EJERCICIOS

AQUI = Path(__file__).parent
RAIZ = AQUI.parent.parent
WEB = RAIZ / 'web' / 'ejercicios'
TS = RAIZ / 'movil' / 'src' / 'features' / 'actividad' / 'ejercicios.ts'
S = 2  # se dibuja al doble y se reduce

TIPO = {'fuerza': 'FUERZA', 'movilidad': 'MOVILIDAD', 'cardio': 'CARDIO', 'equilibrio': 'EQUILIBRIO', 'estiramiento': 'ESTIRAMIENTO'}
MATERIAL = {'silla': 'CON SILLA', 'pared': 'CON PARED', 'esterilla': 'EN EL SUELO', 'mancuernas': 'CON MANCUERNAS', None: 'SIN MATERIAL'}


def linea_tiempo(e):
    """[(t_inicio, t_fin, pose_desde, pose_hasta, rotulo)] de un ciclo y su duración."""
    tramos = []
    t = 0.0
    claves = e['claves']
    n = len(claves)
    for i in range(n):
        pose, _, quieto, rot = claves[i]
        if quieto > 0:
            tramos.append((t, t + quieto, pose, pose, rot))
            t += quieto
        sig_pose, sig_dur, _, sig_rot = claves[(i + 1) % n]
        if sig_dur > 0:
            tramos.append((t, t + sig_dur, pose, sig_pose, sig_rot))
            t += sig_dur
        elif i + 1 < n:
            pass
    return tramos, t


def pose_en(tramos, total, tiempo):
    tiempo = tiempo % total if total else 0
    for a, b, p0, p1, rot in tramos:
        if a <= tiempo < b:
            u = (tiempo - a) / (b - a) if b > a else 1
            return mezcla(p0, p1, suave(u)), rot
    a, b, p0, p1, rot = tramos[-1]
    return p1, rot


def ancla_de(e):
    """El punto que no se mueve: un pie en los ejercicios de pie o en el suelo; la cadera al estar sentado o al caminar."""
    if e['vista'] == 'frente' or e.get('accesorio') in ('silla_sentado', 'caminar') or e['id'] == 'marcha-sitio':
        return 'cadera'
    if e['id'] == 'talones':
        return 'punta_l'  # las puntas no se mueven: sube el talón
    return 'tob_l'


_centro = {}


def centro(e, k, suelo, W):
    """Desplazamiento para que el ejercicio quede centrado (contando todas sus posturas)."""
    clave = (e['id'], round(k, 3))
    if clave not in _centro:
        xs = [v[0] for c in e['claves'] for v in colocar(c[0], e['vista'], k, suelo, 0, ancla_de(e)).values()]
        _centro[clave] = W * S / 2 - (min(xs) + max(xs)) / 2
    return _centro[clave]


def accesorio(d, e, k, suelo, cx, tiempo):
    tipo = e.get('accesorio')
    if not tipo or tipo == 'pesas':
        return
    poses = [c[0] for c in e['claves']]
    qs = [colocar(p, e['vista'], k, suelo, cx, ancla_de(e)) for p in poses]
    if tipo == 'caminar':
        paso = 90 * k
        desp = (tiempo * 260 * k) % paso
        x = cx - 520 * k - desp
        while x < cx + 520 * k:
            d.rounded_rectangle([x, suelo + 22 * k, x + 46 * k, suelo + 30 * k], radius=4 * k, fill=LINE)
            x += paso
        return
    if tipo == 'esterilla':
        xs = [v[0] for q in qs for v in q.values()]
        d.rounded_rectangle([min(xs) - 40 * k, suelo - 4 * k, max(xs) + 40 * k, suelo + 10 * k], radius=6 * k, fill=ESTERILLA)
        return
    if tipo == 'pared':
        x = min(max(q['mano_c'][0], q['mano_l'][0]) for q in qs) + 12 * k
        d.rectangle([x, suelo - 620 * k, x + 400 * k, suelo], fill=PARED)
        d.line([(x, suelo - 620 * k), (x, suelo)], fill=LINE, width=int(6 * k))
        return
    if tipo == 'banco':
        q = qs[0]
        hx, hy = q['mano_l']
        top = hy + 14 * k
        d.rounded_rectangle([hx - 90 * k, top, hx + 220 * k, top + 26 * k], radius=8 * k, fill=SILLA)
        for px in (hx - 70 * k, hx + 190 * k):
            d.rounded_rectangle([px - 8 * k, top + 20 * k, px + 8 * k, suelo], radius=5 * k, fill=SILLA_OSC)
        return
    if tipo in ('silla_sentado', 'silla_detras'):
        q = max(qs, key=lambda q: q['cadera'][1]) if tipo == 'silla_detras' else qs[0]
        hx, hy = q['cadera']
        top = hy + 22 * k
        izq, der = hx - 105 * k, hx + 45 * k
        d.rounded_rectangle([izq, top, der, top + 24 * k], radius=9 * k, fill=SILLA)
        for px in (izq + 14 * k, der - 14 * k):
            d.rounded_rectangle([px - 8 * k, top + 10 * k, px + 8 * k, suelo], radius=6 * k, fill=SILLA_OSC)
        d.rounded_rectangle([izq - 4 * k, top - 190 * k, izq + 18 * k, top + 10 * k], radius=9 * k, fill=SILLA_OSC)
        return
    if tipo == 'silla_apoyo':
        q = qs[0]
        hx = max(q['mano_c'][0], q['mano_l'][0])
        hy = min(q['mano_c'][1], q['mano_l'][1]) if q['mano_c'][0] > q['mano_l'][0] - 5 * k else q['mano_l'][1]
        hy = q['mano_c'][1] if q['mano_c'][0] >= q['mano_l'][0] else q['mano_l'][1]
        x = hx + 8 * k
        asiento = suelo - 150 * k
        d.rounded_rectangle([x - 6 * k, hy - 8 * k, x + 16 * k, asiento + 10 * k], radius=8 * k, fill=SILLA_OSC)
        d.rounded_rectangle([x - 6 * k, asiento, x + 140 * k, asiento + 24 * k], radius=9 * k, fill=SILLA)
        for px in (x + 6 * k, x + 126 * k):
            d.rounded_rectangle([px - 8 * k, asiento + 10 * k, px + 8 * k, suelo], radius=6 * k, fill=SILLA_OSC)


def escena(e, pose, tiempo, W, H, rotulo, chip=None, con_textos=True):
    im = Image.new('RGB', (W * S, H * S), BG)
    d = ImageDraw.Draw(im)
    k = S * W / 1080
    d.ellipse([W * S * 0.5 - 430 * k, H * S * 0.30, W * S * 0.5 + 430 * k, H * S * 0.30 + 860 * k], fill=LEAF)
    d.ellipse([W * S * 0.78, -160 * k, W * S * 0.78 + 380 * k, 220 * k], fill=LEMON_SOFT)
    suelo = H * S - (330 if con_textos else 150) * k
    cx = centro(e, k, suelo, W)
    d.rounded_rectangle([W * S * 0.08, suelo + 8 * k, W * S * 0.92, suelo + 16 * k], radius=4 * k, fill=LINE)
    accesorio(d, e, k, suelo, cx, tiempo)
    dibujar(d, pose, e['vista'], k, suelo, cx, pesas=e.get('accesorio') == 'pesas', ancla=ancla_de(e))
    if con_textos:
        et = f"{TIPO[e['tipo']]} · {MATERIAL[e.get('material')]}"
        f = SEMI(int(26 * k))
        w = d.textlength(et, font=f)
        d.rounded_rectangle([W * S / 2 - w / 2 - 24 * k, 70 * k, W * S / 2 + w / 2 + 24 * k, 122 * k], radius=26 * k, fill=LEAF)
        d.text((W * S / 2, 96 * k), et, font=f, fill=OLIVE, anchor='mm')
        nombre = e['nombre']
        ft = TIT(int(64 * k))
        while d.textlength(nombre, font=ft) > W * S - 140 * k and ft.size > 30:
            ft = TIT(ft.size - 4)
        d.text((W * S / 2, 146 * k), nombre, font=ft, fill=INK, anchor='ma')
        if chip:
            f2 = TIT(int(32 * k))
            w2 = d.textlength(chip, font=f2)
            d.rounded_rectangle([W * S - 70 * k - w2 - 44 * k, 236 * k, W * S - 70 * k, 236 * k + 60 * k], radius=30 * k, fill=LEMON)
            d.text((W * S - 70 * k - w2 / 2 - 22 * k, 236 * k + 30 * k), chip, font=f2, fill=INK, anchor='mm')
        if rotulo:
            f3 = SEMI(int(36 * k))
            while d.textlength(rotulo, font=f3) > W * S - 220 * k and f3.size > 20:
                f3 = SEMI(f3.size - 2)
            caja = [80 * k, H * S - 270 * k, W * S - 80 * k, H * S - 120 * k]
            d.rounded_rectangle(caja, radius=36 * k, fill='#FFFFFF', outline=LINE, width=int(3 * k))
            d.text((W * S / 2, (caja[1] + caja[3]) / 2), rotulo, font=f3, fill=INK, anchor='mm')
    return im.resize((W, H), Image.LANCZOS)


def dosis_texto(e):
    d = e['dosis']
    base = f"{d['reps']} repeticiones" if 'reps' in d else (f"{d['segundos'] // 60} minutos" if d['segundos'] >= 120 else f"{d['segundos']} segundos")
    return base + (' por lado' if d.get('lados') else '')


def tarjeta(W, H, titulo, texto, fondo=LEAF):
    im = Image.new('RGB', (W * S, H * S), BG)
    d = ImageDraw.Draw(im)
    k = S * W / 1080
    d.rounded_rectangle([90 * k, H * S * 0.26, W * S - 90 * k, H * S * 0.74], radius=48 * k, fill=fondo)
    d.text((W * S / 2, H * S * 0.31), titulo, font=TIT(int(56 * k)), fill=OLIVE_INK, anchor='ma')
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
    y = H * S * 0.31 + 110 * k
    for l in lineas:
        d.text((W * S / 2, y), l, font=f, fill=INK, anchor='ma')
        y += 54 * k
    return im.resize((W, H), Image.LANCZOS)


def final(W, H):
    im = Image.new('RGB', (W * S, H * S), OLIVE)
    d = ImageDraw.Draw(im)
    k = S * W / 1080
    d.text((W * S / 2, H * S * 0.40), 'yococino', font=TIT(int(110 * k)), fill='#FFFFFF', anchor='ma')
    d.text((W * S / 2, H * S * 0.40 + 150 * k), 'Come bien. Muévete a tu ritmo.', font=MED(int(40 * k)), fill=LEMON_SOFT, anchor='ma')
    return im.resize((W, H), Image.LANCZOS)


def generar(e):
    tramos, total = linea_tiempo(e)
    # GIF: un ciclo (o 4 s si es un ejercicio de aguantar), 480 px, sin textos grandes
    W = 480
    fps = 15
    dur = max(total, 2.0) if total > 0.5 else 2.0
    ciclos = max(1, round(4 / dur)) if dur < 2 else 1
    frames = []
    for i in range(int(dur * ciclos * fps)):
        pose, rot = pose_en(tramos, total, i / fps)
        frames.append(escena(e, pose, i / fps, W, W, rot))
    pal = [f.convert('P', palette=Image.ADAPTIVE, colors=48) for f in frames]
    pal[0].save(WEB / f"{e['id']}.gif", save_all=True, append_images=pal[1:], duration=int(1000 / fps), loop=0, disposal=2, optimize=False)
    frames[0].convert('RGB').save(WEB / f"{e['id']}.jpg", quality=86)

    # Vídeo: postura inicial, 3 ciclos (o 9 s), dosis, consejo y cierre. 720 px.
    W = H = 720
    fps = 24
    salida = WEB / f"{e['id']}.mp4"
    p = subprocess.Popen(
        ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(fps), '-i', '-',
         '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '23', '-movflags', '+faststart', str(salida)],
        stdin=subprocess.PIPE,
    )
    chip = dosis_texto(e)

    def escribir(im, n):
        b = im.tobytes()
        for _ in range(n):
            p.stdin.write(b)

    pose0, _ = pose_en(tramos, total, 0)
    escribir(escena(e, pose0, 0, W, H, e['pasos'][0], chip), int(2.0 * fps))
    largo = max(3 * total, 9.0) if 'segundos' in e['dosis'] else 3 * total
    for i in range(int(largo * fps)):
        pose, rot = pose_en(tramos, total, i / fps)
        escribir(escena(e, pose, i / fps, W, H, rot, chip), 1)
    pose_fin, _ = pose_en(tramos, total, largo)
    escribir(escena(e, pose_fin, largo, W, H, f'Haz {chip} a tu ritmo', chip), int(1.6 * fps))
    escribir(tarjeta(W, H, 'Consejo', e['consejo']), int(3.4 * fps))
    escribir(final(W, H), int(1.6 * fps))
    p.stdin.close()
    p.wait()


def muestra():
    """Hoja con todas las posturas clave, para revisar."""
    W = 300
    filas = []
    for e in EJERCICIOS:
        poses = [c[0] for c in e['claves']][:6]
        fila = Image.new('RGB', (W * 6, W), BG)
        for i, pose in enumerate(poses):
            fila.paste(escena(e, pose, 0, W, W, None, con_textos=False), (i * W, 0))
        ImageDraw.Draw(fila).text((8, 8), e['id'], font=SEMI(18), fill=INK)
        filas.append(fila)
    hoja = Image.new('RGB', (W * 6, W * len(filas)), BG)
    for i, f in enumerate(filas):
        hoja.paste(f, (0, i * W))
    hoja.save('/tmp/muestra_ejercicios.png')


def catalogo_ts():
    datos = [
        {k: e[k] for k in ('id', 'nombre', 'tipo', 'lugares', 'niveles', 'impacto', 'material', 'dosis', 'pasos', 'consejo')} | {'edadMax': e['edad_max']}
        for e in EJERCICIOS
    ]
    TS.parent.mkdir(parents=True, exist_ok=True)
    TS.write_text(
        '// Generado por redes/ejercicios/generar.py a partir de catalogo.py: no editar a mano.\n'
        '// Vídeos, GIF y portadas en https://yococino.app/ejercicios/<id>.(mp4|gif|jpg).\n'
        "import type { Ejercicio } from './tipos';\n\n"
        f'export const EJERCICIOS: Ejercicio[] = {json.dumps(datos, ensure_ascii=False, indent=2)};\n'
    )


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if '--muestra' in sys.argv:
        muestra()
        sys.exit(0)
    WEB.mkdir(parents=True, exist_ok=True)
    for e in EJERCICIOS:
        if args and e['id'] not in args:
            continue
        generar(e)
        print('hecho', e['id'], flush=True)
    catalogo_ts()
