/*
  Práctica 9: reloj digital (horas, minutos y segundos) con Arduino UNO y LCD 16x2

  El reloj es una CASCADA DE CONTADORES, igual que uno hecho con circuitos lógicos:

    CLK 1 Hz -> U seg (mod 10) -> D seg (mod 6) -> U min (mod 10) -> D min (mod 6) -> HORAS (mod 24)

  Cada contador, al regresar a 0, genera un acarreo que es el pulso de reloj del siguiente.
  Equivalente en hardware: contadores 74LS90 / 74LS160 (uno por dígito), compuertas para
  detectar el 6 y el 24, y un oscilador de 1 Hz (cristal de 32.768 kHz dividido, o un RTC).

  Base de tiempo: millis() del Arduino (no se usa módulo RTC). Con un DS3231 o DS1307 la hora
  se leería por I2C con las librerías Wire.h y RTClib.h; aquí A4/A5 no se usan para I2C.

  Conexiones:
    D2       botón +HORA (a GND, INPUT_PULLUP): suma una hora (23 pasa a 00)
    D3       botón +MIN  (a GND, INPUT_PULLUP): suma un minuto y pone los segundos en 00
    D4..D7   LEDs Q3, Q2, Q1, Q0: unidades de segundo en BCD (220 ohms a GND cada uno)
    A5       potenciómetro VEL: a la izquierda, tiempo real; al girarlo el reloj se acelera
    D13      LED "L" de la placa: cambia en cada pulso de un segundo
    LCD 16x2 de 16 pines: RS=A0, E=A1, D4=A2, D5=A3, D6=D11, D7=D12, RW a GND,
             contraste (V0) al cursor de un potenciómetro de 10 k

  Monitor serie a 9600 baudios: envía  T hh:mm:ss  para fijar la hora (por ejemplo T 23:59:50).
*/
#include <LiquidCrystal.h>

LiquidCrystal lcd(A0, A1, A2, A3, 11, 12);   // RS, E, D4, D5, D6, D7

const uint8_t PIN_HORA = 2, PIN_MIN = 3;
const uint8_t PIN_Q[4] = {7, 6, 5, 4};        // Q0, Q1, Q2, Q3 de las unidades de segundo
const uint8_t PIN_VEL = A5;
const uint8_t PIN_LATIDO = LED_BUILTIN;       // D13
const unsigned long REBOTE_MS = 30;

// Cada dígito es un contador BCD independiente. Hora inicial: 12:00:00.
uint8_t uSeg = 0, dSeg = 0;   // unidades (mod 10) y decenas (mod 6) de segundo
uint8_t uMin = 0, dMin = 0;   // unidades (mod 10) y decenas (mod 6) de minuto
uint8_t uHr = 2, dHr = 1;     // horas: contador mod 24 con dos dígitos BCD

bool latido = false;
unsigned long tReloj = 0;     // instante del último pulso de un segundo
unsigned int perAnterior = 0;           // para detectar que cambió la velocidad
unsigned int factorVisto = 0; // factor de velocidad que está escrito en el LCD

char linea[16];               // comando recibido por Serial
uint8_t nLinea = 0;
bool lineaLarga = false;

// Botón con antirrebote: acepta el cambio de inmediato y luego ignora el pin 30 ms.
struct Boton { uint8_t pin; bool nivel; unsigned long t; };
Boton bHora = {PIN_HORA, false, 0}, bMin = {PIN_MIN, false, 0};

// Devuelve 1 al presionar, -1 al soltar y 0 si no cambió.
int8_t leer(Boton &b) {
  bool n = digitalRead(b.pin) == LOW;
  if (n != b.nivel && millis() - b.t >= REBOTE_MS) { b.nivel = n; b.t = millis(); return n ? 1 : -1; }
  return 0;
}

// Milisegundos reales que dura un "segundo" del reloj.
unsigned int periodo() {
  int v = analogRead(PIN_VEL);
  if (v < 24) return 1000;
  return map(v, 24, 1023, 500, 25);
}

// ---------- Cascada de contadores ----------
// Horas, mod 24: al llegar a 24 (dHr = 2 y uHr = 4) se reinician los dos dígitos.
void pulsoHoras() {
  uHr++;
  if (dHr == 2 && uHr == 4) { uHr = 0; dHr = 0; }
  else if (uHr == 10) { uHr = 0; dHr++; }
}

// Minutos, mod 60. Devuelve true si hubo acarreo hacia las horas.
bool pulsoMinutos() {
  uMin++;
  if (uMin == 10) {
    uMin = 0; dMin++;
    if (dMin == 6) { dMin = 0; return true; }
  }
  return false;
}

