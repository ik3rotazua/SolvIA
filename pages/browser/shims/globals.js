globalThis.process = { env: {}, argv: [], on() {}, exit() {} };

Number.prototype.unref = function () { return this; };

const encoder = new TextEncoder();
const decoder = new TextDecoder();

class Buffer extends Uint8Array {
  static from(value) {
    if (typeof value === 'string') return new Buffer(encoder.encode(value));
    return new Buffer(value);
  }
  static alloc(size) { return new Buffer(size); }
  static concat(list) {
    const total = list.reduce((sum, chunk) => sum + chunk.length, 0);
    const output = new Buffer(total);
    let offset = 0;
    for (const chunk of list) { output.set(chunk, offset); offset += chunk.length; }
    return output;
  }
  toString(encoding) {
    if (encoding === 'hex') return Array.from(this, byte => byte.toString(16).padStart(2, '0')).join('');
    return decoder.decode(this);
  }
  writeUInt16BE(value, offset) { new DataView(this.buffer, this.byteOffset, this.byteLength).setUint16(offset, value); return offset + 2; }
  writeBigUInt64BE(value, offset) { new DataView(this.buffer, this.byteOffset, this.byteLength).setBigUint64(offset, value); return offset + 8; }
}
globalThis.Buffer = Buffer;
