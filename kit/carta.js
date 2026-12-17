// Carta de tiempos dibujada a partir del historial de la simulación (el mismo que llena la tabla).
import { s, descargar } from './dom.js';
import { tramosCarta } from './sim.js';

const U = 64; // ancho de un ciclo completo
const ALTO = 22; // amplitud de una señal
const PASO_Y = 36;
const RETARDO = 5; // retardo de propagación dibujado tras el flanco

// Copia un SVG con sus estilos calculados, para exportarlo fuera de la página.
function svgAutonomo(svg) {
  const copia = svg.cloneNode(true);
  const a = svg.querySelectorAll('*'); const b = copia.querySelectorAll('*');
  const props = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'font-family', 'font-size', 'font-weight', 'opacity', 'stroke-linejoin', 'stroke-linecap'];
  a.forEach((el, i) => {
    const cs = getComputedStyle(el);
    b[i].setAttribute('style', props.map((p) => `${p}:${cs.getPropertyValue(p)}`).join(';'));
    b[i].removeAttribute('class');
  });
  const vb = svg.viewBox.baseVal;
  copia.setAttribute('width', vb.width); copia.setAttribute('height', vb.height);
  copia.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copia.insertBefore(s('rect', { x: vb.x, y: vb.y, width: vb.width, height: vb.height, fill: getComputedStyle(svg).backgroundColor }), copia.firstChild);
  return { texto: new XMLSerializer().serializeToString(copia), w: vb.width, h: vb.height };
}

