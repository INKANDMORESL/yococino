# Muñeco articulado para las animaciones de ejercicios de Yococino (estilo plano, colores de la app).
# Una postura es un diccionario de ángulos en grados; se interpolan entre posturas clave.
#
# Vista «lado» (mira a la derecha): ángulos medidos desde «hacia abajo»; positivo = hacia delante (derecha).
#   t: tronco desde la cadera (0 = vertical hacia arriba; 90 = tumbado mirando abajo, tronco hacia la derecha).
#   hc/hl: brazo cercano / lejano (hombro); cc/cl: flexión del codo (el antebrazo sigue girando hacia delante).
#   pc/pl: muslo cercano / lejano (cadera); rc/rl: flexión de rodilla (la tibia gira hacia atrás).
#   tc/tl: pie (0 = plano).
# Vista «frente»: hc/hl = brazo derecho/izquierdo de la imagen (positivo = hacia fuera); pc/pl igual con las piernas.
#   t: inclinación lateral del tronco.
# x, y: desplazamiento de la cadera (la figura se apoya sola en el suelo por su punto más bajo).
import math
from PIL import Image, ImageDraw, ImageFont

F = '/usr/share/fonts/opentype/inter/'
TIT = lambda t: ImageFont.truetype(F + 'InterDisplay-ExtraBold.otf', t)
MED = lambda t: ImageFont.truetype(F + 'Inter-Medium.otf', t)
SEMI = lambda t: ImageFont.truetype(F + 'Inter-SemiBold.otf', t)

BG = '#FBFAF6'; INK = '#1D2A23'; INK2 = '#4A564F'; OLIVE = '#4D6B3C'; OLIVE_INK = '#3C5530'; OLIVE_OSC = '#3F5A31'
LEAF = '#F2F5EC'; LEMON = '#EFC94C'; LEMON_SOFT = '#FBF1CC'; LINE = '#E6E2D6'; MUTED = '#7A847E'
PIEL = '#E8B994'; PIEL_OSC = '#D9A57F'; PELO = '#3B2F28'; PANT = '#2F3E36'; PANT_OSC = '#24302A'
SILLA = '#C9A27A'; SILLA_OSC = '#A7825C'; ESTERILLA = '#CFDCC1'; PESA = '#55605A'; PARED = '#EDE6D8'

L = dict(tronco=150, cuello=16, cabeza=34, brazo=72, antebrazo=64, muslo=104, tibia=100, pie=40, hombros=46, caderas=30)
G = dict(tronco=64, brazo=28, mano=24, muslo=40, tibia=34, pie=24)


def rad(a):
    return math.radians(a)


def suma(p, ang, largo):
    return (p[0] + largo * math.sin(rad(ang)), p[1] + largo * math.cos(rad(ang)))


def palo(d, a, b, w, color):
    d.line([a, b], fill=color, width=max(1, int(w)))
    r = w / 2
    for p in (a, b):
        d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=color)


def puntos(p, vista, k):
    """Posiciones de las articulaciones con la cadera en (0, 0)."""
    g = lambda c, v=0.0: p.get(c, v)
    cad = (0.0, 0.0)
    t = g('t')
    hombro = (cad[0] + L['tronco'] * k * math.sin(rad(t)), cad[1] - L['tronco'] * k * math.cos(rad(t)))
    cuello = (hombro[0] + L['cuello'] * k * math.sin(rad(t)), hombro[1] - L['cuello'] * k * math.cos(rad(t)))
    cabeza = (cuello[0] + L['cabeza'] * k * math.sin(rad(t)), cuello[1] - L['cabeza'] * k * math.cos(rad(t)))
    res = {'cadera': cad, 'hombro': hombro, 'cabeza': cabeza}
    for lado in ('c', 'l'):
        if vista == 'lado':
            h0, c0 = hombro, cad
            sa = g('h' + lado); sc = sa + g('c' + lado)
            sp = g('p' + lado); sr = sp - g('r' + lado)
        else:
            sgn = -1 if lado == 'c' else 1
            perp = (math.cos(rad(t)), math.sin(rad(t)))
            h0 = (hombro[0] + sgn * L['hombros'] * k * perp[0], hombro[1] + sgn * L['hombros'] * k * perp[1])
            c0 = (cad[0] + sgn * L['caderas'] * k, cad[1])
            sa = sgn * g('h' + lado) + t; sc = sa + sgn * g('c' + lado)
            sp = sgn * g('p' + lado); sr = sp - sgn * g('r' + lado)
        codo = suma(h0, sa, L['brazo'] * k)
        mano = suma(codo, sc, L['antebrazo'] * k)
        rod = suma(c0, sp, L['muslo'] * k)
        tob = suma(rod, sr, L['tibia'] * k)
        if vista == 'lado':
            punta = suma(tob, sr + 90 - g('t' + lado), L['pie'] * k)
        else:
            punta = (tob[0] + (-1 if lado == 'c' else 1) * 14 * k, tob[1] + 6 * k)
        res.update({f'h_{lado}': h0, f'codo_{lado}': codo, f'mano_{lado}': mano, f'c_{lado}': c0, f'rod_{lado}': rod, f'tob_{lado}': tob, f'punta_{lado}': punta})
    return res


