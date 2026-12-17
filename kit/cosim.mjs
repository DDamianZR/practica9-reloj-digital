// Cosimulación: compila el sketch .ino con g++ contra un Arduino simulado (kit/mock), lo ejecuta
// con el mismo guion que el modelo de la página y compara LEDs, LCD y monitor serie paso a paso.
// Solo se usa en las pruebas (Node); la página web no lo carga.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crearSim } from './sim.js';

const AQUI = dirname(fileURLToPath(import.meta.url));
const MOCK = join(AQUI, 'mock');
const T_BOTON = 40; // ms que corre el sketch tras cada cambio de botón (el antirrebote es de 30 ms)

export function hayCompilador() {
  try { execFileSync('g++', ['--version'], { stdio: 'ignore' }); return true; } catch (e) { return false; }
}

function compilar(sketch) {
  const ruta = resolve(sketch);
  const firma = createHash('sha1');
  for (const f of [ruta, join(MOCK, 'Arduino.h'), join(MOCK, 'LiquidCrystal.h'), join(MOCK, 'corredor.cpp')]) firma.update(readFileSync(f));
  const dir = join(tmpdir(), 'cosim-dsd');
  mkdirSync(dir, { recursive: true });
  const exe = join(dir, `${firma.digest('hex').slice(0, 16)}${process.platform === 'win32' ? '.exe' : ''}`);
  if (existsSync(exe)) return exe;
  const fuente = join(dir, `${Date.now()}-${process.pid}.cpp`);
  const inc = (p) => p.replace(/\\/g, '/');
  writeFileSync(fuente, `#include "${inc(join(MOCK, 'Arduino.h'))}"\n#include "${inc(ruta)}"\n#include "${inc(join(MOCK, 'corredor.cpp'))}"\n`);
  const r = spawnSync('g++', ['-std=gnu++11', '-O1', '-w', '-static', `-I${MOCK}`, '-o', exe, fuente], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`El sketch no compila contra el Arduino simulado:\n${r.stderr}`);
  return exe;
}

const numPin = (p) => (p.startsWith('A') ? 14 + Number(p.slice(1)) : Number(p.slice(1)));
const hexATexto = (hex) => hex.match(/../g).map((b) => String.fromCharCode(parseInt(b, 16))).join('');
const visible = (t) => t.replace(/[\x00-\x07]/g, (c) => `<${c.charCodeAt(0)}>`);

function leerVolcados(salida) {
  const vol = [];
  let a = { pines: {}, lcd: null, glifos: {}, serie: [] };
  for (const l of salida.split(/\r?\n/)) {
    if (l.startsWith('@pines')) for (const par of l.slice(7).split(' ').filter(Boolean)) { const [p, v] = par.split('='); a.pines[Number(p) >= 14 ? `A${p - 14}` : `D${p}`] = Number(v); }
    else if (l.startsWith('@lcd ')) a.lcd = l.slice(5).split(' ').map(hexATexto);
    else if (l.startsWith('@glifo ')) { const [n, ...f] = l.slice(7).split(' ').map(Number); a.glifos[n] = f; }
    else if (l.startsWith('@serie ')) a.serie.push(l.slice(7));
    else if (l === '@serie') a.serie.push('');
    else if (l === '@fin') { vol.push(a); a = { pines: {}, lcd: null, glifos: {}, serie: [] }; }
  }
  return vol;
}

