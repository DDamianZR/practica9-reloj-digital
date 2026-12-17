// Motor de simulación. Guarda un solo estado y un solo historial; la protoboard, la tabla,
// la carta de tiempos, el diagrama lógico, el LCD y el monitor serie se dibujan a partir de él.
// Módulo puro (sin DOM): lo usan la página, los tests y la cosimulación con el sketch.
//
// Contrato del modelo de cada práctica:
//   entradas            { ID: { tipo: 'boton' | 'pot', ini? } }
//   inicial(ent)        estado inicial (lo que deja setup(); puede leer los potenciómetros)
//   arranque?(est)      líneas que imprime setup() por Serial
//   boton?(est, id, ent)   se presionó un botón      -> { est?, serie?, flanco? } | nada
//   soltar?(est, id, ent)  se soltó un botón         -> igual
//   pot?(est, id, ent)     cambió un potenciómetro   -> igual
//   tick?(est, ent)        venció el reloj automático -> igual
//   periodo?(est, ent)     periodo del reloj automático en ms (0 = detenido)
//   texto?(est, linea, ent) llegó una línea por Serial -> igual
//   senales(est, ent)   objeto plano con todas las señales lógicas
//   salidas(est, ent)   { pines: { D2: 0|1, ... }, lcd?: [l1, l2], glifos?: { codigo: [8 filas] } }
// "flanco: true" marca un flanco activo de reloj: genera una fila de tabla y un ciclo en la carta.

const igual = (a, b) => {
  const ka = Object.keys(a);
  if (ka.length !== Object.keys(b).length) return false;
  for (const k of ka) if (a[k] !== b[k]) return false;
  return true;
};

export function crearSim(modelo, { maxHist = 400, maxSerie = 400 } = {}) {
  let est; let hist; let serie; let n; let acum; let total; let descartadas;
  let perPrevio = 0;
  const ent = {};
  for (const [id, d] of Object.entries(modelo.entradas)) ent[id] = d.ini ?? 0;
  const oyentes = new Set();
  let enLote = 0;
  let sucio = false;

  const senales = () => modelo.senales(est, ent);
  function emitir() {
    if (enLote) { sucio = true; return; }
    sucio = false;
    for (const f of oyentes) f(api);
  }
  function anotar(lineas) {
    if (!lineas || !lineas.length) return;
    serie.push(...lineas);
    if (serie.length > maxSerie) serie.splice(0, serie.length - maxSerie);
  }
  function registrar(e) {
    hist.push(e);
    if (hist.length > maxHist) { hist.splice(0, hist.length - maxHist); descartadas = true; }
  }
  // Aplica un evento: toma las señales antes y después y decide si hubo flanco o cambio asíncrono.
  function despachar(causa, cambiaEntrada, manejador) {
    const antes = senales();
    const corria = api.periodo() > 0;
    if (cambiaEntrada) cambiaEntrada();
    // Un manejador puede devolver un solo resultado o una lista (por ejemplo, una cadena de bits
    // que llega por Serial produce varios flancos seguidos).
    let previo = antes;
    let hubo = false;
    for (const r of [].concat((manejador ? manejador() : null) || [])) {
      if (!r) continue;
      if (r.est !== undefined) est = r.est;
      anotar(r.serie);
      const v = senales();
      if (r.flanco) { n += 1; registrar({ tipo: 'clk', n, antes: previo, v, causa: r.causa || causa }); hubo = true; }
      else if (!igual(previo, v)) { registrar({ tipo: 'asinc', n, antes: previo, v, causa: r.causa || causa }); hubo = true; }
      previo = v;
    }
    if (!corria) acum = 0; // el reloj automático empieza a contar cuando se habilita
    ajustarPeriodo();
    if (!hubo) { const v = senales(); if (!igual(previo, v)) registrar({ tipo: 'asinc', n, antes: previo, v, causa }); }
    emitir();
  }

  // Al cambiar la velocidad del reloj no se acumulan pulsos atrasados: como mucho sale uno enseguida.
  function ajustarPeriodo() {
    const per = api.periodo();
    if (per !== perPrevio) { perPrevio = per; if (per && acum > per) acum = per; }
  }

  const api = {
    modelo,
    get est() { return est; },
    get ent() { return ent; },
    get hist() { return hist; },
    get serie() { return serie; },
    get n() { return n; },
    get t() { return total; },
    get descartadas() { return descartadas; },
    senales,
    salidas: () => modelo.salidas(est, ent),
    periodo: () => (modelo.periodo ? modelo.periodo(est, ent) || 0 : 0),
    suscribir(f) { oyentes.add(f); return () => oyentes.delete(f); },
    lote(f) { enLote += 1; try { f(); } finally { enLote -= 1; if (!enLote && sucio) emitir(); } },

    // Equivale al botón RESET de la placa: vuelve a correr setup(). Los potenciómetros no se mueven.
    reiniciar() {
      est = modelo.inicial(ent);
      n = 0; acum = 0; total = 0; descartadas = false;
      perPrevio = 0;
      serie = [];
      anotar(modelo.arranque ? modelo.arranque(est, ent) : []);
      hist = [{ tipo: 'ini', n: 0, antes: senales(), v: senales(), causa: 'RESET' }];
      emitir();
    },
    presionar(id) {
      if (ent[id]) return;
      despachar(id, () => { ent[id] = 1; }, () => modelo.boton && modelo.boton(est, id, ent));
    },
    soltar(id) {
      if (!ent[id]) return;
      despachar(id, () => { ent[id] = 0; }, () => modelo.soltar && modelo.soltar(est, id, ent));
    },
    pulsar(id) { api.lote(() => { api.presionar(id); api.soltar(id); }); },
    nivel(id, v) { if (v) api.presionar(id); else api.soltar(id); },
    pot(id, valor) {
      const v = Math.max(0, Math.min(1023, Math.round(valor)));
      if (ent[id] === v) return;
      despachar(id, () => { ent[id] = v; }, () => modelo.pot && modelo.pot(est, id, ent));
    },
    enviar(linea) {
      if (!modelo.texto) return;
      despachar('SERIAL', null, () => modelo.texto(est, linea, ent));
    },
    // Un flanco del reloj automático, sin esperar al tiempo.
    tick() { despachar('AUTO', null, () => modelo.tick && modelo.tick(est, ent)); },
    // Avanza el tiempo simulado y dispara los flancos del reloj automático que toquen.
    avanzar(ms) {
      total += ms;
      ajustarPeriodo();
      let per = api.periodo();
      if (!per) { acum = 0; return 0; }
      acum += ms;
      let hechos = 0;
      api.lote(() => {
        while (acum >= per && hechos < 5000) {
          acum -= per;
          api.tick();
          hechos += 1;
          per = api.periodo();
          if (!per) { acum = 0; break; }
        }
      });
      return hechos;
    },
  };
  api.reiniciar();
  return api;
}