def colocar(p, vista, k, suelo, cx, ancla='cadera'):
    """Coloca la figura apoyada en el suelo por su punto más bajo. En horizontal, el punto «ancla» (la cadera
    o un tobillo, que no se mueve en el ejercicio) queda en cx."""
    pts = puntos(p, vista, k)
    bajo = max(v[1] for v in pts.values())
    margen = G['pie'] * k / 2
    dx = cx - pts[ancla][0] + p.get('x', 0) * k
    dy = suelo - bajo - margen + p.get('y', 0) * k
    return {n: (v[0] + dx, v[1] + dy) for n, v in pts.items()}


def mancuerna(d, mano, ang, k):
    # Barra perpendicular al antebrazo con dos discos.
    a = rad(ang + 90)
    v = (math.sin(a), math.cos(a))
    p1 = (mano[0] - 26 * k * v[0], mano[1] - 26 * k * v[1]); p2 = (mano[0] + 26 * k * v[0], mano[1] + 26 * k * v[1])
    d.line([p1, p2], fill=PESA, width=int(9 * k))
    for q in (p1, p2):
        d.ellipse([q[0] - 13 * k, q[1] - 13 * k, q[0] + 13 * k, q[1] + 13 * k], fill=PESA)


def dibujar(d, p, vista, k, suelo, cx, pesas=False, ancla='cadera'):
    q = colocar(p, vista, k, suelo, cx, ancla)
    t = p.get('t', 0)

    def pierna(lado, osc):
        palo(d, q[f'c_{lado}'], q[f'rod_{lado}'], G['muslo'] * k, PANT_OSC if osc else PANT)
        palo(d, q[f'rod_{lado}'], q[f'tob_{lado}'], G['tibia'] * k, PANT_OSC if osc else PANT)
        palo(d, q[f'tob_{lado}'], q[f'punta_{lado}'], G['pie'] * k, OLIVE_INK)

    def brazo(lado, osc):
        palo(d, q[f'h_{lado}'], q[f'codo_{lado}'], G['brazo'] * k, OLIVE_OSC if osc else OLIVE)
        palo(d, q[f'codo_{lado}'], q[f'mano_{lado}'], G['mano'] * k, PIEL_OSC if osc else PIEL)
        if pesas:
            ang = math.degrees(math.atan2(q[f'mano_{lado}'][0] - q[f'codo_{lado}'][0], q[f'mano_{lado}'][1] - q[f'codo_{lado}'][1]))
            mancuerna(d, q[f'mano_{lado}'], ang, k)

    def cabeza():
        c = q['cabeza']; r = 34 * k
        d.ellipse([c[0] - r, c[1] - r, c[0] + r, c[1] + r], fill=PIEL)
        if vista == 'lado':
            delante = (math.cos(rad(t)), math.sin(rad(t)))
            # pelo: media luna en la parte de atrás y arriba
            inicio = math.degrees(math.atan2(delante[1], delante[0]))
            d.pieslice([c[0] - r - 2 * k, c[1] - r - 2 * k, c[0] + r + 2 * k, c[1] + r + 2 * k], inicio + 160, inicio + 335, fill=PELO)
            ojo = (c[0] + 17 * k * delante[0] - 6 * k * math.sin(rad(t)), c[1] + 17 * k * delante[1] + 6 * k * math.cos(rad(t)) - 6 * k)
            d.ellipse([ojo[0] - 4.5 * k, ojo[1] - 4.5 * k, ojo[0] + 4.5 * k, ojo[1] + 4.5 * k], fill=INK)
        else:
            d.pieslice([c[0] - r - 2 * k, c[1] - r - 4 * k, c[0] + r + 2 * k, c[1] + r], 180, 360, fill=PELO)
            for sx in (-12, 12):
                d.ellipse([c[0] + sx * k - 4.5 * k, c[1] + 4 * k - 4.5 * k, c[0] + sx * k + 4.5 * k, c[1] + 4 * k + 4.5 * k], fill=INK)

    if vista == 'lado':
        pierna('l', True)
        brazo('l', True)
        palo(d, q['cadera'], q['hombro'], G['tronco'] * k, OLIVE)
        cabeza()
        pierna('c', False)
        brazo('c', False)
    else:
        pierna('c', False); pierna('l', False)
        # tronco: de la cadera al centro de los hombros, ancho
        palo(d, q['cadera'], q['hombro'], G['tronco'] * k * 1.35, OLIVE)
        brazo('c', False); brazo('l', False)
        cabeza()
    return q


def mezcla(a, b, u):
    claves = set(a) | set(b)
    return {c: a.get(c, 0) + (b.get(c, 0) - a.get(c, 0)) * u for c in claves}


def suave(u):
    return 0.5 - 0.5 * math.cos(math.pi * max(0.0, min(1.0, u)))
