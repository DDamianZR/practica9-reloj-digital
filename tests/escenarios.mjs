// Guiones que se ejecutan igual en el modelo de la página y en el sketch compilado.
// Las esperas se eligen lejos de los instantes en que cae un pulso, para no depender de 1 ms.
export const escenarios = [
  { nombre: 'tiempo real: tres segundos y ajuste con los botones', pasos: [
    ['esperar', 3400], ['pulsar', 'HORA'], ['pulsar', 'MIN'], ['pulsar', 'MIN'], ['esperar', 1300], ['presionar', 'HORA'], ['esperar', 900], ['soltar', 'HORA'] ] },
  { nombre: 'medianoche: 23:59:58 pasa a 00:00:00 y sigue', pasos: [
    ['enviar', 'T 23:59:58'], ['esperar', 1700], ['esperar', 1000], ['esperar', 1000], ['pulsar', 'HORA'] ] },
  { nombre: 'límites de los botones: 23 h pasa a 00 y 59 min pasa a 00 sin tocar la hora', pasos: [
    ['enviar', 'T 23:59:30'], ['pulsar', 'MIN'], ['pulsar', 'HORA'], ['enviar', 't 9:5:7'], ['pulsar', 'MIN'] ] },
  { nombre: 'comandos no válidos', pasos: [
    ['enviar', 'T 24:00:00'], ['enviar', 'T 12:60:00'], ['enviar', 'T 12:00:60'], ['enviar', 'hola'], ['enviar', 'T 12:00'], ['enviar', 'T 1:2:3 '],
    ['enviar', 'T 12:00:00 y mas texto del que cabe'], ['enviar', 'T 123:00:00'], ['enviar', 'T07:08:09'] ] },
  { nombre: 'tiempo acelerado con el potenciómetro y reinicio de la placa', pasos: [
    ['enviar', 'T 12:58:55'], ['pot', 'VEL', 1023], ['esperar', 510], ['pot', 'VEL', 0], ['esperar', 700], ['pot', 'VEL', 400], ['esperar', 1000],
    ['reiniciar'], ['esperar', 430] ] },
];
