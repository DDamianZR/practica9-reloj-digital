// Modelo único del reloj digital: una cascada de contadores BCD. De aquí salen la protoboard, el LCD,
// la tabla, la carta de tiempos, el diagrama de contadores y el monitor serie.
//   CLK 1 Hz -> U seg (mod 10) -> D seg (mod 6) -> U min (mod 10) -> D min (mod 6) -> Horas (mod 24)
import { mapear } from '../kit/arduino.js';

export const HORA_INICIAL = { h: 12, m: 0, s: 0 };

// Periodo del pulso de "un segundo" según el potenciómetro VEL: a la izquierda, 1000 ms (tiempo real);
// al girarlo el tiempo se acelera, de 500 ms hasta 25 ms por segundo simulado.
export const periodoReloj = (lectura) => (lectura < 24 ? 1000 : mapear(lectura, 24, 1023, 500, 25));
export const factor = (lectura) => Math.trunc(1000 / periodoReloj(lectura));

// Contador de horas mod 24 con dos dígitos BCD: se reinicia al detectar el 24.
function pulsoHoras(d) {
  let { uH, dH } = d; let c = 0;
  uH += 1;
  if (dH === 2 && uH === 4) { uH = 0; dH = 0; c = 1; } else if (uH === 10) { uH = 0; dH += 1; }
  return { uH, dH, c };
}
// Minutos: U min (mod 10) y D min (mod 6). El acarreo final avanza las horas.
function pulsoMinutos(d) {
  let { uM, dM } = d; let c3 = 0; let c4 = 0;
  uM += 1;
  if (uM === 10) { uM = 0; c3 = 1; dM += 1; if (dM === 6) { dM = 0; c4 = 1; } }
  return { uM, dM, c3, c4 };
}
// Un pulso del reloj de 1 Hz recorre toda la cascada. Devuelve los dígitos nuevos y los acarreos:
// c1: U seg -> D seg, c2: segundos -> minutos, c3: U min -> D min, c4: minutos -> horas, c5: 24 horas.
export function pulso(d) {
  const n = { ...d }; const c = [0, 0, 0, 0, 0];
  n.uS += 1;
  if (n.uS === 10) {
    n.uS = 0; c[0] = 1; n.dS += 1;
    if (n.dS === 6) {
      n.dS = 0; c[1] = 1;
      const m = pulsoMinutos(n); n.uM = m.uM; n.dM = m.dM; c[2] = m.c3; c[3] = m.c4;
      if (m.c4) { const h = pulsoHoras(n); n.uH = h.uH; n.dH = h.dH; c[4] = h.c; }
    }
  }
  return { d: n, c };
}
export const digitos = ({ h, m, s }) => ({ dH: Math.trunc(h / 10), uH: h % 10, dM: Math.trunc(m / 10), uM: m % 10, dS: Math.trunc(s / 10), uS: s % 10 });
export const hora = (d) => `${d.dH}${d.uH}:${d.dM}${d.uM}:${d.dS}${d.uS}`;
// Botón +HORA: avanza el contador de horas. Botón +MIN: avanza los minutos sin acarrear a horas y pone los segundos en 00.
export const masHora = (d) => { const h = pulsoHoras(d); return { ...d, uH: h.uH, dH: h.dH }; };
export const masMinuto = (d) => { const m = pulsoMinutos(d); return { ...d, uM: m.uM, dM: m.dM, uS: 0, dS: 0 }; };

const SIN = [0, 0, 0, 0, 0];
const FORMATO = 'Formato: T hh:mm:ss (de 00:00:00 a 23:59:59)';

export const modelo = {
  entradas: { HORA: { tipo: 'boton' }, MIN: { tipo: 'boton' }, VEL: { tipo: 'pot', ini: 0 } },
  inicial: () => ({ d: digitos(HORA_INICIAL), c: SIN, latido: 0 }),
  arranque: (est) => ['Practica 9: reloj digital (cascada de contadores)', '+HORA=D2 +MIN=D3 VEL=A5. Envia T hh:mm:ss para fijar la hora.', hora(est.d)],
  boton(est, id) {
    if (id === 'HORA') { const d = masHora(est.d); return { est: { ...est, d, c: SIN }, serie: [`+HORA -> ${hora(d)}`], causa: '+HORA' }; }
    if (id === 'MIN') { const d = masMinuto(est.d); return { est: { ...est, d, c: SIN }, serie: [`+MIN -> ${hora(d)}`], causa: '+MIN' }; }
    return null;
  },
  // Cada pulso del reloj de 1 Hz es un flanco: avanza la cascada de contadores.
  tick(est) {
    const r = pulso(est.d);
    return { est: { d: r.d, c: r.c, latido: est.latido ? 0 : 1 }, serie: [hora(r.d)], flanco: true };
  },
  periodo: (est, ent) => periodoReloj(ent.VEL),
  // Por Serial: T hh:mm:ss fija la hora.
  texto(est, txt) {
    const t = txt.replace(/\r/g, '');
    if (t === '') return null;
    const m = t.length <= 15 ? /^[Tt] *(\d{1,2}):(\d{1,2}):(\d{1,2})$/.exec(t) : null;
    if (!m || Number(m[1]) > 23 || Number(m[2]) > 59 || Number(m[3]) > 59) return { serie: [FORMATO] };
    const d = digitos({ h: Number(m[1]), m: Number(m[2]), s: Number(m[3]) });
    return { est: { ...est, d, c: SIN }, serie: [`T -> ${hora(d)}`], causa: 'T' };
  },
  senales(est) {
    const { d, c } = est;
    return { HORA: hora(d), Q3: (d.uS >> 3) & 1, Q2: (d.uS >> 2) & 1, Q1: (d.uS >> 1) & 1, Q0: d.uS & 1,
      US: d.uS, DS: d.dS, UM: d.uM, DM: d.dM, HH: d.dH * 10 + d.uH, C1: c[0], C2: c[1], C3: c[2], C4: c[3], C5: c[4] };
  },
  salidas(est, ent) {
    const u = est.d.uS;
    return {
      pines: { D4: (u >> 3) & 1, D5: (u >> 2) & 1, D6: (u >> 1) & 1, D7: u & 1, D13: est.latido },
      lcd: [`    ${hora(est.d)}`, `Tiempo x${factor(ent.VEL)}`],
    };
  },
  lecturaPot: (est, id, ent) => `x${factor(ent.VEL)}`,
  resumen: (est, ent) => `${hora(est.d)}   tiempo x${factor(ent.VEL)} (${periodoReloj(ent.VEL)} ms por segundo)`,
};

// Avanza k pulsos desde una hora "hh:mm:ss" y devuelve la hora final y cuántas veces saltó cada acarreo.
export function avanzar(desde, k) {
  const [h, m, s] = desde.split(':').map(Number);
  let d = digitos({ h, m, s }); const cuenta = [0, 0, 0, 0, 0]; let ultimo = SIN;
  for (let i = 0; i < k; i++) { const r = pulso(d); d = r.d; ultimo = r.c; r.c.forEach((v, j) => { cuenta[j] += v; }); }
  return { hora: hora(d), cuenta, ultimo };
}
