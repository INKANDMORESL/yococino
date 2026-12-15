// Pruebas de las reglas de seguridad. En GitHub se ejecutan con: deno test supabase/functions/_shared
import { motivosNoApta, restriccionesDe, textoIncumple } from './alergenos.ts';
import { comidasDelDia, edadEn, energiaDiaria, factorRacion } from './nutricion.ts';
import { frutasDelMes, frutasFueraDeTemporada } from './temporada.ts';
import { contieneAlimento, contienePalabra, limpiarNombre } from './texto.ts';
import { categoriasDe, compartenPrincipal, principalesDe } from './categorias.ts';
import { aparatosEnTexto, aparatosQueFaltan } from './aparatos.ts';
import { cercaDe, encajaPreferencia, interpretarPreferencias } from './preferencias.ts';
import { especialesDe, pascua } from './especiales.ts';
import { equivalentesDe } from './equivalentes.ts';
import { estacionDe, pegaConEstacion, temperaturaPlato } from './estacion.ts';
import { llevaIngredienteDuro } from './coccion.ts';
import { esDulce, LISTA_DULCES } from './dulces.ts';
import { repararJSON } from './json.ts';
import { lunesDe, proponerAprovechamientos } from './aprovechar.ts';
import { costeRacion, gramosDe, presupuestoValido } from './precios.ts';
import { avisosNutricion, embedDe, extraerUrl, normalizarUrl, plataformaDe, textoAvisos, urlPermitida } from './importar_reglas.ts';

type Caso = [string, () => boolean];

