// Sustituto de node:http y node:https: no abre ningún puerto. Guarda la función que atiende
// las peticiones para que entrada.js se las pase directamente.
export const servidores = [];

function createServer(...args) {
  const servidor = {
    fn: args[args.length - 1],
    oyentes: {},
    on(nombre, fn) { (servidor.oyentes[nombre] ||= []).push(fn); return servidor; },
    once() { return servidor; },
    listen(...resto) {
      const cb = resto[resto.length - 1];
      if (typeof cb === 'function') queueMicrotask(cb);
      return servidor;
    },
  };
  servidores.push(servidor);
  return servidor;
}

export default { createServer };
