# Pantallas de la app (versión 1.2) para los vídeos de novedades: se maquetan en HTML con el mismo estilo que
# la app (colores, tamaños y textos de src/theme.ts y de las pantallas reales) y se fotografían con Chromium
# a 428 x 738 puntos (x3 = 1284 x 2214, como las capturas de la tienda). Fotos reales de platos en
# redes/fotos-muestra (las baja .github/workflows/fotos-muestra.yml).
import json
from pathlib import Path
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
FOTOS = RAIZ / 'redes' / 'fotos-muestra'
EJ = RAIZ / 'web' / 'ejercicios'
ANCHO, ALTO, DPR = 428, 738, 3
NOMBRES = {r['id']: r['nombre'] for r in json.loads((FOTOS / 'lista.json').read_text())}

_uris = {}

def foto(i):
    """La foto como data URI (el navegador no deja cargar archivos locales desde set_content)."""
    if i not in _uris:
        import base64, io
        im = Image.open(FOTOS / f'{i}.jpg').convert('RGB')
        im.thumbnail((900, 900))
        b = io.BytesIO()
        im.save(b, 'JPEG', quality=88)
        _uris[i] = 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()
    return _uris[i]

CSS = """
* { box-sizing: border-box; margin: 0; padding: 0; }
body { width: 428px; font-family: -apple-system, 'Inter', 'Helvetica Neue', Arial, sans-serif; background: #FBFAF6; color: #1D2A23;
  -webkit-font-smoothing: antialiased; }
.pant { padding: 55px 24px 120px; display: flex; flex-direction: column; gap: 18px; }
h1 { font-size: 30px; font-weight: 700; letter-spacing: -0.6px; }
.sub { font-size: 14px; color: #7C857F; margin-top: 2px; }
.body { font-size: 16px; line-height: 23px; color: #4A564F; }
.small { font-size: 14px; line-height: 20px; color: #7C857F; }
.tarjeta { background: #fff; border-radius: 22px; box-shadow: 0 6px 16px rgba(29,42,35,.07); }
.estado { height: 47px; display: flex; align-items: center; padding: 0 30px; font-size: 16px; font-weight: 600; }
.barra { position: fixed; left: 0; right: 0; bottom: 0; height: 84px; background: #fff; border-top: 1px solid #ECE9E0; display: flex; padding: 8px 6px 0; }
.barra div { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 3px; font-size: 12px; font-weight: 600; color: #858a86; }
.barra svg { width: 26px; height: 26px; padding: 4px 18px; box-sizing: content-box; border-radius: 16px; stroke: #858a86; fill: none; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.barra .on { color: #4D6B3C; } .barra .on svg { background: #E6EDDC; stroke: #4D6B3C; }
.volver { width: 40px; height: 40px; border-radius: 20px; background: #fff; border: 1px solid #ECE9E0; display: flex; align-items: center; justify-content: center; font-size: 26px; line-height: 1; padding-bottom: 3px; }
.pill { display: inline-flex; align-items: center; border-radius: 999px; padding: 8px 14px; font-size: 14px; font-weight: 700; }
"""

ICONOS = [
    ('Inicio', '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>'),
    ('Recetas', '<path d="M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1z"/><path d="M12 6v14"/>'),
    ('Compra', '<path d="M3 4h2l2 11h11l2-8H6"/><circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>'),
    ('Progreso', '<path d="M4 18h16"/><path d="M5 14l5-4 3 3 6-6"/><path d="M15 7h4v4"/>'),
    ('Perfil', '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>'),
]

def barra(activa):
    return '<div class="barra">' + ''.join(
        f'<div class="{"on" if i == activa else ""}"><svg viewBox="0 0 24 24">{svg}</svg>{n}</div>' for i, (n, svg) in enumerate(ICONOS)) + '</div>'

def pagina(cuerpo, activa=0, css=''):
    return f'<!doctype html><html><head><meta charset="utf-8"><style>{CSS}{css}</style></head><body>{cuerpo}<div class="estado" style="position:fixed;top:0;left:0;right:0;{'color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.4)' if 'portada' in cuerpo else 'background:#FBFAF6'}">9:41</div><div style="height:0"></div>{barra(activa) if activa is not None else ""}</body></html>'

