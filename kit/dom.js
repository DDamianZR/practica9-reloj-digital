// Utilidades mínimas para crear nodos HTML y SVG.
const NS = 'http://www.w3.org/2000/svg';

function poner(el, attrs, hijos) {
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'text') el.textContent = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const h of [].concat(hijos || [])) if (h !== null && h !== undefined && h !== false) el.append(h);
  return el;
}
export const h = (tag, attrs, hijos) => poner(document.createElement(tag), attrs, hijos);
export const s = (tag, attrs, hijos) => poner(document.createElementNS(NS, tag), attrs, hijos);
export const $ = (sel, raiz = document) => raiz.querySelector(sel);
export const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];

// Polilínea ortogonal con esquinas redondeadas.
export function ruta(pts, r = 4) {
  if (pts.length < 3) return `M${pts.map((p) => p.join(' ')).join('L')}`;
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i - 1]; const [x1, y1] = pts[i]; const [x2, y2] = pts[i + 1];
    const d1 = Math.hypot(x1 - x0, y1 - y0); const d2 = Math.hypot(x2 - x1, y2 - y1);
    const rr = Math.min(r, d1 / 2, d2 / 2);
    if (rr < 0.5) { d += `L${x1} ${y1}`; continue; }
    const ax = x1 - ((x1 - x0) / d1) * rr; const ay = y1 - ((y1 - y0) / d1) * rr;
    const bx = x1 + ((x2 - x1) / d2) * rr; const by = y1 + ((y2 - y1) / d2) * rr;
    d += `L${ax} ${ay}Q${x1} ${y1} ${bx} ${by}`;
  }
  const u = pts[pts.length - 1];
  return `${d}L${u[0]} ${u[1]}`;
}

export function descargar(nombre, contenido, tipo = 'text/plain') {
  const url = URL.createObjectURL(contenido instanceof Blob ? contenido : new Blob([contenido], { type: tipo }));
  const a = h('a', { href: url, download: nombre });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
