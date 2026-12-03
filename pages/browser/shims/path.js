const sep = '/';

function normalize(input) {
  const absolute = input.startsWith('/');
  const segments = [];
  for (const segment of input.split('/')) {
    if (!segment || segment === '.') continue;
    if (segment === '..') {
      if (segments.length && segments[segments.length - 1] !== '..') segments.pop();
      else if (!absolute) segments.push('..');
    } else {
      segments.push(segment);
    }
  }
  return (absolute ? '/' : '') + segments.join('/') || (absolute ? '/' : '.');
}

const join = (...parts) => normalize(parts.filter(Boolean).join('/'));

function resolve(...parts) {
  let resolved = '';
  for (const part of parts) resolved = String(part).startsWith('/') ? String(part) : resolved + '/' + part;
  return normalize(resolved.startsWith('/') ? resolved : '/' + resolved);
}

function dirname(input) {
  const index = input.lastIndexOf('/');
  if (index < 0) return '.';
  return index === 0 ? '/' : input.slice(0, index);
}

function extname(input) {
  const name = input.slice(input.lastIndexOf('/') + 1);
  const index = name.lastIndexOf('.');
  return index <= 0 ? '' : name.slice(index);
}

export default { sep, join, resolve, dirname, extname };
