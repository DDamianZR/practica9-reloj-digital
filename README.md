# Práctica 9: Reloj digital

Reloj de horas, minutos y segundos implementado en un **Arduino UNO** como una cascada de contadores, con pantalla **LCD 16x2** y dos botones de ajuste. Sin módulo RTC: la base de tiempo es `millis()`.

**Simulador en línea:** https://ddamianzr.github.io/practica9-reloj-digital/

La página incluye la protoboard interactiva con el LCD, el diagrama de contadores con los acarreos en vivo, la tabla de funcionamiento, la carta de tiempos, la guía de conexiones imprimible, el sketch y el cuestionario del enunciado. Todo sale de un solo modelo (`src/modelo.js`).

## Funcionamiento

```
CLK 1 Hz → U seg (mod 10) → D seg (mod 6) → U min (mod 10) → D min (mod 6) → Horas (mod 24)
```

Cada contador, al regresar a 0, genera un acarreo que es el reloj del siguiente. El sketch reproduce esa cascada con `pulsoSegundos()`, `pulsoMinutos()` y `pulsoHoras()`.

| Antes | Pulso | Después | Acarreos |
|---|---|---|---|
| 12:00:09 | 1 Hz | 12:00:10 | C1 |
| 12:00:59 | 1 Hz | 12:01:00 | C1, C2 |
| 12:59:59 | 1 Hz | 13:00:00 | C1 a C4 |
| 23:59:59 | 1 Hz | 00:00:00 | C1 a C5 |
| 23:15:40 | +HORA | 00:15:40 | – |
| 07:59:40 | +MIN | 07:00:00 | – (no acarrea a horas, segundos en 00) |

## Conexiones

| Pin | Va a | Nota |
|---|---|---|
| 2 | Botón +HORA → GND | `INPUT_PULLUP`; suma una hora |
| 3 | Botón +MIN → GND | suma un minuto y pone los segundos en 00 |
| 4, 5, 6, 7 | LEDs Q3, Q2, Q1, Q0 | unidades de segundo en BCD; 220 Ω a GND |
| A5 | Cursor del potenciómetro VEL | a la izquierda: tiempo real; al girarlo el reloj se acelera (hasta x40) |
| A0, A1, A2, A3, 11, 12 | LCD: RS, E, D4, D5, D6, D7 | `LiquidCrystal lcd(A0, A1, A2, A3, 11, 12)`; RW a GND, V0 al potenciómetro de contraste |
| 13 | LED "L" de la placa | cambia en cada pulso de un segundo |

La guía hoyo por hoyo está en la sección **Armado** de la página (botón *Imprimir guía*).

## Archivos

- `arduino/reloj_digital/reloj_digital.ino`: sketch (librería `LiquidCrystal`, incluida en el Arduino IDE). Monitor Serie a 9600 baudios: `T hh:mm:ss` fija la hora.
- `wokwi/diagram.json`: el mismo hardware para [Wokwi](https://wokwi.com/projects/new/arduino-uno).
- `src/`: modelo, hardware y contenido de la página. `kit/`: componentes comunes a las 10 prácticas (copia de [practicas-dsd](https://github.com/DDamianZR/practicas-dsd)).
- `tests/`: `npm test` (Node 20 o superior, sin dependencias).

## Pruebas

`npm test` verifica el paso de 23:59:59 a 00:00:00, cada acarreo de la cascada, un día completo de 86 400 pulsos, los límites de los botones, el comando `T`, que el cableado dibujado sea eléctricamente correcto y que el sketch, compilado con g++ contra un Arduino simulado, produzca los mismos LEDs, la misma pantalla y el mismo Monitor Serie que el modelo de la página (se omite si no hay g++).

## Notas

- El enunciado menciona un RTC (DS1307/DS3231) y `#include <Cable.h>`: esa línea es un error de traducción de `Wire.h`. Sin RTC no hace falta; la hora se pierde al quitar la alimentación y el reloj arranca en 12:00:00.
- En los originales esta práctica aparece como "Práctica 8" (repetida); por fecha de entrega es la 9.

Para verlo en local: `npx serve .` o `python -m http.server` y abrir la dirección que indique (los módulos ES no cargan con `file://`).

Las otras prácticas: https://ddamianzr.github.io/practicas-dsd/
