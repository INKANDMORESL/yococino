# Pantallas de la app para los anuncios de Meta (comida y semana): menú del mes, receta con ingredientes y
# temporizador, «¿No te apetece?» y lista de la compra. Mismo método que pantallas_12.py (HTML → Chromium).
from pantallas_12 import NOMBRES, capturar, foto, pagina

CSS = """
.cab { display:flex; justify-content:space-between; align-items:flex-end; }
.seg { display:flex; background:#F0EEE7; border-radius:999px; padding:4px; gap:4px; }
.seg div { flex:1; text-align:center; padding:10px 0; border-radius:999px; font-size:14px; font-weight:700; color:#4A564F; }
.seg .on { background:#fff; color:#1D2A23; box-shadow:0 2px 6px rgba(29,42,35,.1); }
.diah { font-size:18px; font-weight:800; margin-top:6px; }
.fila { display:flex; gap:12px; align-items:center; background:#fff; border-radius:20px; padding:10px; box-shadow:0 6px 16px rgba(29,42,35,.07); }
.fila img { width:74px; height:74px; border-radius:16px; object-fit:cover; }
.fila .t { font-size:12px; font-weight:800; color:#7C857F; letter-spacing:.3px; }
.fila .n { font-size:15px; font-weight:700; line-height:20px; margin-top:2px; }
.chip { display:inline-flex; gap:6px; align-items:center; background:#F2F5EC; color:#3C5530; border-radius:999px; padding:6px 12px; font-size:13px; font-weight:700; }
.ing { display:flex; align-items:center; gap:12px; padding:11px 14px; border-bottom:1px solid #F0EEE7; font-size:16px; }
.ing:last-child { border-bottom:0; }
.ck { width:24px; height:24px; border:1.5px solid #C9C9C3; border-radius:7px; display:flex; align-items:center; justify-content:center; color:#fff; font-size:15px; font-weight:800; flex:none; }
.ck.si { background:#4D6B3C; border-color:#4D6B3C; }
.ing.si span.nm { color:#9AA19C; text-decoration:line-through; }
.ing .q { margin-left:auto; color:#7C857F; font-size:14px; font-weight:600; }
.reloj { display:flex; align-items:center; justify-content:space-between; background:#4D6B3C; color:#fff; border-radius:18px; padding:12px 16px; margin-top:12px; }
.reloj b { font-size:28px; font-variant-numeric:tabular-nums; letter-spacing:.5px; }
.velo { position:fixed; inset:0; background:rgba(20,26,22,.45); }
.hojab { position:fixed; left:0; right:0; bottom:0; background:#FBFAF6; border-radius:28px 28px 0 0; padding:14px 22px 40px; display:flex; flex-direction:column; gap:12px; }
.asa { width:44px; height:5px; border-radius:3px; background:#D8D6CE; margin:0 auto 6px; }
.alt { display:flex; gap:12px; align-items:center; background:#fff; border-radius:20px; padding:10px; border:2px solid transparent; }
.alt.sel { border-color:#4D6B3C; background:#F2F5EC; }
.alt img { width:64px; height:64px; border-radius:14px; object-fit:cover; }
.sec2 { font-size:13px; font-weight:800; letter-spacing:.6px; color:#7C857F; margin-top:4px; }
.art { display:flex; align-items:center; gap:12px; background:#fff; padding:12px 14px; font-size:16px; }
.grupo { border-radius:18px; overflow:hidden; box-shadow:0 6px 16px rgba(29,42,35,.07); }
.grupo .art + .art { border-top:1px solid #F0EEE7; }
.art.si .nm { color:#9AA19C; text-decoration:line-through; }
.art .q { margin-left:auto; color:#7C857F; font-size:14px; font-weight:600; }
"""

MES = [
    ('Hoy, lunes 14', 1486, 1353), ('Martes 15', 1721, 58), ('Miércoles 16', 903, 1345), ('Jueves 17', 1046, 68),
    ('Viernes 18', 208, 823), ('Sábado 19', 821, 690), ('Domingo 20', 61, 59), ('Lunes 21', 1329, 1477),
    ('Martes 22', 699, 977), ('Miércoles 23', 797, 1362),
]

def menu_html():
    dias = ''
    for dia, a, c in MES:
        dias += f'<div class="diah">{dia}</div>'
        for t, i in (('☀️ COMIDA', a), ('🌙 CENA', c)):
            dias += f'<div class="fila"><img src="{foto(i)}"><div style="flex:1"><div class="t">{t}</div><div class="n">{NOMBRES[i]}</div></div><div style="font-size:22px;color:#4D6B3C;font-weight:700">›</div></div>'
    return pagina(f"""<div class="pant" style="gap:12px"><div class="cab"><div><h1>Tu menú</h1><div class="sub">Diciembre · 30 días por delante</div></div><span class="chip">📅 Mes</span></div>{dias}</div>""", 0, CSS)

def menu(scroll=0):
    return capturar(menu_html(), scroll)[0]

ING = [('Lentejas pardinas', '80 g'), ('Espinacas frescas', '100 g'), ('Pimiento verde', '1 (150 g)'), ('Cebolla', '½ (75 g)'), ('Ajo', '1 diente'), ('Pimentón dulce', '1 cdta')]