// Corre los escenarios. Cada uno: { nombre, ini?: { POT: valor }, pasos: [[op, ...args]] } con las
// operaciones presionar, soltar, pulsar, pot, esperar, enviar y reiniciar.
export function cosimular({ sketch, modelo, hw, escenarios }) {
  const exe = compilar(sketch);
  const boton = Object.fromEntries(hw.partes.filter((p) => p.tipo === 'boton').map((p) => [p.id, numPin(p.pin)]));
  const pot = Object.fromEntries(hw.partes.filter((p) => p.tipo === 'pot' && p.pin).map((p) => [p.id, numPin(p.pin) - 14]));
  let comparados = 0;
  for (const esc of escenarios) {
    const sim = crearSim(modelo);
    for (const [id, v] of Object.entries(esc.ini || {})) sim.ent[id] = v;
    // Divide en tramos separados por 'reiniciar': cada tramo es un arranque del Arduino.
    const tramos = [[]];
    for (const p of esc.pasos) { if (p[0] === 'reiniciar') tramos.push([]); else tramos[tramos.length - 1].push(p); }
    let nPaso = 0;
    for (const tramo of tramos) {
      const guion = [];
      const esperado = [];
      const etiquetas = [];
      for (const [id, n] of Object.entries(boton)) guion.push(`P ${n} ${sim.ent[id] ? 0 : 1}`);
      for (const [id, c] of Object.entries(pot)) guion.push(`A ${c} ${sim.ent[id]}`);
      sim.reiniciar();
      let visto = 0;
      const foto = (etq) => {
        const s = sim.salidas();
        esperado.push({ pines: s.pines, lcd: s.lcd ? s.lcd.map((t) => String(t).padEnd(16, ' ').slice(0, 16)) : null, glifos: s.glifos || {}, serie: sim.serie.slice(visto) });
        visto = sim.serie.length; etiquetas.push(etq); guion.push('D');
      };
      guion.push('G', 'T 50'); sim.avanzar(50); foto('arranque');
      for (const p of tramo) {
        const [op, a, b] = p;
        nPaso += 1;
        if (op === 'presionar' || op === 'pulsar') { guion.push(`P ${boton[a]} 0`, `T ${T_BOTON}`); sim.presionar(a); sim.avanzar(T_BOTON); }
        if (op === 'soltar' || op === 'pulsar') { guion.push(`P ${boton[a]} 1`, `T ${T_BOTON}`); sim.soltar(a); sim.avanzar(T_BOTON); }
        if (op === 'pot') { guion.push(`A ${pot[a]} ${b}`, 'T 5'); sim.pot(a, b); sim.avanzar(5); }
        if (op === 'esperar') { guion.push(`T ${a}`); sim.avanzar(a); }
        if (op === 'enviar') { guion.push(`S ${a}`, 'T 5'); sim.enviar(a); sim.avanzar(5); }
        if ((op in { presionar: 1, soltar: 1, pulsar: 1 } && boton[a] === undefined) || (op === 'pot' && pot[a] === undefined)) throw new Error(`Escenario "${esc.nombre}": no existe la entrada ${a}`);
        foto(`paso ${nPaso}: ${p.join(' ')}`);
      }
      nPaso += 1;
      const r = spawnSync(exe, [], { input: `${guion.join('\n')}\n`, encoding: 'latin1', maxBuffer: 64 * 1024 * 1024 });
      if (r.status !== 0) throw new Error(`El sketch simulado terminó con error: ${r.stderr}`);
      const real = leerVolcados(r.stdout);
      if (real.length !== esperado.length) throw new Error(`Se esperaban ${esperado.length} volcados y llegaron ${real.length}`);
      esperado.forEach((e, i) => {
        const g = real[i];
        const donde = `Escenario "${esc.nombre}", ${etiquetas[i]}`;
        const pines = new Set([...Object.keys(e.pines), ...Object.keys(g.pines)]);
        for (const p of pines) {
          if (!(p in e.pines)) throw new Error(`${donde}: el sketch usa ${p} como salida y el modelo no lo declara`);
          if (!(p in g.pines)) throw new Error(`${donde}: el modelo declara ${p} y el sketch no lo configura como salida`);
          if ((e.pines[p] ? 1 : 0) !== g.pines[p]) throw new Error(`${donde}: ${p} vale ${g.pines[p]} en el sketch y ${e.pines[p] ? 1 : 0} en el modelo`);
        }
        if (e.lcd || g.lcd) {
          const ge = (g.lcd || ['', '']).map(visible); const ee = (e.lcd || ['', '']).map(visible);
          if (ge[0] !== ee[0] || ge[1] !== ee[1]) throw new Error(`${donde}: LCD distinto\n  sketch: [${ge[0]}] [${ge[1]}]\n  modelo: [${ee[0]}] [${ee[1]}]`);
          for (const [n, filas] of Object.entries(e.glifos)) if (String(g.glifos[n]) !== String(filas)) throw new Error(`${donde}: el carácter propio ${n} del LCD es distinto\n  sketch: ${g.glifos[n]}\n  modelo: ${filas}`);
        }
        const gs = g.serie.join('\n'); const es = e.serie.join('\n');
        if (gs !== es) throw new Error(`${donde}: monitor serie distinto\n--- sketch ---\n${gs}\n--- modelo ---\n${es}`);
        comparados += 1;
      });
    }
  }
  return { escenarios: escenarios.length, comparados };
}
