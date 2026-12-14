# Carruseles para los anuncios de Meta (1080x1350, formato 4:5 del feed). Cada carrusel es una carpeta
# redes/carruseles/<nombre>/ con 01.jpg, 02.jpg… Pantallas de la app de pantallas_12/pantallas_anuncio y fotos
# reales de los platos (redes/fotos-muestra). Uso: python3 redes/carruseles_anuncio.py
import base64, io, sys
from pathlib import Path
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pantallas_12 as P
import pantallas_anuncio as A

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / 'redes' / 'carruseles'
NOM = P.NOMBRES

def uri(im, calidad=88, ancho=900):
    im = im.convert('RGB')
    if im.width > ancho:
        im = im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS)
    b = io.BytesIO()
    im.save(b, 'JPEG', quality=calidad)
    return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()

def fotou(i):
    return uri(Image.open(P.FOTOS / f'{i}.jpg'), 90, 1100)

ICONO = 'data:image/png;base64,' + base64.b64encode((RAIZ / 'web' / 'icono.png').read_bytes()).decode()

CSS = """
* { box-sizing:border-box; margin:0; padding:0; }
body { width:1080px; height:1350px; overflow:hidden; font-family:'Inter',sans-serif; color:#1D2A23; background:#FBFAF6; -webkit-font-smoothing:antialiased; }
.s { position:relative; width:1080px; height:1350px; overflow:hidden; }
.tit { font-family:'Inter Display','Inter'; font-weight:800; letter-spacing:-2px; line-height:1.02; }
.mancha { position:absolute; border-radius:50%; }
.marca { position:absolute; left:64px; bottom:56px; display:flex; align-items:center; gap:14px; font-family:'Inter Display'; font-weight:800; font-size:34px; color:#4D6B3C; }
.marca img { width:58px; height:58px; border-radius:15px; }
.num { position:absolute; right:64px; top:56px; font-size:26px; font-weight:700; color:#7C857F; }
.movil { position:absolute; background:#161816; border-radius:64px; padding:14px; box-shadow:0 30px 70px rgba(29,42,35,.25); }
.movil img { display:block; width:100%; border-radius:52px; }
.movil::after { content:''; position:absolute; top:26px; left:50%; width:110px; height:30px; margin-left:-55px; border-radius:15px; background:#0a0a0a; }
.etq { display:inline-block; background:#EFC94C; border-radius:999px; padding:12px 26px; font-size:28px; font-weight:800; }
.foto { position:absolute; inset:0; } .foto img { width:100%; height:100%; object-fit:cover; }
.velo { position:absolute; left:0; right:0; bottom:0; height:62%; background:linear-gradient(transparent, rgba(16,22,18,.86)); }
.pie { position:absolute; left:64px; right:64px; bottom:150px; color:#fff; }
.tiendas { display:flex; gap:20px; justify-content:center; }
.tienda { background:#1E1E1C; color:#fff; border-radius:22px; padding:18px 34px; display:flex; flex-direction:column; font-weight:800; font-size:34px; line-height:1.05; min-width:300px; }
.tienda small { font-weight:500; font-size:18px; opacity:.85; }
.punto { display:flex; gap:20px; align-items:flex-start; font-size:44px; line-height:1.3; font-weight:600; }
.punto .n { flex:none; width:66px; height:66px; border-radius:33px; background:#4D6B3C; color:#fff; font-weight:800; display:flex; align-items:center; justify-content:center; font-size:30px; }
"""

def doc(cuerpo):
    return f'<!doctype html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body><div class="s">{cuerpo}</div></body></html>'

def manchas(color1='#E6EDDC', color2='#F4ECDE'):
    return (f'<div class="mancha" style="width:760px;height:760px;right:-260px;top:-240px;background:{color1}"></div>'
            f'<div class="mancha" style="width:620px;height:620px;left:-260px;bottom:-200px;background:{color2}"></div>')

def marca(n=None, total=None, clara=False):
    color = 'color:#fff;' if clara else ''
    num = f'<div class="num" style="{"color:rgba(255,255,255,.8)" if clara else ""}">{n}/{total}</div>' if n else ''
    return f'<div class="marca" style="{color}"><img src="{ICONO}">yococino</div>{num}'