_nav = None

def _navegador():
    global _nav
    if _nav is None:
        from playwright.sync_api import sync_playwright
        pw = sync_playwright().start()
        b = pw.chromium.launch()
        _nav = b.new_page(viewport={'width': ANCHO, 'height': ALTO}, device_scale_factor=DPR)
    return _nav

def capturar(html, scroll=0, cajas=()):
    """Devuelve (imagen RGB 1284x2214, {selector: (x, y, w, h) en píxeles de la imagen})."""
    p = _navegador()
    p.set_content(html, wait_until='load')
    p.evaluate("Promise.all([...document.images].map(i => i.decode().catch(() => null)))")
    p.evaluate(f'window.scrollTo(0, {scroll})')
    p.wait_for_timeout(30)
    sitios = {}
    for sel in cajas:
        r = p.evaluate(f"(() => {{ const e = document.querySelector({json.dumps(sel)}); if (!e) return null; const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; }})()")
        if r:
            sitios[sel] = tuple(v * DPR for v in r)
    ruta = '/tmp/_pantalla.png'
    p.screenshot(path=ruta)
    return Image.open(ruta).convert('RGB'), sitios

# ---------- Datos de la semana de ejemplo ----------
SEMANA = [
    ('Hoy', 1760, 1353), ('Mañana', 1486, 58), ('Miércoles 16', 1721, 1033), ('Jueves 17', 1046, 68),
    ('Viernes 18', 208, 823), ('Sábado 19', 821, 690), ('Domingo 20', 61, 59),
]

def cabecera_inicio():
    return """<div><h1>Buenas tardes, Lucía</h1><div class="sub">lunes 14 de diciembre · 1 de 4 comidas hechas</div></div>"""

def tarjeta_actividad(hechas=1, resaltada=False):
    letras = 'LMXJVSD'
    plan = [0, 2, 4]
    bolas = ''
    for i, l in enumerate(letras):
        if i in plan[:hechas]:
            bolas += '<span class="bola hecha">✓</span>'
        else:
            bolas += f'<span class="bola {"plan" if i in plan else ""} {"hoy" if i == 0 else ""}">{l}</span>'
    borde = 'outline: 3px solid #4D6B3C; outline-offset: 2px;' if resaltada else ''
    return f"""<div class="act" style="{borde}"><div style="flex:1;display:flex;flex-direction:column;gap:6px">
      <div style="display:flex;justify-content:space-between"><b style="font-size:15px">🏃 Tu actividad esta semana</b><b style="font-size:14px;color:#4D6B3C">{hechas}/3</b></div>
      <div style="display:flex;gap:6px">{bolas}</div>
      <div class="small">Miércoles: Fuerza suave · 20 min</div></div><div style="font-size:26px;color:#4D6B3C;font-weight:700">›</div></div>"""

CSS_INICIO = """
.act { display:flex; align-items:center; gap:12px; background:#F2F5EC; border-radius:22px; padding:12px 14px; }
.bola { width:26px; height:26px; border-radius:13px; display:inline-flex; align-items:center; justify-content:center; font-size:12px; font-weight:700; color:#4A564F; background:#fff; border:1.5px solid #ECE9E0; }
.bola.plan { background:#E6EDDC; border-color:#E6EDDC; } .bola.hoy { border-color:#4D6B3C; } .bola.hecha { background:#4D6B3C; border-color:#4D6B3C; color:#fff; }
.burbuja { background:#4D6B3C; border-radius:28px; padding:16px; display:flex; flex-direction:column; gap:12px; box-shadow:0 6px 16px rgba(29,42,35,.12); transition: transform .1s; }
.burbuja .et { font-size:11px; font-weight:800; letter-spacing:1px; color:rgba(255,255,255,.7); }
.burbuja .ti { font-size:20px; font-weight:800; color:#fff; }
.burbuja .re { font-size:14px; color:rgba(255,255,255,.85); }
.circ { width:48px; height:48px; border-radius:24px; border:3px solid #4D6B3C; object-fit:cover; margin-left:-18px; }
.aviso { background:rgba(255,255,255,.14); border-radius:16px; padding:12px; font-size:14px; line-height:20px; color:#fff; }
.boton { flex:1; background:#fff; border-radius:999px; padding:12px 0; text-align:center; font-size:15px; font-weight:800; color:#3C5530; }
.ideas { background:#EFC94C; border-radius:999px; padding:12px 14px; font-size:14px; font-weight:800; }
.ahora img { width:100%; height:210px; object-fit:cover; border-radius:22px 22px 0 0; display:block; }
"""

