# Pantallas de la app (versión 1.2) dibujadas para los vídeos de novedades, con el mismo estilo que las
# capturas reales (crema, verde oliva, tarjetas blancas). Tamaño de captura: 1283 px de ancho (3x).
# Cada función devuelve una imagen RGB de 1283 x 2213 con la barra de pestañas de la app abajo.
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
CAP = RAIZ / 'tienda' / 'capturas-originales'
EJ = RAIZ / 'web' / 'ejercicios'
W, H, S = 1283, 2213, 3
F = '/usr/share/fonts/opentype/inter/'
_f = {}

def fuente(pt, peso='r'):
    k = (pt, peso)
    if k not in _f:
        nombre = {'r': 'Inter-Regular.otf', 'm': 'Inter-Medium.otf', 's': 'Inter-SemiBold.otf', 'b': 'Inter-Bold.otf', 'x': 'Inter-ExtraBold.otf'}[peso]
        _f[k] = ImageFont.truetype(F + nombre, int(pt * S))
    return _f[k]

hexa = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
C = {k: hexa(v) for k, v in dict(
    bg='#FBFAF6', surface='#FFFFFF', ink='#1D2A23', ink2='#4A564F', muted='#7C857F', line='#ECE9E0', olive='#4D6B3C',
    oliveInk='#3C5530', leaf='#E6EDDC', leafSoft='#F2F5EC', lemon='#EFC94C', lemonSoft='#FBF1CC', rose='#C2614F').items()}

def px(v):
    return int(v * S)

def envolver(d, texto, fnt, ancho):
    lineas, actual = [], ''
    for p in texto.split():
        prueba = (actual + ' ' + p).strip()
        if d.textlength(prueba, font=fnt) <= ancho:
            actual = prueba
        else:
            lineas.append(actual)
            actual = p
    if actual:
        lineas.append(actual)
    return lineas