// Filas de la tabla a partir del historial: una por flanco, más la fila inicial y los eventos
// asíncronos que el modelo quiera mostrar (por ejemplo CLR).
export function filasTabla(hist, columnas, { asinc = false } = {}) {
  const filas = [];
  for (const e of hist) {
    if (e.tipo === 'asinc' && !asinc) continue;
    const fila = { tipo: e.tipo, n: e.n, causa: e.causa, celdas: [] };
    for (const c of columnas) {
      let val;
      if (c.k === 'n') val = e.tipo === 'ini' ? 0 : e.n;
      else if (c.k === 'causa') val = e.causa;
      else val = (c.de === 'antes' && e.tipo !== 'ini' ? e.antes : e.v)[c.k];
      fila.celdas.push(c.fmt ? c.fmt(val, e) : val);
    }
    if (e.tipo === 'asinc') fila.celdas[0] = '·';
    filas.push(fila);
  }
  return filas;
}

// Tramos de la carta de tiempos a partir del mismo historial.
// Cada tramo: { x0, x1, clk, v, flanco?, n? }. Un flanco ocupa dos medios ciclos (CLK bajo con
// los valores previos y CLK alto con los nuevos); un cambio asíncrono ocupa medio ciclo en bajo.
export function tramosCarta(hist) {
  const t = [];
  let x = 0;
  const bajo = (v) => {
    const ult = t[t.length - 1];
    if (ult && ult.clk === 0 && igual(ult.v, v)) return;
    t.push({ x0: x, x1: x + 0.5, clk: 0, v }); x += 0.5;
  };
  for (const e of hist) {
    if (e.tipo === 'ini') { bajo(e.v); continue; }
    if (e.tipo === 'asinc') { t.push({ x0: x, x1: x + 0.5, clk: 0, v: e.v, causa: e.causa }); x += 0.5; continue; }
    bajo(e.antes);
    t.push({ x0: x, x1: x + 0.5, clk: 1, v: e.v, flanco: true, n: e.n }); x += 0.5;
  }
  return t;
}
