// Texto de la práctica: objetivo, marco teórico, cuestionario del enunciado y cierre.
export const contenido = {
  objetivo: `<p>Construir un reloj digital con Arduino que muestre horas, minutos y segundos y que se pueda ajustar con dos botones, entendiéndolo como lo que es por dentro: una cascada de contadores gobernada por una señal de reloj de 1 Hz.</p>`,
  teoria: [
    { t: 'Contadores', html: `<p>Un contador es un circuito secuencial que recorre una secuencia fija de estados, avanzando uno por cada pulso de reloj. Con n flip-flops puede tener hasta 2ⁿ estados; su <b>módulo</b> es el número de estados que realmente usa. Un contador de décadas (mod 10) usa 4 flip-flops y cuenta de 0000 a 1001: al llegar a 1010 una compuerta lo detecta y lo regresa a 0000.</p>
<p>En un contador <b>asíncrono</b> (de rizo) solo el primer flip-flop recibe el reloj y cada uno dispara al siguiente; en uno <b>síncrono</b> todos comparten el reloj y una lógica combinacional decide cuáles cambian.</p>` },
    { t: 'El reloj como cascada de contadores', html: `<p>Un reloj de 24 horas necesita contar 60 segundos, 60 minutos y 24 horas. Cada cifra de la pantalla es un contador BCD:</p>
<p><code>CLK 1 Hz → U seg (mod 10) → D seg (mod 6) → U min (mod 10) → D min (mod 6) → Horas (mod 24)</code></p>
<p>Las unidades de segundo cuentan los pulsos de 1 Hz. Cuando pasan de 9 a 0 generan un <b>acarreo</b>, y ese acarreo es el reloj de las decenas; las decenas pasan de 5 a 0 una vez por minuto y su acarreo avanza los minutos, y así hasta las horas. El contador de horas es especial: sus dos dígitos se reinician juntos cuando las decenas valen 2 y las unidades 4, para pasar de 23 a 00.</p>` },
    { t: 'La base de tiempo', html: `<p>Todo depende de un pulso exacto por segundo. Los relojes de cuarzo usan un cristal de 32 768 Hz (2¹⁵) y lo dividen entre 2 quince veces con un contador binario. Un módulo RTC como el DS3231 o el DS1307 trae ese cristal, los contadores y una pila que mantiene la hora sin alimentación, y entrega la hora por I²C (pines SDA y SCL, librerías <code>Wire.h</code> y <code>RTClib.h</code>).</p>
<p>En esta práctica no hay RTC: la base de tiempo es <code>millis()</code>, que cuenta milisegundos con el oscilador de 16 MHz del Arduino. Cada vez que pasan 1000 ms el sketch genera un pulso y le suma exactamente 1000 a su referencia, de modo que los retrasos de <code>loop()</code> no se acumulan. La limitación es que la hora se pierde al desconectar la placa y que el oscilador del UNO no es tan exacto como un cristal de reloj.</p>` },
    { t: 'Cómo lo hace el Arduino UNO', html: `<p>Cada dígito es una variable (<code>uSeg</code>, <code>dSeg</code>, <code>uMin</code>, <code>dMin</code>, <code>uHr</code>, <code>dHr</code>) y cada contador una función: <code>pulsoSegundos()</code> incrementa las unidades y, cuando hay acarreo, llama a <code>pulsoMinutos()</code>, que a su vez llama a <code>pulsoHoras()</code>. Es la misma cascada del diagrama. Los botones llaman directamente a <code>pulsoHoras()</code> y <code>pulsoMinutos()</code>, como si se inyectara un pulso de reloj a ese contador.</p>` },
  ],
  equivalente: [
    ['4 × 74LS90 o 74LS160', 'Contador de décadas; con una compuerta se recorta a mod 6', 'Las variables de segundos y minutos y sus funciones <code>pulso…()</code>'],
    ['74LS90 + 74LS73 y 74LS08', 'Contador de horas mod 24 con detección del 24', '<code>pulsoHoras()</code>'],
    ['Cristal de 32.768 kHz + CD4060', 'Oscilador y divisor hasta 2 Hz (un flip-flop más da 1 Hz)', '<code>millis()</code> y la comparación con 1000 ms'],
    ['DS3231 o DS1307 (RTC)', 'Reloj de tiempo real completo, con pila, por I²C', 'No se usa: es la alternativa del enunciado a la base de tiempo por software'],
    ['6 × 74LS47 con displays', 'Decodificadores BCD a 7 segmentos', 'La pantalla LCD y la librería <code>LiquidCrystal</code>'],
  ],
  cuestionarioTitulo: 'Cuestionario: contadores y reloj digital',
  cuestionario: [
    { p: '¿Qué es un contador digital y cuál es su función principal?', r: `<p>Es un circuito secuencial formado por flip-flops que pasa por una secuencia definida de estados, avanzando un estado con cada pulso de reloj. Su función principal es <b>contar eventos</b> (los pulsos que recibe) y guardar la cuenta en binario. De ahí salen sus otros usos: dividir frecuencias, medir tiempo, generar secuencias y direccionar memorias.</p>` },
    { p: '¿Cuál es la diferencia entre un contador síncrono y uno asíncrono?', r: `<p>En el <b>asíncrono</b> (o de rizo) el reloj entra solo al primer flip-flop y la salida de cada uno es el reloj del siguiente. Es el más simple, pero los cambios se propagan en cadena: los retardos se suman, aparecen estados intermedios falsos por un instante y la frecuencia máxima baja al aumentar los bits.</p>
<p>En el <b>síncrono</b> todos los flip-flops reciben el mismo reloj y cambian al mismo tiempo; una lógica combinacional prepara qué debe hacer cada uno. Es más rápido y no tiene estados transitorios, a cambio de más compuertas.</p>
<p>El reloj de esta práctica mezcla las dos ideas: entre dígitos es una cascada tipo rizo (el acarreo de uno es el reloj del siguiente) y dentro del Arduino todo se actualiza en la misma llamada, así que no se ven estados intermedios.</p>` },
    { p: '¿Cuántos estados representa un contador de 4 bits y cómo se obtiene?', r: `<p><b>16 estados</b>, del 0000 al 1111 (0 a 15). Se obtiene con 2ⁿ, donde n es el número de flip-flops: 2⁴ = 16. Si se quiere un módulo menor se recorta la cuenta: el contador BCD de las unidades usa solo 10 de esos 16 estados, y regresa a 0 al detectar el 1010.</p>` },
    { p: '¿Qué función tiene la señal de reloj en un contador?', r: `<p>Marca el instante en que el contador cambia de estado: cada flanco activo es un evento contado. También sincroniza a los flip-flops para que cambien juntos y fija el ritmo, porque la frecuencia del reloj determina cada cuánto avanza la cuenta. En el reloj digital la señal de 1 Hz hace que cada estado dure exactamente un segundo; si esa señal no es exacta, el reloj se adelanta o se atrasa.</p>` },
    { p: '¿Cómo funciona un reloj digital y qué contadores se necesitan para las unidades de segundos, minutos y horas?', r: `<p>Un oscilador estable (un cristal de 32 768 Hz dividido, o un RTC) entrega un pulso por segundo. Ese pulso alimenta una cascada de contadores en la que cada uno avanza al siguiente cuando completa su ciclo, y la cuenta de cada contador se decodifica hacia la pantalla.</p>
<ul><li><b>Segundos:</b> un contador mod 10 para las unidades (0–9) y uno mod 6 para las decenas (0–5); juntos forman un mod 60.</li>
<li><b>Minutos:</b> lo mismo, mod 10 y mod 6, avanzados por el acarreo de los segundos.</li>
<li><b>Horas:</b> un contador mod 24 (00–23) hecho con un dígito de unidades y uno de decenas que se reinician juntos al llegar a 24; en formato de 12 horas sería mod 12.</li></ul>
<p>En total son 4 + 3 + 4 + 3 + 6 = 20 flip-flops. Los botones de ajuste inyectan pulsos directamente a los contadores de minutos y de horas.</p>` },
  ],
  decisiones: [
    'No hay módulo RTC: la base de tiempo es <code>millis()</code>. El DS3231 y el DS1307 quedan en el marco teórico como el equivalente en hardware. La consecuencia es que la hora se pierde al quitar la alimentación; arranca en 12:00:00 y se ajusta con los botones o con <code>T hh:mm:ss</code>.',
    'El enunciado pide incluir <code>Cable.h</code>: es un error de traducción de <code>Wire.h</code>, la librería de I²C. Como no hay RTC ni dispositivos I²C, el sketch solo necesita <code>LiquidCrystal.h</code>.',
    'En los originales esta práctica viene numerada como "Práctica 8" (repetida); por fecha de entrega es la 9.',
    'La pantalla es un LCD 16x2 de 16 pines en modo de 4 bits: <code>LiquidCrystal lcd(A0, A1, A2, A3, 11, 12)</code>.',
    'Dos botones, como pide el enunciado: uno sube la hora y otro el minuto. +MIN no acarrea a las horas y pone los segundos en 00, para poder sincronizar con otro reloj. Cada pulsación suma uno; no hay repetición al mantener presionado.',
    'Se agregó un potenciómetro que acelera el tiempo (hasta 40 segundos simulados por segundo real) para comprobar los acarreos de minutos y horas sin esperar. Totalmente a la izquierda el reloj corre en tiempo real.',
    'Cuatro LEDs muestran en BCD el contador de unidades de segundo, para ver un contador de décadas funcionando; el LED "L" de la placa cambia en cada pulso de 1 Hz.',
  ],
  problemas: [
    { p: 'Usando <code>delay(1000)</code> el reloj se atrasaba: el tiempo de escribir en el LCD y en el Serial se sumaba a cada segundo.', s: 'Base de tiempo con <code>millis()</code>: se compara contra el instante del último pulso y a esa referencia se le suma el periodo exacto (<code>tReloj += per</code>), así el error no se acumula.' },
    { p: 'Un toque del botón sumaba varias horas o minutos por el rebote del pulsador.', s: 'Antirrebote por software: se acepta el primer cambio y se ignora el pin durante 30 ms.' },
    { p: 'Al ajustar los minutos en 59 también cambiaba la hora.', s: 'El botón +MIN llama al contador de minutos e ignora su acarreo, de modo que 59 pasa a 00 sin tocar las horas.' },
    { p: 'La pantalla parpadeaba al limpiarla y reescribirla en cada vuelta.', s: 'Solo se reescriben los 8 caracteres de la hora cuando cambia, sin <code>lcd.clear()</code>.' },
    { p: 'Probar el paso de 23:59:59 a 00:00:00 exigía esperar o ajustar muchas veces.', s: 'El comando <code>T 23:59:55</code> por el Monitor Serie y el potenciómetro que acelera el tiempo.' },
    { p: 'Sin RTC la hora se pierde al desconectar el USB y el reloj deriva con el tiempo.', s: 'Es la limitación de la base de tiempo por software; con un DS3231 se leería la hora por I²C y se conservaría con su pila.' },
  ],
  conclusiones: `<p>El reloj digital resultó ser una aplicación directa de los contadores: cinco contadores en cascada, cada uno con su módulo (10, 6, 10, 6 y 24), en la que el acarreo de uno es el reloj del siguiente. La tabla lo muestra con claridad en los instantes críticos: a las 12:59:59 el siguiente pulso levanta los acarreos C1 a C4 y la hora pasa a 13:00:00; a las 23:59:59 se levantan los cinco y el reloj regresa a 00:00:00.</p>
<p>También quedó clara la importancia de la base de tiempo. La lógica de los contadores es exacta, pero el reloj solo es tan bueno como su pulso de 1 Hz: con <code>millis()</code> es suficiente para la práctica, y para un reloj que conserve la hora hace falta un RTC con cristal y pila.</p>`,
};