def burbuja(pulsada=False):
    fotos = ''.join(f'<img class="circ" src="{foto(i)}" style="z-index:{10 - k};{"margin-left:0" if k == 0 else ""}">' for k, i in enumerate([1353, 1486, 58, 1721]))
    escala = 'transform:scale(.97);' if pulsada else ''
    return f"""<div class="burbuja" style="{escala}">
      <div style="display:flex;align-items:center;gap:12px"><div style="flex:1"><div class="et">TU SEMANA</div><div class="ti">Organiza tu semana</div><div class="re">14 comidas en casa</div></div>
      <div style="display:flex">{fotos}</div></div>
      <div class="aviso">🍳 Hoy: con «Pisto con huevo y pan integral», haz el doble de sofrito y guarda la mitad para mañana a mediodía.</div>
      <div style="display:flex;gap:8px;align-items:center"><div class="boton">📅 Organizar mi semana</div><div class="ideas">🍳 1 idea</div></div></div>"""

def ahora():
    return f"""<div><div style="font-size:18px;font-weight:700;margin-bottom:10px">Ahora toca</div><div class="tarjeta ahora"><img src="{foto(1353)}">
      <div style="padding:14px 16px 16px"><div class="small">🌙 Cena · 35 min</div><div style="font-size:21px;font-weight:700;margin:4px 0 12px">{NOMBRES[1353]}</div>
      <div style="display:flex;gap:10px"><div class="pill" style="flex:1;justify-content:center;background:#4D6B3C;color:#fff;padding:14px">Ver receta</div><div class="pill" style="background:#E6EDDC;color:#3C5530;padding:14px 22px">Hecha</div></div></div></div></div>"""

def inicio(pulsada=False, actividad_resaltada=False):
    html = pagina(f'<div class="pant">{cabecera_inicio()}{tarjeta_actividad(resaltada=actividad_resaltada)}{burbuja(pulsada)}{ahora()}</div>', 0, CSS_INICIO)
    return capturar(html, cajas=('.burbuja', '.boton', '.act'))

# ---------- Tu semana ----------
CSS_SEMANA = """
.sec { font-size:20px; font-weight:800; }
.rec { display:flex; align-items:center; gap:12px; background:#FBF1CC; border-radius:22px; padding:12px; }
.rec img { width:46px; height:46px; border-radius:23px; object-fit:cover; }
.idea { background:#FBF1CC; border-radius:28px; padding:16px; display:flex; flex-direction:column; gap:12px; }
.idea .fotos { display:flex; gap:8px; align-items:center; }
.idea .col { flex:1; display:flex; flex-direction:column; gap:6px; }
.idea .col img { width:100%; aspect-ratio:1.15; object-fit:cover; border-radius:22px; }
.idea .fl { width:40px; height:40px; border-radius:20px; background:#fff; display:flex; align-items:center; justify-content:center; font-size:22px; margin-bottom:40px; }
.bt { flex:1; border-radius:999px; padding:14px 0; text-align:center; font-size:16px; font-weight:800; }
.dia { display:flex; flex-direction:column; gap:12px; }
.dia .cab { display:flex; justify-content:space-between; align-items:baseline; }
.dia .cab b { font-size:18px; font-weight:800; } .dia .cab span { font-size:14px; font-weight:700; color:#4D6B3C; }
.platos { display:flex; gap:12px; }
.plato { flex:1; background:#fff; border-radius:22px; overflow:hidden; box-shadow:0 6px 16px rgba(29,42,35,.07); }
.plato.fuera { background:#F2F5EC; }
.plato .ft { position:relative; aspect-ratio:1.25; background:#E6EDDC; }
.plato .ft img { width:100%; height:100%; object-fit:cover; display:block; }
.plato.fuera .ft img { opacity:.35; }
.toma { position:absolute; top:8px; left:8px; background:rgba(255,255,255,.92); border-radius:999px; padding:4px 10px; font-size:12px; font-weight:800; }
.sello { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; }
.sello span { background:#fff; border-radius:999px; padding:6px 12px; font-size:14px; font-weight:800; }
.nom { font-size:14px; font-weight:700; padding:8px 12px 0; min-height:50px; line-height:19px; }
.plato.fuera .nom { color:#7C857F; }
.int { margin:8px 12px 12px; border-radius:999px; padding:9px 0; text-align:center; font-size:14px; font-weight:800; }
.int.casa { background:#4D6B3C; color:#fff; } .int.fue { background:#fff; border:1px solid #ECE9E0; color:#4A564F; }
"""

