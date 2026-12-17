// Banco de trabajo: dibuja el Arduino UNO, la protoboard, las piezas y los cables a partir del
// hardware declarado, y los conecta con la simulación (LEDs, LCD, botones, potenciómetros).
import { s, ruta } from './dom.js';
import { UNO, BB, P, PINES_UNO, COLORES, LCD, Y_CANAL, FILAS_SUP, FILAS_INF, RIELES, xCol, yFila, hayRiel, pos, trazo, yMinimo } from './hw.js';
import { crearLCD } from './lcd.js';

const LED_COLOR = { rojo: ['#ff3b30', '#6e1a16'], verde: ['#30d158', '#14522a'], azul: ['#3a8bff', '#163a73'],
  amarillo: ['#ffd60a', '#6b5a08'], naranja: ['#ff9f0a', '#6e4508'], blanco: ['#ffffff', '#8a8f96'] };

function dibujarUNO(g, hw) {
  const { x, y, w, h } = UNO;
  const usados = new Set(hw.cables.flatMap((c) => [c.desde, c.hasta]).filter((p) => PINES_UNO[p]));
  g.append(
    s('rect', { x, y, width: w, height: h, rx: 9, class: 'uno-pcb' }),
    s('rect', { x: x - 12, y: y + 34, width: 54, height: 46, rx: 2, class: 'uno-metal' }),
    s('rect', { x: x - 6, y: y + 152, width: 52, height: 38, rx: 3, class: 'uno-jack' }),
    s('rect', { x: x + 56, y: y + 108, width: 30, height: 11, rx: 5, class: 'uno-metal' }),
    s('rect', { x: x + 112, y: y + 122, width: 128, height: 30, rx: 2, class: 'uno-chip' }),
    s('text', { x: x + 176, y: y + 140, class: 'uno-chip-txt', 'text-anchor': 'middle', text: 'ATMEGA328P' }),
    s('text', { x: x + 150, y: y + 96, class: 'uno-marca', 'text-anchor': 'middle', text: 'UNO' }),
    s('text', { x: x + 150, y: y + 107, class: 'uno-sub', 'text-anchor': 'middle', text: 'ARDUINO' }),
    s('text', { x: x + 215, y: y + 36, class: 'uno-sub', 'text-anchor': 'middle', text: 'DIGITAL' }),
    s('text', { x: x + 143, y: y + 166, class: 'uno-sub', 'text-anchor': 'middle', text: 'POWER' }),
    s('text', { x: x + 223, y: y + 166, class: 'uno-sub', 'text-anchor': 'middle', text: 'ANALOG IN' }),
  );
  for (let i = 0; i < 14; i++) g.append(s('rect', { x: x + 116 + i * 8.6, y: y + 118, width: 4, height: 4, class: 'uno-pata' }), s('rect', { x: x + 116 + i * 8.6, y: y + 152, width: 4, height: 4, class: 'uno-pata' }));
  // Tiras de pines
  for (const [x0, n, yy] of [[67, 10, 3], [173, 8, 3], [103, 8, 195], [193, 6, 195]]) {
    g.append(s('rect', { x: x + x0, y: y + yy, width: n * P, height: 12, rx: 1.5, class: 'uno-tira' }));
  }
  const ETQ = { GND1: 'GND', GND2: 'GND', GND3: 'GND', D1: 'TX 1', D0: 'RX 0', '3V3': '3.3V', RST: 'RESET', VIN: 'Vin', NC: '' };
  for (const [id, p] of Object.entries(PINES_UNO)) {
    const usado = usados.has(id);
    g.append(s('rect', { x: p.x - 2.4, y: p.y - 2.4, width: 4.8, height: 4.8, rx: 0.8, class: usado ? 'uno-hoyo usado' : 'uno-hoyo' }));
    const txt = ETQ[id] ?? id.replace(/^D/, '');
    const ty = p.lado === 'sup' ? p.y + 9 : p.y - 9;
    g.append(s('text', { x: p.x, y: ty, class: usado ? 'uno-pin usado' : 'uno-pin', transform: `rotate(-90 ${p.x} ${ty})`,
      'text-anchor': p.lado === 'sup' ? 'end' : 'start', 'dominant-baseline': 'central', text: txt }));
  }
  // LEDs de la placa
  const ledL = s('circle', { cx: x + 96, cy: y + 62, r: 3.2, class: 'uno-led-l' });
  g.append(s('text', { x: x + 86, y: y + 64.5, class: 'uno-sub', 'text-anchor': 'end', text: 'L' }), ledL,
    s('text', { x: x + 86, y: y + 76.5, class: 'uno-sub', 'text-anchor': 'end', text: 'TX' }),
    s('circle', { cx: x + 96, cy: y + 74, r: 3.2, class: 'uno-led-tx' }),
    s('text', { x: x + 247, y: y + 76.5, class: 'uno-sub', 'text-anchor': 'end', text: 'ON' }),
    s('circle', { cx: x + 256, cy: y + 74, r: 3.2, class: 'uno-led-on' }));
  // Botón RESET
  const reset = s('g', { class: 'uno-reset', tabindex: 0, role: 'button', 'aria-label': 'Botón RESET de la placa' }, [
    s('title', { text: 'RESET de la placa: reinicia el circuito' }),
    s('rect', { x: x + 44, y: y + 8, width: 20, height: 20, rx: 2, class: 'uno-metal' }),
    s('circle', { cx: x + 54, cy: y + 18, r: 6, class: 'uno-reset-tapa' }),
  ]);
  g.append(reset, s('text', { x: x + 54, y: y + 38, class: 'uno-sub', 'text-anchor': 'middle', text: 'RESET' }));
  return { ledL, reset, ledTx: g.querySelector('.uno-led-tx') };
}

