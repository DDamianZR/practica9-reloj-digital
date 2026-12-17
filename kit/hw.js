// Hardware declarativo: una sola descripción del montaje (Arduino UNO + protoboard) de la que
// salen el dibujo del banco, la guía pin a pin, la verificación eléctrica y el diagram.json de Wokwi.
// Módulo puro (sin DOM): también lo usan los tests en Node.
//
// Reglas de distribución (evitan cables cruzados):
//   · Los pines digitales se asignan en orden ascendente de izquierda a derecha (D2 a la izquierda).
//   · El potenciómetro de señal va en el extremo izquierdo (columnas 1 a 5) y usa A5.
//   · El LCD va a la derecha: sus 16 pines en la fila a, columnas 30 a 45.
//     LiquidCrystal lcd(A0, A1, A2, A3, 11, 12)  →  RS, E, D4, D5, D6, D7.

export const P = 10; // paso entre hoyos (0.1")
export const UNO = { x: 20, y: 110, w: 270, h: 210 };
export const BB = { x: 350, y: 110, w: 652, h: 202, cols: 63 };
export const Y_CANAL = BB.y + 101;
export const LCD = { ancho: 315, alto: 142, dx: -30, y: BB.y + 152 };

// y de cada fila respecto a BB.y. Fila j arriba, fila a abajo. Rieles: − adentro, + afuera.
const FILAS = { 'T+': 14, 'T-': 24, j: 46, i: 56, h: 66, g: 76, f: 86, e: 116, d: 126, c: 136, b: 146, a: 156, 'B-': 178, 'B+': 188 };
export const FILAS_SUP = ['j', 'i', 'h', 'g', 'f'];
export const FILAS_INF = ['e', 'd', 'c', 'b', 'a'];
export const RIELES = ['T+', 'T-', 'B-', 'B+'];