def semana(fuera=(), idea_si=None):
    fuera = set(fuera)
    rec = f"""<div class="sec">Para hoy y mañana</div><div class="rec"><div style="display:flex;align-items:center"><img src="{foto(1760)}"><b style="color:#4D6B3C;margin:0 4px">→</b><img src="{foto(1486)}"></div>
      <div class="body" style="flex:1;color:#1D2A23">🍳 Hoy: con «Pisto con huevo y pan integral», haz el doble de sofrito y guarda la mitad para mañana a mediodía.</div></div>"""
    si_estilo = 'background:#3C5530;transform:scale(.96);' if idea_si else 'background:#4D6B3C;'
    idea = f"""<div class="idea"><div style="font-size:12px;font-weight:800;letter-spacing:1px;color:#3C5530">COCINA UNA VEZ, COME DOS</div>
      <div class="fotos"><div class="col"><img src="{foto(1046)}"><b style="font-size:14px">{NOMBRES[1046]}</b><span class="small">Jueves 17</span></div><div class="fl">❄️</div>
      <div class="col"><img src="{foto(59)}"><b style="font-size:14px">Cena del martes que viene</b><span class="small">Martes 22</span></div></div>
      <div class="body">El jueves toca «{NOMBRES[1046]}». Si haces el doble y congelas la mitad, el martes que viene ya tendrás la cena hecha.</div>
      <div style="font-size:17px;font-weight:800">¿Lo congelamos para la semana que viene?</div>
      <div style="display:flex;gap:12px"><div class="bt si" style="{si_estilo}color:#fff">Sí, lo congelo</div><div class="bt" style="background:#fff;color:#3C5530">No</div></div></div>"""
    dias = ''
    for n, (dia, a, c) in enumerate(SEMANA):
        tarjetas = ''
        for toma, i, emo in (('Comida', a, '☀️'), ('Cena', c, '🌙')):
            f = (dia, toma) in fuera
            tarjetas += f"""<div class="plato {"fuera" if f else ""}" id="p{n}{"a" if toma == "Comida" else "b"}"><div class="ft"><img src="{foto(i)}"><div class="toma">{emo} {toma}</div>{'<div class="sello"><span>Fuera de casa</span></div>' if f else ''}</div>
              <div class="nom">{NOMBRES[i]}</div><div class="int {"fue" if f else "casa"}">{"🚶 Fuera" if f else "🏠 En casa"}</div></div>"""
        todo = all((dia, t) in fuera for t in ('Comida', 'Cena'))
        dias += f"""<div class="dia" id="d{n}"><div class="cab"><b>{dia}</b><span>{"Vuelvo a estar en casa" if todo else "Todo el día fuera"}</span></div><div class="platos">{tarjetas}</div></div>"""
    total = 14 - len(fuera)
    cuerpo = f"""<div class="pant"><div class="volver">‹</div><div><h1>Tu semana</h1><div class="body">{total} comidas en casa{f" · {len(fuera)} fuera" if fuera else ""}</div></div>
      {rec}{idea}<div><div class="sec">Día a día</div><div class="small" style="margin-top:6px">¿Algún día no comes en casa? Toca «En casa» y pasa a «Fuera»: no se compra y no cuenta en lo que comes.</div></div>{dias}</div>"""
    return pagina(cuerpo, 0, CSS_SEMANA)