function dibujarProtoboard(g) {
  const { x, y, w, h } = BB;
  g.append(s('rect', { x, y, width: w, height: h, rx: 6, class: 'bb-cuerpo' }),
    s('rect', { x: x + 4, y: Y_CANAL - 6, width: w - 8, height: 12, rx: 2, class: 'bb-canal' }));
  for (const [r, cls] of [['T+', 'bb-mas'], ['T-', 'bb-menos'], ['B-', 'bb-menos'], ['B+', 'bb-mas']]) {
    const yy = yFila(r) + (r[1] === '+' ? (r[0] === 'T' ? -5.5 : 5.5) : (r[0] === 'T' ? 5.5 : -5.5));
    g.append(s('line', { x1: xCol(2) - 4, x2: xCol(62) + 4, y1: yy, y2: yy, class: cls }));
    g.append(s('text', { x: x + 8, y: yFila(r) + 2.6, class: cls + '-txt', 'text-anchor': 'middle', text: r[1] === '+' ? '+' : '−' }));
  }
  let d = '';
  const hoyo = (cx, cy) => { d += `M${cx - 1.7} ${cy - 1.7}h3.4v3.4h-3.4z`; };
  for (let c = 1; c <= BB.cols; c++) {
    for (const f of [...FILAS_SUP, ...FILAS_INF]) hoyo(xCol(c), yFila(f));
    if (hayRiel(c)) for (const r of RIELES) hoyo(xCol(c), yFila(r));
    if (c === 1 || c % 5 === 0) {
      g.append(s('text', { x: xCol(c), y: yFila('j') - 6, class: 'bb-num', 'text-anchor': 'middle', text: c }),
        s('text', { x: xCol(c), y: yFila('a') + 9.5, class: 'bb-num', 'text-anchor': 'middle', text: c }));
    }
  }
  g.append(s('path', { d, class: 'bb-hoyo' }));
  for (const f of [...FILAS_SUP, ...FILAS_INF]) {
    g.append(s('text', { x: x + 8, y: yFila(f) + 2.4, class: 'bb-num', 'text-anchor': 'middle', text: f }),
      s('text', { x: x + w - 8, y: yFila(f) + 2.4, class: 'bb-num', 'text-anchor': 'middle', text: f }));
  }
}

function etiqueta(xc, yc, txt) {
  const ancho = Math.max(14, txt.length * 4.3 + 6);
  return s('g', { class: 'etq' }, [
    s('rect', { x: xc - ancho / 2, y: yc - 5, width: ancho, height: 10, rx: 2.5 }),
    s('text', { x: xc, y: yc + 2.6, 'text-anchor': 'middle', text: txt }),
  ]);
}

