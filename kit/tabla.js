// Tabla de estados o de funcionamiento: se llena con el historial de la simulación.
import { h } from './dom.js';
import { filasTabla } from './sim.js';

export function crearTabla(cont, { columnas, asinc = false, max = 160, leyenda, alMarcar } = {}) {
  const tbody = h('tbody');
  const tabla = h('table', { class: 'tabla-estados' }, [
    leyenda ? h('caption', { class: 'sr-only', text: leyenda }) : null,
    h('thead', {}, [h('tr', {}, columnas.map((c) => h('th', { scope: 'col', html: c.t, title: c.ayuda || null, class: c.grupo ? `g-${c.grupo}` : null })))]),
    tbody,
  ]);
  const caja = h('div', { class: 'tabla-caja', tabindex: 0, role: 'region', 'aria-label': leyenda || 'Tabla de estados' }, [tabla]);
  const aviso = h('p', { class: 'nota-chica', hidden: true, text: `Se muestran los últimos ${max} renglones.` });
  cont.append(caja, aviso);
  let marcada = null;
  function marcar(n, mover) {
    marcada = n;
    for (const tr of tbody.children) {
      const on = tr.dataset.n === String(n) && tr.dataset.tipo === 'clk';
      tr.classList.toggle('marcada', on);
      if (on && mover) tr.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }
  return {
    actualizar(sim) {
      const filas = filasTabla(sim.hist, columnas, { asinc });
      aviso.hidden = filas.length <= max && !sim.descartadas;
      const ver = filas.slice(-max);
      tbody.replaceChildren(...ver.map((f, i) => {
        const tr = h('tr', { 'data-n': f.n, 'data-tipo': f.tipo, class: `${f.tipo}${i === ver.length - 1 ? ' actual' : ''}` },
          f.celdas.map((v, j) => {
            const c = columnas[j];
            const bit = j > 0 && !c.sinColor && (v === 0 || v === 1) ? ` b${v}` : ''; // la columna del pulso no es un bit
            return h(j === 0 ? 'th' : 'td', { scope: j === 0 ? 'row' : null, class: `${c.cls || ''}${bit}${c.grupo ? ` g-${c.grupo}` : ''}`, text: String(v ?? '') });
          }));
        if (alMarcar && f.tipo === 'clk') tr.addEventListener('pointerenter', () => { marcar(f.n, false); alMarcar(f.n); });
        return tr;
      }));
      caja.scrollTop = caja.scrollHeight;
      if (marcada !== null) marcar(marcada, false);
    },
    marcar: (n) => marcar(n, true),
    // Texto separado por tabuladores, para pegar en una hoja de cálculo.
    copiar(sim) {
      const filas = filasTabla(sim.hist, columnas, { asinc });
      const limpio = (t) => String(t).replace(/<[^>]+>/g, '');
      return [columnas.map((c) => limpio(c.t)).join('\t'), ...filas.map((f) => f.celdas.join('\t'))].join('\n');
    },
  };
}