def semana_captura(fuera=(), idea_si=None, scroll=0):
    return capturar(semana(fuera, idea_si), scroll, cajas=('#p4a .int', '#d4', '.idea .si', '.idea'))

def semana_posicion(selector):
    """Posición (en puntos) de un elemento en la página sin desplazar, para calcular el scroll."""
    p = _navegador()
    p.set_content(semana(), wait_until='load')
    p.evaluate("Promise.all([...document.images].map(i => i.decode().catch(() => null)))")
    return p.evaluate(f"document.querySelector({json.dumps(selector)}).getBoundingClientRect().top + window.scrollY")

# ---------- Receta: pasos con recordatorios ----------
CSS_RECETA = """
.portada { height:175px; } .portada img { width:100%; height:100%; object-fit:cover; display:block; }
.hoja { background:#FBFAF6; border-radius:28px 28px 0 0; margin-top:-28px; padding:24px 24px 120px; display:flex; flex-direction:column; gap:16px; position:relative; }
.banner { background:#F2F5EC; border-left:5px solid #4D6B3C; border-radius:16px; padding:14px 16px; font-size:15px; line-height:21px; color:#3C5530; }
.paso { display:flex; gap:14px; padding:16px; }
.paso .n small { display:block; font-size:11px; font-weight:700; color:#7C857F; } .paso .n b { font-size:24px; }
.paso .tx { flex:1; font-size:17px; line-height:24px; }
.cant { font-size:13px; font-weight:600; color:#4D6B3C; margin-top:6px; line-height:18px; }
.nota { margin-top:10px; background:#FBF1CC; border-radius:10px; padding:8px 10px; font-size:14px; font-weight:700; line-height:20px; color:#3C5530; }
.chk { width:24px; height:24px; border:1.5px solid #C9C9C3; border-radius:6px; }
"""

def receta(cual='origen', nota=True):
    if cual == 'origen':
        i, banner = 1760, '🍳 Haz el doble de sofrito y guarda la mitad en un táper en la nevera para mañana a mediodía (Lentejas con espinacas). Las cantidades ya están dobladas.'
        pasos = [('Pica la cebolla, el pimiento y el ajo, y sofríelos 10 minutos a fuego medio con el aceite.', 'Cebolla: 2 (300 g)  ·  Pimiento rojo: 2 (300 g)  ·  Ajo: 4 dientes', '✂️ Antes de seguir, separa la mitad del sofrito en un táper para mañana a mediodía.'),
                 ('Añade el calabacín y el tomate y cocina 15 minutos a fuego suave.', 'Calabacín: 1 (200 g)  ·  Tomate triturado: 200 g', None)]
    else:
        i, banner = 1486, '🧊 Antes de empezar, saca de la nevera el sofrito que hiciste ayer: esa parte de la receta ya la tienes hecha.'
        pasos = [('Calienta un poco de aceite en la olla y añade el sofrito de cebolla, pimiento y ajo.', 'Cebolla: ya lo tienes  ·  Pimiento verde: ya lo tienes', '♻️ Esto ya lo tienes: usa el sofrito que guardaste ayer a mediodía.'),
                 ('Añade las lentejas y el agua y cuece 35 minutos a fuego suave. Al final, las espinacas.', 'Lentejas: 80 g  ·  Espinacas: 100 g', None)]
    html_pasos = ''
    for k, (t, c, n) in enumerate(pasos):
        nt = f'<div class="nota" style="opacity:{1 if nota else 0}">{n}</div>' if n else ''
        html_pasos += f'<div class="tarjeta paso"><div class="n"><small>Paso</small><b>{k + 1}</b></div><div class="tx">{t}<div class="cant">{c}</div>{nt}</div><div class="chk"></div></div>'
    cuerpo = f"""<div class="portada"><img src="{foto(i)}"></div><div class="hoja"><div style="font-size:24px;font-weight:700;letter-spacing:-.3px">{NOMBRES[i]}</div>
      <div class="banner">{banner}</div><div style="font-size:20px;font-weight:700;margin-top:4px">Preparación</div>{html_pasos}</div>"""
    return capturar(pagina(cuerpo, 0, CSS_RECETA), cajas=('.nota',))

