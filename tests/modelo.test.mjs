import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crearSim, filasTabla, tramosCarta } from '../kit/sim.js';
import { modelo, pulso, digitos, hora, avanzar, masHora, masMinuto, periodoReloj, factor } from '../src/modelo.js';

const d = (t) => { const [h, m, s] = t.split(':').map(Number); return digitos({ h, m, s }); };

test('23:59:59 pasa a 00:00:00 con los cinco acarreos', () => {
  const r = pulso(d('23:59:59'));
  assert.equal(hora(r.d), '00:00:00');
  assert.deepEqual(r.c, [1, 1, 1, 1, 1]);
});
test('acarreos de la cascada: cada contador avanza al siguiente al regresar a 0', () => {
  assert.deepEqual([hora(pulso(d('12:00:08')).d), pulso(d('12:00:08')).c], ['12:00:09', [0, 0, 0, 0, 0]]);
  assert.deepEqual([hora(pulso(d('12:00:09')).d), pulso(d('12:00:09')).c], ['12:00:10', [1, 0, 0, 0, 0]]);
  assert.deepEqual([hora(pulso(d('12:00:59')).d), pulso(d('12:00:59')).c], ['12:01:00', [1, 1, 0, 0, 0]]);
  assert.deepEqual([hora(pulso(d('12:09:59')).d), pulso(d('12:09:59')).c], ['12:10:00', [1, 1, 1, 0, 0]]);
  assert.deepEqual([hora(pulso(d('12:59:59')).d), pulso(d('12:59:59')).c], ['13:00:00', [1, 1, 1, 1, 0]]);
  assert.deepEqual([hora(pulso(d('09:59:59')).d), pulso(d('09:59:59')).c], ['10:00:00', [1, 1, 1, 1, 0]]);
  assert.deepEqual([hora(pulso(d('19:59:59')).d), pulso(d('19:59:59')).c], ['20:00:00', [1, 1, 1, 1, 0]]);
});
test('un día completo: 86400 pulsos regresan a la misma hora y cada contador da sus vueltas', () => {
  const r = avanzar('12:00:00', 86400);
  assert.equal(r.hora, '12:00:00');
  assert.deepEqual(r.cuenta, [8640, 1440, 144, 24, 1]);
});
test('todas las horas del día son válidas (nunca aparece 24, 60 ni un dígito mayor que 9)', () => {
  let x = d('00:00:00');
  for (let i = 0; i < 86400; i++) {
    assert.ok(x.dH * 10 + x.uH < 24 && x.dM < 6 && x.dS < 6 && x.uM < 10 && x.uS < 10 && x.uH < 10);
    x = pulso(x).d;
  }
  assert.equal(hora(x), '00:00:00');
});
test('botón +HORA: suma una hora y 23 pasa a 00 sin tocar minutos ni segundos', () => {
  assert.equal(hora(masHora(d('12:34:56'))), '13:34:56');
  assert.equal(hora(masHora(d('23:34:56'))), '00:34:56');
  assert.equal(hora(masHora(d('09:00:00'))), '10:00:00');
  assert.equal(hora(masHora(d('19:00:00'))), '20:00:00');
});
test('botón +MIN: suma un minuto, pone los segundos en 00 y 59 pasa a 00 sin acarrear a horas', () => {
  assert.equal(hora(masMinuto(d('12:34:56'))), '12:35:00');
  assert.equal(hora(masMinuto(d('12:59:56'))), '12:00:00');
  assert.equal(hora(masMinuto(d('23:09:01'))), '23:10:00');
});
test('fijar la hora por Serial y rechazar valores fuera de rango', () => {
  const sim = crearSim(modelo);
  sim.enviar('T 23:59:58');
  assert.equal(sim.senales().HORA, '23:59:58');
  for (const malo of ['T 24:00:00', 'T 12:60:00', 'T 12:00:60', 'hola', 'T 12:00']) sim.enviar(malo);
  assert.equal(sim.senales().HORA, '23:59:58');
  assert.equal(sim.serie.filter((l) => l.startsWith('Formato')).length, 5);
});
test('base de tiempo: un pulso por segundo y más rápido al girar VEL', () => {
  assert.equal(periodoReloj(0), 1000);
  assert.equal(periodoReloj(24), 500);
  assert.equal(periodoReloj(1023), 25);
  assert.equal(factor(0), 1);
  assert.equal(factor(1023), 40);
  for (let v = 0; v < 1024; v++) assert.ok(periodoReloj(v) >= 25 && periodoReloj(v) <= 1000);
  const sim = crearSim(modelo);
  sim.avanzar(3500);
  assert.equal(sim.senales().HORA, '12:00:03');
  sim.pot('VEL', 1023); sim.avanzar(1000);
  assert.equal(sim.n, 3 + 1 + 40); // al acelerar no salen de golpe los pulsos atrasados: solo uno, más 1000 ms a 25 ms
});
test('tabla, carta de tiempos, LEDs y LCD salen del mismo historial', () => {
  const sim = crearSim(modelo);
  sim.enviar('T 12:59:57');
  for (let i = 0; i < 4; i++) sim.tick();
  const filas = filasTabla(sim.hist, [{ k: 'n' }, { k: 'HORA' }, { k: 'C1' }, { k: 'C2' }, { k: 'C4' }], { asinc: true });
  assert.deepEqual(filas.map((f) => f.celdas.join(' ')), ['0 12:00:00 0 0 0', '· 12:59:57 0 0 0', '1 12:59:58 0 0 0', '2 12:59:59 0 0 0', '3 13:00:00 1 1 1', '4 13:00:01 0 0 0']);
  const flancos = tramosCarta(sim.hist).filter((t) => t.flanco);
  assert.deepEqual(flancos.map((t) => `${t.n} ${t.v.HORA} ${t.v.C4}`), ['1 12:59:58 0', '2 12:59:59 0', '3 13:00:00 1', '4 13:00:01 0']);
  const s = sim.salidas();
  assert.deepEqual(s.lcd, ['    13:00:01', 'Tiempo x1']);
  assert.deepEqual([s.pines.D4, s.pines.D5, s.pines.D6, s.pines.D7], [0, 0, 0, 1]);
  sim.tick(); sim.tick(); sim.tick(); sim.tick(); sim.tick(); sim.tick(); sim.tick(); sim.tick(); // 13:00:09
  const t = sim.salidas();
  assert.deepEqual([t.pines.D4, t.pines.D5, t.pines.D6, t.pines.D7], [1, 0, 0, 1]);
});
test('RESET de la placa regresa a 12:00:00', () => {
  const sim = crearSim(modelo);
  sim.enviar('T 01:02:03'); sim.reiniciar();
  assert.equal(sim.senales().HORA, '12:00:00');
});
