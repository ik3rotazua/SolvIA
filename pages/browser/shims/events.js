export class EventEmitter {
  #listeners = new Map();

  on(name, listener) {
    if (!this.#listeners.has(name)) this.#listeners.set(name, []);
    this.#listeners.get(name).push(listener);
    return this;
  }

  emit(name, ...args) {
    const listeners = this.#listeners.get(name);
    if (!listeners || !listeners.length) return false;
    for (const listener of [...listeners]) listener(...args);
    return true;
  }

  setMaxListeners() { return this; }
}