# ---------- Actividad ----------
def encuesta(dias=3, lugar=0, nivel=1):
    def grupo(t, ops, sel):
        b = ''.join(f'<div class="pill" style="font-size:16px;font-weight:600;padding:12px 16px;{"background:#1D2A23;color:#fff" if k == sel else "background:#fff;border:1.5px solid #ECE9E0"}">{"✓ " if k == sel else ""}{o}</div>' for k, o in enumerate(ops))
        return f'<div style="display:flex;flex-direction:column;gap:12px"><b style="font-size:17px">{t}</b><div style="display:flex;flex-wrap:wrap;gap:10px">{b}</div></div>'
    cuerpo = f"""<div class="pant"><div style="height:6px;border-radius:3px;background:#ECE9E0"><div style="width:71%;height:6px;border-radius:3px;background:#4D6B3C"></div></div>
      <div><h1>Tu actividad 🏃</h1><div class="body" style="margin-top:6px">Para tu menú y para tu plan de ejercicio. Puedes cambiarlo cuando quieras en Perfil.</div></div>
      {grupo('¿Cuántos días a la semana quieres moverte?', ['De momento no', '1', '2', '3', '4', '5', '6'], dias)}
      {grupo('¿Dónde?', ['🏠 En casa', '🏋️ En el gimnasio', '🌳 Fuera'], lugar)}
      {grupo('¿Qué nivel?', ['🚶 Solo moverme un poco', 'Suave', 'Medio', 'Intenso'], nivel)}
      <div style="background:#F2F5EC;border-radius:22px;padding:14px 16px;font-size:15px;line-height:21px;color:#3C5530">Adaptamos los ejercicios a tu edad: con 55 años o más, sin saltos ni impacto.</div>
      <div class="pill" style="justify-content:center;background:#4D6B3C;color:#fff;font-size:18px;padding:16px">Seguir</div></div>"""
    return capturar(pagina(cuerpo, None))

def sesion():
    cuerpo = f"""<div class="pant"><div class="volver">‹</div><div><div style="font-size:12px;font-weight:800;color:#4D6B3C;letter-spacing:.5px">MIÉRCOLES 16</div><h1>Fuerza suave</h1>
      <div class="body">Unos 20 minutos · 4 ejercicios · descansa un poco entre series</div></div>
      <div class="tarjeta" style="overflow:hidden"><div id="gif" style="width:100%;aspect-ratio:1.3;background:#F2F5EC"></div><div style="padding:16px;display:flex;flex-direction:column;gap:8px">
      <span style="font-size:13px;font-weight:800;color:#7C857F">1</span><b style="font-size:20px;font-weight:800">Sentadilla a la silla</b>
      <span class="pill" style="align-self:flex-start;background:#FBF1CC;padding:4px 12px">3 series de 10</span>
      <div class="body">• Siéntate al borde de la silla y levántate sin usar las manos.</div>
      <span class="pill" style="align-self:flex-start;background:#F2F5EC;color:#3C5530">▶ Ver vídeo explicativo</span></div></div></div>"""
    return capturar(pagina(cuerpo, 0), cajas=('#gif',))

_gif = {}

def fotograma(ejercicio, t, lado):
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