const SUP1 = ['SCL', 'SDA', 'AREF', 'GND1', 'D13', 'D12', 'D11', 'D10', 'D9', 'D8'];
const SUP2 = ['D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'D1', 'D0'];
const INF1 = ['NC', 'IOREF', 'RST', '3V3', '5V', 'GND2', 'GND3', 'VIN'];
const INF2 = ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'];

export const PINES_UNO = {};
SUP1.forEach((p, i) => { PINES_UNO[p] = { x: UNO.x + 72 + i * P, y: UNO.y + 9, lado: 'sup' }; });
SUP2.forEach((p, i) => { PINES_UNO[p] = { x: UNO.x + 178 + i * P, y: UNO.y + 9, lado: 'sup' }; });
INF1.forEach((p, i) => { PINES_UNO[p] = { x: UNO.x + 108 + i * P, y: UNO.y + 201, lado: 'inf' }; });
INF2.forEach((p, i) => { PINES_UNO[p] = { x: UNO.x + 198 + i * P, y: UNO.y + 201, lado: 'inf' }; });

export const COLORES = {
  rojo: '#d62b2b', negro: '#22252b', naranja: '#f07a13', amarillo: '#e9c400', verde: '#1f9d4d',
  azul: '#2467d6', violeta: '#8a3fd1', gris: '#8b939c', blanco: '#f3f3ee', cafe: '#8a5a2b',
  rosa: '#e2559a', turquesa: '#11a3a3',
};
const CICLO = ['naranja', 'amarillo', 'verde', 'azul', 'violeta', 'gris', 'blanco', 'cafe', 'rosa', 'turquesa'];

export const xCol = (c) => BB.x + 16 + (c - 1) * P;
export const yFila = (f) => BB.y + FILAS[f];
export const hayRiel = (c) => c >= 2 && c <= 62 && (c - 2) % 6 !== 5;
export const esPin = (id) => Object.hasOwn(PINES_UNO, id);
export const esSup = (pin) => PINES_UNO[pin]?.lado === 'sup';

export function parseHoyo(id) {
  const m = /^([a-j]|[TB][+-])(\d+)$/.exec(id);
  if (!m) return null;
  const col = Number(m[2]);
  const riel = m[1].length === 2;
  if (col < 1 || col > BB.cols || (riel && !hayRiel(col))) return null;
  return { fila: m[1], col, riel };
}
export function pos(id) {
  if (esPin(id)) return { x: PINES_UNO[id].x, y: PINES_UNO[id].y };
  const h = parseHoyo(id);
  if (!h) throw new Error(`Punto desconocido: ${id}`);
  return { x: xCol(h.col), y: yFila(h.fila) };
}
// Nodo eléctrico al que pertenece un punto (tira de 5 hoyos, riel o pin del UNO).
export function nodo(id) {
  if (esPin(id)) return `uno:${id.startsWith('GND') ? 'GND' : id}`;
  const h = parseHoyo(id);
  if (!h) throw new Error(`Punto desconocido: ${id}`);
  if (h.riel) return h.fila;
  return (FILAS_SUP.includes(h.fila) ? 'U' : 'L') + h.col;
}
export function nombrePunto(id) {
  if (esPin(id)) return id.startsWith('GND') ? 'GND del UNO' : `${id.replace(/^D(\d)/, '$1')} del UNO`;
  const h = parseHoyo(id);
  if (h.riel) return `riel ${h.fila[1] === '+' ? '+ (rojo)' : '− (azul)'} ${h.fila[0] === 'T' ? 'superior' : 'inferior'}, hoyo ${h.col}`;
  return `hoyo ${id}`;
}

const PINES_LCD = ['VSS', 'VDD', 'V0', 'RS', 'RW', 'E', 'D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'A', 'K'];
export const LCD_PINES_UNO = { rs: 'A0', e: 'A1', d4: 'A2', d5: 'A3', d6: 'D11', d7: 'D12' };

export function crearHW() {
  const partes = [];
  const cables = [];
  const pines = [];
  const errores = [];
  const usados = new Map();
  const material = [];
  let nColor = 0;
  let nRes = 0;
  let conLCD = false;

  const usar = (h, quien) => {
    if (!parseHoyo(h)) { errores.push(`${quien}: el hoyo ${h} no existe`); return h; }
    if (usados.has(h)) errores.push(`El hoyo ${h} lo ocupan ${usados.get(h)} y ${quien}`);
    usados.set(h, quien);
    return h;
  };
  const rielCerca = (r, c) => {
    for (const d of [0, 1, -1, 2, -2, 3, -3]) {
      const h = `${r}${c + d}`;
      if (hayRiel(c + d) && !usados.has(h)) return h;
    }
    throw new Error(`No hay hoyo libre en el riel ${r} cerca de la columna ${c}`);
  };
  const colorSig = () => CICLO[nColor++ % CICLO.length];
  function cable(desde, hasta, color, nota, extra = {}) {
    for (const p of [desde, hasta]) if (!esPin(p)) usar(p, `cable (${nota})`);
    const ruta = extra.ruta || (esPin(desde) ? (esSup(desde) ? 'arriba' : 'lado') : 'recta');
    cables.push({ desde, hasta, color, nota, fase: 2, ...extra, ruta });
  }
  function resistencia(de, a, valor, nota) {
    const id = `R${++nRes}`;
    usar(de, id); usar(a, id);
    partes.push({ tipo: 'res', id, de, a, valor, nota });
    return id;
  }
  function pin(p, modo, elemento, nota) { pines.push({ pin: p, modo, elemento, nota }); }

  const b = {
    // LCD 16x2 de 16 pines en modo de 4 bits. Se declara antes que las demás piezas.
    lcd({ col = 30 } = {}) {
      conLCD = true;
      const { rs, e, d4, d5, d6, d7 } = LCD_PINES_UNO;
      for (let i = 0; i < 16; i++) usar(`a${col + i}`, 'LCD');
      partes.push({ tipo: 'lcd', id: 'LCD', col, pines: { ...LCD_PINES_UNO } });
      const c = (i) => col + i - 1; // columna del pin i (1..16)
      // Potenciómetro de contraste justo arriba de los pines 1 a 5: comparte tiras con VSS y V0.
      const ps = [`g${c(1)}`, `g${c(3)}`, `g${c(5)}`].map((h) => usar(h, 'potenciómetro de contraste'));
      partes.push({ tipo: 'pot', id: 'CONTRASTE', pines: ps, etiqueta: 'Contraste', corto: 'CONTR.', pin: null });
      cable(`e${c(1)}`, `f${c(1)}`, 'negro', 'puente sobre el canal: LCD pin 1 (VSS) con el extremo GND del potenciómetro de contraste', { fase: 1 });
      cable(`e${c(2)}`, `f${c(2)}`, 'rojo', 'puente sobre el canal: LCD pin 2 (VDD)', { fase: 1 });
      cable(`e${c(3)}`, `f${c(3)}`, 'blanco', 'puente sobre el canal: LCD pin 3 (V0) con el cursor del potenciómetro de contraste', { fase: 1 });
      cable(`i${c(1)}`, rielCerca('T-', c(1)), 'negro', 'GND para el LCD (VSS) y el potenciómetro de contraste', { fase: 1 });
      cable(`i${c(2)}`, rielCerca('T+', c(2)), 'rojo', '5 V para el LCD (VDD)', { fase: 1 });
      cable(`i${c(5)}`, rielCerca('T+', c(5)), 'rojo', '5 V para el potenciómetro de contraste', { fase: 1 });
      cable(`d${c(5)}`, `d${c(1)}`, 'negro', 'LCD pin 5 (RW) a GND, uniéndolo con el pin 1', { fase: 1 });
      resistencia(`e${c(15)}`, `f${c(15)}`, '220 Ω', 'luz de fondo del LCD (pin 15, A), cruzando el canal');
      cable(`j${c(15)}`, rielCerca('T+', c(15)), 'rojo', '5 V para la luz de fondo del LCD', { fase: 1 });
      cable(`e${c(16)}`, rielCerca('T-', c(16)), 'negro', 'LCD pin 16 (K) a GND', { fase: 1 });
      // Señales por abajo (A0..A3): cada una en su propio carril para que no se crucen.
      cable(d5, `e${c(12)}`, 'naranja', 'LCD pin 12 (D5)', { yh: yFila('e') + 5 });
      cable(d4, `d${c(11)}`, 'amarillo', 'LCD pin 11 (D4)', { yh: yFila('d') + 5 });
      cable(e, `c${c(6)}`, 'verde', 'LCD pin 6 (E)', { yh: yFila('c') + 5 });
      cable(rs, `b${c(4)}`, 'azul', 'LCD pin 4 (RS)', { yh: yFila('b') + 3.5 });
      // Señales por arriba (D11, D12).
      cable(d6, `e${c(13)}`, 'violeta', 'LCD pin 13 (D6)');
      cable(d7, `e${c(14)}`, 'gris', 'LCD pin 14 (D7)');
      pin(rs, 'Salida', 'LCD RS (pin 4)', 'LiquidCrystal');
      pin(e, 'Salida', 'LCD E (pin 6)', 'LiquidCrystal');
      [d4, d5, d6, d7].forEach((p, i) => pin(p, 'Salida', `LCD D${4 + i} (pin ${11 + i})`, 'LiquidCrystal, modo de 4 bits'));
      return b;
    },
    // LED con su resistencia de 220 Ω en serie hacia GND. Ocupa las columnas col y col+1.
    led(id, { col, pin: p, color = 'rojo', etiqueta = id, corto, cable: cc, nota }) {
      if (!hayRiel(col + 1)) throw new Error(`LED ${id}: no hay riel en la columna ${col + 1}; recórrelo una columna`);
      const a = usar(`f${col}`, `LED ${id}`);
      const k = usar(`f${col + 1}`, `LED ${id}`);
      partes.push({ tipo: 'led', id, color, a, k, etiqueta, corto: corto || etiqueta, pin: p });
      resistencia(`g${col + 1}`, `T-${col + 1}`, '220 Ω', `LED ${etiqueta}`);
      cable(p, `j${col}`, cc || colorSig(), `LED ${etiqueta}`);
      pin(p, 'Salida', `LED ${etiqueta}`, nota || 'HIGH = encendido');
      return b;
    },
    // Pulsador de 4 patas cruzando el canal (columnas col y col+2), entre el pin y GND.
    boton(id, { col, pin: p, etiqueta = id, corto, color = 'gris', cable: cc, tecla, modo = 'pulso', nota }) {
      for (const h of [`f${col}`, `f${col + 2}`, `e${col}`, `e${col + 2}`]) usar(h, `botón ${id}`);
      partes.push({ tipo: 'boton', id, col, etiqueta, corto: corto || etiqueta, color, pin: p, tecla, modo });
      cable(p, `j${col}`, cc || colorSig(), `botón ${etiqueta}`);
      // Con LCD los carriles inferiores están ocupados: la tierra sube. Sin LCD baja en diagonal.
      if (conLCD) cable(`h${col + 2}`, rielCerca('T-', col + 2), 'negro', `GND del botón ${etiqueta}`, { fase: 1 });
      else cable(`c${col + 2}`, rielCerca('B-', col + 2), 'negro', `GND del botón ${etiqueta}`, { fase: 1 });
      pin(p, 'Entrada', `Botón ${etiqueta}`, nota || 'INPUT_PULLUP: presionado = LOW');
      return b;
    },
    // Potenciómetro de 10 kΩ en la mitad superior; el cursor va a un pin analógico por el canal.
    pot(id, { col = 1, pin: p = 'A5', etiqueta = id, corto, cable: cc = 'turquesa', nota }) {
      const ps = [`g${col}`, `g${col + 2}`, `g${col + 4}`].map((h) => usar(h, `potenciómetro ${id}`));
      partes.push({ tipo: 'pot', id, pines: ps, etiqueta, corto: corto || etiqueta, pin: p });
      cable(`i${col}`, rielCerca('T-', col), 'negro', `GND del potenciómetro ${etiqueta}`, { fase: 1 });
      cable(`i${col + 4}`, rielCerca('T+', col + 4), 'rojo', `5 V del potenciómetro ${etiqueta}`, { fase: 1 });
      cable(p, `f${col + 2}`, cc, `cursor del potenciómetro ${etiqueta}`, { yh: Y_CANAL });
      pin(p, 'Entrada analógica', `Potenciómetro ${etiqueta}`, nota || 'analogRead: 0 a 1023');
      return b;
    },
    // Renglón extra en la tabla de pines (por ejemplo el LED integrado D13).
    pin(p, modo, elemento, nota) { pin(p, modo, elemento, nota); return b; },
    material(cant, componente, uso) { material.push({ cant, componente, uso }); return b; },
    fin() {
      const usa = (r) => [...usados.keys()].some((h) => h.startsWith(r));
      const arriba = usa('T-') || usa('T+');
      const previos = cables.splice(0);
      cable('GND2', 'B-2', 'negro', 'GND al riel − inferior', { fase: 0, yh: yFila('B-') });
      if (usa('T+') || usa('B+')) cable('5V', 'B+3', 'rojo', '5 V al riel + inferior', { fase: 0, yh: yFila('B+') });
      if (arriba) cable('B-60', 'T-60', 'negro', 'puente de GND entre el riel − inferior y el superior', { fase: 0 });
      if (usa('T+')) cable('B+62', 'T+62', 'rojo', 'puente de 5 V entre el riel + inferior y el superior', { fase: 0 });
      cables.push(...previos);
      cables.sort((x, y) => x.fase - y.fase);
      cables.forEach((c, i) => { c.id = `W${i + 1}`; });
      asignarCarriles(cables);
      const hw = { partes, cables, pines: ordenarPines(pines), errores, material, tieneLCD: conLCD };
      return hw;
    },
  };
  return b;
}

function ordenarPines(pines) {
  const orden = (p) => (p.startsWith('D') ? Number(p.slice(1)) : 100 + Number(p.slice(1)));
  return [...pines].sort((a, b2) => orden(a.pin) - orden(b2.pin));
}

// Carriles para que los cables ortogonales no se encimen.
function asignarCarriles(cables) {
  const arriba = cables.filter((c) => c.ruta === 'arriba').sort((a, b2) => pos(a.hasta).x - pos(b2.hasta).x);
  arriba.forEach((c, i) => { c.carril = i; });
  const lado = cables.filter((c) => c.ruta === 'lado').sort((a, b2) => pos(b2.desde).x - pos(a.desde).x);
  lado.forEach((c, i) => { c.carril = i; });
}

// Puntos de la polilínea de un cable, en coordenadas del banco.
export function trazo(c) {
  const a = pos(c.desde);
  const z = pos(c.hasta);
  if (c.ruta === 'arriba') {
    const y = BB.y - 10 - c.carril * 6.5;
    return [[a.x, a.y], [a.x, y], [z.x, y], [z.x, z.y]];
  }
  if (c.ruta === 'lado') {
    const yb = UNO.y + UNO.h + 8 + c.carril * 6;
    const xl = UNO.x + UNO.w + 8 + c.carril * 6;
    const yh = c.yh ?? z.y;
    const pts = [[a.x, a.y], [a.x, yb], [xl, yb], [xl, yh], [z.x, yh]];
    if (Math.abs(yh - z.y) > 0.5) pts.push([z.x, z.y]);
    return pts;
  }
  return [[a.x, a.y], [z.x, z.y]];
}
export const yMinimo = (hw) => Math.min(BB.y, ...hw.cables.filter((c) => c.ruta === 'arriba').map((c) => BB.y - 10 - c.carril * 6.5));

// Cuenta los cruces entre cables (y resistencias). Un montaje bien distribuido da 0.
export function cruces(hw) {
  const segs = [];
  for (const c of hw.cables) {
    const pts = trazo(c);
    for (let i = 1; i < pts.length; i++) segs.push({ id: c.id, a: pts[i - 1], b: pts[i] });
  }
  for (const p of hw.partes) if (p.tipo === 'res') { const a = pos(p.de); const z = pos(p.a); segs.push({ id: p.id, a: [a.x, a.y], b: [z.x, z.y] }); }
  const lado = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const fuera = [];
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    const s1 = segs[i]; const s2 = segs[j];
    if (s1.id === s2.id) continue;
    const d1 = lado(s1.a, s1.b, s2.a); const d2 = lado(s1.a, s1.b, s2.b);
    const d3 = lado(s2.a, s2.b, s1.a); const d4 = lado(s2.a, s2.b, s1.b);
    if (d1 * d2 < -1e-6 && d3 * d4 < -1e-6) fuera.push(`${s1.id} × ${s2.id}`);
  }
  return [...new Set(fuera)];
}

/* ---------- Redes eléctricas ---------- */

class Union {
  constructor() { this.p = new Map(); }
  find(x) {
    if (!this.p.has(x)) this.p.set(x, x);
    let r = x;
    while (this.p.get(r) !== r) r = this.p.get(r);
    this.p.set(x, r);
    return r;
  }
  unir(a, b) { this.p.set(this.find(a), this.find(b)); }
}

export function redes(hw) {
  const u = new Union();
  for (const c of hw.cables) u.unir(nodo(c.desde), nodo(c.hasta));
  // Las patas de un pulsador que quedan frente a frente (misma columna) están unidas por dentro.
  for (const p of hw.partes) {
    if (p.tipo === 'boton') { u.unir(`U${p.col}`, `L${p.col}`); u.unir(`U${p.col + 2}`, `L${p.col + 2}`); }
  }
  return u;
}

// Terminales de cada pieza con el nodo al que llegan (nombres de terminal de Wokwi).
export function terminales(p) {
  if (p.tipo === 'led') return { A: nodo(p.a), C: nodo(p.k) };
  if (p.tipo === 'res') return { 1: nodo(p.de), 2: nodo(p.a) };
  if (p.tipo === 'boton') return { '1.l': `U${p.col}`, '2.l': `U${p.col + 2}` };
  if (p.tipo === 'pot') return { GND: nodo(p.pines[0]), SIG: nodo(p.pines[1]), VCC: nodo(p.pines[2]) };
  if (p.tipo === 'lcd') return Object.fromEntries(PINES_LCD.map((n, i) => [n, `L${p.col + i}`]));
  return {};
}

// Revisa que el cableado dibujado sea eléctricamente lo que dice la tabla de pines.
export function verificar(hw) {
  const err = [...hw.errores];
  const u = redes(hw);
  const R = (n) => u.find(n);
  const GND = R('uno:GND');
  const V5 = R('uno:5V');
  if (GND === V5) err.push('Corto: 5 V y GND están en la misma red');
  const senal = [...new Set(hw.pines.map((p) => p.pin))];
  for (const p of senal) {
    if (p === 'D0' || p === 'D1') err.push(`${p} está reservado para el Serial`);
    const r = R(`uno:${p}`);
    if (r === GND || r === V5) err.push(`El pin ${p} está directo a la alimentación`);
    for (const q of senal) if (q < p && R(`uno:${q}`) === r) err.push(`Los pines ${p} y ${q} están unidos`);
  }
  const res = hw.partes.filter((p) => p.tipo === 'res').map((p) => [R(nodo(p.de)), R(nodo(p.a))]);
  const porRes = (n) => res.filter(([x, y]) => x === n || y === n).map(([x, y]) => (x === n ? y : x));
  for (const p of hw.partes) {
    const t = Object.fromEntries(Object.entries(terminales(p)).map(([k, v]) => [k, R(v)]));
    if (p.tipo === 'led') {
      if (t.A !== R(`uno:${p.pin}`)) err.push(`LED ${p.id}: el ánodo no llega a ${p.pin}`);
      if (!porRes(t.C).includes(GND)) err.push(`LED ${p.id}: el cátodo no va a GND a través de una resistencia`);
      if (t.C === GND || t.A === t.C) err.push(`LED ${p.id}: sin resistencia limitadora o en corto`);
    } else if (p.tipo === 'boton') {
      const pinR = R(`uno:${p.pin}`);
      const ok = (t['1.l'] === pinR && t['2.l'] === GND) || (t['2.l'] === pinR && t['1.l'] === GND);
      if (!ok) err.push(`Botón ${p.id}: debe quedar entre ${p.pin} y GND`);
    } else if (p.tipo === 'pot') {
      if (t.GND !== GND || t.VCC !== V5) err.push(`Potenciómetro ${p.id}: los extremos deben ir a GND y 5 V`);
      if (p.pin && t.SIG !== R(`uno:${p.pin}`)) err.push(`Potenciómetro ${p.id}: el cursor no llega a ${p.pin}`);
      if (t.SIG === GND || t.SIG === V5) err.push(`Potenciómetro ${p.id}: el cursor está en corto con la alimentación`);
    } else if (p.tipo === 'lcd') {
      const quiere = { VSS: GND, VDD: V5, RW: GND, K: GND, RS: R(`uno:${p.pines.rs}`), E: R(`uno:${p.pines.e}`),
        D4: R(`uno:${p.pines.d4}`), D5: R(`uno:${p.pines.d5}`), D6: R(`uno:${p.pines.d6}`), D7: R(`uno:${p.pines.d7}`) };
      for (const [k, v] of Object.entries(quiere)) if (t[k] !== v) err.push(`LCD: el pin ${k} está mal conectado`);
      if (!porRes(t.A).includes(V5)) err.push('LCD: el pin A (luz de fondo) no va a 5 V a través de una resistencia');
      const contraste = hw.partes.find((q) => q.id === 'CONTRASTE');
      if (!contraste || R(nodo(contraste.pines[1])) !== t.V0) err.push('LCD: V0 no llega al cursor del potenciómetro de contraste');
      const libres = new Set(['D0', 'D1', 'D2', 'D3'].map((k) => t[k]));
      for (const c of hw.cables) for (const x of [c.desde, c.hasta]) if (libres.has(R(nodo(x)))) err.push('LCD: los pines 7 a 10 (D0 a D3) deben quedar sin conectar');
    }
  }
  return err;
}

/* ---------- Guía de armado ---------- */

const NOMBRE_COLOR = { cafe: 'café' };
export function guia(hw) {
  const pasos = [];
  const add = (texto, ref, tipo) => pasos.push({ n: pasos.length + 1, texto, ref, tipo });
  for (const p of hw.partes) {
    if (p.tipo === 'lcd') add(`Pantalla LCD 16x2: inserta sus 16 pines en la fila a, del hoyo a${p.col} (pin 1, VSS) al a${p.col + 15} (pin 16, K). La pantalla queda hacia ti, saliendo por el borde inferior.`, p.id, 'pieza');
    if (p.tipo === 'led') add(`LED ${p.etiqueta} (${NOMBRE_COLOR[p.color] || p.color}): pata larga (ánodo) en ${p.a} y pata corta (cátodo) en ${p.k}.`, p.id, 'pieza');
    if (p.tipo === 'boton') add(`Botón ${p.etiqueta}: cruzando el canal central, con sus patas en f${p.col}, f${p.col + 2}, e${p.col} y e${p.col + 2}.`, p.id, 'pieza');
    if (p.tipo === 'pot') add(`Potenciómetro ${p.etiqueta} (10 kΩ): patas en ${p.pines.join(', ')}; la del centro es el cursor.`, p.id, 'pieza');
    if (p.tipo === 'res') {
      const h = parseHoyo(p.a);
      add(`Resistencia de ${p.valor} para ${p.nota}: de ${p.de} ${h.riel ? `al ${nombrePunto(p.a)}` : `a ${p.a}`}.`, p.id, 'pieza');
    }
  }
  for (const c of hw.cables) {
    add(`Cable ${NOMBRE_COLOR[c.color] || c.color}: ${nombrePunto(c.desde)} → ${nombrePunto(c.hasta)}. ${c.nota[0].toUpperCase()}${c.nota.slice(1)}.`, c.id, 'cable');
  }
  return pasos;
}

export function listaMaterial(hw) {
  const de = (t) => hw.partes.filter((p) => p.tipo === t);
  const leds = de('led');
  const porColor = {};
  leds.forEach((l) => { porColor[l.color] = (porColor[l.color] || 0) + 1; });
  const m = [{ cant: 1, componente: 'Arduino UNO con cable USB', uso: 'Controlador y alimentación de 5 V' },
    { cant: 1, componente: 'Protoboard de 830 puntos', uso: 'Montaje' }];
  if (hw.tieneLCD) m.push({ cant: 1, componente: 'Pantalla LCD 16x2 de 16 pines (HD44780)', uso: 'Muestra el estado del circuito' });
  if (leds.length) m.push({ cant: leds.length, componente: `LEDs de 5 mm (${Object.entries(porColor).map(([c, k]) => `${k} ${NOMBRE_COLOR[c] || c}`).join(', ')})`, uso: leds.map((l) => l.etiqueta).join(', ') });
  if (de('res').length) m.push({ cant: de('res').length, componente: 'Resistencias de 220 Ω', uso: `Una por LED${hw.tieneLCD ? ' y una para la luz de fondo del LCD' : ''}` });
  if (de('boton').length) m.push({ cant: de('boton').length, componente: 'Pulsadores de 4 patas', uso: de('boton').map((p) => p.etiqueta).join(', ') });
  if (de('pot').length) m.push({ cant: de('pot').length, componente: 'Potenciómetros de 10 kΩ', uso: de('pot').map((p) => p.etiqueta).join(', ') });
  m.push({ cant: hw.cables.length, componente: 'Cables jumper macho-macho', uso: 'Cableado' });
  return [...m, ...hw.material];
}

/* ---------- Exportación a Wokwi ---------- */

const COLOR_WOKWI = { rojo: 'red', negro: 'black', naranja: 'orange', amarillo: 'gold', verde: 'green', azul: 'blue',
  violeta: 'purple', gris: 'gray', blanco: 'white', cafe: 'brown', rosa: 'magenta', turquesa: 'cyan' };
const LED_WOKWI = { rojo: 'red', verde: 'green', azul: 'blue', amarillo: 'yellow', naranja: 'orange', blanco: 'white' };

export function aWokwi(hw, autor = 'Prácticas de Sistemas Digitales') {
  const u = redes(hw);
  const parts = [{ type: 'wokwi-arduino-uno', id: 'uno', top: 200, left: 0, attrs: {} }];
  const term = []; // [terminal de wokwi, red]
  const wid = (p) => p.id.toLowerCase().replace(/[^a-z0-9]/g, '');
  let nb = 0; let nl = 0; let nr = 0; let np = 0;
  for (const p of hw.partes) {
    const id = wid(p);
    if (p.tipo === 'led') parts.push({ type: 'wokwi-led', id, top: 20, left: 330 + 50 * nl++, attrs: { color: LED_WOKWI[p.color] || 'red', label: p.corto } });
    if (p.tipo === 'res') parts.push({ type: 'wokwi-resistor', id, top: 110, left: 320 + 50 * nr++, rotate: 90, attrs: { value: '220' } });
    if (p.tipo === 'boton') parts.push({ type: 'wokwi-pushbutton', id, top: 220 + 70 * (nb % 3), left: 330 + 110 * Math.floor(nb++ / 3), attrs: { color: 'grey', label: p.corto, ...(p.tecla ? { key: p.tecla } : {}) } });
    if (p.tipo === 'pot') parts.push({ type: 'wokwi-potentiometer', id, top: 420, left: 330 + 110 * np++, attrs: { label: p.corto } });
    if (p.tipo === 'lcd') parts.push({ type: 'wokwi-lcd1602', id, top: -170, left: 0, attrs: {} });
    for (const [t, n] of Object.entries(terminales(p))) term.push([`${id}:${t}`, u.find(n)]);
  }
  const unoDe = new Map();
  const gnd = u.find('uno:GND');
  unoDe.set(gnd, 'uno:GND.1');
  unoDe.set(u.find('uno:5V'), 'uno:5V');
  for (const p of hw.pines) unoDe.set(u.find(`uno:${p.pin}`), `uno:${p.pin.startsWith('D') ? p.pin.slice(1) : p.pin}`);
  const colorDe = new Map();
  for (const c of hw.cables) if (esPin(c.desde)) colorDe.set(u.find(nodo(c.desde)), COLOR_WOKWI[c.color]);
  colorDe.set(gnd, 'black');
  const connections = [];
  const raiz = new Map();
  let k = 0;
  for (const [t, red] of term) {
    const origen = unoDe.get(red) || raiz.get(red);
    if (!origen) { raiz.set(red, t); continue; }
    const g = origen === 'uno:GND.1' ? `uno:GND.${1 + (k++ % 3)}` : origen;
    connections.push([g, t, colorDe.get(red) || 'green', []]);
  }
  return { version: 1, author: autor, editor: 'wokwi', parts, connections, dependencies: {} };
}
