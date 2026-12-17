// Esquemático lógico vivo: símbolos (flip-flop D, MUX, compuertas, bloques) y cables que toman
// el color del nivel lógico que llevan en la simulación.
import { s, ruta } from './dom.js';

export function crearEsquema(cont, { w, h, leyenda = 'Circuito lógico equivalente' }) {
  const svg = s('svg', { viewBox: `0 0 ${w} ${h}`, class: 'esquema', role: 'img', 'aria-label': leyenda });
  const gCables = s('g'); const gSimb = s('g'); const gTxt = s('g');
  svg.append(gCables, gSimb, gTxt);
  cont.append(svg);
  const vivos = [];
  const leer = (sig, v, sim) => (typeof sig === 'function' ? sig(v, sim) : v[sig]);
  const nivel = (el, sig) => vivos.push((v, sim) => {
    const x = leer(sig, v, sim);
    const c = x === undefined || x === null ? 'nx' : (x ? 'n1' : 'n0');
    if (el.dataset.n !== c) { el.dataset.n = c; }
  });

  const e = {
    svg, w, h,
    // Cable con el nivel de una señal. pts: [[x,y],...] en ortogonal.
    cable(sig, pts, { bus = false } = {}) {
      const p = s('path', { d: ruta(pts, 3), class: bus ? 'esq-cable bus' : 'esq-cable' });
      gCables.append(p);
      if (sig !== null && sig !== undefined) nivel(p, sig);
      return e;
    },
    // Punto de unión de cables.
    union(sig, x, y) {
      const c = s('circle', { cx: x, cy: y, r: 3, class: 'esq-union' });
      gCables.append(c); if (sig) nivel(c, sig);
      return e;
    },
    texto(x, y, txt, { cls = '', ancla = 'start' } = {}) {
      const t = s('text', { x, y, class: `esq-txt ${cls}`, 'text-anchor': ancla, text: txt });
      gTxt.append(t); return t;
    },
    // Texto que cambia con la simulación.
    vivo(x, y, fn, { cls = '', ancla = 'middle' } = {}) {
      const t = e.texto(x, y, '', { cls: `esq-vivo ${cls}`, ancla });
      vivos.push((v, sim) => { const n = String(fn(v, sim)); if (t.textContent !== n) t.textContent = n; });
      return t;
    },
    // Terminal de entrada o salida con su nombre y su valor. Devuelve el punto de conexión.
    terminal(x, y, nombre, sig, { lado = 'izq' } = {}) {
      const izq = lado === 'izq';
      const ancho = Math.max(44, nombre.length * 7 + 26);
      const x0 = izq ? x - ancho : x;
      const g = s('g', { class: 'esq-terminal' }, [
        s('path', { d: izq ? `M${x0} ${y - 10}h${ancho - 8}l8 10l-8 10h-${ancho - 8}z` : `M${x0 + 8} ${y - 10}h${ancho - 8}v20h-${ancho - 8}l-8 -10z` }),
        s('text', { x: izq ? x0 + 6 : x0 + ancho - 6, y: y + 4, 'text-anchor': izq ? 'start' : 'end', text: nombre }),
      ]);
      gSimb.append(g);
      if (sig !== null && sig !== undefined) {
        const val = s('text', { x: izq ? x - 14 : x + 14, y: y + 4, 'text-anchor': 'middle', class: 'esq-valor' });
        g.append(val); nivel(g, sig);
        vivos.push((v, sim) => { const n = leer(sig, v, sim); val.textContent = n === undefined ? '' : String(Number(n)); });
      }
      return [x, y];
    },
    // Flip-flop D disparado por flanco de subida. Devuelve sus puertos.
    ffd(x, y, { nombre = 'FF', q, clr = true, qn = false } = {}) {
      const W = 56; const H = 68;
      const g = s('g', { class: 'esq-ff' }, [
        s('rect', { x, y, width: W, height: H, rx: 3 }),
        s('text', { x: x + 7, y: y + 20, class: 'esq-puerto', text: 'D' }),
        s('text', { x: x + W - 7, y: y + 20, class: 'esq-puerto', 'text-anchor': 'end', text: 'Q' }),
        s('path', { d: `M${x} ${y + 44}l8 6l-8 6`, class: 'esq-reloj' }),
        s('text', { x: x + W / 2, y: y - 5, class: 'esq-nombre', 'text-anchor': 'middle', text: nombre }),
      ]);
      if (qn) g.append(s('text', { x: x + W - 7, y: y + 54, class: 'esq-puerto', 'text-anchor': 'end', text: 'Q̅' }));
      if (clr) g.append(s('text', { x: x + W / 2, y: y + H - 5, class: 'esq-puerto chico', 'text-anchor': 'middle', text: 'CLR' }));
      gSimb.append(g);
      if (q !== undefined) {
        const val = s('text', { x: x + W / 2, y: y + 42, class: 'esq-ff-valor', 'text-anchor': 'middle' });
        g.append(val); nivel(g, q);
        vivos.push((v, sim) => { val.textContent = String(Number(leer(q, v, sim))); });
      }
      return { d: [x, y + 16], q: [x + W, y + 16], qn: [x + W, y + 50], clk: [x, y + 50], clr: [x + W / 2, y + H], w: W, h: H };
    },
    // Multiplexor 2:1 (entradas 0 y 1 a la izquierda, selector abajo).
    mux2(x, y, { nombre = '' } = {}) {
      gSimb.append(s('g', { class: 'esq-mux' }, [
        s('path', { d: `M${x} ${y}l26 9v30l-26 9z` }),
        s('text', { x: x + 5, y: y + 17, class: 'esq-puerto chico', text: '0' }),
        s('text', { x: x + 5, y: y + 39, class: 'esq-puerto chico', text: '1' }),
        nombre ? s('text', { x: x + 13, y: y - 4, class: 'esq-nombre', 'text-anchor': 'middle', text: nombre }) : null,
      ]));
      return { i0: [x, y + 13], i1: [x, y + 35], y: [x + 26, y + 24], s: [x + 13, y + 43.5] };
    },
    // Multiplexor 4:1 (selectores S1 S0 abajo).
    mux4(x, y, { nombre = '' } = {}) {
      gSimb.append(s('g', { class: 'esq-mux' }, [
        s('path', { d: `M${x} ${y}l34 12v64l-34 12z` }),
        ...[0, 1, 2, 3].map((i) => s('text', { x: x + 5, y: y + 20 + i * 18, class: 'esq-puerto chico', text: i })),
        nombre ? s('text', { x: x + 17, y: y - 4, class: 'esq-nombre', 'text-anchor': 'middle', text: nombre }) : null,
      ]));
      return { i: [0, 1, 2, 3].map((k) => [x, y + 16 + k * 18]), y: [x + 34, y + 44], s1: [x + 11, y + 84], s0: [x + 24, y + 79.5] };
    },
    // Compuertas: 'and', 'or', 'xor', 'not', 'nand', 'nor'. n = número de entradas.
    compuerta(tipo, x, y, { n = 2, etq = '' } = {}) {
      const H = tipo === 'not' ? 20 : Math.max(28, n * 12 + 4);
      const g = s('g', { class: 'esq-comp' });
      let salida = x + 30;
      if (tipo === 'not') { g.append(s('path', { d: `M${x} ${y}v${H}l20 -${H / 2}z` }), s('circle', { cx: x + 23.5, cy: y + H / 2, r: 3.5 })); salida = x + 27; }
      else if (tipo === 'and' || tipo === 'nand') g.append(s('path', { d: `M${x} ${y}h14a${H / 2} ${H / 2} 0 0 1 0 ${H}h-14z` }));
      else {
        g.append(s('path', { d: `M${x - 2} ${y}q10 ${H / 2} 0 ${H}h8q16 0 24 -${H / 2}q-8 -${H / 2} -24 -${H / 2}z` }));
        if (tipo === 'xor') g.append(s('path', { d: `M${x - 7} ${y}q10 ${H / 2} 0 ${H}`, class: 'sin-relleno' }));
      }
      if (tipo === 'and' || tipo === 'nand') salida = x + 14 + H / 2;
      if (tipo === 'nand' || tipo === 'nor') { g.append(s('circle', { cx: salida + 3.5, cy: y + H / 2, r: 3.5 })); salida += 7; }
      if (etq) g.append(s('text', { x: x + 13, y: y + H / 2 + 3.5, class: 'esq-puerto chico', 'text-anchor': 'middle', text: etq }));
      gSimb.append(g);
      const ent = [];
      for (let i = 0; i < n; i++) ent.push([tipo === 'or' || tipo === 'nor' || tipo === 'xor' ? x + 2 : x, tipo === 'not' ? y + H / 2 : y + (H / (n + 1)) * (i + 1)]);
      return { e: ent, y: [salida, y + H / 2], h: H };
    },
    // Bloque rectangular genérico (ROM, contador, decodificador, memoria...).
    bloque(x, y, w2, h2, titulo, { sub = '', cls = '' } = {}) {
      const g = s('g', { class: `esq-bloque ${cls}` }, [
        s('rect', { x, y, width: w2, height: h2, rx: 4 }),
        s('text', { x: x + w2 / 2, y: y + 16, class: 'esq-nombre', 'text-anchor': 'middle', text: titulo }),
        sub ? s('text', { x: x + w2 / 2, y: y + 29, class: 'esq-puerto chico', 'text-anchor': 'middle', text: sub }) : null,
      ]);
      gSimb.append(g);
      return g;
    },
    // Celda de memoria o de tabla que se ilumina (para ROM, FIFO, LIFO).
    celda(x, y, w2, h2, fnTexto, fnActiva) {
      const r = s('rect', { x, y, width: w2, height: h2, rx: 2, class: 'esq-celda' });
      const t = s('text', { x: x + w2 / 2, y: y + h2 / 2 + 4, class: 'esq-celda-txt', 'text-anchor': 'middle' });
      gSimb.append(r, t);
      vivos.push((v, sim) => {
        t.textContent = String(fnTexto(v, sim) ?? '');
        const a = fnActiva ? fnActiva(v, sim) : '';
        if (r.dataset.a !== String(a)) { r.dataset.a = a; t.dataset.a = a; }
      });
      return e;
    },
    puerto(x, y, txt, ancla = 'start') { return e.texto(x, y, txt, { cls: 'esq-puerto chico', ancla }); },
    actualizar(sim) { const v = sim.senales(); for (const f of vivos) f(v, sim); },
  };
  return e;
}