# ---------- Tipos de diapositiva ----------
def portada(titulo, sub, fotos, etiqueta=None):
    """Mosaico de 6 platos arriba y el título abajo."""
    celdas = ''.join(f'<img src="{fotou(i)}" style="width:100%;height:100%;object-fit:cover;border-radius:34px">' for i in fotos[:6])
    et = f'<div class="etq" style="margin-bottom:26px">{etiqueta}</div>' if etiqueta else ''
    return f"""<div style="position:absolute;left:40px;right:40px;top:40px;height:620px;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:1fr 1fr;gap:16px">{celdas}</div>
      <div style="position:absolute;left:64px;right:64px;top:700px">{et}<div class="tit" style="font-size:96px">{titulo}</div>
      <div style="font-size:38px;font-weight:600;color:#5F6E62;margin-top:22px;line-height:1.3">{sub}</div></div>{marca()}"""

def pantalla(titulo, texto, captura, n, total, lado='der'):
    """Texto a un lado y el móvil con la pantalla de la app."""
    img = uri(captura, 90, 900)
    if lado == 'der':
        mov = f'<div class="movil" style="width:540px;right:-30px;top:330px"><img src="{img}"></div>'
        txt = 'left:64px;right:520px;top:380px'
    else:
        mov = f'<div class="movil" style="width:540px;left:-30px;top:330px"><img src="{img}"></div>'
        txt = 'left:560px;right:64px;top:380px'
    return f"""{manchas()}<div class="tit" style="position:absolute;left:64px;right:64px;top:90px;font-size:80px">{titulo}</div>
      <div style="position:absolute;{txt};font-size:36px;line-height:1.35;font-weight:600;color:#4A564F">{texto}</div>{mov}{marca(n, total)}"""

def plato(nombre, detalle, i, n, total, etiqueta=None):
    et = f'<div class="etq" style="margin-bottom:24px">{etiqueta}</div>' if etiqueta else ''
    return f"""<div class="foto"><img src="{fotou(i)}"></div><div class="velo"></div>
      <div class="pie">{et}<div class="tit" style="font-size:76px;letter-spacing:-1.5px">{nombre}</div><div style="font-size:34px;font-weight:600;margin-top:18px;opacity:.92">{detalle}</div></div>{marca(n, total, clara=True)}"""

def puntos(titulo, lista, n, total, foto=None):
    items = ''.join(f'<div class="punto"><span class="n">{k + 1}</span><div>{t}</div></div>' for k, t in enumerate(lista))
    fot = f'<img src="{fotou(foto)}" style="position:absolute;right:-120px;bottom:-120px;width:560px;height:560px;object-fit:cover;border-radius:50%;opacity:.95">' if foto else ''
    return f"""{manchas('#F2F5EC', '#FBF1CC')}{fot}<div class="tit" style="position:absolute;left:64px;right:64px;top:110px;font-size:84px">{titulo}</div>
      <div style="position:absolute;left:64px;right:200px;top:360px;display:flex;flex-direction:column;gap:48px">{items}</div>{marca(n, total)}"""

def cta(titulo='Descárgala gratis', sub='Prueba 7 días sin compromiso.<br>Sin tarjeta para empezar.'):
    return f"""{manchas()}<div style="position:absolute;left:0;right:0;top:200px;text-align:center">
      <img src="{ICONO}" style="width:200px;height:200px;border-radius:48px;box-shadow:0 20px 50px rgba(29,42,35,.18)">
      <div style="font-family:'Inter Display';font-weight:800;font-size:64px;color:#4D6B3C;margin-top:26px">yococino</div>
      <div class="tit" style="font-size:110px;margin-top:40px">{titulo}</div>
      <div style="font-size:38px;font-weight:600;color:#5F6E62;margin-top:26px;line-height:1.35">{sub}</div>
      <div class="tiendas" style="margin-top:64px"><div class="tienda"><small>Descárgala en el</small>App Store</div><div class="tienda"><small>Disponible en</small>Google Play</div></div>
      <div style="font-size:34px;font-weight:700;color:#4D6B3C;margin-top:40px">yococino.app</div></div>"""