export function crearCarta(cont, { senales, maxCiclos = 60, nombre = 'carta-de-tiempos', alMarcar } = {}) {
  const caja = s('svg', { class: 'carta', role: 'img', 'aria-label': 'Carta de tiempos' });
  const desliza = document.createElement('div');
  desliza.className = 'carta-desliza'; desliza.tabIndex = 0;
  desliza.setAttribute('role', 'region'); desliza.setAttribute('aria-label', 'Carta de tiempos, desplázala en horizontal');
  desliza.append(caja); cont.append(desliza);
  const MARGEN = Math.max(70, ...senales.map((sg) => (sg.etq || sg.k).length * 7.4 + 24));
  let marcado = null;
  let bandas = [];

  function dibujar(hist) {
    let tr = tramosCarta(hist);
    const fin = tr.length ? tr[tr.length - 1].x1 : 0;
    const desde = Math.max(0, fin - maxCiclos);
    tr = tr.filter((t) => t.x1 > desde);
    const x0 = tr.length ? tr[0].x0 : 0;
    const X = (x) => MARGEN + (x - x0) * U;
    const ancho = MARGEN + Math.max(6, fin - x0 + 0.5) * U + 12;
    const alto = 26 + senales.length * PASO_Y + 6;
    caja.setAttribute('viewBox', `0 0 ${ancho} ${alto}`);
    caja.setAttribute('width', ancho); caja.setAttribute('height', alto);
    caja.replaceChildren();
    bandas = [];
    const gBandas = s('g'); const gRejilla = s('g'); const gOndas = s('g');
    caja.append(gBandas, gRejilla, gOndas);
    // Flancos: línea guía, número de pulso y banda para resaltar.
    for (const t of tr) {
      if (!t.flanco) continue;
      const x = X(t.x0);
      gRejilla.append(s('line', { x1: x, x2: x, y1: 18, y2: alto - 4, class: 'carta-guia' }),
        s('text', { x, y: 12, class: 'carta-num', 'text-anchor': 'middle', text: t.n }));
      const b = s('rect', { x: x - U / 2, y: 16, width: U, height: alto - 18, class: 'carta-banda', 'data-n': t.n });
      b.addEventListener('pointerenter', () => { marcar(t.n); if (alMarcar) alMarcar(t.n); });
      gBandas.append(b); bandas.push(b);
    }
    senales.forEach((sg, i) => {
      const yb = 26 + i * PASO_Y + ALTO + 4; // nivel bajo
      const ya = yb - ALTO; // nivel alto
      gOndas.append(s('text', { x: MARGEN - 10, y: yb - ALTO / 2 + 4, class: 'carta-etq', 'text-anchor': 'end', text: sg.etq || sg.k }));
      if (!tr.length) return;
      if (sg.tipo === 'clk') {
        let d = '';
        tr.forEach((t, j) => {
          const y = t.clk ? ya : yb;
          d += j === 0 ? `M${X(t.x0)} ${y}` : `V${y}`;
          d += `H${X(t.x1)}`;
          if (t.flanco) gOndas.append(s('path', { d: `M${X(t.x0) - 4} ${yb - ALTO / 2 + 4}l4 -7l4 7z`, class: 'carta-flecha' }));
        });
        d += `V${yb}H${X(fin) + U / 2}`;
        gOndas.append(s('path', { d, class: 'carta-onda clk' }));
        return;
      }
      const val = (t) => (sg.de ? sg.de(t.v) : t.v[sg.k]);
      if (sg.tipo === 'bus') {
        // Tramos de valor constante, con cambio cruzado.
        const grupos = [];
        for (const t of tr) {
          const v = val(t); const xi = X(t.x0) + (t.flanco ? RETARDO : 0);
          const u = grupos[grupos.length - 1];
          if (u && u.v === v) u.x1 = X(t.x1); else { if (u) u.x1 = xi; grupos.push({ v, x0: xi, x1: X(t.x1) }); }
        }
        grupos[grupos.length - 1].x1 = X(fin) + U / 2;
        grupos.forEach((gp, j) => {
          const a = gp.x0 + (j ? 3 : 0); const z = gp.x1 - (j < grupos.length - 1 ? 3 : 0);
          const ym = (ya + yb) / 2;
          const d = `M${gp.x0} ${ym}L${a} ${ya}H${z}L${gp.x1} ${ym}L${z} ${yb}H${a}Z`;
          gOndas.append(s('path', { d, class: 'carta-bus' }));
          const txt = sg.fmt ? sg.fmt(gp.v) : String(gp.v);
          if (gp.x1 - gp.x0 > txt.length * 6 + 6) gOndas.append(s('text', { x: (gp.x0 + gp.x1) / 2, y: ym + 3.6, class: 'carta-bus-txt', 'text-anchor': 'middle', text: txt }));
        });
        return;
      }
      let d = ''; let previo = null;
      for (const t of tr) {
        const v = val(t) ? 1 : 0; const y = v ? ya : yb;
        const xi = X(t.x0) + (t.flanco && !sg.entrada ? RETARDO : 0);
        if (previo === null) d += `M${X(t.x0)} ${y}`;
        else if (v !== previo) d += `H${xi}V${y}`;
        previo = v;
      }
      d += `H${X(fin) + U / 2}`;
      gOndas.append(s('path', { d: `${d}V${yb}H${X(x0)}Z`, class: `carta-relleno ${sg.cls || ''}` }),
        s('path', { d, class: `carta-onda ${sg.cls || ''}` }));
    });
    marcar(marcado, false);
    desliza.scrollLeft = desliza.scrollWidth;
  }
  function marcar(n, mover = true) {
    marcado = n;
    for (const b of bandas) {
      const on = Number(b.dataset.n) === n;
      b.classList.toggle('marcada', on);
      if (on && mover) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }
  return {
    actualizar: (sim) => dibujar(sim.hist),
    marcar: (n) => marcar(n, true),
    exportarSVG() { descargar(`${nombre}.svg`, svgAutonomo(caja).texto, 'image/svg+xml'); },
    exportarPNG() {
      const { texto, w, h } = svgAutonomo(caja);
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2;
        const ctx = c.getContext('2d'); ctx.scale(2, 2); ctx.drawImage(img, 0, 0);
        c.toBlob((b) => descargar(`${nombre}.png`, b));
      };
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(texto)}`;
    },
  };
}
