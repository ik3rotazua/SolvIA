// Sustituto de node:crypto. El servidor solo necesita identificadores aleatorios y una huella
// estable de la configuración; aquí nada protege un secreto, así que basta una huella sencilla.

function huella(texto) {
  let a = 0xdeadbeef, b = 0x41c6ce57, c = 0x9e3779b9, d = 0x85ebca6b;
  for (let i = 0; i < texto.length; i++) {
    const k = texto.charCodeAt(i);
    a = Math.imul(a ^ k, 2654435761);
    b = Math.imul(b ^ k, 1597334677);
    c = Math.imul(c ^ k, 2246822507);
    d = Math.imul(d ^ k, 3266489909);
  }
  return [a, b, c, d].map(n => (n >>> 0).toString(16).padStart(8, '0')).join('');
}

function createHash() {
  let acumulado = '';
  return {
    update(texto) { acumulado += String(texto); return this; },
    digest(formato) { const h = huella(acumulado); return formato === 'base64' ? btoa(h) : h; },
  };
}

function randomBytes(n) {
  return Buffer.from(crypto.getRandomValues(new Uint8Array(n)));
}

export default { createHash, randomBytes };
