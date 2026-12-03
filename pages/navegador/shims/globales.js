// Lo que Node da por hecho y un navegador no tiene: `process`, `Buffer` y temporizadores con `.unref()`.
globalThis.process = { env: {}, argv: [], on() {}, exit() {} };

// En Node, setInterval devuelve un objeto con unref(); en el navegador, un número.
Number.prototype.unref = function () { return this; };

const codificador = new TextEncoder();
const descodificador = new TextDecoder();

class Buffer extends Uint8Array {
  static from(valor) {
    if (typeof valor === 'string') return new Buffer(codificador.encode(valor));
    return new Buffer(valor);
  }
  static alloc(n) { return new Buffer(n); }
  static concat(lista) {
    const total = lista.reduce((n, b) => n + b.length, 0);
    const salida = new Buffer(total);
    let pos = 0;
    for (const b of lista) { salida.set(b, pos); pos += b.length; }
    return salida;
  }
  toString(formato) {
    if (formato === 'hex') return Array.from(this, b => b.toString(16).padStart(2, '0')).join('');
    return descodificador.decode(this);
  }
  writeUInt16BE(valor, pos) { new DataView(this.buffer, this.byteOffset, this.byteLength).setUint16(pos, valor); return pos + 2; }
  writeBigUInt64BE(valor, pos) { new DataView(this.buffer, this.byteOffset, this.byteLength).setBigUint64(pos, valor); return pos + 8; }
}
globalThis.Buffer = Buffer;