export const CASOS: Caso[] = [
  // Texto
  ['"pan" coincide con "pan integral"', () => contienePalabra('Pan integral', 'pan')],
  ['"pan" no coincide con "panceta"', () => !contienePalabra('panceta ahumada', 'pan')],
  ['plural: "tomates" contiene "tomate"', () => contienePalabra('tomates cherry', 'tomate')],
  ['"coliflores" encuentra "coliflor"', () => contieneAlimento('coliflor al horno', 'coliflores')],
  ['"nueces" encuentra "nuez"', () => contieneAlimento('nuez picada', 'nueces')],
  ['"aguacates" encuentra "aguacate"', () => contieneAlimento('aguacate maduro', 'aguacates')],
  ['importar: saca el enlace del texto compartido', () => extraerUrl('Mira esto 😍 https://vm.tiktok.com/ZMabc123/ ¡qué rico!') === 'https://vm.tiktok.com/ZMabc123/'],
  ['importar: no permite direcciones internas', () => !urlPermitida('http://127.0.0.1/x') && !urlPermitida('http://localhost:54321') && !urlPermitida('https://abc.supabase.co/rest') && urlPermitida('https://www.tiktok.com/@a/video/1')],
  ['importar: quita parámetros de seguimiento', () => normalizarUrl('https://www.instagram.com/reel/ABC/?igsh=xyz&utm_source=ig') === 'https://instagram.com/reel/ABC'],
  ['importar: reconoce la red social', () => plataformaDe('https://vm.tiktok.com/x') === 'tiktok' && plataformaDe('https://youtu.be/x') === 'youtube' && plataformaDe('https://blog.com/r') === 'web'],
  ['importar: avisa de grasas y azúcar altos', () => textoAvisos(avisosNutricion({ kcal: 600, grasas: 30, azucares: 40 })) === 'Tiene alto contenido en grasas y azúcar.'],
  ['importar: vídeo de YouTube, TikTok e Instagram', () =>
    embedDe('https://youtu.be/dQw4w9WgXcQ') === 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ' &&
    embedDe('https://www.tiktok.com/@cocina/video/7300000000000000000') === 'https://www.tiktok.com/embed/v2/7300000000000000000' &&
    embedDe('https://www.instagram.com/reel/Cabc123/') === 'https://www.instagram.com/reel/Cabc123/embed' &&
    embedDe('https://blog.com/receta') === null],
  ['mismo día: pollo a mediodía y pollo en la cena se repite', () => compartenPrincipal(principalesDe({ nombre: 'Pollo al curry con arroz' }), principalesDe({ nombre: 'Ensalada de pollo y aguacate' }))],
  ['mismo día: garbanzos y lentejas son legumbre las dos', () => compartenPrincipal(principalesDe({ nombre: 'Garbanzos con espinacas' }), principalesDe({ nombre: 'Lentejas estofadas' }))],
  ['mismo día: pollo y merluza no se repiten', () => !compartenPrincipal(principalesDe({ nombre: 'Pollo al ajillo' }), principalesDe({ nombre: 'Merluza en salsa verde' }))],
  ['mismo día: el caldo de pollo de unas lentejas no cuenta como pollo', () =>
    !principalesDe({ nombre: 'Lentejas con verduras', ingredientes: [{ nombre: 'lentejas' }, { nombre: 'caldo de pollo' }] }).has('pollo')],
  ['gustos: «menos legumbres» no las quita, las deja pocas veces', () => { const p = interpretarPreferencias('Quiero que me aparezcan menos recetas con legumbres').prefs; return p.menos?.[0] === 'legumbres' && !p.evitar.length; }],
  ['gustos: «de vez en cuando» y «no tantas» son pocas veces', () => interpretarPreferencias('lentejas de vez en cuando').prefs.menos?.[0] === 'lentejas' && interpretarPreferencias('no tantas alubias').prefs.menos?.[0] === 'alubias'],
  ['gustos: «menos cantidad» o «al menos» no son un alimento', () => !interpretarPreferencias('comer menos cantidad').prefs.menos && !interpretarPreferencias('al menos fruta en el desayuno').prefs.menos],
  ['gustos: pocas veces = una cada 2 semanas', () => cercaDe('2026-12-20', ['2026-12-07']) && !cercaDe('2026-12-21', ['2026-12-07'])],
  ['precios: 200 g a 10 €/kg son 2 €; 2 huevos de 60 g a 3 €/kg, 0,36 €', () =>
    costeRacion([{ nombre: 'pollo', cantidad: 200, unidad: 'g' }, { nombre: 'huevo', cantidad: 2, unidad: 'ud' }, { nombre: 'sal', cantidad: null, unidad: 'al gusto' }], 1, (n) =>
      n === 'pollo' ? { eur_kg: 10, g_ud: null } : n === 'huevo' ? { eur_kg: 3, g_ud: 60 } : undefined) === 2.36],
  ['precios: una cucharada son 15 g y lo que va al gusto no cuenta', () => gramosDe(2, 'cda', null) === 30 && gramosDe(null, 'al gusto', null) === 0],
  ['presupuesto: se queda entre 20 y 80 € y vacío es «me da igual»', () => presupuestoValido(5) === 20 && presupuestoValido(200) === 80 && presupuestoValido(null) === null && presupuestoValido(42) === 42],
  ['aprovechar: el lunes de la semana', () => lunesDe('2026-12-17') === '2026-12-14' && lunesDe('2026-12-20') === '2026-12-14' && lunesDe('2026-12-14') === '2026-12-14'],
  ['aprovechar: sofrito del jueves para el viernes y congelar para la semana siguiente', () => {
    const so = [{ base: 'sofrito', paso: 0, ingredientes: ['cebolla'] }];
    const p = proponerAprovechamientos(
      [
        { id: 1, fecha: '2026-12-17', tipo: 'almuerzo', receta: { id: 10, bases: so } },
        { id: 3, fecha: '2026-12-18', tipo: 'almuerzo', receta: { id: 12, bases: so } },
        { id: 4, fecha: '2026-12-15', tipo: 'cena', receta: { id: 13, bases: [], congelable: true } },
        { id: 5, fecha: '2026-12-22', tipo: 'cena', receta: { id: 14, bases: [] } },
        { id: 6, fecha: '2026-12-16', tipo: 'desayuno', receta: { id: 15, bases: so } },
      ] as never,
      '2026-12-14',
    );
    return p.length === 2 && p[0].base === 'sofrito' && p[0].origen === 1 && p[0].destino === 3 && p[1].tipo === 'congelar' && p[1].destino === 5;
  }],
  ['IA: aprovecha un JSON con espacios de más al final', () => JSON.stringify(repararJSON('{"dias":[{"fecha":"x","comidas":[]}]}\n\n  \n')) === '{"dias":[{"fecha":"x","comidas":[]}]}'],
  ['IA: de un menú cortado se queda con lo completo', () => {
    const r = repararJSON('{"dias":[{"fecha":"a","comidas":[{"tipo_comida":"cena","receta_id":3}]},{"fecha":"b","comidas":[{"tipo_comida":"ce') as { dias: { comidas: unknown[] }[] } | null;
    return !!r && r.dias.length === 1 && r.dias[0].comidas.length === 1;
  }],
  ['IA: llaves dentro de un texto no confunden y sin nada completo da null', () =>
    (repararJSON('{"dias":[{"fecha":"a{b]c","comidas":[]},{"fe') as { dias: unknown[] }).dias.length === 1 && repararJSON('{"dias":[{"fe') === null],
  ['importar: receta equilibrada sin avisos', () => avisosNutricion({ kcal: 550, grasas: 15, grasas_saturadas: 3, azucares: 8, sal: 1 }).length === 0],
  ['categoría: pollo al horno es carne y pollo', () => { const c = categoriasDe({ nombre: 'Pollo al horno con patatas' }); return c.categorias.includes('carne') && c.sub.includes('pollo') && !c.categorias.includes('vegetal'); }],
  ['categoría: lomo de salmón es pescado azul, no cerdo', () => { const c = categoriasDe({ nombre: 'Lomo de salmón a la plancha' }); return c.sub.includes('azul') && !c.sub.includes('cerdo'); }],
  ['categoría: jamón de pavo es pavo, no cerdo', () => { const c = categoriasDe({ nombre: 'Tostada', ingredientes: [{ nombre: 'jamón de pavo' }] }); return c.sub.includes('pavo') && !c.sub.includes('cerdo'); }],
  ['categoría: lentejas con verduras es legumbre y vegetal', () => { const c = categoriasDe({ nombre: 'Lentejas estofadas con verduras' }); return c.categorias.includes('legumbres') && c.categorias.includes('vegetal'); }],
  ['categoría: merluza es pescado blanco', () => categoriasDe({ nombre: 'Merluza en salsa verde' }).sub.includes('blanco')],
  ['categoría: mejillones son marisco', () => categoriasDe({ nombre: 'Mejillones al vapor' }).categorias.includes('marisco')],
  ['nombre: quita "(sin pescado)"', () => limpiarNombre('Pollo al horno con pisto (sin pescado)') === 'Pollo al horno con pisto'],
  ['nombre: quita "(sin gluten 2)" y "(variante)"', () => limpiarNombre('Tostada con tomate (sin gluten 2)') === 'Tostada con tomate' && limpiarNombre('Crema de calabaza (variante)') === 'Crema de calabaza'],
  ['nombre: respeta "sin anchoas" y otros paréntesis', () => limpiarNombre('Ensalada César sin anchoas') === 'Ensalada César sin anchoas' && limpiarNombre('Huevos rotos (estilo casero)') === 'Huevos rotos (estilo casero)'],

  // Gluten
  ['gluten: "pan integral" no es apto', () => textoIncumple('pan integral', 'gluten')],
  ['gluten: "pan sin gluten" es apto', () => !textoIncumple('pan sin gluten', 'gluten')],
  ['gluten: "harina de arroz" es apta', () => !textoIncumple('harina de arroz', 'gluten')],
  ['gluten: "harina de trigo" no es apta', () => textoIncumple('harina de trigo', 'gluten')],
  ['gluten: "trigo sarraceno" es apto', () => !textoIncumple('trigo sarraceno', 'gluten')],
  ['gluten: "copos de avena" no son aptos', () => textoIncumple('copos de avena', 'gluten')],
  ['gluten: "panceta" es apta', () => !textoIncumple('panceta', 'gluten')],

  // Lácteos y lactosa
  ['lactosa: "yogur sin lactosa" es apto', () => !textoIncumple('yogur natural sin lactosa', 'lactosa')],
  ['lactosa: "queso fresco" no es apto', () => textoIncumple('queso fresco batido', 'lactosa')],
  ['proteína de leche: "yogur sin lactosa" NO es apto', () => textoIncumple('yogur natural sin lactosa', 'lacteos')],
  ['lácteos: "leche de avena" es apta', () => !textoIncumple('leche de avena', 'lacteos')],
  ['lácteos: "mantequilla de cacahuete" no es lácteo', () => !textoIncumple('mantequilla de cacahuete', 'lacteos')],
  ['cacahuete: "mantequilla de cacahuete" no es apta', () => textoIncumple('mantequilla de cacahuete', 'cacahuetes')],

  // Huevo, marisco, frutos secos, sésamo
  ['huevo: "tortilla francesa" no es apta', () => textoIncumple('tortilla francesa', 'huevos')],
  ['huevo: "tortillas de trigo" son aptas', () => !textoIncumple('tortillas de trigo', 'huevos')],
  ['marisco: "langostinos" no son aptos', () => textoIncumple('langostinos cocidos', 'crustaceos')],
  ['moluscos: "calamares" no son aptos', () => textoIncumple('calamares a la plancha', 'moluscos')],
  ['frutos secos: "nuez moscada" es apta', () => !textoIncumple('nuez moscada', 'frutos_cascara')],
  ['frutos secos: "nueces" no son aptas', () => textoIncumple('nueces', 'frutos_cascara')],
  ['sésamo: "hummus" no es apto', () => textoIncumple('hummus', 'sesamo')],

  // Encuesta -> restricciones
  ['encuesta: celiaquía -> gluten', () => restriccionesDe(['Celiaquía (gluten)'], []).codigos.includes('gluten')],
  ['encuesta: marisco -> crustáceos y moluscos', () => {
    const c = restriccionesDe(['Marisco'], []).codigos;
    return c.includes('crustaceos') && c.includes('moluscos');
  }],
  ['encuesta: proteína de leche anula la excepción de lactosa', () => {
    const c = restriccionesDe(['Lactosa', 'Proteína de leche'], []).codigos;
    return c.includes('lacteos') && !c.includes('lactosa');
  }],
  ['encuesta: alergia escrita a mano pasa a alimentos a evitar', () =>
    restriccionesDe(['Kiwi'], []).otrosAlimentos.includes('Kiwi')],

  // Recetas completas
  ['receta con etiqueta de gluten se rechaza para celíacos', () =>
    motivosNoApta({ nombre: 'Ensalada', alergenos: ['gluten'], ingredientes: [{ nombre: 'lechuga' }] },
      restriccionesDe(['Celiaquía (gluten)'], [])).length > 0],
  ['receta sin etiqueta pero con pan se rechaza para celíacos (segunda barrera)', () =>
    motivosNoApta({ nombre: 'Tostada con tomate', alergenos: [], ingredientes: [{ nombre: 'pan de payés' }, { nombre: 'tomate' }] },
      restriccionesDe(['Celiaquía (gluten)'], [])).length > 0],
  ['receta con lácteos sin lactosa es apta para intolerantes a la lactosa', () =>
    motivosNoApta({ nombre: 'Yogur con fruta', alergenos: ['lacteos'], ingredientes: [{ nombre: 'yogur natural sin lactosa' }, { nombre: 'fresas' }] },
      restriccionesDe(['Lactosa'], [])).length === 0],
  ['"Tostada con tomate" con pan sin gluten es apta para celíacos', () =>
    motivosNoApta({ nombre: 'Tostada con tomate', alergenos: [], ingredientes: [{ nombre: 'pan sin gluten' }, { nombre: 'tomate' }] },
      restriccionesDe(['Celiaquía (gluten)'], [])).length === 0],
  ['"Tostada con tomate" sin pan en la lista se rechaza (el nombre delata el pan)', () =>
    motivosNoApta({ nombre: 'Tostada con tomate', alergenos: [], ingredientes: [{ nombre: 'tomate' }, { nombre: 'aceite de oliva' }] },
      restriccionesDe(['Celiaquía (gluten)'], [])).length > 0],
  ['"no me gusta" la coliflor excluye "crema de coliflor"', () =>
    motivosNoApta({ nombre: 'Crema de coliflor', alergenos: [], ingredientes: [{ nombre: 'coliflor' }] },
      restriccionesDe([], ['coliflores'])).length > 0],
  ['receta apta sin restricciones', () =>
    motivosNoApta({ nombre: 'Pollo al horno', alergenos: [], ingredientes: [{ nombre: 'pechuga de pollo' }] },
      restriccionesDe([], [])).length === 0],

  // Fruta de temporada
  ['temporada: sandía en enero está fuera', () => frutasFueraDeTemporada(['sandía'], 1).join() === 'sandía'],
  ['temporada: sandía en julio está bien', () => frutasFueraDeTemporada(['Sandía fresca'], 7).length === 0],
  ['temporada: mandarina en diciembre está bien', () => frutasFueraDeTemporada(['mandarinas'], 12).length === 0],
  ['temporada: fresas en octubre están fuera', () => frutasFueraDeTemporada(['Yogur con fresas'], 10).join() === 'fresa'],
  ['temporada: "ciruelas pasas" valen todo el año', () => frutasFueraDeTemporada(['ciruelas pasas'], 1).length === 0],
  ['temporada: manzana y plátano siempre', () => frutasFueraDeTemporada(['manzana', 'plátano'], 3).length === 0],
  ['temporada: "melón" no se confunde con "melocotón"', () => frutasFueraDeTemporada(['melón'], 6).length === 0 && frutasFueraDeTemporada(['melocotón'], 1).join() === 'melocotón'],
  ['temporada: la naranja pasa de diciembre a mayo', () => frutasDelMes(12).includes('naranja') && frutasDelMes(3).includes('naranja') && !frutasDelMes(8).includes('naranja')],

  // Energía
  ['edad: cumple años mañana', () => edadEn('1990-10-23', '2026-10-22') === 35],
  ['edad: cumplió ayer', () => edadEn('1990-10-21', '2026-10-22') === 36],
  ['energía: perder peso con déficit moderado (máx. 500 kcal)', () => {
    const e = energiaDiaria({ sexo: 'hombre', edad: 40, alturaCm: 185, pesoKg: 96, pesoObjetivoKg: 85, objetivo: 'perder', actividad: 'poca' });
    return e.gasto - e.kcal <= 500 && e.kcal < e.gasto && e.kcal >= 1700;
  }],
  ['energía: nunca por debajo del mínimo', () => {
    const e = energiaDiaria({ sexo: 'mujer', edad: 60, alturaCm: 150, pesoKg: 50, pesoObjetivoKg: 46, objetivo: 'perder', actividad: 'nada' });
    return e.kcal >= 1400;
  }],
  ['energía: si ya está en su objetivo, mantiene', () =>
    energiaDiaria({ sexo: 'mujer', edad: 30, alturaCm: 165, pesoKg: 60, pesoObjetivoKg: 62, objetivo: 'perder', actividad: 'media' }).objetivoAplicado === 'mantener'],
  ['reparto: 5 comidas suman el 100 %', () => Math.abs(comidasDelDia(5).reduce((s, c) => s + c.parte, 0) - 1) < 1e-9],
  ['reparto: 3 comidas = desayuno, almuerzo, cena', () => comidasDelDia(3).map((c) => c.tipo).join() === 'desayuno,almuerzo,cena'],
  ['factor: limitado entre 0,6 y 1,6', () => factorRacion(2000, 500) === 1.6 && factorRacion(100, 500) === 0.6],
  ['factor: en pasos de 0,05', () => factorRacion(560, 500) === 1.1],
  // Aparatos de cocina
  ['aparatos: sin contestar, receta de horno apta', () => motivosNoApta({ nombre: 'Pollo asado', alergenos: [], ingredientes: [], aparatos: ['horno'] }, restriccionesDe([], [])).length === 0],
  ['aparatos: sin airfryer, receta de airfryer no apta', () => motivosNoApta({ nombre: 'Alitas', alergenos: [], ingredientes: [], aparatos: ['airfryer'] }, restriccionesDe([], [])).length > 0],
  ['aparatos: con airfryer y sin horno, horno con nota apta', () => aparatosQueFaltan(['horno'], 'En airfryer: 180 °C, 15 min.', ['airfryer']).length === 0],
  ['aparatos: sin horno ni nota, no apta', () => aparatosQueFaltan(['horno'], '', ['airfryer', 'microondas']).length === 1],
  ['aparatos: pasos con airfryer no son horno', () => { const a = aparatosEnTexto(['Precalienta la airfryer a 180 °C.']); return a.includes('airfryer') && !a.includes('horno'); }],
  ['aparatos: pasos con horno', () => aparatosEnTexto(['Hornea 20 minutos a 200 °C.']).includes('horno')],
  ['categorías: plato de airfryer', () => categoriasDe({ nombre: 'Alitas', ingredientes: [{ nombre: 'alitas de pollo' }], aparatos: ['airfryer'] }).categorias.includes('airfryer')],
  // Preferencias escritas
  ['preferencias: me gusta desayunar pan', () => interpretarPreferencias('Yo generalmente me gusta desayunar pan').prefs.mas.desayuno?.[0] === 'pan'],
  ['preferencias: no me gusta el pimiento ni la cebolla', () => interpretarPreferencias('No me gusta el pimiento ni la cebolla').prefs.evitar.join() === 'pimiento,cebolla'],
  ['preferencias: quiero más recetas con pollo', () => interpretarPreferencias('Quiero más recetas con pollo').prefs.mas.todas?.[0] === 'pollo'],
  ['preferencias: cerveza no se acepta', () => interpretarPreferencias('quiero más cerveza').ignorado[0] === 'cerveza'],
  ['preferencias: legumbres encaja con lentejas', () => encajaPreferencia({ nombre: 'Lentejas estofadas', ingredientes: [{ nombre: 'lentejas' }] }, ['legumbres'])],
  ['preferencias: pan no es panceta', () => !encajaPreferencia({ nombre: 'Panceta asada', ingredientes: [] }, ['pan'])],
  // Especiales de temporada
  ['especiales: Pascua 2027 es el 28 de marzo', () => pascua(2027) === '2027-03-28'],
  ['especiales: 27 de octubre es Halloween', () => especialesDe('2026-10-27')[0]?.clave === 'halloween'],
  ['especiales: 1 de enero sigue siendo Navidad', () => especialesDe('2027-01-01')[0]?.clave === 'navidad'],
  ['especiales: el 4 de enero, Roscón', () => especialesDe('2027-01-04')[0]?.clave === 'roscon'],
  ['especiales: siempre hay alguno', () => Array.from({ length: 365 }, (_, d) => new Date(Date.UTC(2027, 0, 1 + d)).toISOString().slice(0, 10)).every((x) => especialesDe(x).length > 0)],
  // Equivalentes de la lista de la compra
  ['equivalentes: merluza → rosada', () => equivalentesDe('Merluza').includes('rosada')],
  ['equivalentes: pimiento rojo → pimiento verde', () => equivalentesDe('Pimiento rojo').includes('pimiento verde') && !equivalentesDe('Pimiento rojo').includes('pimiento rojo')],
  ['equivalentes: tomate triturado no da tomate cherry', () => !equivalentesDe('Tomate triturado').includes('tomate cherry')],
  ['estacion: meses de calor, frío y entretiempo', () => estacionDe(7) === 'calor' && estacionDe(1) === 'frio' && estacionDe(10) === 'templado'],
  ['estacion: gazpacho, salmorejo, crema fría y ensalada son platos fríos', () => ['Gazpacho andaluz', 'Salmorejo cordobés con huevo', 'Crema fría de calabacín', 'Ensalada de garbanzos'].every((n) => temperaturaPlato(n) === 'frio')],
  ['estacion: gazpachuelo, lentejas y crema de calabaza son calientes', () => ['Gazpachuelo malagueño', 'Lentejas estofadas con verduras', 'Crema de calabaza'].every((n) => temperaturaPlato(n) === 'caliente')],
  ['estacion: merluza a la plancha vale siempre', () => temperaturaPlato('Merluza a la plancha') === null],
  ['estacion: nada de gazpacho en invierno ni cocido en verano', () => pegaConEstacion('Gazpacho andaluz', 'frio') === false && pegaConEstacion('Cocido madrileño', 'calor') === false && pegaConEstacion('Cocido madrileño', 'frio') === true && pegaConEstacion('Gazpacho andaluz', 'templado') === null],
  ['dulces: bizcocho, tarta y flan son dulces; las gachas con fruta no', () => esDulce({ nombre: 'Bizcocho de yogur', tipo_comida: 'merienda', ingredientes: [] }) && esDulce({ nombre: 'Tarta de manzana con avena', tipo_comida: 'merienda', ingredientes: [] }) && esDulce({ nombre: 'Flan de naranja', tipo_comida: 'merienda', ingredientes: [] }) && !esDulce({ nombre: 'Gachas de avena con manzana y canela', tipo_comida: 'desayuno', ingredientes: [{ nombre: 'Copos de avena' }, { nombre: 'Manzana' }] })],
  ['dulces: toda la lista de dulces se reconoce como dulce', () => LISTA_DULCES.every((plato) => esDulce({ nombre: plato, tipo_comida: 'merienda', ingredientes: [] }))],
  ['dulces: galletas de arroz y pastel de verduras no son dulces', () => !esDulce({ nombre: 'Galletas de arroz con aguacate y limón', tipo_comida: 'media_manana', ingredientes: [] }) && !esDulce({ nombre: 'Pastel de verduras', tipo_comida: 'merienda', ingredientes: [] })],
  ['dulces: el azúcar lo hace dulce, «sin azúcar» no', () => esDulce({ nombre: 'Yogur con fresas', tipo_comida: 'merienda', ingredientes: [{ nombre: 'Azúcar moreno' }] }) && !esDulce({ nombre: 'Yogur con fresas', tipo_comida: 'merienda', ingredientes: [{ nombre: 'Yogur natural sin azúcar' }] })],
  ['dulces: comidas y cenas nunca cuentan como dulces', () => !esDulce({ nombre: 'Tarta de puerros', tipo_comida: 'almuerzo', ingredientes: [] }) && !esDulce({ nombre: 'Bonito con tomate', tipo_comida: 'almuerzo', ingredientes: [{ nombre: 'Azúcar' }] })],
  ['coccion: patatas y calabaza se revisan, la merluza no', () => llevaIngredienteDuro([{ nombre: 'Patatas nuevas' }]) && llevaIngredienteDuro([{ nombre: 'Calabaza asada' }]) && !llevaIngredienteDuro([{ nombre: 'Merluza' }, { nombre: 'Aceite de oliva' }])],
];