// Segundos, mod 60: el acarreo de cada contador es el reloj del siguiente.
void pulsoSegundos() {
  uSeg++;
  if (uSeg == 10) {                       // acarreo de U seg a D seg
    uSeg = 0; dSeg++;
    if (dSeg == 6) {                      // acarreo de segundos a minutos
      dSeg = 0;
      if (pulsoMinutos()) pulsoHoras();   // acarreo de minutos a horas
    }
  }
}

void imprimirHora(Print &p) {
  p.print(dHr); p.print(uHr); p.print(':');
  p.print(dMin); p.print(uMin); p.print(':');
  p.print(dSeg); p.print(uSeg);
}

// LEDs y primera línea del LCD. Se llama solo cuando la hora cambia.
void mostrar() {
  for (uint8_t b = 0; b < 4; b++) digitalWrite(PIN_Q[b], bitRead(uSeg, b) ? HIGH : LOW);
  digitalWrite(PIN_LATIDO, latido ? HIGH : LOW);
  lcd.setCursor(4, 0);
  imprimirHora(lcd);
}

// Segunda línea del LCD: cuántas veces más rápido que el tiempo real corre el reloj.
void mostrarVelocidad(unsigned int f) {
  factorVisto = f;
  lcd.setCursor(0, 1);
  lcd.print(F("Tiempo x")); lcd.print(f);
  lcd.print(F("  "));                      // borra dígitos sobrantes
}

// Lee  hh:mm:ss  (uno o dos dígitos por campo). Devuelve false si el formato o el rango no son válidos.
bool leerNumero(const char *&p, uint8_t &v) {
  if (*p < '0' || *p > '9') return false;
  v = *p++ - '0';
  if (*p >= '0' && *p <= '9') v = v * 10 + (*p++ - '0');
  return true;
}

void procesarLinea() {
  linea[nLinea] = '\0';
  const char *p = linea;
  uint8_t h, m, s;
  bool ok = !lineaLarga && (*p == 'T' || *p == 't');
  if (ok) {
    p++;
    while (*p == ' ') p++;
    ok = leerNumero(p, h) && *p++ == ':' && leerNumero(p, m) && *p++ == ':' && leerNumero(p, s) && *p == '\0'
         && h <= 23 && m <= 59 && s <= 59;
  }
  if (!ok) { Serial.println(F("Formato: T hh:mm:ss (de 00:00:00 a 23:59:59)")); return; }
  dHr = h / 10; uHr = h % 10; dMin = m / 10; uMin = m % 10; dSeg = s / 10; uSeg = s % 10;
  mostrar();
  Serial.print(F("T -> ")); imprimirHora(Serial); Serial.println();
}

void setup() {
  pinMode(PIN_HORA, INPUT_PULLUP);
  pinMode(PIN_MIN, INPUT_PULLUP);
  for (uint8_t b = 0; b < 4; b++) pinMode(PIN_Q[b], OUTPUT);
  pinMode(PIN_LATIDO, OUTPUT);
  lcd.begin(16, 2);
  Serial.begin(9600);
  Serial.println(F("Practica 9: reloj digital (cascada de contadores)"));
  Serial.println(F("+HORA=D2 +MIN=D3 VEL=A5. Envia T hh:mm:ss para fijar la hora."));
  mostrar();
  mostrarVelocidad(1000 / periodo());
  imprimirHora(Serial); Serial.println();
}

void loop() {
  if (leer(bHora) == 1) {                       // ajuste de hora
    pulsoHoras(); mostrar();
    Serial.print(F("+HORA -> ")); imprimirHora(Serial); Serial.println();
  }
  if (leer(bMin) == 1) {                        // ajuste de minuto (sin acarreo a horas)
    pulsoMinutos(); uSeg = 0; dSeg = 0; mostrar();
    Serial.print(F("+MIN -> ")); imprimirHora(Serial); Serial.println();
  }

  unsigned int per = periodo();                 // base de tiempo con millis()

  if (per != perAnterior) {                     // al cambiar la velocidad no se acumulan pulsos atrasados

    perAnterior = per;

    if (per != 0 && millis() - tReloj > per) tReloj = millis() - per;

  }
  if (1000 / per != factorVisto) mostrarVelocidad(1000 / per);
  while (millis() - tReloj >= per) {            // "tReloj += per" evita que el reloj se atrase
    tReloj += per;
    pulsoSegundos();
    latido = !latido;
    mostrar();
    imprimirHora(Serial); Serial.println();
  }

  while (Serial.available()) {
    char c = Serial.read();
    if (c == '\r') continue;
    if (c == '\n') {
      if (nLinea > 0 || lineaLarga) procesarLinea();
      nLinea = 0; lineaLarga = false;
    } else if (nLinea < 15) linea[nLinea++] = c;
    else lineaLarga = true;
  }
}
