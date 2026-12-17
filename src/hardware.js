// Montaje físico: de esta descripción salen el dibujo de la protoboard, la guía pin a pin,
// la tabla de pines y wokwi/diagram.json.
import { crearHW } from '../kit/hw.js';

export const hw = crearHW()
  .lcd()
  .pot('VEL', { col: 1, pin: 'A5', etiqueta: 'VEL (acelera el tiempo)', corto: 'VEL', nota: 'A la izquierda: tiempo real. Al girarlo el reloj corre más rápido' })
  .boton('HORA', { col: 8, pin: 'D2', etiqueta: '+HORA', corto: '+HORA', color: 'azul', cable: 'azul', tecla: 'h', nota: 'Suma una hora (23 pasa a 00)' })
  .boton('MIN', { col: 12, pin: 'D3', etiqueta: '+MIN', corto: '+MIN', color: 'amarillo', cable: 'amarillo', tecla: 'm', nota: 'Suma un minuto y pone los segundos en 00' })
  .led('Q3', { col: 17, pin: 'D4', color: 'rojo', cable: 'naranja', nota: 'Unidades de segundo, bit 3 (8)' })
  .led('Q2', { col: 19, pin: 'D5', color: 'rojo', cable: 'verde', nota: 'Unidades de segundo, bit 2 (4)' })
  .led('Q1', { col: 21, pin: 'D6', color: 'rojo', cable: 'blanco', nota: 'Unidades de segundo, bit 1 (2)' })
  .led('Q0', { col: 23, pin: 'D7', color: 'rojo', cable: 'cafe', nota: 'Unidades de segundo, bit 0 (1)' })
  .pin('D13', 'Salida', 'LED integrado "L"', 'Cambia en cada pulso de un segundo')
  .fin();
