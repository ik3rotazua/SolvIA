// Sustituto de node:events.
export class EventEmitter {
  #oyentes = new Map();
  on(nombre, fn) {
    if (!this.#oyentes.has(nombre)) this.#oyentes.set(nombre, []);
    this.#oyentes.get(nombre).push(fn);
    return this;
  }
  off(nombre, fn) {
    const lista = this.#oyentes.get(nombre);
    if (lista) this.#oyentes.set(nombre, lista.filter(f => f !== fn));
    return this;
  }
  once(nombre, fn) {
    const una = (...args) => { this.off(nombre, una); fn(...args); };
    return this.on(nombre, una);
  }
  emit(nombre, ...args) {
    const lista = this.#oyentes.get(nombre);
    if (!lista || !lista.length) return false;
    for (const fn of [...lista]) fn(...args);
    return true;
  }
  setMaxListeners() { return this; }
}
export default { EventEmitter };
