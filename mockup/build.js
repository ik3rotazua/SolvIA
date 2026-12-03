// Genera mockup/index.html: un único fichero con el CSS y el JS incrustados, a partir de src/.
// Uso: node mockup/build.js
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, 'src');
const read = rel => fs.readFileSync(path.join(SRC, rel), 'utf8');

function build() {
  return read('index.html')
    .replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>\n' + read(href) + '</style>')
    .replace(/<script src="([^"]+)"><\/script>/g, (m, src) => '<script>\n' + read(src) + '</script>')
    .replace('<!doctype html>', '<!doctype html>\n<!-- Generado por build.js a partir de src/. Edita allí y ejecuta: node mockup/build.js -->');
}

module.exports = { build };

if (require.main === module) {
  const out = path.join(__dirname, 'index.html');
  fs.writeFileSync(out, build());
  console.log('Generado ' + out + ' (' + Math.round(fs.statSync(out).size / 1024) + ' KB)');
}
