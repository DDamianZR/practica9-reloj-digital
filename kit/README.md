# Kit común de las prácticas de Sistemas Digitales

Componentes compartidos por las 10 prácticas. La fuente de verdad está en el repo `practicas-dsd`; cada práctica
lleva una copia en `kit/`.

| Archivo | Qué hace |
|---|---|
| `sim.js` | Motor de simulación: un estado, un historial. De él salen todas las vistas. |
| `hw.js` | Montaje declarativo (UNO + protoboard): dibujo, guía, verificación eléctrica, Wokwi. |
| `banco.js` | Dibuja el banco interactivo (LEDs, botones, potenciómetros, LCD). |
| `lcd.js` | Pantalla LCD 16x2 punto por punto, con caracteres propios. |
| `tabla.js`, `carta.js` | Tabla de estados y carta de tiempos, ambas desde el historial. |
| `esquema.js`, `fsm.js` | Circuito lógico vivo y diagrama de estados animado. |
| `app.js` | Arma la página completa (`iniciarPractica`). |
| `arduino.js` | Aritmética entera igual a la del UNO (`mapear`, `periodoVel`, `nivelPot`). |
| `cosim.mjs`, `mock/`, `pruebas.mjs` | Pruebas: compilan el `.ino` con g++ y lo comparan con el modelo. |

## Contrato del modelo (`src/modelo.js`)

```js
export const modelo = {
  entradas: { CLK: { tipo: 'boton' }, VEL: { tipo: 'pot', ini: 0 } },
  inicial(ent) {},                 // estado que deja setup()
  arranque(est, ent) {},           // líneas que imprime setup()
  boton(est, id, ent) {},          // se presionó un botón -> { est, serie, flanco } | lista | nada
  soltar(est, id, ent) {},
  pot(est, id, ent) {},            // cambió un potenciómetro
  tick(est, ent) {},               // venció el reloj automático
  periodo(est, ent) {},            // ms del reloj automático (0 = detenido)
  texto(est, linea, ent) {},       // llegó una línea por Serial
  senales(est, ent) {},            // objeto plano con todas las señales
  salidas(est, ent) {},            // { pines: { D5: 1 }, lcd: [l1, l2], glifos: { 1: [8 filas] } }
  resumen(est, ent) {},            // una línea de estado
};
```

`flanco: true` marca un flanco activo de reloj: genera un renglón de la tabla y un ciclo en la carta. Los cambios
sin flanco quedan como eventos asíncronos (medio ciclo en la carta).