def parrafo(d, x, y, texto, fnt, color, ancho, inter=1.38, tachado=False):
    alto = fnt.size * inter
    for i, l in enumerate(envolver(d, texto, fnt, ancho)):
        d.text((x, y + i * alto), l, font=fnt, fill=color)
        if tachado:
            w = d.textlength(l, font=fnt)
            yy = y + i * alto + fnt.size * 0.62
            d.line((x, yy, x + w, yy), fill=color, width=max(2, fnt.size // 14))
    return y + len(envolver(d, texto, fnt, ancho)) * alto

def tarjeta(im, caja, color=C['surface'], r=22, sombra=True):
    d = ImageDraw.Draw(im)
    x0, y0, x1, y1 = caja
    if sombra:
        d.rounded_rectangle((x0, y0 + px(3), x1, y1 + px(4)), px(r), fill=(238, 236, 229))
    d.rounded_rectangle(caja, px(r), fill=color)

def pastilla(d, x, y, texto, fnt, fondo, color, padx=12, pady=7, borde=None):
    w = d.textlength(texto, font=fnt)
    caja = (x, y, x + w + px(padx * 2), y + fnt.size + px(pady * 2))
    d.rounded_rectangle(caja, (caja[3] - caja[1]) // 2, fill=fondo, outline=borde, width=px(1.3) if borde else 0)
    d.text((x + px(padx), y + px(pady) - fnt.size * 0.08), texto, font=fnt, fill=color)
    return caja

_foto = {}

def foto(n, caja_rec, tam):
    """Recorte de una foto de plato de las capturas reales."""
    k = (n, caja_rec, tam)
    if k not in _foto:
        im = Image.open(CAP / f'{n}.jpg').convert('RGB').crop(caja_rec)
        w, h = im.size
        lado = min(w, h)
        im = im.crop(((w - lado) // 2, (h - lado) // 2, (w - lado) // 2 + lado, (h - lado) // 2 + lado))
        _foto[k] = im.resize((tam, tam), Image.LANCZOS)
    return _foto[k]

def miniatura(im, n, caja_rec, x, y, lado, r=16):
    f = foto(n, caja_rec, lado)
    m = Image.new('L', (lado, lado), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, lado - 1, lado - 1), px(r), fill=255)
    im.paste(f, (int(x), int(y)), m)

# Fotos de platos (recortes de las capturas): (captura, caja)
PLATOS = {
    'tortilla': (1, (60, 300, 840, 900)),
    'potaje': (3, (300, 60, 1000, 700)),
    'tostada': (2, (40, 410, 150, 520)),
    'garbanzos': (2, (40, 520, 150, 640)),
    'pera': (2, (40, 690, 150, 800)),
    'pez': (2, (40, 840, 150, 950)),
    'porridge': (2, (40, 1110, 150, 1220)),
    'pollo': (2, (40, 1260, 150, 1370)),
    'yogur': (2, (40, 1410, 150, 1520)),
    'pita': (6, (40, 850, 200, 1010)),
    'rollitos': (6, (40, 1080, 200, 1240)),
    'crema': (6, (40, 1300, 200, 1420)),
}

# ---------- Barra de pestañas (de la captura real, con la pestaña activa que toque) ----------
_barra = None

def barra(activa=0):
    global _barra
    if _barra is None:
        _barra = Image.open(CAP / '1.jpg').convert('RGB').crop((0, 2008, 1283, 2213))
    b = _barra.copy()
    ancho = W / 5
    out = Image.new('RGB', b.size, (255, 255, 255))
    d = ImageDraw.Draw(out)
    for i in range(5):
        x0, x1 = int(i * ancho), int((i + 1) * ancho)
        tinta = b.crop((x0, 0, x1, b.height)).convert('L').point(lambda v: max(0, min(255, int((232 - v) * 255 / 110))))
        if i == activa:
            d.rounded_rectangle((x0 + 41, 23, x1 - 41, 118), 48, fill=C['leaf'])
        color = C['olive'] if i == activa else (130, 135, 131)
        capa = Image.new('RGB', (x1 - x0, b.height), color)
        out.paste(capa, (x0, 0), tinta)
    d.line((0, 0, W, 0), fill=C['line'], width=2)
    return out

def pantalla(contenido, scroll=0, activa=0):
    """Recorta el contenido largo (scroll) y pone la barra de abajo."""
    alto_util = H - 205
    lienzo = Image.new('RGB', (W, H), C['bg'])
    lienzo.paste(contenido.crop((0, scroll, W, scroll + alto_util)), (0, 0))
    lienzo.paste(barra(activa), (0, alto_util))
    return lienzo

def cabecera(d, y, saludo='Buenas tardes, Lucía', fecha='domingo 13 de diciembre · 0 de 4 comidas hechas'):
    d.text((px(24), y), saludo, font=fuente(30, 'b'), fill=C['ink'])
    d.text((px(24), y + px(44)), fecha, font=fuente(14), fill=C['muted'])
    return y + px(80)

def tarjeta_actividad(im, y, hechas=2, total=3, texto='Hoy: Fuerza suave · 20 min'):
    d = ImageDraw.Draw(im)
    x0, x1 = px(24), W - px(24)
    y1 = y + px(98)
    tarjeta(im, (x0, y, x1, y1), C['leafSoft'], sombra=False)
    d.text((x0 + px(16), y + px(14)), 'Tu actividad esta semana', font=fuente(15, 'b'), fill=C['ink'])
    cuenta = f'{hechas}/{total}'
    d.text((x1 - px(44) - d.textlength(cuenta, font=fuente(14, 'b')), y + px(15)), cuenta, font=fuente(14, 'b'), fill=C['olive'])
    letras = 'LMXJVSD'
    plan = {0, 2, 4}
    hechos = set(sorted(plan)[:hechas])
    for i, l in enumerate(letras):
        cx = x0 + px(16) + i * px(34)
        cy = y + px(42)
        caja = (cx, cy, cx + px(26), cy + px(26))
        if i in hechos:
            d.ellipse(caja, fill=C['olive'])
            d.text((cx + px(13), cy + px(13)), '✓', font=fuente(12, 'b'), fill=(255, 255, 255), anchor='mm')
        else:
            d.ellipse(caja, fill=C['leaf'] if i in plan else C['surface'], outline=C['olive'] if i == 6 else C['line'], width=px(1.5))
            d.text((cx + px(13), cy + px(13)), l, font=fuente(12, 'b'), fill=C['ink2'], anchor='mm')
    d.text((x0 + px(16), y + px(74)), texto, font=fuente(14), fill=C['muted'])
    d.text((x1 - px(26), y + px(36)), '›', font=fuente(26, 'b'), fill=C['olive'])
    return y1

# ---------- Organiza tu semana ----------
SEMANA = [
    ('Hoy', ('Pisto con huevo a la plancha', 'tortilla'), ('Crema de calabaza y zanahoria', 'crema')),
    ('Mañana', ('Lentejas estofadas con verduras', 'potaje'), ('Pez espada con ensalada', 'pez')),
    ('Martes 15', ('Potaje de garbanzos y acelgas', 'garbanzos'), ('Rollitos de pavo con pepino', 'rollitos')),
    ('Miércoles 16', ('Pollo al horno con pisto', 'pollo'), ('Tortilla de pimiento y cebolla', 'tortilla')),
    ('Jueves 17', ('Garbanzos con espinacas', 'garbanzos'), ('Pita integral con pollo', 'pita')),
    ('Viernes 18', ('Arroz con verduras y pollo', 'pollo'), ('Crema de zanahoria', 'crema')),
    ('Sábado 19', ('Potaje de garbanzos y calabaza', 'potaje'), ('Pez espada a la plancha', 'pez')),
]

def inicio_semana(fuera=frozenset(), elegida=None, pulsado=None, con_aprovechar=True, scroll=0):
    """Inicio con «Organiza tu semana» abierta. fuera: {(día, toma)}; elegida: (día, toma) con opciones abiertas;
    pulsado: 0..1 resalte del botón «No como en casa»."""
    im = Image.new('RGB', (W, 4200), C['bg'])
    d = ImageDraw.Draw(im)
    y = cabecera(d, px(18))
    y = tarjeta_actividad(im, y + px(8)) + px(14)
    x0, x1 = px(24), W - px(24)
    ytop = y
    contenido = Image.new('RGB', (x1 - x0, 3600), C['surface'])
    dc = ImageDraw.Draw(contenido)
    pad = px(16)
    yy = pad
    dc.text((pad, yy), 'Organiza tu semana', font=fuente(18, 'x'), fill=C['ink'])
    dc.text((contenido.width - pad - px(16), yy - px(2)), '⌃', font=fuente(20, 'x'), fill=C['olive'])
    total = sum(1 for _ in SEMANA) * 2
    n_fuera = len(fuera)
    resumen = f'{total - n_fuera} en casa' + (f' · {n_fuera} fuera' if n_fuera else '') + ' · 2 para aprovechar'
    dc.text((pad, yy + px(28)), resumen, font=fuente(14), fill=C['muted'])
    yy += px(60)
    yy = parrafo(dc, pad, yy, 'Toca una comida si ese día no comes en casa: no se compra y no cuenta en lo que comes.', fuente(14), C['muted'], contenido.width - 2 * pad, 1.4) + px(10)
    posiciones = {}
    for dia, comida, cena in SEMANA:
        dc.text((pad, yy), dia.upper(), font=fuente(13, 'x'), fill=C['olive'])
        yy += px(24)
        for toma, (plato, img) in (('Comida', comida), ('Cena', cena)):
            es_fuera = (dia, toma) in fuera
            caja = (pad, yy, contenido.width - pad, yy + px(42))
            sel = elegida == (dia, toma)
            dc.rounded_rectangle(caja, px(16), fill=C['bg'], outline=C['olive'] if sel else None, width=px(2) if sel else 0)
            dc.text((pad + px(12), yy + px(13)), toma, font=fuente(13, 'b'), fill=C['muted'])
            t = f'Fuera de casa · {plato}' if es_fuera else plato
            fnt = fuente(15, 's')
            while dc.textlength(t, font=fnt) > contenido.width - pad * 2 - px(100):
                t = t[:-2].rstrip() + '…' if not t.endswith('…') else t[:-2] + '…'
            color = C['muted'] if es_fuera else C['ink']
            dc.text((pad + px(90), yy + px(11)), t, font=fnt, fill=color)
            if es_fuera:
                w = dc.textlength(t, font=fnt)
                dc.line((pad + px(90), yy + px(21), pad + px(90) + w, yy + px(21)), fill=color, width=px(1.2))
            posiciones[(dia, toma)] = yy
            yy += px(48)
            if sel:
                bx = pad
                for i, op in enumerate(['Vuelvo a comer en casa' if es_fuera else 'No como en casa', 'Todo el día fuera', 'Ver receta']):
                    fondo = C['olive'] if (i == 0 and pulsado) else C['leafSoft']
                    color_t = (255, 255, 255) if (i == 0 and pulsado) else C['oliveInk']
                    caja_b = pastilla(dc, bx, yy, op, fuente(14, 'b'), fondo, color_t)
                    bx = caja_b[2] + px(8)
                yy += px(46)
        yy += px(8)
    if con_aprovechar:
        cy0 = yy
        caja = (pad, yy, contenido.width - pad, yy + px(260))
        dc.rounded_rectangle(caja, px(16), fill=C['lemonSoft'])
        dc.text((pad + px(12), yy + px(12)), 'Cocina una vez, come dos', font=fuente(16, 'x'), fill=C['ink'])
        y2 = parrafo(dc, pad + px(12), yy + px(42), 'Hoy: con el pisto, haz el doble de sofrito y guarda la mitad para mañana a mediodía.', fuente(15), C['ink2'], contenido.width - 2 * pad - px(24))
        y2 = parrafo(dc, pad + px(12), y2 + px(8), 'El jueves, al preparar los garbanzos con espinacas, haz el doble de caldo: la mitad te sirve el viernes.', fuente(15), C['ink2'], contenido.width - 2 * pad - px(24))
        dc.text((pad + px(12), y2 + px(8)), '¿Vas a comer en casa el viernes?', font=fuente(16, 'b'), fill=C['ink'])
        by = y2 + px(40)
        mitad = (contenido.width - 2 * pad - px(36)) // 2
        dc.rounded_rectangle((pad + px(12), by, pad + px(12) + mitad, by + px(46)), px(23), fill=C['olive'])
        dc.text((pad + px(12) + mitad / 2, by + px(23)), 'Sí', font=fuente(16, 'b'), fill=(255, 255, 255), anchor='mm')
        dc.rounded_rectangle((pad + px(24) + mitad, by, pad + px(24) + 2 * mitad, by + px(46)), px(23), fill=C['leaf'])
        dc.text((pad + px(24) + mitad * 1.5, by + px(23)), 'No', font=fuente(16, 'b'), fill=C['oliveInk'], anchor='mm')
        dc.rounded_rectangle((pad, cy0, contenido.width - pad, by + px(62)), px(16), outline=None)
        yy = by + px(62)
        posiciones['aprovechar'] = cy0
    alto = yy + pad
    tarjeta(im, (x0, ytop, x1, ytop + alto))
    m = Image.new('L', (contenido.width, alto), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, contenido.width - 1, alto - 1), px(22), fill=255)
    im.paste(contenido.crop((0, 0, contenido.width, alto)), (x0, ytop), m)
    pos = {k: ytop + v for k, v in posiciones.items()}
    return pantalla(im, scroll), pos

# ---------- Receta: pasos con recordatorios ----------
def receta_pasos(cual='origen', aparece=1.0):
    im = Image.new('RGB', (W, 3000), C['bg'])
    d = ImageDraw.Draw(im)
    x0, x1 = px(24), W - px(24)
    # cabecera con foto
    fot = foto(*PLATOS['tortilla' if cual == 'origen' else 'potaje'], W).resize((W, W), Image.LANCZOS).crop((0, 140, W, 140 + px(190)))
    im.paste(fot, (0, 0))
    y = px(170)
    d.rounded_rectangle((0, y, W, y + px(400)), px(28), fill=C['bg'])
    y += px(26)
    nombre = 'Pisto con huevo a la plancha' if cual == 'origen' else 'Lentejas estofadas con verduras'
    d.text((x0, y), nombre, font=fuente(24, 'b'), fill=C['ink'])
    y += px(44)
    aviso = ('Haz el doble de sofrito y guarda la mitad en un táper en la nevera para mañana a mediodía (Lentejas estofadas). Las cantidades ya están dobladas.'
             if cual == 'origen' else 'Antes de empezar, saca de la nevera el sofrito que hiciste ayer: esa parte de la receta ya la tienes hecha.')
    alto_av = px(18) + len(envolver(d, aviso, fuente(15), x1 - x0 - px(40))) * fuente(15).size * 1.38 + px(18)
    d.rounded_rectangle((x0, y, x1, y + alto_av), px(16), fill=C['leafSoft'])
    d.rounded_rectangle((x0, y, x0 + px(5), y + alto_av), px(3), fill=C['olive'])
    parrafo(d, x0 + px(20), y + px(18), aviso, fuente(15), C['oliveInk'], x1 - x0 - px(40))
    y += alto_av + px(22)
    d.text((x0, y), 'Preparación', font=fuente(20, 'b'), fill=C['ink'])
    y += px(40)
    if cual == 'origen':
        pasos = [
            ('Lava las verduras y córtalas en dados medianos.', 'Calabacín: 1 (200 g)  ·  Berenjena: ½ (150 g)', None),
            ('Pica la cebolla, el pimiento y el ajo, y sofríelos 10 minutos a fuego medio con el aceite.', 'Cebolla: 2 (300 g)  ·  Pimiento rojo: 2 (300 g)  ·  Ajo: 4 dientes', 'Antes de seguir, separa la mitad del sofrito en un táper para mañana a mediodía.'),
            ('Añade el calabacín y la berenjena y cocina 15 minutos.', None, None),
        ]
    else:
        pasos = [
            ('Pon en la olla el sofrito de cebolla, pimiento y ajo con un poco de aceite.', 'Cebolla: ya lo tienes  ·  Pimiento: ya lo tienes', 'Esto ya lo tienes: usa el sofrito que guardaste ayer a mediodía.'),
            ('Añade las lentejas, la zanahoria y el agua, y cuece 35 minutos a fuego suave.', 'Lentejas: 80 g  ·  Zanahoria: 1 (100 g)', None),
        ]
    for i, (texto, cant, nota) in enumerate(pasos):
        fnt = fuente(17)
        lineas = envolver(d, texto, fnt, x1 - x0 - px(110))
        alto = px(20) + len(lineas) * fnt.size * 1.35
        if cant:
            alto += px(8) + len(envolver(d, cant, fuente(13, 's'), x1 - x0 - px(110))) * fuente(13).size * 1.4
        if nota:
            n_l = envolver(d, nota, fuente(14, 'b'), x1 - x0 - px(130))
            alto += px(14) + px(12) + len(n_l) * fuente(14).size * 1.4
        alto += px(20)
        tarjeta(im, (x0, y, x1, y + alto))
        d.text((x0 + px(16), y + px(18)), 'Paso', font=fuente(11, 'b'), fill=C['muted'])
        d.text((x0 + px(16), y + px(32)), str(i + 1), font=fuente(24, 'b'), fill=C['ink'])
        d.rounded_rectangle((x1 - px(40), y + px(20), x1 - px(16), y + px(44)), px(6), outline=(200, 200, 195), width=px(1.5))
        yy = parrafo(d, x0 + px(62), y + px(18), texto, fnt, C['ink'], x1 - x0 - px(110), 1.35)
        if cant:
            yy = parrafo(d, x0 + px(62), yy + px(6), cant, fuente(13, 's'), C['olive'], x1 - x0 - px(110), 1.4)
        if nota:
            n_l = envolver(d, nota, fuente(14, 'b'), x1 - x0 - px(130))
            nh = px(12) + len(n_l) * fuente(14).size * 1.4 + px(10)
            k = aparece
            col = tuple(int(C['bg'][j] + (C['lemonSoft'][j] - C['bg'][j]) * k) for j in range(3))
            tcol = tuple(int(255 + (C['oliveInk'][j] - 255) * k) for j in range(3))
            d.rounded_rectangle((x0 + px(62), yy + px(10), x1 - px(16), yy + px(10) + nh), px(10), fill=col)
            parrafo(d, x0 + px(72), yy + px(16), nota, fuente(14, 'b'), tcol, x1 - x0 - px(130), 1.4)
        y += alto + px(14)
    return pantalla(im, 0, 0)

# ---------- Actividad ----------
def inicio_actividad(resalte=0.0):
    im = Image.new('RGB', (W, 3000), C['bg'])
    d = ImageDraw.Draw(im)
    y = cabecera(d, px(18))
    yy = tarjeta_actividad(im, y + px(8))
    if resalte:
        d.rounded_rectangle((px(24) - px(3), y + px(5), W - px(24) + px(3), yy + px(3)), px(24), outline=C['olive'] + (0,), width=int(px(3) * resalte))
    y = yy + px(14)
    # comida de ahora (como en la captura real)
    real = Image.open(CAP / '1.jpg').convert('RGB').crop((0, 220, 1283, 1180))
    im.paste(real, (0, y))
    return pantalla(im)

def encuesta_actividad(dias=3, lugar=0, nivel=1):
    im = Image.new('RGB', (W, 3000), C['bg'])
    d = ImageDraw.Draw(im)
    x0, x1 = px(24), W - px(24)
    y = px(20)
    d.rounded_rectangle((x0, y, x1, y + px(6)), px(3), fill=C['line'])
    d.rounded_rectangle((x0, y, x0 + (x1 - x0) * 5 // 7, y + px(6)), px(3), fill=C['olive'])
    y += px(30)
    d.text((x0, y), 'Tu actividad', font=fuente(30, 'b'), fill=C['ink'])
    y = parrafo(d, x0, y + px(46), 'Para el menú y para tu plan de ejercicio. Puedes cambiarlo cuando quieras en Perfil.', fuente(16), C['ink2'], x1 - x0) + px(24)
    def grupo(titulo, opciones, sel, y, por_fila=None):
        d.text((x0, y), titulo, font=fuente(17, 'b'), fill=C['ink'])
        y += px(36)
        bx = x0
        for i, o in enumerate(opciones):
            fnt = fuente(16, 's')
            w = d.textlength(o, font=fnt) + px(36)
            if bx + w > x1:
                bx, y = x0, y + px(56)
            activo = i == sel
            d.rounded_rectangle((bx, y, bx + w, y + px(46)), px(23), fill=C['ink'] if activo else C['surface'], outline=None if activo else C['line'], width=px(1.5))
            d.text((bx + w / 2, y + px(23)), ('✓ ' if activo else '') + o, font=fnt, fill=(255, 255, 255) if activo else C['ink'], anchor='mm')
            bx += w + px(10)
        return y + px(76)
    y = grupo('¿Cuántos días a la semana quieres moverte?', ['De momento no', '1', '2', '3', '4', '5', '6'], dias, y)
    y = grupo('¿Dónde?', ['En casa', 'En el gimnasio', 'Fuera (caminar, correr)'], lugar, y)
    y = grupo('¿Qué nivel?', ['Solo moverme un poco', 'Suave', 'Medio', 'Intenso'], nivel, y)
    tarjeta(im, (x0, y, x1, y + px(84)), C['leafSoft'], sombra=False)
    parrafo(d, x0 + px(16), y + px(16), 'Adaptamos los ejercicios a tu edad: con 55 años o más, sin saltos ni impacto.', fuente(15), C['oliveInk'], x1 - x0 - px(32))
    y += px(110)
    d.rounded_rectangle((x0, y, x1, y + px(56)), px(28), fill=C['olive'])
    d.text((W / 2, y + px(28)), 'Seguir', font=fuente(18, 'b'), fill=(255, 255, 255), anchor='mm')
    out = Image.new('RGB', (W, H), C['bg'])
    out.paste(im.crop((0, 0, W, H)), (0, 0))
    return out

_gif = {}

def fotograma_ejercicio(ejercicio, t, lado):
    if ejercicio not in _gif:
        g = Image.open(EJ / f'{ejercicio}.gif')
        frames = []
        try:
            while True:
                frames.append(g.convert('RGB').copy())
                g.seek(g.tell() + 1)
        except EOFError:
            pass
        _gif[ejercicio] = frames
    fr = _gif[ejercicio]
    return fr[int(t * 15) % len(fr)].resize((lado, lado), Image.LANCZOS)

def sesion(t=0.0, ejercicio='sentadilla-silla', nombre='Sentadilla a la silla', dosis='3 series de 10', marcada=False):
    im = Image.new('RGB', (W, 3200), C['bg'])
    d = ImageDraw.Draw(im)
    x0, x1 = px(24), W - px(24)
    y = px(16)
    d.ellipse((x0, y, x0 + px(40), y + px(40)), fill=C['surface'], outline=C['line'], width=px(1))
    d.text((x0 + px(20), y + px(19)), '‹', font=fuente(24, 'b'), fill=C['ink'], anchor='mm')
    y += px(58)
    d.text((x0, y), 'LUNES 14', font=fuente(12, 'x'), fill=C['olive'])
    d.text((x0, y + px(20)), 'Fuerza suave', font=fuente(30, 'b'), fill=C['ink'])
    d.text((x0, y + px(64)), 'Unos 20 minutos · 4 ejercicios · descansa un poco entre series', font=fuente(15), fill=C['ink2'])
    y += px(104)
    lado = x1 - x0
    alto = lado + px(250)
    tarjeta(im, (x0, y, x1, y + alto))
    g = fotograma_ejercicio(ejercicio, t, lado)
    m = Image.new('L', (lado, lado), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, lado - 1, lado + px(40)), px(22), fill=255)
    im.paste(g, (x0, y), m)
    yy = y + lado + px(16)
    d.text((x0 + px(16), yy), '1', font=fuente(13, 'x'), fill=C['muted'])
    d.text((x0 + px(16), yy + px(20)), nombre, font=fuente(20, 'x'), fill=C['ink'])
    pastilla(d, x0 + px(16), yy + px(54), dosis, fuente(14, 'b'), C['lemonSoft'], C['ink'])
    parrafo(d, x0 + px(16), yy + px(96), '• Siéntate al borde de la silla y levántate sin usar las manos.', fuente(15), C['ink2'], lado - px(32))
    pastilla(d, x0 + px(16), yy + px(180), '▶ Ver vídeo explicativo', fuente(14, 'b'), C['leafSoft'], C['oliveInk'], padx=14, pady=8)
    return pantalla(im, 0, 0)

def actividad(t=0.0, logros_k=1.0):
    im = Image.new('RGB', (W, 3200), C['bg'])
    d = ImageDraw.Draw(im)
    x0, x1 = px(24), W - px(24)
    y = px(16)
    d.ellipse((x0, y, x0 + px(40), y + px(40)), fill=C['surface'], outline=C['line'], width=px(1))
    d.text((x0 + px(20), y + px(19)), '‹', font=fuente(24, 'b'), fill=C['ink'], anchor='mm')
    y += px(58)
    d.text((x0, y), 'Tu actividad', font=fuente(30, 'b'), fill=C['ink'])
    y += px(56)
    tarjeta(im, (x0, y, x1, y + px(150)), C['lemonSoft'], sombra=False)
    d.text((x0 + px(16), y + px(14)), 'Reto de la semana', font=fuente(13, 'x'), fill=C['olive'])
    d.text((x0 + px(16), y + px(36)), 'Camina 3 días, 25 minutos', font=fuente(20, 'x'), fill=C['ink'])
    prog = 2 / 3 * min(1, t / 1.2)
    d.rounded_rectangle((x0 + px(16), y + px(80), x1 - px(16), y + px(94)), px(7), fill=(255, 255, 255))
    d.rounded_rectangle((x0 + px(16), y + px(80), x0 + px(16) + (x1 - x0 - px(32)) * prog, y + px(94)), px(7), fill=C['olive'])
    d.text((x0 + px(16), y + px(108)), '2 de 3 días · ¡vas genial!', font=fuente(14), fill=C['ink2'])
    y += px(176)
    d.text((x0, y), 'Tus logros', font=fuente(20, 'b'), fill=C['ink'])
    y += px(40)
    logros = [('1', 'Primera sesión', True), ('7', 'Semana completa', True), ('5', '5 sesiones', True), ('4', 'Racha de 4 semanas', False), ('10', '10 sesiones', False), ('25', '25 sesiones', False)]
    cw = (x1 - x0 - px(20)) / 3
    for i, (n, nombre, ok) in enumerate(logros):
        cx = x0 + (i % 3) * (cw + px(10))
        cy = y + (i // 3) * px(150)
        k = max(0.0, min(1.0, (logros_k * 6 - i)))
        tarjeta(im, (cx, cy, cx + cw, cy + px(138)), C['surface'] if ok else C['leafSoft'], sombra=ok)
        r = px(28) * (0.6 + 0.4 * k if ok else 1)
        ccx, ccy = cx + cw / 2, cy + px(46)
        d.ellipse((ccx - r, ccy - r, ccx + r, ccy + r), fill=C['lemon'] if ok else C['line'])
        d.text((ccx, ccy), n, font=fuente(18, 'x'), fill=C['ink'] if ok else C['muted'], anchor='mm')
        for j, l in enumerate(envolver(d, nombre, fuente(13, 'b'), cw - px(16))):
            d.text((ccx, cy + px(88) + j * px(18)), l, font=fuente(13, 'b'), fill=C['ink'] if ok else C['muted'], anchor='ma')
    return pantalla(im, 0, 0)

def progreso(t=0.0):
    im = Image.new('RGB', (W, 3200), C['bg'])
    d = ImageDraw.Draw(im)
    x0, x1 = px(24), W - px(24)
    y = px(18)
    d.text((x0, y), 'Tu progreso', font=fuente(30, 'b'), fill=C['ink'])
    y += px(62)
    # Peso
    tarjeta(im, (x0, y, x1, y + px(250)))
    d.text((x0 + px(16), y + px(16)), 'Peso', font=fuente(18, 'x'), fill=C['ink'])
    d.text((x1 - px(16), y + px(18)), '−2,4 kg', font=fuente(16, 'b'), fill=C['olive'], anchor='ra')
    pesos = [78.4, 78.1, 77.9, 77.6, 77.4, 77.0, 76.8, 76.3, 76.0]
    gx0, gx1, gy0, gy1 = x0 + px(20), x1 - px(20), y + px(66), y + px(220)
    n = len(pesos)
    vis = max(2, int(2 + (n - 2) * min(1, t / 1.4)))
    puntos = [(gx0 + (gx1 - gx0) * i / (n - 1), gy0 + (gy1 - gy0) * (78.6 - p) / 2.8) for i, p in enumerate(pesos)]
    for yl in range(3):
        yy = gy0 + (gy1 - gy0) * yl / 2
        d.line((gx0, yy, gx1, yy), fill=C['line'], width=px(1))
    d.line(puntos[:vis], fill=C['olive'], width=px(3), joint='curve')
    for p in puntos[:vis]:
        d.ellipse((p[0] - px(5), p[1] - px(5), p[0] + px(5), p[1] + px(5)), fill=C['olive'])
    y += px(274)
    # Actividad
    tarjeta(im, (x0, y, x1, y + px(260)))
    d.text((x0 + px(16), y + px(16)), 'Tu actividad', font=fuente(18, 'x'), fill=C['ink'])
    d.text((x1 - px(16), y + px(18)), 'Ver ›', font=fuente(14, 'b'), fill=C['olive'], anchor='ra')
    sem = [1, 2, 2, 3, 2, 3, 3, 2]
    bw = (x1 - x0 - px(32) - px(7 * 10)) / 8
    base = y + px(170)
    for i, v in enumerate(sem):
        bx = x0 + px(16) + i * (bw + px(10))
        d.rounded_rectangle((bx + bw * 0.15, base - px(100), bx + bw * 0.85, base), px(6), fill=C['leafSoft'])
        h = px(100) * v / 3 * min(1, max(0, t * 1.5 - i * 0.12))
        if h > px(6):
            d.rounded_rectangle((bx + bw * 0.15, base - h, bx + bw * 0.85, base), px(6), fill=C['lemon'] if i == 7 else C['olive'])
        d.text((bx + bw / 2, base + px(8)), str(v), font=fuente(12, 'b'), fill=C['ink2'], anchor='ma')
    d.text((x0 + px(16), y + px(206)), 'Sesiones por semana (las últimas 8) · 410 minutos en total', font=fuente(13), fill=C['muted'])
    return pantalla(im, 0, 3)
