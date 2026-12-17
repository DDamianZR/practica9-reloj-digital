// Aritmética entera igual a la del Arduino UNO, para que el modelo de la página y el sketch
// den exactamente los mismos resultados. Cada función tiene su gemela en C++ dentro de los .ino.

// map() de Arduino: división entera truncada.
export const mapear = (x, a, b, c, d) => Math.trunc(((x - a) * (d - c)) / (b - a)) + c;

// Periodo del reloj automático según el potenciómetro VEL: en el extremo izquierdo el reloj
// queda en manual (0); al girarlo va de 1500 ms a 80 ms por pulso.
export const periodoVel = (lectura) => (lectura < 24 ? 0 : mapear(lectura, 24, 1023, 1500, 80));

// Posición de un potenciómetro dividido en n valores, con histéresis para que el ruido del
// convertidor no haga brincar el dato cuando el cursor queda justo entre dos posiciones.
export const HISTERESIS = 6;
export function nivelPot(actual, lectura, n) {
  const nuevo = Math.trunc((lectura * n) / 1024);
  if (nuevo === actual) return actual;
  const centro2 = Math.trunc(((2 * actual + 1) * 1024) / n); // doble del centro de la posición actual
  const dist2 = Math.abs(2 * lectura - centro2);
  return dist2 > Math.trunc(1024 / n) + 2 * HISTERESIS ? nuevo : actual;
}
export const nivelInicial = (lectura, n) => Math.trunc((lectura * n) / 1024);

// Lectura del potenciómetro que cae al centro de la posición k de n (para demos y pruebas).
export const lecturaDe = (k, n) => Math.trunc(((2 * k + 1) * 1024) / (2 * n));

export const bin = (v, n) => (v >>> 0).toString(2).padStart(n, '0').slice(-n);
export const bit = (v, i) => (v >> i) & 1;
export const dos = (v) => String(v).padStart(2, '0');
