// Ejecuta el sketch con un guion que llega por la entrada estándar:
//   P <pin> <0|1>   nivel eléctrico en un pin de entrada      A <canal> <0..1023>   potenciómetro
//   G               corre setup()                              T <ms>                corre loop() ese tiempo
//   S <texto>       línea que llega por Serial                 D                     vuelca el estado
#include "LiquidCrystal.h"

static void volcar() {
  printf("@pines");
  for (int p = 0; p < 20; p++) if (mock::configurado[p] && mock::modo[p] == OUTPUT) printf(" %d=%d", p, mock::salida[p]);
  printf("\n");
  if (mock::lcdIniciado) {
    printf("@lcd ");
    for (int f = 0; f < 2; f++) { for (int c = 0; c < 16; c++) printf("%02x", mock::lcdTexto[f][c]); printf(f ? "\n" : " "); }
    for (int n = 0; n < 8; n++) if (mock::lcdGlifoUsado[n]) { printf("@glifo %d", n); for (int i = 0; i < 8; i++) printf(" %d", mock::lcdGlifo[n][i]); printf("\n"); }
  }
  std::string linea;
  size_t usado = 0;
  for (size_t i = 0; i < mock::tx.size(); i++) {
    char c = mock::tx[i];
    if (c == '\r') continue;
    if (c == '\n') { printf("@serie %s\n", linea.c_str()); linea.clear(); usado = i + 1; } else linea.push_back(c);
  }
  mock::tx.erase(0, usado);
  printf("@fin\n");
  fflush(stdout);
}

int main() {
  std::string l;
  while (std::getline(std::cin, l)) {
    if (l.empty()) continue;
    const char *a = l.c_str() + (l.size() > 1 ? 2 : 1);
    switch (l[0]) {
      case 'P': { int p, v; if (sscanf(a, "%d %d", &p, &v) == 2) mock::entrada[p] = v ? HIGH : LOW; break; }
      case 'A': { int c, v; if (sscanf(a, "%d %d", &c, &v) == 2) mock::analogico[c] = v; break; }
      case 'G': setup(); break;
      case 'T': { long ms = atol(a); for (long i = 0; i < ms; i++) { loop(); mock::ahora++; } break; }
      case 'S': { for (const char *q = a; *q; q++) mock::rx.push_back(*q); mock::rx.push_back('\n'); break; }
      case 'D': volcar(); break;
    }
  }
  return 0;
}
