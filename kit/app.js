// Arma la página de una práctica: banco de trabajo, controles, tabla, monitor serie, circuito
// lógico, carta de tiempos, guía de armado, código y documentación. Todo lee un solo simulador.
import { h, $, descargar } from './dom.js';
import { crearSim } from './sim.js';
import { crearBanco } from './banco.js';
import { crearTabla } from './tabla.js';
import { crearCarta } from './carta.js';
import { crearEsquema } from './esquema.js';
import { crearFSM } from './fsm.js';
import { guia, listaMaterial, aWokwi } from './hw.js';
import { USUARIO, INDICE, PRACTICAS, urlDe, repoDe } from './practicas.js';

export { USUARIO, INDICE, PRACTICAS, urlDe, repoDe };

/* ---------- Tema claro y oscuro ---------- */
export function botonTema() {
  const meta = $('meta[name="color-scheme"]');
  const sistema = matchMedia('(prefers-color-scheme: dark)');
  const visto = () => (meta.content === 'light dark' ? (sistema.matches ? 'dark' : 'light') : meta.content);
  const b = h('button', { type: 'button', class: 'btn fino', id: 'tema' });
  const pintar = () => { b.textContent = visto() === 'dark' ? 'Tema claro' : 'Tema oscuro'; };
  b.addEventListener('click', () => {
    const destino = visto() === 'dark' ? 'light' : 'dark';
    const igualAlSistema = destino === (sistema.matches ? 'dark' : 'light');
    try { if (igualAlSistema) localStorage.removeItem('color-scheme'); else localStorage.setItem('color-scheme', destino); } catch (e) { /* sin almacenamiento */ }
    meta.content = igualAlSistema ? 'light dark' : destino;
    pintar();
  });
  sistema.addEventListener('change', pintar);
  addEventListener('storage', (ev) => { if (ev.key === 'color-scheme') { meta.content = ev.newValue ?? 'light dark'; pintar(); } });
  pintar();
  return b;
}