# ---------- Carruseles ----------
def carruseles():
    menu = A.menu(0)
    receta_ing = A.receta(3)[0]
    receta_reloj = A.receta(6, reloj=2087, scroll=330)[0]
    cambiar = A.cambiar(hoja=1.0, sel=A.ALTS[0])[0]
    compra = A.compra(2, 2)[0]
    semana = P.semana_captura(scroll=int(P.semana_posicion('#d0') - 140))[0]
    fuera = P.semana_captura(fuera={('Viernes 18', 'Comida')}, scroll=int(P.semana_posicion('#d4') - 150))[0]
    idea = P.semana_captura(scroll=int(P.semana_posicion('.idea') - 70))[0]
    inicio = P.inicio()[0]

    return {
        'menu-del-mes': [
            portada('Tu menú de<br>todo el mes,<br>hecho en 1 minuto', 'Comida casera y sana, pensada para ti.', [1486, 1353, 1721, 58, 903, 1345], 'Nuevo en España'),
            pantalla('Cada día,<br>qué comer', 'Comidas y cenas con foto, <b>30 días por delante</b>. Se va rellenando solo.', menu, 2, 5),
            pantalla('Paso a paso', 'Ingredientes con cantidades, pasos claros y <b>temporizador</b> en cada paso.', receta_reloj, 3, 5, 'izq'),
            pantalla('La compra,<br>hecha', 'La lista sale sola con lo que vas a cocinar: <b>hoy, 3 días o la semana</b>.', compra, 4, 5),
            cta(),
        ],
        'cenas-faciles': [
            portada('6 cenas ligeras<br>para esta semana', 'Caseras, sanas y sin complicarte.', [1353, 58, 1345, 68, 823, 59], 'Desliza 👉'),
            plato(NOM[1353], '🌙 Cena · al horno', 1353, 2, 8),
            plato(NOM[58], '🌙 Cena · a la plancha', 58, 3, 8),
            plato(NOM[1345], '🌙 Cena · en sartén', 1345, 4, 8),
            plato(NOM[68], '🌙 Cena · a la plancha', 68, 5, 8),
            plato(NOM[823], '🌙 Cena · en sartén', 823, 6, 8),
            plato(NOM[59], '🌙 Cena · de cuchara', 59, 7, 8),
            cta('Todas las recetas,<br>en Yococino', 'Con tu menú de cada día y la lista de la compra.<br>Prueba 7 días gratis.'),
        ],
        'que-cocino-hoy': [
            portada('¿Y hoy qué<br>hago de comer?', 'La pregunta de todos los días… resuelta.', [208, 1721, 1046, 821, 61, 1329], '¿Te suena?'),
            pantalla('Ábrela y<br>ya lo sabes', 'En Inicio tienes lo que toca <b>hoy</b>, con la receta a un toque.', inicio, 2, 5),
            pantalla('¿No te<br>apetece?', 'Cámbialo con un toque por otro plato <b>igual de sano</b> y a tu gusto.', cambiar, 3, 5, 'izq'),
            puntos('Hecho para ti', ['Sin lo que no te gusta', 'Sin tus alergias, siempre', 'Con tus aparatos: horno, airfryer, olla…', 'Platos de temporada'], 4, 5, 1486),
            cta(),
        ],
        'organiza-tu-semana': [
            portada('Organiza las<br>comidas de tu<br>semana', 'Menos tiempo pensando, más tiempo para ti.', [1760, 1486, 1046, 59, 208, 823], 'En un minuto'),
            pantalla('Tu semana,<br>de un vistazo', 'Lunes a domingo, comidas y cenas <b>con foto</b>.', semana, 2, 5),
            pantalla('¿Comes fuera?', 'Márcalo: <b>no entra en la compra</b> ni en lo que comes.', fuera, 3, 5, 'izq'),
            pantalla('Cocina una vez,<br>come dos', 'Haz el doble y guárdalo: <b>te lo recuerda</b> en el paso exacto.', idea, 4, 5),
            cta(),
        ],
        'ahorra-en-la-compra': [
            portada('Come mejor<br>y gasta menos<br>en el súper', 'Compra solo lo que vas a cocinar.', [821, 1033, 61, 1046, 1486, 208], 'Ahorra'),
            puntos('Así ahorras', ['La lista sale de tu menú: <b>nada de más</b>', 'Pon tu <b>presupuesto</b> semanal', 'Aprovecha lo que haces de más', '¿Te falta algo? Busca un <b>equivalente</b>'], 2, 5, 821),
            pantalla('Lista con<br>coste aproximado', 'Elige <b>hoy, 3 días o 7 días</b> y tacha mientras compras.', compra, 3, 5),
            pantalla('Nada se tira', 'Lo que sobra de hoy es la base de <b>mañana</b>.', idea, 4, 5, 'izq'),
            cta(),
        ],
    }

def render():
    todos = carruseles()
    p = P._navegador().context.browser.new_page(viewport={'width': 1080, 'height': 1350}, device_scale_factor=1)
    if True:
        for nombre, diapos in todos.items():
            d = SALIDA / nombre
            d.mkdir(parents=True, exist_ok=True)
            for f in d.glob('*.jpg'):
                f.unlink()
            for k, cuerpo in enumerate(diapos):
                p.set_content(doc(cuerpo), wait_until='load')
                p.evaluate("Promise.all([...document.images].map(i => i.decode().catch(() => null)))")
                p.screenshot(path=str(d / f'{k + 1:02d}.jpg'), type='jpeg', quality=90)
            print(nombre, len(diapos))

if __name__ == '__main__':
    render()