// Deno ejecuta cada caso como una prueba.
const denoGlobal = (globalThis as { Deno?: { test: (nombre: string, fn: () => void) => void } }).Deno;
if (denoGlobal) {
  for (const [nombre, prueba] of CASOS) {
    denoGlobal.test(nombre, () => {
      if (!prueba()) throw new Error(`Falla: ${nombre}`);
    });
  }
}




// ---------- Comidas que ya han pasado ----------
import { ahoraEspana, tomaPasada } from './pasada.ts';

Deno.test('comida pasada: hoy, según la hora de la toma y la de la persona', () => {
  const a = { hoy: '2026-12-14', minutos: 15 * 60 + 30 };
  if (!tomaPasada({ fecha: '2026-12-14', tipo_comida: 'almuerzo' }, a)) throw new Error('a las 15:30 el almuerzo de las 14:00 ya pasó');
  if (tomaPasada({ fecha: '2026-12-14', tipo_comida: 'almuerzo' }, a, { comida: '15:00' })) throw new Error('si come a las 15:00, a las 15:30 aún no');
  if (tomaPasada({ fecha: '2026-12-14', tipo_comida: 'cena' }, a)) throw new Error('la cena aún no');
  if (!tomaPasada({ fecha: '2026-12-14', tipo_comida: 'cena', hecha: true }, a)) throw new Error('hecha = pasada');
  if (!tomaPasada({ fecha: '2026-12-13', tipo_comida: 'cena' }, a)) throw new Error('ayer = pasada');
  if (tomaPasada({ fecha: '2026-12-15', tipo_comida: 'desayuno' }, a)) throw new Error('mañana no');
  const e = ahoraEspana(new Date('2026-12-14T22:30:00Z'));
  if (e.hoy !== '2026-12-14' || e.minutos !== 23 * 60 + 30) throw new Error(`hora de España mal: ${JSON.stringify(e)}`);
});

// ---------- Programa de creadores ----------
import { codigoValido, esAnual, limpiarCodigo } from './creadores.ts';

Deno.test('creadores: solo cuenta la anual y los códigos se limpian', () => {
  if (!esAnual('yococinopremiumyear') || !esAnual('yococino_premium:yococinopequesyear')) throw new Error('anual');
  if (esAnual('yococinopremiummes') || esAnual('yococinopequesmes') || esAnual(null)) throw new Error('mensual no cuenta');
  if (limpiarCodigo(' lucia-cocina 25 ') !== 'LUCIACOCINA25') throw new Error('limpiar');
  if (!codigoValido('LUCIA') || codigoValido('LU') || codigoValido('LUCIA COCINA')) throw new Error('validar');
});
