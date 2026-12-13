# Catálogo de ejercicios de Yococino: datos para la app y posturas clave para las animaciones.
# Cada ejercicio: id, nombre, tipo, vista, lugares, niveles, impacto, edad_max (None = cualquiera),
# material, dosis ({'reps': n} o {'segundos': n}; 'lados' si es por pierna/lado), pasos, consejo,
# accesorio (cómo se dibuja: silla, pared…) y claves: [(postura, segundos hasta llegar, segundos quieto, rótulo)].

TODOS = ['casa', 'gimnasio', 'fuera']
SUAVES = ['moverse', 'suave', 'medio', 'intenso']

DE_PIE = dict(hc=4, hl=-4, cc=10, cl=10)
SENTADO = dict(t=0, hc=8, hl=8, cc=70, cl=70, pc=90, pl=90, rc=90, rl=90)


def pie(**k):
    p = dict(DE_PIE)
    p.update(k)
    return p


def sentado(**k):
    p = dict(SENTADO)
    p.update(k)
    return p


def tumbado_boca_arriba(**k):
    p = dict(t=-88, hc=95, hl=95, cc=0, cl=0, pc=140, pl=140, rc=125, rl=125)
    p.update(k)
    return p


EJERCICIOS = [
    # ---------- Movilidad y calentamiento ----------
    dict(
        id='brazos-arriba', nombre='Brazos arriba', tipo='movilidad', vista='frente', lugares=TODOS, niveles=SUAVES, impacto=False, edad_max=None,
        material=None, dosis={'reps': 10},
        pasos=['De pie y con la espalda recta.', 'Sube los brazos por los lados hasta arriba, despacio.', 'Bájalos sin prisa y respira.'],
        consejo='Si te molesta el hombro, sube solo hasta donde estés cómodo.',
        accesorio=None,
        claves=[(dict(hc=8, hl=8, cc=0, cl=0, pc=6, pl=6), 0.0, 0.3, 'Brazos relajados'), (dict(hc=172, hl=172, cc=0, cl=0, pc=6, pl=6), 1.6, 0.4, 'Sube despacio por los lados'), (dict(hc=8, hl=8, cc=0, cl=0, pc=6, pl=6), 1.6, 0.3, 'Baja sin prisa')],
    ),
    dict(
        id='inclinacion-lateral', nombre='Inclinación lateral', tipo='movilidad', vista='frente', lugares=TODOS, niveles=SUAVES, impacto=False, edad_max=None,
        material=None, dosis={'reps': 6, 'lados': True},
        pasos=['De pie, con los pies separados a la anchura de las caderas.', 'Sube un brazo por encima de la cabeza.', 'Inclínate hacia el otro lado sin girar el cuerpo y vuelve.'],
        consejo='Muévete solo hacia los lados, sin echar el cuerpo hacia delante.',
        accesorio=None,
        claves=[
            (dict(hc=168, hl=8, cc=10, pc=8, pl=8), 0.0, 0.2, 'Un brazo arriba'),
            (dict(t=16, hc=160, hl=12, cc=25, pc=8, pl=8), 1.4, 0.5, 'Inclínate hacia el lado'),
            (dict(hc=168, hl=8, cc=10, pc=8, pl=8), 1.2, 0.2, 'Vuelve al centro'),
            (dict(hc=8, hl=168, cl=10, pc=8, pl=8), 0.9, 0.2, 'Cambia de brazo'),
            (dict(t=-16, hc=12, hl=160, cl=25, pc=8, pl=8), 1.4, 0.5, 'Inclínate hacia el otro lado'),
            (dict(hc=8, hl=168, cl=10, pc=8, pl=8), 1.2, 0.2, 'Vuelve al centro'),
        ],
    ),
    dict(
        id='marcha-sitio', nombre='Marcha en el sitio', tipo='cardio', vista='lado', lugares=TODOS, niveles=SUAVES, impacto=False, edad_max=None,
        material=None, dosis={'segundos': 60},
        pasos=['De pie, mirada al frente.', 'Levanta una rodilla y luego la otra, como si caminaras sin moverte.', 'Acompaña con los brazos.'],
        consejo='Si te cuesta el equilibrio, ponte junto a una pared o una silla para apoyarte.',
        accesorio=None,
        claves=[
            (pie(pc=70, rc=95, hc=-28, hl=32, cc=70, cl=70), 0.0, 0.05, 'Sube una rodilla'),
            (pie(hc=2, hl=2, cc=40, cl=40), 0.35, 0.0, 'Baja'),
            (pie(pl=70, rl=95, hc=32, hl=-28, cc=70, cl=70), 0.35, 0.05, 'Ahora la otra'),
            (pie(hc=2, hl=2, cc=40, cl=40), 0.35, 0.0, 'Baja'),
        ],
    ),
    dict(
        id='rodillas-sentado', nombre='Rodillas arriba sentado', tipo='movilidad', vista='lado', lugares=['casa', 'gimnasio'], niveles=['moverse', 'suave'], impacto=False, edad_max=None,
        material='silla', dosis={'reps': 10, 'lados': True},
        pasos=['Siéntate en el borde de una silla firme, sin ruedas.', 'Sube una rodilla hacia el pecho y bájala despacio.', 'Alterna las piernas.'],
        consejo='Agárrate a los lados de la silla si lo necesitas.',
        accesorio='silla_sentado',
        claves=[(sentado(), 0.0, 0.3, 'Sentado, espalda recta'), (sentado(pc=125, rc=115), 1.0, 0.3, 'Sube la rodilla'), (sentado(), 1.0, 0.2, 'Bájala despacio')],
    ),
    dict(
        id='extension-rodilla', nombre='Extensión de rodilla sentado', tipo='fuerza', vista='lado', lugares=['casa', 'gimnasio'], niveles=['moverse', 'suave'], impacto=False, edad_max=None,
        material='silla', dosis={'reps': 10, 'lados': True},
        pasos=['Siéntate con la espalda apoyada.', 'Estira una pierna hasta dejarla recta y aguanta 2 segundos.', 'Bájala despacio y cambia de pierna.'],
        consejo='No bloquees la rodilla de golpe: estírala con control.',
        accesorio='silla_sentado',
        claves=[(sentado(), 0.0, 0.3, 'Sentado, espalda recta'), (sentado(rc=5), 1.2, 0.8, 'Estira la pierna y aguanta'), (sentado(), 1.2, 0.2, 'Bájala despacio')],
    ),
    # ---------- Fuerza en casa ----------
    dict(
        id='sentadilla-silla', nombre='Sentadilla a la silla', tipo='fuerza', vista='lado', lugares=['casa', 'gimnasio'], niveles=['moverse', 'suave', 'medio'], impacto=False, edad_max=None,
        material='silla', dosis={'reps': 10},
        pasos=['De pie delante de una silla, pies a la anchura de las caderas.', 'Baja despacio como si fueras a sentarte, hasta rozar la silla.', 'Sube empujando con los talones.'],
        consejo='Si te cuesta, siéntate del todo y levántate apoyando las manos en los muslos. Si notas dolor, para.',
        accesorio='silla_detras',
        claves=[(pie(), 0.0, 0.4, 'Espalda recta, mirada al frente'), (pie(t=38, hc=82, hl=82, cc=0, cl=0, pc=92, pl=92, rc=92, rl=92), 1.4, 0.4, 'Baja despacio hasta rozar la silla'), (pie(), 1.2, 0.2, 'Sube empujando con los talones')],
    ),
    dict(
        id='sentadilla', nombre='Sentadilla', tipo='fuerza', vista='lado', lugares=TODOS, niveles=['medio', 'intenso'], impacto=False, edad_max=None,
        material=None, dosis={'reps': 12},
        pasos=['Pies a la anchura de los hombros.', 'Baja llevando la cadera atrás, como para sentarte.', 'Sube sin despegar los talones del suelo.'],
        consejo='Las rodillas siguen la dirección de los pies. Baja solo hasta donde controles.',
        accesorio=None,
        claves=[(pie(), 0.0, 0.3, 'Pies firmes en el suelo'), (pie(t=42, hc=86, hl=86, cc=0, cl=0, pc=102, pl=102, rc=112, rl=112), 1.2, 0.3, 'Baja con la cadera atrás'), (pie(), 1.0, 0.2, 'Sube con fuerza')],
    ),
    dict(
        id='flexiones-pared', nombre='Flexiones en la pared', tipo='fuerza', vista='lado', lugares=['casa', 'gimnasio', 'fuera'], niveles=['moverse', 'suave', 'medio'], impacto=False, edad_max=None,
        material='pared', dosis={'reps': 10},
        pasos=['De pie, a un paso de la pared, con las manos apoyadas a la altura del pecho.', 'Dobla los codos y acerca el pecho a la pared.', 'Empuja para volver.'],
        consejo='Mantén el cuerpo recto, como una tabla, de los talones a la cabeza.',
        accesorio='pared',
        claves=[(dict(t=18, pc=-18, pl=-18, tc=-18, tl=-18, hc=104, hl=104, cc=0, cl=0), 0.0, 0.3, 'Manos en la pared, cuerpo recto'), (dict(t=27, pc=-27, pl=-27, tc=-27, tl=-27, hc=66, hl=66, cc=96, cl=96), 1.3, 0.3, 'Acerca el pecho a la pared'), (dict(t=18, pc=-18, pl=-18, tc=-18, tl=-18, hc=104, hl=104, cc=0, cl=0), 1.1, 0.2, 'Empuja para volver')],
    ),
    dict(
        id='flexiones-rodillas', nombre='Flexiones con rodillas', tipo='fuerza', vista='lado', lugares=['casa', 'gimnasio'], niveles=['medio'], impacto=False, edad_max=69,
        material='esterilla', dosis={'reps': 8},
        pasos=['Rodillas en el suelo y manos bajo los hombros.', 'Baja el pecho doblando los codos.', 'Sube empujando el suelo, con el cuerpo recto.'],
        consejo='Pon una toalla doblada bajo las rodillas si te molestan.',
        accesorio='esterilla',
        claves=[(dict(t=62, pc=-62, pl=-62, rc=28, rl=28, hc=0, hl=0), 0.0, 0.3, 'Cuerpo recto de rodillas a cabeza'), (dict(t=74, pc=-74, pl=-74, rc=16, rl=16, hc=-48, hl=-48, cc=55, cl=55), 1.2, 0.2, 'Baja el pecho'), (dict(t=62, pc=-62, pl=-62, rc=28, rl=28, hc=0, hl=0), 1.0, 0.2, 'Sube empujando')],
    ),
    dict(
        id='flexiones', nombre='Flexiones', tipo='fuerza', vista='lado', lugares=['casa', 'gimnasio', 'fuera'], niveles=['intenso'], impacto=False, edad_max=59,
        material='esterilla', dosis={'reps': 10},
        pasos=['Manos bajo los hombros y cuerpo recto de los pies a la cabeza.', 'Baja el pecho casi hasta el suelo.', 'Sube empujando, sin hundir la cadera.'],
        consejo='Si no llegas a 10, haz el resto con las rodillas apoyadas.',
        accesorio='esterilla',
        claves=[(dict(t=76, pc=-76, pl=-76, tc=70, tl=70, hc=0, hl=0), 0.0, 0.3, 'Cuerpo recto como una tabla'), (dict(t=84, pc=-84, pl=-84, tc=78, tl=78, hc=-52, hl=-52, cc=60, cl=60), 1.1, 0.2, 'Baja el pecho'), (dict(t=76, pc=-76, pl=-76, tc=70, tl=70, hc=0, hl=0), 0.9, 0.2, 'Sube sin hundir la cadera')],
    ),
    dict(
        id='puente-gluteo', nombre='Puente de glúteo', tipo='fuerza', vista='lado', lugares=['casa', 'gimnasio'], niveles=['suave', 'medio', 'intenso'], impacto=False, edad_max=None,
        material='esterilla', dosis={'reps': 12},
        pasos=['Túmbate boca arriba con las rodillas dobladas y los pies apoyados.', 'Sube la cadera apretando los glúteos.', 'Bájala despacio sin llegar a apoyarla del todo.'],
        consejo='Empuja con los talones y no arquees la zona lumbar.',
        accesorio='esterilla',
        claves=[(tumbado_boca_arriba(), 0.0, 0.3, 'Boca arriba, pies apoyados'), (tumbado_boca_arriba(t=-112, pc=118, pl=118, rc=95, rl=95), 1.2, 0.6, 'Sube la cadera y aprieta'), (tumbado_boca_arriba(), 1.1, 0.2, 'Bájala despacio')],
    ),
    dict(
        id='zancada-atras', nombre='Zancada atrás', tipo='fuerza', vista='lado', lugares=TODOS, niveles=['medio', 'intenso'], impacto=False, edad_max=69,
        material=None, dosis={'reps': 8, 'lados': True},
        pasos=['De pie, pies juntos.', 'Da un paso largo hacia atrás y baja hasta que la rodilla de atrás casi roce el suelo.', 'Vuelve a la posición inicial y cambia de pierna.'],
        consejo='El tronco recto y la rodilla de delante por encima del tobillo.',
        accesorio=None,
        claves=[(pie(), 0.0, 0.3, 'Pies juntos'), (pie(t=4, pc=-28, rc=100, tc=-40, pl=72, rl=78, hc=12, hl=-8, cc=20), 1.2, 0.3, 'Paso atrás y baja'), (pie(), 1.0, 0.2, 'Vuelve y cambia de pierna')],
    ),
    dict(
        id='talones', nombre='Elevación de talones', tipo='fuerza', vista='lado', lugares=TODOS, niveles=['moverse', 'suave', 'medio'], impacto=False, edad_max=None,
        material='silla', dosis={'reps': 12},
        pasos=['De pie, apoyando las manos en el respaldo de una silla.', 'Sube los talones y quédate de puntillas un momento.', 'Bájalos despacio.'],
        consejo='Ayuda al equilibrio y a la circulación de las piernas.',
        accesorio='silla_apoyo',
        claves=[(pie(hc=62, hl=62, cc=25, cl=25), 0.0, 0.3, 'Manos en la silla'), (pie(hc=62, hl=62, cc=25, cl=25, tc=-38, tl=-38), 0.9, 0.6, 'Sube de puntillas'), (pie(hc=62, hl=62, cc=25, cl=25), 0.9, 0.2, 'Baja despacio')],
    ),
    dict(
        id='plancha', nombre='Plancha', tipo='fuerza', vista='lado', lugares=['casa', 'gimnasio'], niveles=['medio', 'intenso'], impacto=False, edad_max=69,
        material='esterilla', dosis={'segundos': 30},
        pasos=['Antebrazos en el suelo, codos bajo los hombros.', 'Estira las piernas y apoya las puntas de los pies.', 'Aguanta con el cuerpo recto y respira.'],
        consejo='Si te cuesta, apoya las rodillas. Mejor 15 segundos bien hechos que 40 mal.',
        accesorio='esterilla',
        claves=[(dict(t=82, pc=-82, pl=-82, tc=72, tl=72, hc=0, hl=0, cc=90, cl=90), 0.0, 1.0, 'Cuerpo recto, mirada al suelo'), (dict(t=81, pc=-81, pl=-81, tc=72, tl=72, hc=0, hl=0, cc=90, cl=90, y=-3), 1.0, 1.0, 'Respira tranquilo')],
    ),
    dict(
        id='equilibrio-un-pie', nombre='Equilibrio a un pie', tipo='equilibrio', vista='lado', lugares=TODOS, niveles=SUAVES, impacto=False, edad_max=None,
        material='silla', dosis={'segundos': 20, 'lados': True},
        pasos=['De pie junto a una silla, con una mano en el respaldo.', 'Levanta un pie del suelo y aguanta.', 'Cambia de pierna.'],
        consejo='Cuando lo controles, prueba a soltar la mano unos segundos.',
        accesorio='silla_apoyo',
        claves=[(pie(hc=62, cc=25), 0.0, 0.4, 'Una mano en la silla'), (pie(hc=62, cc=25, pc=60, rc=85), 1.0, 1.4, 'Sube un pie y aguanta'), (pie(hc=62, cc=25), 0.8, 0.3, 'Bájalo y cambia')],
    ),
    dict(
        id='pierna-lateral', nombre='Pierna al lado', tipo='fuerza', vista='frente', lugares=TODOS, niveles=['moverse', 'suave', 'medio'], impacto=False, edad_max=None,
        material=None, dosis={'reps': 10, 'lados': True},
        pasos=['De pie, con el cuerpo recto (puedes apoyarte en una silla).', 'Lleva una pierna hacia el lado, sin inclinarte.', 'Vuelve despacio y cambia de pierna.'],
        consejo='Movimiento corto y controlado: no hace falta subir mucho.',
        accesorio=None,
        claves=[(dict(hc=10, hl=10, pc=5, pl=5), 0.0, 0.3, 'Cuerpo recto'), (dict(t=-4, hc=10, hl=10, pc=5, pl=32), 1.0, 0.3, 'Pierna al lado'), (dict(hc=10, hl=10, pc=5, pl=5), 0.9, 0.2, 'Vuelve despacio')],
    ),
    dict(
        id='escaladores', nombre='Escaladores', tipo='cardio', vista='lado', lugares=['casa', 'gimnasio'], niveles=['intenso'], impacto=True, edad_max=54,
        material='esterilla', dosis={'segundos': 30},
        pasos=['Posición de plancha con los brazos estirados.', 'Lleva una rodilla hacia el pecho y luego la otra, rápido.', 'La cadera baja y los hombros sobre las manos.'],
        consejo='Empieza despacio y ve cogiendo ritmo.',
        accesorio='esterilla',
        claves=[(dict(t=72, pc=55, rc=120, pl=-72, tc=70, tl=70, hc=0, hl=0), 0.0, 0.05, 'Rodilla al pecho'), (dict(t=72, pc=-72, pl=55, rl=120, tc=70, tl=70, hc=0, hl=0), 0.35, 0.05, 'Cambia rápido')],
    ),
    dict(
        id='saltos-tijera', nombre='Saltos de tijera', tipo='cardio', vista='frente', lugares=['casa', 'gimnasio', 'fuera'], niveles=['intenso'], impacto=True, edad_max=54,
        material=None, dosis={'segundos': 30},
        pasos=['De pie, pies juntos y brazos abajo.', 'Salta abriendo piernas y subiendo los brazos.', 'Salta de nuevo para cerrar.'],
        consejo='Cae suave sobre la parte delantera del pie. Sin saltar, también vale: abre y cierra caminando.',
        accesorio=None,
        claves=[(dict(hc=8, hl=8, pc=3, pl=3), 0.0, 0.05, 'Pies juntos'), (dict(hc=160, hl=160, pc=20, pl=20, y=-12), 0.3, 0.05, 'Abre arriba'), (dict(hc=8, hl=8, pc=3, pl=3), 0.3, 0.05, 'Cierra')],
    ),
    # ---------- Gimnasio (con mancuernas) ----------
    dict(
        id='sentadilla-copa', nombre='Sentadilla con mancuerna', tipo='fuerza', vista='lado', lugares=['gimnasio'], niveles=['medio', 'intenso'], impacto=False, edad_max=None,
        material='mancuernas', dosis={'reps': 10},
        pasos=['Sujeta una mancuerna contra el pecho con las dos manos.', 'Baja con la espalda recta y la cadera atrás.', 'Sube empujando con los talones.'],
        consejo='Empieza con poco peso: la técnica es lo primero.',
        accesorio='pesas',
        claves=[(pie(hc=35, hl=35, cc=120, cl=120), 0.0, 0.3, 'Mancuerna contra el pecho'), (pie(t=36, hc=60, hl=60, cc=110, cl=110, pc=100, pl=100, rc=108, rl=108), 1.3, 0.3, 'Baja con la espalda recta'), (pie(hc=35, hl=35, cc=120, cl=120), 1.1, 0.2, 'Sube con los talones')],
    ),
    dict(
        id='peso-muerto-rumano', nombre='Peso muerto rumano', tipo='fuerza', vista='lado', lugares=['gimnasio'], niveles=['medio', 'intenso'], impacto=False, edad_max=69,
        material='mancuernas', dosis={'reps': 10},
        pasos=['De pie, una mancuerna en cada mano delante de los muslos.', 'Lleva la cadera atrás y baja las pesas pegadas a las piernas, rodillas un poco dobladas.', 'Sube apretando los glúteos.'],
        consejo='La espalda siempre recta. Baja solo hasta donde notes estirar detrás de los muslos.',
        accesorio='pesas',
        claves=[(pie(hc=4, hl=4, cc=0, cl=0), 0.0, 0.3, 'Espalda recta'), (pie(t=68, hc=0, hl=0, cc=0, cl=0, pc=15, pl=15, rc=25, rl=25), 1.4, 0.3, 'Cadera atrás, pesas pegadas'), (pie(hc=4, hl=4, cc=0, cl=0), 1.2, 0.2, 'Sube apretando glúteos')],
    ),
    dict(
        id='press-hombros', nombre='Press de hombros', tipo='fuerza', vista='frente', lugares=['gimnasio'], niveles=['medio', 'intenso'], impacto=False, edad_max=None,
        material='mancuernas', dosis={'reps': 10},
        pasos=['De pie o sentado, mancuernas a la altura de los hombros.', 'Empuja hacia arriba hasta estirar los brazos.', 'Baja despacio a la altura de los hombros.'],
        consejo='No arquees la espalda: aprieta el abdomen.',
        accesorio='pesas',
        claves=[(dict(hc=88, hl=88, cc=92, cl=92, pc=6, pl=6), 0.0, 0.3, 'Pesas a la altura de los hombros'), (dict(hc=162, hl=162, cc=14, cl=14, pc=6, pl=6), 1.1, 0.3, 'Empuja hacia arriba'), (dict(hc=88, hl=88, cc=92, cl=92, pc=6, pl=6), 1.2, 0.2, 'Baja despacio')],
    ),
    dict(
        id='remo-mancuerna', nombre='Remo con mancuerna', tipo='fuerza', vista='lado', lugares=['gimnasio'], niveles=['medio', 'intenso'], impacto=False, edad_max=None,
        material='mancuernas', dosis={'reps': 10, 'lados': True},
        pasos=['Inclínate hacia delante con una mano apoyada en un banco.', 'Tira de la mancuerna hacia la cadera llevando el codo atrás.', 'Bájala despacio.'],
        consejo='La espalda recta y quieta: solo se mueve el brazo.',
        accesorio='banco',
        claves=[(dict(t=70, hl=0, cl=0, hc=0, cc=0, pc=-8, pl=6, rc=10, rl=20), 0.0, 0.3, 'Espalda recta, brazo estirado'), (dict(t=70, hl=0, cl=0, hc=-58, cc=112, pc=-8, pl=6, rc=10, rl=20), 1.0, 0.3, 'Codo hacia atrás'), (dict(t=70, hl=0, cl=0, hc=0, cc=0, pc=-8, pl=6, rc=10, rl=20), 1.1, 0.2, 'Baja despacio')],
    ),
    dict(
        id='curl-biceps', nombre='Curl de bíceps', tipo='fuerza', vista='lado', lugares=['gimnasio', 'casa'], niveles=['suave', 'medio', 'intenso'], impacto=False, edad_max=None,
        material='mancuernas', dosis={'reps': 12},
        pasos=['De pie, una mancuerna en cada mano (en casa vale una botella de agua).', 'Dobla los codos y sube las pesas hacia los hombros.', 'Bájalas despacio sin mover los codos.'],
        consejo='Los codos pegados al cuerpo durante todo el movimiento.',
        accesorio='pesas',
        claves=[(pie(hc=2, hl=2, cc=4, cl=4), 0.0, 0.3, 'Codos pegados al cuerpo'), (pie(hc=6, hl=6, cc=140, cl=140), 1.0, 0.3, 'Sube las pesas'), (pie(hc=2, hl=2, cc=4, cl=4), 1.2, 0.2, 'Bájalas despacio')],
    ),
    # ---------- Caminar y trotar ----------
    dict(
        id='caminar', nombre='Caminar a buen ritmo', tipo='cardio', vista='lado', lugares=['fuera', 'casa', 'gimnasio'], niveles=SUAVES, impacto=False, edad_max=None,
        material=None, dosis={'segundos': 1200},
        pasos=['Camina a un ritmo en el que puedas hablar, pero no cantar.', 'Espalda recta, mirada al frente y brazos sueltos.', 'Empieza y termina los últimos minutos más despacio.'],
        consejo='Calzado cómodo y agua a mano. Si hace mucho calor, mejor a primera hora o al atardecer.',
        accesorio='caminar',
        claves=[
            (pie(pc=24, rc=4, pl=-22, rl=12, tl=-10, hc=-24, hl=24, cc=25, cl=25, t=3), 0.0, 0.0, 'Paso largo y cómodo'),
            (pie(pc=0, rc=8, pl=8, rl=62, hc=0, hl=0, cc=25, cl=25, t=3), 0.32, 0.0, 'Brazos sueltos'),
            (pie(pl=24, rl=4, pc=-22, rc=12, tc=-10, hc=24, hl=-24, cc=25, cl=25, t=3), 0.32, 0.0, 'Mirada al frente'),
            (pie(pl=0, rl=8, pc=8, rc=62, hc=0, hl=0, cc=25, cl=25, t=3), 0.32, 0.0, 'Respira tranquilo'),
        ],
    ),
    dict(
        id='trotar', nombre='Trote suave', tipo='cardio', vista='lado', lugares=['fuera', 'gimnasio'], niveles=['medio', 'intenso'], impacto=True, edad_max=64,
        material=None, dosis={'segundos': 900},
        pasos=['Trota despacio, a un ritmo que puedas mantener.', 'Pasos cortos y brazos doblados.', 'Si te falta el aire, camina un minuto y sigue.'],
        consejo='Alternar 2 minutos de trote y 1 caminando es una buena forma de empezar.',
        accesorio='caminar',
        claves=[
            (pie(pc=40, rc=40, pl=-30, rl=60, hc=-30, hl=34, cc=90, cl=90, t=8, y=-6), 0.0, 0.0, 'Pasos cortos'),
            (pie(pc=10, rc=70, pl=10, rl=20, hc=0, hl=0, cc=90, cl=90, t=8), 0.22, 0.0, 'Brazos doblados'),
            (pie(pl=40, rl=40, pc=-30, rc=60, hc=34, hl=-30, cc=90, cl=90, t=8, y=-6), 0.22, 0.0, 'Ritmo cómodo'),
            (pie(pl=10, rl=70, pc=10, rc=20, hc=0, hl=0, cc=90, cl=90, t=8), 0.22, 0.0, 'Respira'),
        ],
    ),
    # ---------- Estiramientos ----------
    dict(
        id='estiramiento-isquios', nombre='Estiramiento de la parte de atrás del muslo', tipo='estiramiento', vista='lado', lugares=['casa', 'gimnasio'], niveles=SUAVES, impacto=False, edad_max=None,
        material='silla', dosis={'segundos': 20, 'lados': True},
        pasos=['Siéntate en el borde de la silla y estira una pierna con el talón en el suelo.', 'Inclínate un poco hacia delante con la espalda recta.', 'Aguanta respirando y cambia de pierna.'],
        consejo='Notarás que estira, pero nunca debe doler.',
        accesorio='silla_sentado',
        claves=[(sentado(pc=72, rc=0, tc=40), 0.0, 0.4, 'Una pierna estirada'), (sentado(t=30, pc=72, rc=0, tc=40, hc=60, hl=60, cc=10, cl=10), 1.4, 1.6, 'Inclínate y aguanta')],
    ),
    dict(
        id='estiramiento-cuadriceps', nombre='Estiramiento del muslo', tipo='estiramiento', vista='lado', lugares=TODOS, niveles=SUAVES, impacto=False, edad_max=None,
        material='silla', dosis={'segundos': 20, 'lados': True},
        pasos=['De pie, con una mano en el respaldo de una silla.', 'Dobla una rodilla y coge el pie por detrás con la otra mano.', 'Aguanta con las rodillas juntas y cambia de pierna.'],
        consejo='Si no llegas al pie, apóyalo en una silla por detrás o usa una toalla.',
        accesorio='silla_apoyo',
        claves=[(pie(hl=62, cl=25), 0.0, 0.4, 'Mano en la silla'), (pie(hl=62, cl=25, pc=-12, rc=150, hc=-22, cc=0), 1.2, 1.8, 'Coge el pie y aguanta')],
    ),
    dict(
        id='estiramiento-gemelo', nombre='Estiramiento del gemelo', tipo='estiramiento', vista='lado', lugares=TODOS, niveles=SUAVES, impacto=False, edad_max=None,
        material='pared', dosis={'segundos': 20, 'lados': True},
        pasos=['Frente a una pared, con las manos apoyadas.', 'Lleva una pierna atrás con el talón en el suelo y dobla la de delante.', 'Aguanta y cambia de pierna.'],
        consejo='El talón de atrás no se levanta del suelo.',
        accesorio='pared',
        claves=[(dict(t=14, hc=100, hl=100, cc=10, cl=10, pc=-6, pl=-6, tc=-6, tl=-6), 0.0, 0.4, 'Manos en la pared'), (dict(t=22, hc=100, hl=100, cc=20, cl=20, pc=-32, rc=0, tc=-32, pl=26, rl=40, tl=0), 1.2, 1.8, 'Pierna atrás y aguanta')],
    ),
]
