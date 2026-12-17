// Pantalla LCD 16x2 (HD44780) dibujada punto por punto: 5x8 puntos por carácter.
import { s } from './dom.js';

// Fuente 5x7 de la ROM del HD44780 (ASCII 32..126). Cinco columnas por carácter, bit 0 = fila superior.
const F = '0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649552250 0005030000 001C224100 0041221C00'
  + ' 14083E0814 08083E0808 0050300000 0808080808 0060600000 2010080402 3E5149453E 00427F4000 4261514946 2141454B31'
  + ' 1814127F10 2745454539 3C4A494930 0171090503 3649494936 064949291E 0036360000 0056360000 0814224100 1414141414'
  + ' 0041221408 0201510906 324979413E 7E1111117E 7F49494936 3E41414122 7F4141221C 7F49494941 7F09090901 3E4149497A'
  + ' 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F020C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E'
  + ' 7F09192946 4649494931 01017F0101 3F4040403F 1F2040201F 3F4038403F 6314081463 0708700807 6151494543 007F414100'
  + ' 0204081020 0041417F00 0402010204 4040404040 0001020400 2054545478 7F48444438 3844444420 384444487F 3854545418'
  + ' 087E090102 0C5252523E 7F08040478 00447D4000 2040443D00 7F10284400 00417F4000 7C04180478 7C08040478 3844444438'
  + ' 7C14141408 081414187C 7C08040408 4854545420 043F444020 3C4040207C 1C2040201C 3C4030403C 4428102844 0C5050503C'
  + ' 4464544C44 0008364100 00007F0000 0041360800 08082A1C08';
const FUENTE = F.split(' ').map((hex) => [0, 2, 4, 6, 8].map((i) => parseInt(hex.slice(i, i + 2), 16)));

// Devuelve las 8 filas (5 bits cada una, bit 4 = punto izquierdo) de un carácter.
export function glifo(codigo, propios = {}) {
  if (codigo < 8) return propios[codigo] || [0, 0, 0, 0, 0, 0, 0, 0];
  const cols = FUENTE[codigo - 32] || FUENTE[0];
  const filas = [];
  for (let f = 0; f < 8; f++) {
    let b = 0;
    for (let c = 0; c < 5; c++) if (cols[c] & (1 << f)) b |= 1 << (4 - c);
    filas.push(b);
  }
  return filas;
}

// Ajusta una línea a 16 caracteres, como hace la pantalla real.
export const linea16 = (txt) => String(txt ?? '').padEnd(16, ' ').slice(0, 16);

const PT = 2.4; // tamaño de un punto
const SEP = 0.5;
const CW = 5 * (PT + SEP) + 3.4; // ancho de celda
const CH = 8 * (PT + SEP) + 4.2;

// Crea la pantalla dentro de un <g> ya posicionado. Devuelve actualizar(lineas, glifos, contraste).
export function crearLCD(g, { ancho, alto }) {
  const w = 16 * CW; const hh = 2 * CH;
  const ox = (ancho - w) / 2 + 1.5; const oy = (alto - hh) / 2 + 1.8;
  g.append(s('rect', { x: 0, y: 0, width: ancho, height: alto, rx: 3, class: 'lcd-fondo' }));
  const apagados = [];
  const celdas = [];
  for (let f = 0; f < 2; f++) for (let c = 0; c < 16; c++) {
    const x = ox + c * CW; const y = oy + f * CH;
    let d = '';
    for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) d += `M${(x + j * (PT + SEP)).toFixed(1)} ${(y + i * (PT + SEP)).toFixed(1)}h${PT}v${PT}h-${PT}z`;
    apagados.push(d);
    celdas.push({ x, y, el: null, ult: '' });
  }
  g.append(s('path', { d: apagados.join(''), class: 'lcd-punto-off' }));
  const capa = s('g', { class: 'lcd-puntos' });
  g.append(capa);
  for (const c of celdas) { c.el = s('path', { d: '' }); capa.append(c.el); }
  let previo = '';
  return {
    actualizar(lineas, propios = {}, contraste = 1) {
      capa.style.opacity = String(Math.max(0.04, Math.min(1, contraste)));
      const txt = lineas ? linea16(lineas[0]) + linea16(lineas[1]) : ' '.repeat(32);
      const firma = txt + JSON.stringify(propios);
      if (firma === previo) return;
      previo = firma;
      for (let k = 0; k < 32; k++) {
        const cod = txt.charCodeAt(k);
        const c = celdas[k];
        const clave = cod < 8 ? `p${cod}${(propios[cod] || []).join()}` : String(cod);
        if (c.ult === clave) continue;
        c.ult = clave;
        const filas = glifo(cod, propios);
        let d = '';
        for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) {
          if (filas[i] & (1 << (4 - j))) d += `M${(c.x + j * (PT + SEP)).toFixed(1)} ${(c.y + i * (PT + SEP)).toFixed(1)}h${PT}v${PT}h-${PT}z`;
        }
        c.el.setAttribute('d', d);
      }
    },
  };
}
