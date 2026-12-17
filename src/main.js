import { iniciarPractica } from '../kit/app.js';
import { modelo, avanzar, masHora, masMinuto, digitos, hora } from './modelo.js';
import { hw } from './hardware.js';
import { contenido } from './contenido.js';

const d = (t) => { const [h, m, s] = t.split(':').map(Number); return digitos({ h, m, s }); };

iniciarPractica({
  num: 9,
  titulo: 'Reloj digital',
  subtitulo: 'Cascada de contadores para horas, minutos y segundos en un Arduino UNO',
  modelo,
  hw,
  sketch: { ruta: 'arduino/reloj_digital/reloj_digital.ino', nombre: 'reloj_digital.ino', librerias: 'LiquidCrystal (ya viene con el Arduino IDE)' },
  ayuda: 'El reloj corre solo, un pulso por segundo. <b>+HORA</b> y <b>+MIN</b> ajustan la hora; el potenciómetro <b>VEL</b> acelera el tiempo para ver los acarreos sin esperar. Los cuatro LEDs muestran las unidades de segundo en BCD. Teclas: <kbd>H</kbd> hora, <kbd>M</kbd> minuto, <kbd>espacio</kbd> avanza un segundo, <kbd>R</kbd> reinicio.',
  controles: {
    paso: { etiqueta: 'Avanzar 1 segundo', accion: (sim) => sim.tick() },
    auto: false,
    demos: [
      { nombre: 'Medianoche: de 23:59:55 a 00:00:00', pasos: [['pot', 'VEL', 0], ['enviar', 'T 23:59:55'], ['espera', 6500]] },
      { nombre: 'Acarreo de minutos a horas con el tiempo acelerado', pasos: [['enviar', 'T 12:58:30'], ['pot', 'VEL', 1023], ['espera', 2700], ['pot', 'VEL', 0]] },
      { nombre: 'Ajuste con los botones +HORA y +MIN', pasos: [['pot', 'VEL', 0], ['pulsar', 'HORA'], ['pulsar', 'HORA'], ['pulsar', 'MIN'], ['pulsar', 'MIN'], ['pulsar', 'MIN']] },
    ],
  },
  tabla: {
    titulo: 'Tabla de funcionamiento',
    leyenda: 'Hora, unidades de segundo en BCD y acarreos de la cascada en cada pulso',
    asinc: true,
    columnas: [
      { k: 'n', t: 'Pulso', fmt: String },
      { k: 'causa', t: 'Evento', fmt: (v, e) => (e.tipo === 'clk' ? '1 Hz' : e.tipo === 'ini' ? 'inicio' : v) },
      { k: 'HORA', t: 'hh:mm:ss' },
      { k: 'Q3', t: 'Q3', grupo: 'b', ayuda: 'Unidades de segundo, bit 3' }, { k: 'Q2', t: 'Q2' }, { k: 'Q1', t: 'Q1' }, { k: 'Q0', t: 'Q0' },
      { k: 'C1', t: 'C1', grupo: 'b2', ayuda: 'Acarreo de unidades a decenas de segundo' },
      { k: 'C2', t: 'C2', ayuda: 'Acarreo de segundos a minutos' },
      { k: 'C3', t: 'C3', ayuda: 'Acarreo de unidades a decenas de minuto' },
      { k: 'C4', t: 'C4', ayuda: 'Acarreo de minutos a horas' },
      { k: 'C5', t: 'C5', ayuda: 'El contador de horas pasó de 23 a 00' },
    ],
    nota: 'Cada renglón numerado es un pulso del reloj de 1 Hz; los renglones con punto son ajustes (botones o comando <code>T</code>). C1 a C5 son los acarreos: C1 de unidades a decenas de segundo, C2 de segundos a minutos, C3 de unidades a decenas de minuto, C4 de minutos a horas y C5 el paso de 23 a 00.',
  },
  serie: { ejemplo: 'T 23:59:50', nota: '<code>T hh:mm:ss</code> fija la hora, por ejemplo <code>T 23:59:50</code>.' },
  carta: {
    senales: [
      { k: 'CLK', etq: 'CLK 1 Hz', tipo: 'clk' },
      { k: 'Q0' }, { k: 'Q1' }, { k: 'Q2' }, { k: 'Q3' },
      { k: 'C1' }, { k: 'C2' },
      { k: 'HORA', etq: 'Hora', tipo: 'bus' },
    ],
    intro: 'Se dibuja con el mismo historial que llena la tabla. Q0 a Q3 son el contador de unidades de segundo: cuenta de 0 a 9 y, al regresar a 0, levanta el acarreo C1 que hace avanzar a las decenas. C2 se levanta una vez por minuto.',
  },
  logica: {
    titulo: 'Diagrama de contadores',
    intro: 'El reloj es una cadena de contadores. Solo el primero recibe el reloj de 1 Hz; cada uno de los demás avanza con el acarreo del anterior, que se produce cuando ese contador regresa a 0.',
    w: 960, h: 262,
    dibujar(e) {
      const nombres = [['U seg', 'mod 10, de 0 a 9', 'US'], ['D seg', 'mod 6, de 0 a 5', 'DS'], ['U min', 'mod 10, de 0 a 9', 'UM'], ['D min', 'mod 6, de 0 a 5', 'DM'], ['Horas', 'mod 24, de 00 a 23', 'HH']];
      const X = (i) => 150 + i * 160; const Y = 75; const ym = Y + 48;
      const tClk = e.terminal(112, ym, 'CLK 1 Hz', null);
      e.cable((v, sim) => sim.est.latido, [tClk, [X(0), ym]]);
      nombres.forEach(([n, sub, k], i) => {
        e.bloque(X(i), Y, 110, 96, n, { sub });
        e.vivo(X(i) + 55, Y + 66, (v) => (k === 'HH' ? String(v.HH).padStart(2, '0') : v[k]), { cls: 'grande' });
        const fin = i < 4 ? X(i + 1) : X(i) + 150;
        e.cable(`C${i + 1}`, [[X(i) + 110, ym], [fin, ym]]);
        e.texto((X(i) + 110 + fin) / 2, ym - 8, `C${i + 1}`, { ancla: 'middle' });
      });
      e.texto(X(4) + 114, ym + 16, 'día', { cls: 'tenue' });
      e.vivo(X(0) + 55, Y + 116, (v) => `Q3..Q0 = ${v.Q3}${v.Q2}${v.Q1}${v.Q0}`, { cls: '' });
      e.texto(X(0) + 55, Y + 131, 'LEDs en D4 a D7', { cls: 'tenue', ancla: 'middle' });
      // Botones de ajuste
      const tMin = e.terminal(X(2) - 30, 238, '+MIN', (v, sim) => sim.ent.MIN);
      e.cable((v, sim) => sim.ent.MIN, [tMin, [X(2) + 30, 238], [X(2) + 30, Y + 96]]);
      e.texto(X(2) + 42, 242, 'avanza los minutos y pone los segundos en 00', { cls: 'tenue' });
      const tHora = e.terminal(X(4) - 30, 214, '+HORA', (v, sim) => sim.ent.HORA);
      e.cable((v, sim) => sim.ent.HORA, [tHora, [X(4) + 30, 214], [X(4) + 30, Y + 96]]);
      // Lectura completa
      e.texto(480, 22, 'Pantalla LCD', { cls: 'tenue', ancla: 'middle' });
      e.vivo(480, 50, (v) => v.HORA, { cls: 'grande' });
    },
    extra: (h, tablaSimple) => [
      h('h3', { text: 'Los cinco contadores' }),
      tablaSimple(['Contador', 'Módulo', 'Cuenta', 'Flip-flops', 'Su reloj es', 'Se reinicia cuando'], [
        ['Unidades de segundo', '10', '0 a 9', '4', 'CLK de 1 Hz', 'llega a 1010 (10)'],
        ['Decenas de segundo', '6', '0 a 5', '3', 'acarreo C1', 'llega a 110 (6)'],
        ['Unidades de minuto', '10', '0 a 9', '4', 'acarreo C2', 'llega a 1010 (10)'],
        ['Decenas de minuto', '6', '0 a 5', '3', 'acarreo C3', 'llega a 110 (6)'],
        ['Horas (dos dígitos)', '24', '00 a 23', '4 + 2', 'acarreo C4', 'decenas = 2 y unidades = 4'],
      ]),
    ],
  },
  contenido,
  pruebas() {
    const casos = [
      ['12:00:00', 1, '12:00:01', 'Un pulso suma un segundo'],
      ['12:00:09', 1, '12:00:10', 'Acarreo de unidades a decenas de segundo'],
      ['12:00:59', 1, '12:01:00', 'Acarreo de segundos a minutos'],
      ['12:59:59', 1, '13:00:00', 'Acarreo de minutos a horas'],
      ['23:59:59', 1, '00:00:00', 'Límite: medianoche, el contador de horas regresa a 00'],
      ['00:00:00', 3600, '01:00:00', '3600 pulsos son una hora'],
      ['12:00:00', 86400, '12:00:00', '86400 pulsos son un día completo'],
    ];
    const filas = casos.map(([desde, k, esp, nota]) => {
      const r = avanzar(desde, k);
      return { celdas: [desde, k, esp, r.hora, nota], ok: r.hora === esp };
    });
    const b1 = hora(masHora(d('23:15:40'))); const b2 = hora(masMinuto(d('07:59:40')));
    filas.push({ celdas: ['23:15:40', '+HORA', '00:15:40', b1, 'Límite del botón de hora: 23 pasa a 00'], ok: b1 === '00:15:40' });
    filas.push({ celdas: ['07:59:40', '+MIN', '07:00:00', b2, 'Límite del botón de minuto: 59 pasa a 00 sin tocar la hora, segundos en 00'], ok: b2 === '07:00:00' });
    return { cab: ['Hora inicial', 'Pulsos o botón', 'Esperado', 'Obtenido', 'Qué comprueba'], filas };
  },
});