/* ---------- Resaltado sencillo de C++ ---------- */
const RE_CPP = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(#[a-z]+)|\b(void|int|long|unsigned|bool|char|const|static|struct|enum|if|else|for|while|switch|case|default|break|return|true|false|uint8_t|uint16_t|uint32_t|int8_t|byte|HIGH|LOW|INPUT|OUTPUT|INPUT_PULLUP|LED_BUILTIN)\b|\b(pinMode|digitalWrite|digitalRead|analogRead|millis|delay|Serial|lcd|setup|loop)\b|\b(0x[0-9a-fA-F]+|0b[01]+|\d+)\b/g;
function resaltarCpp(el, codigo) {
  const cls = [null, 'c-com', 'c-cad', 'c-pre', 'c-cla', 'c-fun', 'c-num'];
  el.replaceChildren();
  let i = 0;
  for (const m of codigo.matchAll(RE_CPP)) {
    if (m.index > i) el.append(codigo.slice(i, m.index));
    const g = m.findIndex((x, k) => k > 0 && x !== undefined);
    el.append(h('span', { class: cls[g], text: m[0] }));
    i = m.index + m[0].length;
  }
  el.append(codigo.slice(i));
}

const seccion = (id, titulo, hijos, extra) => h('section', { id, class: 'panel', 'aria-labelledby': `t-${id}` }, [
  h('div', { class: 'panel-cab' }, [h('h2', { id: `t-${id}`, text: titulo }), extra || null]),
  ...[].concat(hijos),
]);
const tablaSimple = (cab, filas, cls = '') => h('div', { class: 'tabla-caja libre' }, [h('table', { class: `tabla-doc ${cls}` }, [
  h('thead', {}, [h('tr', {}, cab.map((c) => h('th', { scope: 'col', text: c })))]),
  h('tbody', {}, filas.map((f) => h('tr', {}, f.map((c) => h('td', { html: String(c) }))))),
])]);

export function iniciarPractica(cfg) {
  const { modelo, hw, controles = {} } = cfg;
  const sim = crearSim(modelo);
  const yo = PRACTICAS.find((p) => p.n === cfg.num);
  const num2 = String(cfg.num).padStart(2, '0');
  document.title = `Práctica ${cfg.num}: ${cfg.titulo}`;

  /* ----- Cabecera (cajetín) ----- */
  const ant = PRACTICAS.find((p) => p.n === cfg.num - 1); const sig = PRACTICAS.find((p) => p.n === cfg.num + 1);
  const enlaces = [['banco', 'Simulador'], ['logica', 'Circuito lógico'], cfg.fsm ? ['estados', 'Estados'] : null, ['tiempos', 'Carta de tiempos'], ['armado', 'Armado'], ['codigo', 'Código'], ['teoria', 'Teoría'],
    cfg.contenido.cuestionario?.length ? ['cuestionario', 'Cuestionario'] : null, ['notas', 'Resultados']].filter(Boolean);
  const cab = h('header', { class: 'cajetin' }, [
    h('a', { class: 'caj-marca', href: INDICE.url, title: 'Índice de las 10 prácticas', text: 'DSD' }),
    h('div', { class: 'caj-num' }, [h('span', { text: 'Práctica' }), h('b', { text: num2 })]),
    h('div', { class: 'caj-titulo' }, [h('h1', { text: cfg.titulo }), h('p', { text: cfg.subtitulo })]),
    h('nav', { class: 'caj-nav', 'aria-label': 'Secciones' }, enlaces.map(([id, t]) => h('a', { href: `#${id}`, text: t }))),
    h('div', { class: 'caj-extra' }, [
      ant ? h('a', { class: 'btn fino', href: urlDe(ant), title: `Práctica ${ant.n}: ${ant.t}`, text: `‹ ${ant.n}` }) : null,
      sig ? h('a', { class: 'btn fino', href: urlDe(sig), title: `Práctica ${sig.n}: ${sig.t}`, text: `${sig.n} ›` }) : null,
      botonTema(),
    ]),
  ]);

  /* ----- Controles ----- */
  const anuncio = h('p', { class: 'resumen', role: 'status', 'aria-live': 'polite' });
  const velPot = controles.velocidad; // id del potenciómetro que gobierna el reloj del Arduino
  let ultimaVel = 520; let autoWeb = null; let intervaloWeb = 700; let demo = null;
  const pulsarVisible = (id) => { sim.presionar(id); setTimeout(() => sim.soltar(id), 140); };
  const darPaso = () => { if (!controles.paso) return; if (controles.paso.id) pulsarVisible(controles.paso.id); else controles.paso.accion(sim); };
  const detenerDemo = () => { if (demo) { clearTimeout(demo); demo = null; pintarControles(); } };
  const detenerAuto = () => {
    if (velPot) { if (sim.ent[velPot] >= 24) ultimaVel = sim.ent[velPot]; sim.pot(velPot, 0); }
    if (autoWeb) { clearInterval(autoWeb); autoWeb = null; }
  };
  const autoActivo = () => (velPot ? sim.periodo() > 0 : !!autoWeb);
  const alternarAuto = () => {
    detenerDemo();
    if (autoActivo()) detenerAuto();
    else if (velPot) sim.pot(velPot, ultimaVel);
    else autoWeb = setInterval(darPaso, intervaloWeb);
    pintarControles();
  };
  const reiniciar = () => { detenerDemo(); if (autoWeb) { clearInterval(autoWeb); autoWeb = null; } sim.reiniciar(); pintarControles(); };
  function correrDemo(d) {
    detenerDemo(); detenerAuto();
    let i = 0;
    const siguiente = () => {
      if (i >= d.pasos.length) { demo = null; pintarControles(); return; }
      const [op, a, b2] = d.pasos[i++];
      let espera = 620;
      if (op === 'pulsar') pulsarVisible(a);
      else if (op === 'nivel') { sim.nivel(a, b2); espera = 380; }
      else if (op === 'pot') { sim.pot(a, b2); espera = 380; }
      else if (op === 'enviar') sim.enviar(a);
      else if (op === 'reiniciar') { sim.reiniciar(); espera = 380; }
      else if (op === 'tick') sim.tick();
      else if (op === 'espera') espera = a;
      demo = setTimeout(siguiente, espera);
    };
    demo = setTimeout(siguiente, 60);
    pintarControles();
  }

  const btnPaso = controles.paso ? h('button', { type: 'button', class: 'btn primario', title: 'Barra espaciadora' }, [controles.paso.etiqueta || 'Pulso de reloj', h('kbd', { text: 'espacio' })]) : null;
  const tieneAuto = !!(velPot || (controles.paso && controles.auto !== false));
  const btnAuto = tieneAuto ? h('button', { type: 'button', class: 'btn', 'aria-pressed': 'false' }, ['Reloj automático', h('kbd', { text: 'A' })]) : null;
  const rango = tieneAuto ? h('input', { type: 'range', id: 'vel', min: velPot ? 24 : 0, max: velPot ? 1023 : 100, step: 1, value: velPot ? ultimaVel : 60 }) : null;
  const velTxt = h('output', { for: 'vel', class: 'mono' });
  const selDemo = controles.demos?.length ? h('select', { id: 'demo', 'aria-label': 'Demostración' }, controles.demos.map((d, i) => h('option', { value: i, text: d.nombre }))) : null;
  const btnDemo = selDemo ? h('button', { type: 'button', class: 'btn', text: 'Reproducir' }) : null;
  const btnReset = h('button', { type: 'button', class: 'btn', title: 'Equivale al botón RESET de la placa' }, ['Reiniciar', h('kbd', { text: 'R' })]);
  if (btnPaso) btnPaso.addEventListener('click', () => { detenerDemo(); darPaso(); });
  if (btnAuto) btnAuto.addEventListener('click', alternarAuto);
  if (rango) rango.addEventListener('input', () => {
    if (velPot) { ultimaVel = Number(rango.value); if (autoActivo()) sim.pot(velPot, ultimaVel); }
    else { intervaloWeb = 1500 - Number(rango.value) * 14; if (autoWeb) { clearInterval(autoWeb); autoWeb = setInterval(darPaso, intervaloWeb); } }
    pintarControles();
  });
  if (btnDemo) btnDemo.addEventListener('click', () => { if (demo) detenerDemo(); else correrDemo(controles.demos[Number(selDemo.value)]); });
  btnReset.addEventListener('click', reiniciar);

  // Espejo accesible de las entradas del circuito.
  const espejos = [];
  const entradasUI = h('div', { class: 'entradas', role: 'group', 'aria-label': 'Entradas del circuito' });
  for (const p of hw.partes) {
    if (p.tipo === 'boton') {
      const nivel = p.modo === 'nivel';
      const b = h('button', { type: 'button', class: 'btn entrada', 'aria-pressed': 'false' }, [h('span', { text: p.etiqueta }), p.tecla ? h('kbd', { text: p.tecla.toUpperCase() }) : null]);
      if (nivel) b.addEventListener('click', () => sim.nivel(p.id, !sim.ent[p.id]));
      else {
        b.addEventListener('pointerdown', () => sim.presionar(p.id));
        for (const ev of ['pointerup', 'pointerleave', 'blur']) b.addEventListener(ev, () => sim.soltar(p.id));
        b.addEventListener('keydown', (ev) => { if ((ev.key === ' ' || ev.key === 'Enter') && !ev.repeat) sim.presionar(p.id); });
        b.addEventListener('keyup', (ev) => { if (ev.key === ' ' || ev.key === 'Enter') sim.soltar(p.id); });
      }
      entradasUI.append(b);
      espejos.push(() => b.setAttribute('aria-pressed', sim.ent[p.id] ? 'true' : 'false'));
    } else if (p.tipo === 'pot' && p.pin && p.id !== velPot) {
      const r = h('input', { type: 'range', min: 0, max: 1023, step: 1, id: `pot-${p.id}` });
      const o = h('output', { class: 'mono', for: `pot-${p.id}` });
      r.addEventListener('input', () => sim.pot(p.id, Number(r.value)));
      entradasUI.append(h('label', { class: 'entrada-pot' }, [h('span', { text: p.etiqueta }), r, o]));
      espejos.push(() => { r.value = sim.ent[p.id]; o.textContent = modelo.lecturaPot ? modelo.lecturaPot(sim.est, p.id, sim.ent) : sim.ent[p.id]; });
    }
  }

  function pintarControles() {
    if (btnAuto) btnAuto.setAttribute('aria-pressed', autoActivo() ? 'true' : 'false');
    if (rango) {
      const per = velPot ? (autoActivo() ? sim.periodo() : modelo.periodoDe ? modelo.periodoDe(ultimaVel) : 0) : intervaloWeb;
      if (velPot && autoActivo() && document.activeElement !== rango) rango.value = sim.ent[velPot];
      velTxt.textContent = per ? `${per} ms por pulso (${(1000 / per).toFixed(per < 400 ? 1 : 2)} Hz)` : '';
    }
    if (btnDemo) btnDemo.textContent = demo ? 'Detener' : 'Reproducir';
  }

  const barra = h('div', { class: 'controles' }, [
    h('div', { class: 'grupo' }, [btnPaso, btnAuto, rango ? h('label', { class: 'vel' }, [h('span', { text: 'Velocidad' }), rango, velTxt]) : null]),
    selDemo ? h('div', { class: 'grupo' }, [h('label', { for: 'demo', text: 'Demostración' }), selDemo, btnDemo]) : null,
    h('div', { class: 'grupo fin' }, [btnReset]),
  ]);

  /* ----- Banco ----- */
  const bancoCaja = h('div', { class: 'banco-caja' });
  const banco = crearBanco(bancoCaja, hw, sim, { alReset: reiniciar });
  const secBanco = seccion('banco', 'Banco de trabajo', [barra, bancoCaja,
    h('div', { class: 'bajo-banco' }, [anuncio, entradasUI.children.length ? entradasUI : null]),
    cfg.ayuda ? h('p', { class: 'nota-chica', html: cfg.ayuda }) : null]);

  /* ----- Tabla y monitor serie ----- */
  let carta = null;
  const cajaTabla = h('div');
  const tabla = crearTabla(cajaTabla, { ...cfg.tabla, alMarcar: (n) => carta && carta.marcar(n) });
  const btnCopiar = h('button', { type: 'button', class: 'btn fino', text: 'Copiar tabla' });
  btnCopiar.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(tabla.copiar(sim)); btnCopiar.textContent = 'Copiada'; } catch (e) { btnCopiar.textContent = 'No se pudo copiar'; }
    setTimeout(() => { btnCopiar.textContent = 'Copiar tabla'; }, 1600);
  });
  const secTabla = seccion('tabla', cfg.tabla.titulo || 'Tabla de estados', [cajaTabla, cfg.tabla.nota ? h('p', { class: 'nota-chica', html: cfg.tabla.nota }) : null], btnCopiar);
  const log = h('pre', { class: 'serie', role: 'log', 'aria-label': 'Salida del monitor serie', tabindex: 0 });
  const formSerie = modelo.texto ? h('form', { class: 'serie-form', autocomplete: 'off' }, [
    h('input', { type: 'text', 'aria-label': 'Texto para enviar al Arduino', placeholder: cfg.serie?.ejemplo || 'Escribe y presiona Enter', maxlength: 64 }),
    h('button', { type: 'submit', class: 'btn', text: 'Enviar' }),
  ]) : null;
  if (formSerie) formSerie.addEventListener('submit', (ev) => { ev.preventDefault(); const i = formSerie.firstChild; if (i.value.trim()) { detenerDemo(); sim.enviar(i.value.trim()); i.value = ''; } });
  const secSerie = seccion('serie', 'Monitor serie', [log, formSerie, cfg.serie?.nota ? h('p', { class: 'nota-chica', html: cfg.serie.nota }) : null], h('span', { class: 'nota-chica', text: '9600 baudios' }));

  /* ----- Circuito lógico y diagramas de estados ----- */
  const vistas = [];
  const cajaLogica = h('div', { class: 'lienzo' });
  const secLogica = seccion('logica', cfg.logica?.titulo || 'Circuito lógico equivalente', [
    cfg.logica?.intro ? h('p', { class: 'intro', html: cfg.logica.intro }) : null,
    cajaLogica,
    h('p', { class: 'leyenda' }, [...(cfg.logica?.leyenda === false ? [] : [h('span', { class: 'muestra n1' }), 'nivel 1', h('span', { class: 'muestra n0' }), 'nivel 0']),
      h('span', { class: 'aparte', text: 'Este circuito es el equivalente en hardware; en la práctica lo ejecuta el Arduino.' })]),
    ...(cfg.logica?.extra ? [].concat(cfg.logica.extra(h, tablaSimple)) : []),
  ]);
  if (cfg.logica?.dibujar) {
    const e = crearEsquema(cajaLogica, { w: cfg.logica.w, h: cfg.logica.h, leyenda: cfg.logica.titulo });
    cfg.logica.dibujar(e);
    vistas.push(() => e.actualizar(sim));
  }
  let secFSM = null;
  if (cfg.fsm) {
    const cajas = h('div', { class: cfg.fsm.length > 1 ? 'fsm-par' : 'fsm-uno' });
    cfg.fsm.forEach((f, i) => {
      const c = h('figure', { class: 'lienzo' }, [h('figcaption', { text: f.titulo })]);
      cajas.append(c);
      const d = crearFSM(c, { ...f, prefijo: `fsm${i}` });
      vistas.push(() => d.actualizar(f.estado(sim.senales(), sim)));
    });
    secFSM = seccion('estados', cfg.fsmTitulo || 'Diagrama de estados', [cfg.fsmIntro ? h('p', { class: 'intro', html: cfg.fsmIntro }) : null, cajas]);
  }

  /* ----- Carta de tiempos ----- */
  const cajaCarta = h('div');
  carta = crearCarta(cajaCarta, { ...cfg.carta, nombre: `practica${cfg.num}-carta-de-tiempos`, alMarcar: (n) => tabla.marcar(n) });
  const bSvg = h('button', { type: 'button', class: 'btn fino', text: 'Exportar SVG' });
  const bPng = h('button', { type: 'button', class: 'btn fino', text: 'Exportar PNG' });
  bSvg.addEventListener('click', () => carta.exportarSVG()); bPng.addEventListener('click', () => carta.exportarPNG());
  const secCarta = seccion('tiempos', 'Carta de tiempos', [
    h('p', { class: 'intro', html: cfg.carta.intro || 'Se dibuja con el mismo historial que llena la tabla: cada número de arriba es un pulso de reloj y corresponde al renglón con ese número.' }),
    cajaCarta], h('div', { class: 'grupo' }, [bSvg, bPng]));

  /* ----- Guía de armado ----- */
  const pasos = guia(hw);
  const cajaPlano = h('div', { class: 'banco-caja plano' });
  const copia = banco.svg.cloneNode(true);
  copia.querySelectorAll('[tabindex]').forEach((el) => { el.removeAttribute('tabindex'); el.removeAttribute('role'); });
  copia.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
  copia.querySelectorAll('[filter]').forEach((el) => el.remove());
  copia.setAttribute('aria-label', 'Plano de conexiones');
  cajaPlano.append(copia);
  const resaltar = (id) => {
    copia.classList.toggle('con-resalte', !!id);
    copia.querySelectorAll('[data-id]').forEach((el) => el.classList.toggle('resaltado', el.dataset.id === id));
    banco.resaltar(id);
  };
  const lista = h('ol', { class: 'pasos' }, pasos.map((p) => {
    const li = h('li', { class: p.tipo, tabindex: 0 }, [h('label', {}, [h('input', { type: 'checkbox', 'aria-label': `Paso ${p.n} hecho` }), h('span', { text: p.texto })])]);
    li.addEventListener('pointerenter', () => resaltar(p.ref)); li.addEventListener('pointerleave', () => resaltar(null));
    li.addEventListener('focusin', () => resaltar(p.ref)); li.addEventListener('focusout', () => resaltar(null));
    return li;
  }));
  const bImp = h('button', { type: 'button', class: 'btn', text: 'Imprimir guía' });
  bImp.addEventListener('click', () => { document.body.classList.add('solo-guia'); print(); });
  addEventListener('afterprint', () => document.body.classList.remove('solo-guia'));
  const secArmado = seccion('armado', 'Guía de conexiones', [
    h('p', { class: 'intro', html: 'Arma con el Arduino desconectado del USB. Las columnas de la protoboard están numeradas del 1 al 63 y las filas van de la <b>a</b> (abajo) a la <b>j</b> (arriba); el hoyo <code>f12</code> es la fila f, columna 12. <span class="no-imprime">Pasa el cursor sobre un paso para verlo resaltado en el plano.</span>' }),
    cajaPlano,
    h('div', { class: 'dos' }, [
      h('div', {}, [h('h3', { text: 'Pines del Arduino UNO' }), tablaSimple(['Pin', 'Tipo', 'Va a', 'Nota'], hw.pines.map((p) => [`<b class="mono">${p.pin.replace(/^D(\d)/, '$1')}</b>`, p.modo, p.elemento, p.nota || '']))]),
      h('div', {}, [h('h3', { text: 'Material' }), tablaSimple(['Cant.', 'Componente', 'Uso'], listaMaterial(hw).map((m) => [m.cant, m.componente, m.uso]))]),
    ]),
    h('h3', { text: `Armado paso a paso (${pasos.length} pasos)` }),
    lista,
    h('ul', { class: 'avisos' }, [
      h('li', { html: '<b>Rieles partidos.</b> Si las líneas roja y azul de tu protoboard están cortadas a la mitad, une las dos mitades de cada riel con un puente.' }),
      h('li', { html: '<b>LED al revés no enciende.</b> La pata larga es el ánodo y va hacia el cable de señal; el lado plano del LED es el cátodo y va hacia la resistencia.' }),
      h('li', { html: '<b>Pulsadores.</b> Deben cruzar el canal central: las patas que quedan frente a frente ya están unidas por dentro, así que el pin y GND van en columnas distintas.' }),
      hw.tieneLCD ? h('li', { html: '<b>LCD en blanco.</b> Gira el potenciómetro de contraste hasta que aparezcan los caracteres; con el contraste al mínimo la pantalla se ve vacía aunque todo esté bien conectado.' }) : null,
      ...(cfg.avisos || []).map((a) => h('li', { html: a })),
    ]),
  ], bImp);

  /* ----- Código ----- */
  const codigo = h('code', { text: 'Cargando el sketch…' });
  let fuente = '';
  fetch(cfg.sketch.ruta).then((r) => (r.ok ? r.text() : Promise.reject(new Error(r.status)))).then((t) => { fuente = t; resaltarCpp(codigo, t); })
    .catch(() => { codigo.textContent = `No se pudo cargar ${cfg.sketch.ruta}. Abre la página desde un servidor web, no como archivo local.`; });
  const bCop = h('button', { type: 'button', class: 'btn fino', text: 'Copiar' });
  const bIno = h('button', { type: 'button', class: 'btn fino', text: `Descargar ${cfg.sketch.nombre}` });
  const bWok = h('button', { type: 'button', class: 'btn fino', text: 'Descargar diagram.json' });
  bCop.addEventListener('click', async () => { try { await navigator.clipboard.writeText(fuente); bCop.textContent = 'Copiado'; } catch (e) { bCop.textContent = 'No se pudo copiar'; } setTimeout(() => { bCop.textContent = 'Copiar'; }, 1600); });
  bIno.addEventListener('click', () => descargar(cfg.sketch.nombre, fuente));
  bWok.addEventListener('click', () => descargar('diagram.json', JSON.stringify(aWokwi(hw, `Práctica ${cfg.num}: ${cfg.titulo}`), null, 2), 'application/json'));
  const secCodigo = seccion('codigo', 'Sketch de Arduino', [
    h('p', { class: 'intro', html: `El sketch hace lo mismo que esta simulación: una prueba automática lo compila, lo ejecuta contra un Arduino simulado y compara LEDs, ${hw.tieneLCD ? 'pantalla ' : ''}y monitor serie con el modelo de la página. ${cfg.sketch.librerias ? `Librerías: ${cfg.sketch.librerias}.` : 'No necesita librerías externas.'}` }),
    h('pre', { class: 'codigo', tabindex: 0 }, [codigo]),
    h('h3', { text: 'Simulación en Wokwi' }),
    h('p', { html: 'Crea un proyecto de Arduino UNO en <a href="https://wokwi.com/projects/new/arduino-uno" target="_blank" rel="noopener">wokwi.com</a>, pega el sketch en <code>sketch.ino</code> y el contenido de <code>wokwi/diagram.json</code> en la pestaña <code>diagram.json</code>. Ese archivo se genera de la misma descripción de hardware que el plano de conexiones.' }),
  ], h('div', { class: 'grupo' }, [bCop, bIno, bWok]));

  /* ----- Documentación ----- */
  const c = cfg.contenido;
  const secTeoria = seccion('teoria', 'Objetivo y marco teórico', [
    h('div', { class: 'prosa' }, [
      h('h3', { text: 'Objetivo' }), h('div', { html: c.objetivo }),
      ...c.teoria.flatMap((t) => [h('h3', { text: t.t }), h('div', { html: t.html })]),
      c.equivalente ? h('h3', { text: 'Equivalente en hardware' }) : null,
      c.equivalente ? tablaSimple(['Circuito integrado', 'Función', 'Qué reemplaza el Arduino'], c.equivalente) : null,
    ]),
  ]);
  const secCuest = !c.cuestionario?.length ? null : seccion('cuestionario', c.cuestionarioTitulo || 'Cuestionario del enunciado', [
    h('ol', { class: 'preguntas' }, c.cuestionario.map((q) => h('li', {}, [h('p', { class: 'pregunta', text: q.p }), h('div', { class: 'respuesta', html: q.r })]))),
  ]);
  const pruebas = cfg.pruebas ? cfg.pruebas() : null;
  const secNotas = seccion('notas', 'Resultados, problemas y conclusiones', [
    h('div', { class: 'prosa' }, [
      pruebas ? h('h3', { text: 'Pruebas del enunciado' }) : null,
      pruebas ? h('p', { class: pruebas.filas.every((f) => f.ok) ? 'veredicto ok' : 'veredicto mal', text: `${pruebas.filas.filter((f) => f.ok).length} de ${pruebas.filas.length} casos dan el resultado esperado. La tabla se calcula al cargar la página con el mismo modelo del simulador.` }) : null,
      pruebas ? tablaSimple([...pruebas.cab, ''], pruebas.filas.map((f) => [...f.celdas, f.ok ? '<span class="ok" aria-label="correcto">✓</span>' : '<span class="mal" aria-label="incorrecto">✗</span>'])) : null,
      ...(c.resultados ? [h('h3', { text: 'Resultados' }), h('div', { html: c.resultados })] : []),
      c.decisiones?.length ? h('h3', { text: 'Decisiones de diseño' }) : null,
      c.decisiones?.length ? h('ul', {}, c.decisiones.map((d) => h('li', { html: d }))) : null,
      h('h3', { text: 'Problemas y soluciones' }),
      tablaSimple(['Problema', 'Solución'], c.problemas.map((p) => [p.p, p.s])),
      h('h3', { text: 'Conclusiones' }), h('div', { html: c.conclusiones }),
    ]),
  ]);

  const pie = h('footer', { class: 'pie' }, [
    h('p', {}, ['Diseño de Sistemas Digitales, ESCOM IPN, semestre 2027-1. ', h('a', { href: repoDe(yo), text: 'Código en GitHub' }), ' y ', h('a', { href: INDICE.url, text: 'las otras prácticas' }), '.']),
  ]);

  document.body.append(cab, h('main', {}, [secBanco, h('div', { class: 'dos ancha' }, [secTabla, secSerie]), secLogica, secFSM, secCarta, secArmado, secCodigo, secTeoria, secCuest, secNotas]), pie);

  /* ----- Dibujo ----- */
  let serieVista = null; let nLineas = 0;
  function pintar() {
    banco.actualizar();
    tabla.actualizar(sim);
    carta.actualizar(sim);
    for (const v of vistas) v();
    for (const e of espejos) e();
    if (sim.serie !== serieVista || sim.serie.length < nLineas) { log.textContent = ''; nLineas = 0; serieVista = sim.serie; }
    if (sim.serie.length > nLineas) { log.append(sim.serie.slice(nLineas).join('\n') + '\n'); nLineas = sim.serie.length; log.scrollTop = log.scrollHeight; }
    const r = modelo.resumen ? modelo.resumen(sim.est, sim.ent) : '';
    if (anuncio.textContent !== r) anuncio.textContent = r;
    pintarControles();
  }
  let pendiente = false;
  sim.suscribir(() => { if (pendiente) return; pendiente = true; queueMicrotask(() => { pendiente = false; pintar(); }); });
  pintar();

  // Tiempo real: mueve el reloj automático del Arduino simulado.
  let previo = performance.now();
  const cuadro = (ahora) => { const dt = Math.min(250, ahora - previo); previo = ahora; sim.avanzar(dt); requestAnimationFrame(cuadro); };
  requestAnimationFrame(cuadro);

  /* ----- Teclado ----- */
  const teclas = new Map(hw.partes.filter((p) => p.tipo === 'boton' && p.tecla).map((p) => [p.tecla.toLowerCase(), p]));
  const enCampo = (ev) => /^(input|textarea|select)$/i.test(ev.target.tagName) && ev.target.type !== 'range' && ev.target.type !== 'checkbox';
  addEventListener('keydown', (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || enCampo(ev)) return;
    const k = ev.key.toLowerCase();
    const p = teclas.get(k);
    if (p) { ev.preventDefault(); if (ev.repeat) return; detenerDemo(); if (p.modo === 'nivel') sim.nivel(p.id, !sim.ent[p.id]); else sim.presionar(p.id); return; }
    if (ev.repeat) return;
    if (k === ' ' && !/^(button|a|summary)$/i.test(ev.target.tagName) && ev.target.getAttribute('role') !== 'button') { ev.preventDefault(); detenerDemo(); darPaso(); }
    else if (k === 'r') reiniciar();
    else if (k === 'a' && btnAuto) alternarAuto();
  });
  addEventListener('keyup', (ev) => { const p = teclas.get(ev.key.toLowerCase()); if (p && p.modo !== 'nivel') sim.soltar(p.id); });

  // Sección actual en la navegación.
  const navs = [...cab.querySelectorAll('.caj-nav a')];
  const io = new IntersectionObserver((ents) => {
    for (const en of ents) if (en.isIntersecting) navs.forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === `#${en.target.id}`));
  }, { rootMargin: '-30% 0px -60% 0px' });
  document.querySelectorAll('main section[id]').forEach((sec) => io.observe(sec));

  return { sim };
}