def actividad(progreso=2 / 3, logros=3):
    nombres = [('🌱', 'Primera sesión'), ('🔥', 'Semana completa'), ('⭐', '5 sesiones'), ('🏅', 'Racha de 4 semanas'), ('💪', '10 sesiones'), ('🏆', '25 sesiones')]
    cajas = ''.join(f'<div class="tarjeta" style="width:calc((100% - 20px)/3);padding:14px 6px;text-align:center;{"" if k < logros else "background:#F2F5EC;box-shadow:none;opacity:.55;filter:grayscale(1)"}"><div style="font-size:34px">{e}</div><div style="font-size:13px;font-weight:700;margin-top:6px">{n}</div></div>' for k, (e, n) in enumerate(nombres))
    dias = ''.join(f'<div style="flex:1;text-align:center"><div style="width:36px;height:36px;margin:0 auto;border-radius:18px;display:flex;align-items:center;justify-content:center;font-weight:800;{s}">{t}</div><div class="small" style="font-size:12px;margin-top:4px">{d}</div></div>'
                   for d, t, s in [('L', '✓', 'background:#4D6B3C;color:#fff'), ('M', 'M', 'background:#fff;border:1.5px solid #ECE9E0'), ('X', '✓', 'background:#4D6B3C;color:#fff'), ('J', 'J', 'background:#fff;border:1.5px solid #ECE9E0'),
                                   ('V', 'V', 'background:#E6EDDC;border:2px solid #4D6B3C'), ('S', 'S', 'background:#fff;border:1.5px solid #ECE9E0'), ('D', 'D', 'background:#fff;border:1.5px solid #ECE9E0')])
    cuerpo = f"""<div class="pant"><div class="volver">‹</div><h1>Tu actividad</h1>
      <div style="background:#FBF1CC;border-radius:22px;padding:16px;display:flex;flex-direction:column;gap:10px"><div style="font-size:12px;font-weight:800;color:#4D6B3C;letter-spacing:.5px">🚶 RETO DE LA SEMANA</div>
      <b style="font-size:21px;font-weight:800">Camina 3 días, 25 minutos</b><div style="height:14px;border-radius:7px;background:#fff"><div style="width:{progreso * 100:.0f}%;height:14px;border-radius:7px;background:#4D6B3C"></div></div>
      <div class="body">2 de 3 días · ¡vas genial! 💪</div></div>
      <div class="tarjeta" style="padding:14px 8px;display:flex">{dias}</div>
      <div style="font-size:20px;font-weight:800">Tus logros</div><div style="display:flex;flex-wrap:wrap;gap:10px">{cajas}</div></div>"""
    return capturar(pagina(cuerpo, 0))

def progreso(k=1.0):
    pesos = [78.4, 78.1, 77.9, 77.6, 77.4, 77.0, 76.8, 76.3, 76.0]
    n = max(2, round(2 + (len(pesos) - 2) * k))
    pts = [(10 + 340 * i / (len(pesos) - 1), 10 + 130 * (78.6 - p) / 2.8) for i, p in enumerate(pesos)][:n]
    linea = ' '.join(f'{x:.1f},{y:.1f}' for x, y in pts)
    bolas = ''.join(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="5" fill="#4D6B3C"/>' for x, y in pts)
    sem = [1, 2, 2, 3, 2, 3, 3, 2]
    barras = ''.join(f'<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px"><div style="width:70%;height:100px;background:#F2F5EC;border-radius:6px;display:flex;align-items:flex-end;overflow:hidden"><div style="width:100%;height:{v / 3 * 100 * max(0, min(1, k * 1.6 - i * 0.08)):.0f}%;background:{"#EFC94C" if i == 7 else "#4D6B3C"};border-radius:6px"></div></div><b style="font-size:12px;color:#4A564F">{v}</b></div>' for i, v in enumerate(sem))
    cuerpo = f"""<div class="pant"><h1>Tu progreso</h1>
      <div class="tarjeta" style="padding:16px"><div style="display:flex;justify-content:space-between"><b style="font-size:18px;font-weight:800">⚖️ Tu peso</b><b style="color:#4D6B3C">−2,4 kg</b></div>
      <svg viewBox="0 0 360 150" style="width:100%;margin-top:12px"><line x1="0" y1="10" x2="360" y2="10" stroke="#ECE9E0"/><line x1="0" y1="75" x2="360" y2="75" stroke="#ECE9E0"/><line x1="0" y1="140" x2="360" y2="140" stroke="#ECE9E0"/>
      <polyline points="{linea}" fill="none" stroke="#4D6B3C" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>{bolas}</svg>
      <div class="small">78,4 kg → 76,0 kg en 8 semanas</div></div>
      <div class="tarjeta" style="padding:16px;display:flex;flex-direction:column;gap:12px"><div style="display:flex;justify-content:space-between"><b style="font-size:18px;font-weight:800">🏃 Tu actividad</b><b style="color:#4D6B3C;font-size:14px">Ver ›</b></div>
      <div style="display:flex;gap:6px">{barras}</div><div class="small">Sesiones por semana (las últimas 8) · 410 minutos en total</div><div class="body">Logros: 🌱 🔥 ⭐</div></div></div>"""
    return capturar(pagina(cuerpo, 3))
