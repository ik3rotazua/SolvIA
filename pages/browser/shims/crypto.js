function fingerprint(text) {
  let a = 0xdeadbeef, b = 0x41c6ce57, c = 0x9e3779b9, d = 0x85ebca6b;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    a = Math.imul(a ^ code, 2654435761);
    b = Math.imul(b ^ code, 1597334677);
    c = Math.imul(c ^ code, 2246822507);
    d = Math.imul(d ^ code, 3266489909);
  }
  return [a, b, c, d].map(part => (part >>> 0).toString(16).padStart(8, '0')).join('');
}

function createHash() {
  let input = '';
  return {
    update(text) { input += String(text); return this; },
    digest(encoding) { const hex = fingerprint(input); return encoding === 'base64' ? btoa(hex) : hex; },
  };
}

function randomBytes(size) {
  return Buffer.from(crypto.getRandomValues(new Uint8Array(size)));
}

export default { createHash, randomBytes };
