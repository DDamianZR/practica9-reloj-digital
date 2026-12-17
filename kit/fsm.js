// Diagrama de estados animado: resalta el estado actual y la última transición tomada.
import { s } from './dom.js';

const R = 30;

export function crearFSM(cont, { w, h, estados, trans, leyenda = 'Diagrama de estados', prefijo = 'f' }) {
  const svg = s('svg', { viewBox: `0 0 ${w} ${h}`, class: 'fsm', role: 'img', 'aria-label': leyenda });
  svg.append(s('defs', {}, [
    s('marker', { id: `${prefijo}-fl`, viewBox: '0 0 10 10', refX: 9, refY: 5, markerUnits: 'userSpaceOnUse', markerWidth: 10, markerHeight: 10, orient: 'auto-start-reverse' }, [s('path', { d: 'M0 0L10 5L0 10z', class: 'fsm-punta' })]),
    s('marker', { id: `${prefijo}-fla`, viewBox: '0 0 10 10', refX: 9, refY: 5, markerUnits: 'userSpaceOnUse', markerWidth: 10, markerHeight: 10, orient: 'auto-start-reverse' }, [s('path', { d: 'M0 0L10 5L0 10z', class: 'fsm-punta activa' })]),
  ]));
  const gT = s('g'); const gE = s('g');
  svg.append(gT, gE);
  cont.append(svg);
  const pos = Object.fromEntries(estados.map((e) => [e.id, e]));
  const elT = new Map(); const elE = new Map();

  for (const t of trans) {
    const a = pos[t.de]; const b = pos[t.a];
    let d; let lx; let ly;
    if (t.de === t.a) {
      // Lazo: sale y regresa al mismo estado. ang = dirección del lazo en grados (0 = arriba).
      const ang = ((t.ang ?? 0) - 90) * Math.PI / 180;
      const a1 = ang - 0.42; const a2 = ang + 0.42;
      const p1 = [a.x + R * Math.cos(a1), a.y + R * Math.sin(a1)]; const p2 = [a.x + R * Math.cos(a2), a.y + R * Math.sin(a2)];
      const c1 = [a.x + (R + 46) * Math.cos(a1 - 0.25), a.y + (R + 46) * Math.sin(a1 - 0.25)];
      const c2 = [a.x + (R + 46) * Math.cos(a2 + 0.25), a.y + (R + 46) * Math.sin(a2 + 0.25)];
      d = `M${p1[0]} ${p1[1]}C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${p2[0]} ${p2[1]}`;
      lx = a.x + (R + 33) * Math.cos(ang); ly = a.y + (R + 33) * Math.sin(ang) + 4;
    } else {
      const dx = b.x - a.x; const dy = b.y - a.y; const L = Math.hypot(dx, dy);
      const nx = -dy / L; const ny = dx / L; // normal
      const c = t.c ?? 0; // curvatura (px); positivo = hacia la izquierda del sentido de avance
      const mx = (a.x + b.x) / 2 + nx * c; const my = (a.y + b.y) / 2 + ny * c;
      const sal = (p, q) => { const ex = q[0] - p.x; const ey = q[1] - p.y; const l = Math.hypot(ex, ey); return [p.x + (ex / l) * R, p.y + (ey / l) * R]; };
      const p1 = sal(a, [mx, my]); const p2 = sal(b, [mx, my]);
      d = `M${p1[0]} ${p1[1]}Q${mx} ${my} ${p2[0]} ${p2[1]}`;
      const off = (c >= 0 ? 1 : -1) * (t.sep ?? 11);
      lx = (a.x + b.x) / 2 + nx * (c / 2 + off) + (t.dx || 0); ly = (a.y + b.y) / 2 + ny * (c / 2 + off) + 4 + (t.dy || 0);
    }
    const g = s('g', { class: 'fsm-trans' }, [
      s('path', { d, class: 'fsm-arco', 'marker-end': `url(#${prefijo}-fl)` }),
      s('text', { x: lx, y: ly, class: 'fsm-etq', 'text-anchor': 'middle', text: t.etq }),
    ]);
    gT.append(g); elT.set(t.id ?? `${t.de}>${t.a}:${t.etq}`, g);
  }
  for (const e of estados) {
    const g = s('g', { class: 'fsm-estado' }, [
      s('circle', { cx: e.x, cy: e.y, r: R }),
      e.acepta ? s('circle', { cx: e.x, cy: e.y, r: R - 5, class: 'fsm-doble' }) : null,
      s('text', { x: e.x, y: e.y + (e.sub ? -1 : 5), class: 'fsm-nombre', 'text-anchor': 'middle', text: e.etq ?? e.id }),
      e.sub ? s('text', { x: e.x, y: e.y + 14, class: 'fsm-sub', 'text-anchor': 'middle', text: e.sub }) : null,
      e.nota ? s('text', { x: e.x, y: e.y + R + 16, class: 'fsm-nota', 'text-anchor': 'middle', text: e.nota }) : null,
    ]);
    if (e.inicial) gT.append(s('path', { d: `M${e.x - R - 34} ${e.y}H${e.x - R - 2}`, class: 'fsm-arco', 'marker-end': `url(#${prefijo}-fl)` }));
    gE.append(g); elE.set(e.id, g);
  }
  let previa = null;
  return {
    svg,
    // actual: id del estado; ultima: id de la transición recién tomada (o null).
    actualizar({ actual, ultima, pulso }) {
      for (const [id, g] of elE) g.classList.toggle('actual', id === actual);
      for (const [id, g] of elT) {
        const on = id === ultima;
        g.classList.toggle('activa', on);
        g.firstChild.setAttribute('marker-end', `url(#${prefijo}-${on ? 'fla' : 'fl'})`);
      }
      // Reinicia la animación cuando se repite la misma transición.
      const firma = `${ultima}#${pulso}`;
      if (ultima && firma !== previa) {
        const g = elT.get(ultima);
        if (g) { g.classList.remove('corre'); void g.getBoundingClientRect(); g.classList.add('corre'); }
      }
      previa = firma;
    },
  };
}
