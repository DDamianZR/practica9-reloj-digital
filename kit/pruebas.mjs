// Pruebas comunes a todas las prácticas (Node): hardware coherente y sketch igual al modelo.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { aWokwi, verificar, cruces, guia } from './hw.js';
import { cosimular, hayCompilador } from './cosim.mjs';
import { PRACTICAS } from './practicas.js';

export function probarHardware({ hw, num, wokwi }) {
  test('el cableado es eléctricamente correcto', () => assert.deepEqual(verificar(hw), []));
  test('ningún cable se cruza con otro', () => assert.deepEqual(cruces(hw), []));
  test('no se usan D0 ni D1 y no se repiten pines', () => {
    const usados = hw.pines.map((p) => p.pin);
    assert.equal(new Set(usados).size, usados.length, `pines repetidos: ${usados}`);
    assert.ok(!usados.includes('D0') && !usados.includes('D1'));
  });
  test('la guía numera todas las piezas y todos los cables', () => assert.equal(guia(hw).length, hw.partes.length + hw.cables.length));
  test('wokwi/diagram.json corresponde al hardware declarado', () => {
    const p = PRACTICAS.find((x) => x.n === num);
    assert.deepEqual(JSON.parse(readFileSync(wokwi, 'utf8')), JSON.parse(JSON.stringify(aWokwi(hw, `Práctica ${p.n}: ${p.t}`))));
  });
}

export function probarSketch({ sketch, modelo, hw, escenarios }) {
  test('el sketch se comporta igual que el modelo de la página', { skip: hayCompilador() ? false : 'no hay g++ en este equipo' }, () => {
    const r = cosimular({ sketch, modelo, hw, escenarios });
    assert.ok(r.comparados > 0);
    console.log(`   cosimulación: ${r.escenarios} escenarios, ${r.comparados} estados comparados`);
  });
}
