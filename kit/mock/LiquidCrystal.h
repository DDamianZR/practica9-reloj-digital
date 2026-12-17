// LCD 16x2 simulado (misma interfaz que la librería LiquidCrystal).
#pragma once
#include "Arduino.h"

namespace mock {
  uint8_t lcdTexto[2][16];
  uint8_t lcdGlifo[8][8];
  bool lcdGlifoUsado[8];
  bool lcdIniciado = false;
}

class LiquidCrystal : public Print {
 public:
  LiquidCrystal(uint8_t, uint8_t, uint8_t, uint8_t, uint8_t, uint8_t) {}
  void begin(uint8_t, uint8_t) { mock::lcdIniciado = true; clear(); }
  void clear() { memset(mock::lcdTexto, ' ', sizeof mock::lcdTexto); col = 0; fila = 0; }
  void home() { col = 0; fila = 0; }
  void setCursor(uint8_t c, uint8_t f) { col = c; fila = f > 1 ? 1 : f; }
  void createChar(uint8_t n, const uint8_t *datos) {
    n &= 7; mock::lcdGlifoUsado[n] = true;
    for (int i = 0; i < 8; i++) mock::lcdGlifo[n][i] = datos[i] & 0x1F;
    col = 99; // en la pantalla real hay que llamar a setCursor() después de createChar()
  }
  void display() {} void noDisplay() {} void cursor() {} void noCursor() {} void blink() {} void noBlink() {}
  size_t write(uint8_t c) override { if (col < 16) mock::lcdTexto[fila][col] = c; if (col < 99) col++; return 1; }
 private:
  uint8_t col = 0, fila = 0;
};