def receta(marcados=0, reloj=None, pulsa_reloj=False, scroll=0):
    ings = ''.join(f'<div class="ing {"si" if k < marcados else ""}"><div class="ck {"si" if k < marcados else ""}">{"✓" if k < marcados else ""}</div><span class="nm">{n}</span><span class="q">{q}</span></div>' for k, (n, q) in enumerate(ING))
    if reloj is None:
        rl = f'<div class="pill" id="btreloj" style="margin-top:12px;background:#E6EDDC;color:#3C5530;{"transform:scale(.95);" if pulsa_reloj else ""}">⏱ Iniciar 35 min</div>'
    else:
        m, s = divmod(reloj, 60)
        rl = f'<div class="reloj"><span style="font-weight:700">⏱ Paso 2</span><b>{m:02d}:{s:02d}</b><span style="font-weight:700">Pausar</span></div>'
    cuerpo = f"""<div style="height:150px;margin-top:47px"><img src="{foto(1486)}" style="width:100%;height:100%;object-fit:cover;display:block"></div>
      <div style="background:#FBFAF6;border-radius:28px 28px 0 0;margin-top:-28px;padding:18px 22px 120px;display:flex;flex-direction:column;gap:11px;position:relative">
      <div style="font-size:24px;font-weight:700;letter-spacing:-.3px">{NOMBRES[1486]}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><span class="chip">⏱ 45 min</span><span class="chip">🍽 2 raciones</span><span class="chip">🔥 420 kcal</span></div>
      <div style="font-size:19px;font-weight:700">Ingredientes</div><div class="tarjeta" style="padding:2px 0" id="ings">{ings}</div>
      <div style="font-size:19px;font-weight:700">Preparación</div>
      <div class="tarjeta" style="padding:16px"><div style="font-size:12px;font-weight:800;color:#7C857F">PASO 2</div>
      <div style="font-size:16px;line-height:23px;margin-top:4px">Añade las lentejas y el agua y cuece 35 minutos a fuego suave. Al final, las espinacas.</div>{rl}</div></div>"""
    return capturar(pagina(cuerpo, 0, CSS), scroll, cajas=('#ings .ing', '#btreloj'))

ALTS = [1329, 1345, 1033]

def cambiar(sel=None, hoja=1.0):
    base = f"""<div class="pant"><div><h1>Buenas tardes, Lucía</h1><div class="sub">lunes 14 de diciembre</div></div>
      <div style="font-size:18px;font-weight:700">Comida de hoy</div><div class="tarjeta" style="overflow:hidden"><img src="{foto(1486)}" style="width:100%;height:220px;object-fit:cover;display:block">
      <div style="padding:14px 16px 16px"><div class="small">☀️ Comida · 45 min</div><div style="font-size:21px;font-weight:700;margin:4px 0 12px">{NOMBRES[1486]}</div>
      <div class="pill" id="noap" style="background:#FBF1CC;color:#3C5530">🔄 ¿No te apetece?</div></div></div></div>"""
    alts = ''.join(f'<div class="alt {"sel" if i == sel else ""}" id="a{i}"><img src="{foto(i)}"><div style="flex:1"><div style="font-size:15px;font-weight:700;line-height:20px">{NOMBRES[i]}</div><div class="small">☀️ Comida · {m} min</div></div></div>' for i, m in zip(ALTS, (25, 20, 25)))
    hoja_html = '' if hoja <= 0 else f"""<div class="velo" style="opacity:{hoja}"></div><div class="hojab" style="transform:translateY({(1 - hoja) * 100:.0f}%)"><div class="asa"></div>
      <div style="font-size:21px;font-weight:800">¿Qué te apetece hoy?</div><div class="small">Igual de sano y con lo que te gusta</div>{alts}</div>"""
    return capturar(pagina(base + hoja_html, 0, CSS), cajas=('#noap', f'#a{ALTS[0]}'))

COMPRA = [('🥬 FRUTERÍA', [('Espinacas frescas', '200 g'), ('Pimiento verde', '2'), ('Cebolla', '2'), ('Calabacín', '1 ½'), ('Limones', '2')]),
          ('🍗 CARNICERÍA Y PESCADERÍA', [('Pechuga de pavo', '400 g'), ('Muslos de pollo', '4'), ('Pez espada', '2 filetes')]),
          ('🥫 DESPENSA', [('Lentejas pardinas', '160 g'), ('Garbanzos cocidos', '1 bote'), ('Arroz integral', '150 g')])]

def compra(rango=2, marcados=0):
    n = 0
    grupos = ''
    for tit, arts in COMPRA:
        filas = ''
        for nm, q in arts:
            si = n < marcados
            filas += f'<div class="art {"si" if si else ""}" id="art{n}"><div class="ck {"si" if si else ""}">{"✓" if si else ""}</div><span class="nm">{nm}</span><span class="q">{q}</span></div>'
            n += 1
        grupos += f'<div class="sec2">{tit}</div><div class="grupo">{filas}</div>'
    seg = ''.join(f'<div class="{"on" if k == rango else ""}" id="r{k}">{t}</div>' for k, t in enumerate(('Hoy', '3 días', '7 días')))
    total = ('6,80 €', '17,40 €', '38,90 €')[rango]
    cuerpo = f"""<div class="pant" style="gap:12px"><div><h1>Lista de la compra</h1><div class="sub">Solo lo que vas a cocinar</div></div><div class="seg">{seg}</div>
      <div style="display:flex;justify-content:space-between;align-items:center;background:#F2F5EC;border-radius:16px;padding:12px 14px"><span style="font-weight:700;color:#3C5530">💶 Coste aproximado</span><b style="color:#3C5530;font-size:18px">{total}</b></div>{grupos}</div>"""
    return capturar(pagina(cuerpo, 2, CSS), cajas=('#r2', '#art0', '#art1', '#art2'))
