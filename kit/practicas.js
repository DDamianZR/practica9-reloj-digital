// Lista de las 10 prácticas: la usan la navegación de cada página, el índice y las herramientas.
export const USUARIO = 'DDamianZR';
export const INDICE = { repo: 'practicas-dsd', url: 'https://ddamianzr.github.io/practicas-dsd/' };
export const PRACTICAS = [
  { n: 1, repo: 'practica1-registro-siso', t: 'Registro SISO', d: 'Entrada serie y salida serie con 4 flip-flops D' },
  { n: 2, repo: 'practica2-registro-sipo', t: 'Registro SIPO de 8 bits', d: 'Entrada serie y salida paralela' },
  { n: 3, repo: 'practica3-registros-piso-pipo', t: 'Registros PISO y PIPO', d: 'Carga paralela de 4 bits con salida serie o paralela' },
  { n: 4, repo: 'practica4-registro-bidireccional', t: 'Registro bidireccional de 8 bits', d: 'Corrimiento a izquierda o derecha con MUX 2:1' },
  { n: 5, repo: 'practica5-contador-johnson', t: 'Contador Johnson de 8 bits', d: 'Anillo torcido de 16 estados' },
  { n: 6, repo: 'practica6-mux-rom', t: 'Multiplexor 4:1 y ROM', d: 'Cuatro MUX en paralelo leen una ROM y la muestran en 7 segmentos' },
  { n: 7, repo: 'practica7-automata-101', t: 'Autómata detector de 101', d: 'Máquina de Moore de cuatro estados' },
  { n: 8, repo: 'practica8-mealy-moore', t: 'Máquinas de Mealy y Moore', d: 'Control de acceso con la secuencia 1101' },
  { n: 9, repo: 'practica9-reloj-digital', t: 'Reloj digital', d: 'Cascada de contadores para horas, minutos y segundos' },
  { n: 10, repo: 'practica10-fifo-lifo', t: 'Memorias FIFO y LIFO', d: 'Cola y pila de 8 posiciones' },
];
export const urlDe = (p) => `https://${USUARIO.toLowerCase()}.github.io/${p.repo}/`;
export const repoDe = (p) => `https://github.com/${USUARIO}/${p.repo}`;