function dibujarResistencia(p) {
  const a = pos(p.de); const z = pos(p.a);
  const largo = Math.hypot(z.x - a.x, z.y - a.y);
  const ang = (Math.atan2(z.y - a.y, z.x - a.x) * 180) / Math.PI;
  const cuerpo = Math.min(22, largo - 6);
  const g = s('g', { class: 'pieza res', 'data-id': p.id, transform: `translate(${a.x} ${a.y}) rotate(${ang})` }, [
    s('title', { text: `${p.id}: ${p.valor}, ${p.nota}` }),
    s('line', { x1: 0, y1: 0, x2: largo, y2: 0, class: 'res-pata' }),
    s('rect', { x: (largo - cuerpo) / 2, y: -3.4, width: cuerpo, height: 6.8, rx: 2.6, class: 'res-cuerpo' }),
  ]);
  const x0 = (largo - cuerpo) / 2;
  [['#d62b2b', 0.2], ['#d62b2b', 0.38], ['#7a4a22', 0.56], ['#c9a227', 0.8]].forEach(([c, f]) => {
    g.append(s('rect', { x: x0 + cuerpo * f - 1, y: -3.4, width: 2, height: 6.8, fill: c }));
  });
  return g;
}

export function crearBanco(cont, hw, sim, { alReset } = {}) {
  const y0 = yMinimo(hw) - 12;
  const nLado = hw.cables.filter((c) => c.ruta === 'lado').length;
  const alto = Math.max(hw.tieneLCD ? LCD.y + LCD.alto + 12 : 0, UNO.y + UNO.h + 14 + nLado * 6) - y0;
  const ancho = BB.x + BB.w + 16;
  const svg = s('svg', { viewBox: `0 ${y0} ${ancho} ${alto}`, class: 'banco', role: 'group', 'aria-label': 'Arduino UNO y protoboard con el circuito armado' });
  svg.append(s('defs', {}, [
    s('filter', { id: 'brillo', x: '-150%', y: '-150%', width: '400%', height: '400%' }, [s('feGaussianBlur', { stdDeviation: 4.5 })]),
  ]));
  const capaBase = s('g'); const capaRes = s('g'); const capaCables = s('g'); const capaPiezas = s('g'); const capaLCD = s('g');
  svg.append(capaBase, capaRes, capaCables, capaPiezas, capaLCD);
  const uno = dibujarUNO(capaBase, hw);
  dibujarProtoboard(capaBase);

  const refs = new Map(); // id -> elemento resaltable
  const vivos = []; // funciones de actualización
  const aSVG = (ev) => {
    const pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(svg.getScreenCTM().inverse());
    return [pt.x, pt.y];
  };

  // Cables
  for (const c of hw.cables) {
    const pts = trazo(c);
    const d = ruta(pts, 4);
    const g = s('g', { class: 'cable', 'data-id': c.id }, [
      s('title', { text: `${c.id}: ${c.nota}` }),
      s('path', { d, class: 'cable-borde' }),
      s('path', { d, class: 'cable-color', stroke: COLORES[c.color] }),
      s('circle', { cx: pts[0][0], cy: pts[0][1], r: 2, class: 'cable-punta' }),
      s('circle', { cx: pts[pts.length - 1][0], cy: pts[pts.length - 1][1], r: 2, class: 'cable-punta' }),
    ]);
    capaCables.append(g); refs.set(c.id, g);
  }

  for (const p of hw.partes) {
    if (p.tipo === 'res') { const g = dibujarResistencia(p); capaRes.append(g); refs.set(p.id, g); continue; }
    if (p.tipo === 'led') {
      const a = pos(p.a); const k = pos(p.k);
      const cx = (a.x + k.x) / 2; const cy = a.y;
      const [on, off] = LED_COLOR[p.color] || LED_COLOR.rojo;
      const halo = s('circle', { cx, cy, r: 13, fill: on, filter: 'url(#brillo)', class: 'led-halo' });
      const domo = s('circle', { cx, cy, r: 8.2, class: 'led-domo', fill: off });
      const g = s('g', { class: 'pieza led', 'data-id': p.id }, [
        s('title', { text: `LED ${p.etiqueta} en ${p.pin}` }), halo, domo,
        s('circle', { cx: cx - 2.6, cy: cy - 2.8, r: 2.2, class: 'led-reflejo' }),
        s('path', { d: `M${cx + 6.4} ${cy - 5.2}v10.4`, class: 'led-plano' }),
        etiqueta(cx, cy + 17, p.corto),
      ]);
      capaPiezas.append(g); refs.set(p.id, g);
      vivos.push((sal) => {
        const v = sal.pines[p.pin] ? 1 : 0;
        if (g.dataset.on === String(v)) return;
        g.dataset.on = v; domo.setAttribute('fill', v ? on : off);
      });
      continue;
    }
    if (p.tipo === 'boton') {
      const cx = xCol(p.col + 1); const cy = Y_CANAL;
      const tapa = s('circle', { cx, cy, r: 7.6, class: 'btn-tapa', fill: COLORES[p.color] || COLORES.gris });
      const g = s('g', { class: 'pieza boton', 'data-id': p.id, tabindex: 0, role: 'button',
        'aria-label': `Botón ${p.etiqueta}${p.modo === 'nivel' ? ' (se queda presionado)' : ''}`, 'aria-pressed': 'false' }, [
        s('title', { text: `Botón ${p.etiqueta} en ${p.pin}${p.tecla ? ` · tecla ${p.tecla.toUpperCase()}` : ''}` }),
        ...[[p.col, 'f'], [p.col + 2, 'f'], [p.col, 'e'], [p.col + 2, 'e']].map(([c, f]) => s('rect', { x: xCol(c) - 1.6, y: Math.min(yFila(f), cy) - (f === 'f' ? 1.6 : 0), width: 3.2, height: Math.abs(yFila(f) - cy) + 1.6, class: 'btn-pata' })),
        s('rect', { x: cx - 13, y: cy - 13, width: 26, height: 26, rx: 3, class: 'btn-cuerpo' }),
        tapa,
        etiqueta(cx, yFila('g'), p.corto),
      ]);
      capaPiezas.append(g); refs.set(p.id, g);
      const bajar = () => { if (p.modo === 'nivel') sim.nivel(p.id, !sim.ent[p.id]); else sim.presionar(p.id); };
      const subir = () => { if (p.modo !== 'nivel') sim.soltar(p.id); };
      g.addEventListener('pointerdown', (ev) => { ev.preventDefault(); g.focus(); g.setPointerCapture(ev.pointerId); bajar(); });
      g.addEventListener('pointerup', subir);
      g.addEventListener('pointercancel', subir);
      g.addEventListener('keydown', (ev) => { if ((ev.key === ' ' || ev.key === 'Enter') && !ev.repeat) { ev.preventDefault(); ev.stopPropagation(); bajar(); } });
      g.addEventListener('keyup', (ev) => { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); subir(); } });
      g.addEventListener('blur', subir);
      vivos.push(() => {
        const v = sim.ent[p.id] ? 'true' : 'false';
        if (g.getAttribute('aria-pressed') !== v) g.setAttribute('aria-pressed', v);
      });
      continue;
    }
    if (p.tipo === 'pot') {
      const c0 = pos(p.pines[0]); const c2 = pos(p.pines[2]);
      const cx = (c0.x + c2.x) / 2; const cy = c0.y - 3.5;
      const perilla = s('g', { class: 'pot-perilla' }, [
        s('circle', { cx, cy, r: 10.5, class: 'pot-disco' }),
        s('line', { x1: cx, y1: cy - 2, x2: cx, y2: cy - 9.5, class: 'pot-marca' }),
      ]);
      const esContraste = !p.pin;
      const g = s('g', { class: 'pieza pot', 'data-id': p.id, tabindex: 0, role: 'slider', 'aria-label': `Potenciómetro ${p.etiqueta}`,
        'aria-valuemin': 0, 'aria-valuemax': 1023, 'aria-valuenow': 0 }, [
        s('title', { text: `Potenciómetro ${p.etiqueta}${p.pin ? ` en ${p.pin}` : ''}: arrastra o usa las flechas` }),
        s('rect', { x: c0.x - 7, y: c0.y - 13, width: c2.x - c0.x + 14, height: 19, rx: 3, class: 'pot-base' }),
        perilla,
        etiqueta(cx, yFila('j') + 3, p.corto),
      ]);
      capaPiezas.append(g); refs.set(p.id, g);
      let local = 720; // el contraste no es una entrada del modelo
      const leer = () => (esContraste ? local : sim.ent[p.id]);
      const poner = (v) => {
        const nv = Math.max(0, Math.min(1023, Math.round(v)));
        if (esContraste) { local = nv; actualizar(); } else sim.pot(p.id, nv);
      };
      const deEvento = (ev) => {
        const [mx, my] = aSVG(ev);
        let ang = (Math.atan2(mx - cx, -(my - cy)) * 180) / Math.PI; // 0° arriba
        ang = Math.max(-135, Math.min(135, ang));
        poner(((ang + 135) / 270) * 1023);
      };
      let arrastrando = false;
      g.addEventListener('pointerdown', (ev) => { ev.preventDefault(); g.focus(); g.setPointerCapture(ev.pointerId); arrastrando = true; deEvento(ev); });
      g.addEventListener('pointermove', (ev) => { if (arrastrando) deEvento(ev); });
      const fin = () => { arrastrando = false; };
      g.addEventListener('pointerup', fin); g.addEventListener('pointercancel', fin);
      g.addEventListener('wheel', (ev) => { ev.preventDefault(); poner(leer() - Math.sign(ev.deltaY) * 32); }, { passive: false });
      g.addEventListener('keydown', (ev) => {
        const paso = { ArrowRight: 32, ArrowUp: 32, ArrowLeft: -32, ArrowDown: -32, PageUp: 128, PageDown: -128 }[ev.key];
        if (paso) { ev.preventDefault(); ev.stopPropagation(); poner(leer() + paso); }
        else if (ev.key === 'Home') { ev.preventDefault(); poner(0); } else if (ev.key === 'End') { ev.preventDefault(); poner(1023); }
      });
      vivos.push(() => {
        const v = leer();
        perilla.setAttribute('transform', `rotate(${(v / 1023) * 270 - 135} ${cx} ${cy})`);
        g.setAttribute('aria-valuenow', v);
      });
      if (esContraste) g.dataset.contraste = '1';
      g._leer = leer;
      continue;
    }
    if (p.tipo === 'lcd') {
      const x = xCol(p.col) + LCD.dx; const y = LCD.y;
      const g = s('g', { class: 'pieza lcd', 'data-id': p.id }, [
        s('title', { text: 'Pantalla LCD 16x2' }),
        s('rect', { x, y: y - 6, width: LCD.ancho, height: LCD.alto + 6, rx: 4, class: 'lcd-pcb' }),
        s('rect', { x: xCol(p.col) - 5, y: yFila('a') - 4.5, width: 160, height: 9, rx: 1.5, class: 'uno-tira' }),
        s('rect', { x: x + 14, y: y + 26, width: LCD.ancho - 28, height: 96, rx: 3, class: 'lcd-marco' }),
        ...[[8, 6], [LCD.ancho - 8, 6], [8, LCD.alto - 8], [LCD.ancho - 8, LCD.alto - 8]].map(([dx, dy]) => s('circle', { cx: x + dx, cy: y + dy, r: 4, class: 'lcd-tornillo' })),
      ]);
      for (let i = 0; i < 16; i++) {
        g.append(s('circle', { cx: xCol(p.col + i), cy: yFila('a'), r: 1.9, class: 'cable-punta' }));
        if (i === 0 || i === 15) g.append(s('text', { x: xCol(p.col + i), y: y + 14, class: 'lcd-num', 'text-anchor': 'middle', text: i + 1 }));
      }
      const gp = s('g', { transform: `translate(${x + 30} ${y + 40}) scale(0.88)` });
      g.append(gp);
      const pantalla = crearLCD(gp, { ancho: 290, alto: 76 });
      capaLCD.append(g); refs.set(p.id, g);
      vivos.push((sal) => {
        const cont2 = [...capaPiezas.querySelectorAll('[data-contraste]')][0];
        const v = cont2 ? cont2._leer() : 720;
        // El contraste real es mejor cerca de un extremo: muy bajo se ve vacío.
        pantalla.actualizar(sal.lcd, sal.glifos || {}, Math.min(1, v / 600));
      });
    }
  }

  const pulsarReset = () => { if (alReset) alReset(); };
  uno.reset.addEventListener('click', pulsarReset);
  uno.reset.addEventListener('keydown', (ev) => { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); pulsarReset(); } });

  let nSerie = -1;
  function actualizar() {
    const sal = sim.salidas();
    uno.ledL.classList.toggle('on', !!sal.pines.D13);
    for (const f of vivos) f(sal);
    if (sim.serie.length !== nSerie) {
      if (nSerie >= 0) { uno.ledTx.classList.remove('parpadea'); void uno.ledTx.getBoundingClientRect(); uno.ledTx.classList.add('parpadea'); }
      nSerie = sim.serie.length;
    }
  }
  cont.append(svg);
  actualizar();
  return {
    svg, actualizar,
    resaltar(id) {
      svg.classList.toggle('con-resalte', !!id);
      for (const [k, el] of refs) el.classList.toggle('resaltado', k === id);
    },
  };
}
