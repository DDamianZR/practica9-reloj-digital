// Arduino UNO simulado para probar los sketches en la computadora (no se sube a la placa).
// kit/cosim.mjs compila cada .ino contra este archivo con g++ y compara su comportamiento
// con el modelo de la página web.
#pragma once
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <deque>
#include <iostream>
#include <string>
#include <vector>

typedef uint8_t byte;
typedef bool boolean;

#define HIGH 1
#define LOW 0
#define INPUT 0
#define OUTPUT 1
#define INPUT_PULLUP 2
#define LED_BUILTIN 13
#define DEC 10
#define HEX 16
#define OCT 8
#define BIN 2
#define F(x) x
#define PROGMEM
#define pgm_read_byte(p) (*(const uint8_t *)(p))
#define bitRead(v, b) (((v) >> (b)) & 1)
#define bitSet(v, b) ((v) |= (1UL << (b)))
#define bitClear(v, b) ((v) &= ~(1UL << (b)))
#define bitWrite(v, b, x) ((x) ? bitSet(v, b) : bitClear(v, b))
enum { A0 = 14, A1, A2, A3, A4, A5 };

namespace mock {
  unsigned long ahora = 0;          // milisegundos simulados
  uint8_t modo[20];                 // INPUT, OUTPUT o INPUT_PULLUP
  bool configurado[20];
  uint8_t entrada[20];              // nivel que pone el mundo exterior
  uint8_t salida[20];               // nivel que escribe el sketch
  int analogico[6];
  std::deque<char> rx;              // lo que se le envía al sketch por Serial
  std::string tx;                   // lo que el sketch imprime
  struct Inicio { Inicio() { for (int i = 0; i < 20; i++) { modo[i] = INPUT; configurado[i] = false; entrada[i] = HIGH; salida[i] = LOW; } for (int i = 0; i < 6; i++) analogico[i] = 0; } } inicio;
}

inline void pinMode(uint8_t p, uint8_t m) { mock::modo[p] = m; mock::configurado[p] = true; }
inline void digitalWrite(uint8_t p, uint8_t v) { if (mock::modo[p] == OUTPUT) mock::salida[p] = v ? HIGH : LOW; }
inline int digitalRead(uint8_t p) { return mock::modo[p] == OUTPUT ? mock::salida[p] : mock::entrada[p]; }
inline int analogRead(uint8_t p) { return mock::analogico[p >= A0 ? p - A0 : p]; }
inline unsigned long millis() { return mock::ahora; }
inline unsigned long micros() { return mock::ahora * 1000UL; }
inline void delay(unsigned long ms) { mock::ahora += ms; }
inline void delayMicroseconds(unsigned int) {}
inline long map(long x, long a, long b, long c, long d) { return (x - a) * (d - c) / (b - a) + c; }

// Clase base con la misma familia de print() que el núcleo de Arduino.
class Print {
 public:
  virtual size_t write(uint8_t c) = 0;
  size_t print(const char *s) { size_t n = 0; while (*s) n += write((uint8_t)*s++); return n; }
  size_t print(char c) { return write((uint8_t)c); }
  size_t print(unsigned char v, int base = DEC) { return numero((unsigned long)v, base); }
  size_t print(int v, int base = DEC) { return print((long)v, base); }
  size_t print(unsigned int v, int base = DEC) { return numero((unsigned long)v, base); }
  size_t print(long v, int base = DEC) {
    if (base == DEC && v < 0) { size_t n = write('-'); return n + numero((unsigned long)(-v), DEC); }
    return numero((unsigned long)v, base);
  }
  size_t print(unsigned long v, int base = DEC) { return numero(v, base); }
  size_t print(double v, int dec = 2) { char b[40]; snprintf(b, sizeof b, "%.*f", dec, v); return print(b); }
  size_t println() { return print("\r\n"); }
  template <typename T> size_t println(T v) { size_t n = print(v); return n + println(); }
  template <typename T> size_t println(T v, int b) { size_t n = print(v, b); return n + println(); }
 private:
  size_t numero(unsigned long v, int base) {
    char buf[8 * sizeof(long) + 1]; char *p = &buf[sizeof(buf) - 1]; *p = '\0';
    if (base < 2) base = 10;
    do { char c = (char)(v % base); v /= base; *--p = c < 10 ? c + '0' : c + 'A' - 10; } while (v);
    return print(p);
  }
};

class SerieSimulada : public Print {
 public:
  void begin(long) {}
  void flush() {}
  int available() { return (int)mock::rx.size(); }
  int read() { if (mock::rx.empty()) return -1; char c = mock::rx.front(); mock::rx.pop_front(); return (uint8_t)c; }
  int peek() { return mock::rx.empty() ? -1 : (uint8_t)mock::rx.front(); }
  size_t write(uint8_t c) override { mock::tx.push_back((char)c); return 1; }
  operator bool() { return true; }
};
SerieSimulada Serial;

#define min(a, b) ((a) < (b) ? (a) : (b))
#define max(a, b) ((a) > (b) ? (a) : (b))
#define constrain(x, lo, hi) ((x) < (lo) ? (lo) : ((x) > (hi) ? (hi) : (x)))
