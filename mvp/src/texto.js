// Utilidades de texto en español: normalización, raíces de palabra y búsqueda de frases.
// Las comparten el clasificador, el motor de reglas y el buscador de la base de conocimiento.

/** Minúsculas, sin tildes y con «wi-fi» unificado. */
export const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/wi-fi/g, 'wifi');

const VACIAS = new Set(('de la el en y a los las un una unos unas que no me se con por para al del lo mi mis es o u ha he han muy ya le les su sus ' +
  'desde cuando como esta este esto estos estas hay pero mas todo toda todos todas nos te tu tus si sin sobre va van voy ni e ' +
  'nada algo cada otro otra otros otras ese esa eso son ser esta estan estoy hace hacer puedo puede podemos pueden tengo tiene tenemos ' +
  'buenos dias hola gracias favor ahora hoy ayer manana aqui alli tambien solo aun asi donde quien cual porque ' +
  'uno dos tres cuatro cinco seis siete ocho nueve diez varios varias mucho mucha pocos pocas vez veces').split(' '));

const SUFIJOS = ['aciones', 'acion', 'amente', 'mente', 'iendo', 'ando', 'ados', 'idos', 'adas', 'idas', 'ada', 'ida', 'ado', 'ido',
  'ar', 'er', 'ir', 'as', 'os', 'a', 'o', 'e'];

/** Raíz aproximada de una palabra ya normalizada: «bloqueada» y «bloqueo» → «bloque». */
export function raiz(t) {
  if (t.length <= 4 || /\d/.test(t)) {
    return t;
  }
  if (t.endsWith('es') && t.length - 2 >= 3) return raizSinPlural(t.slice(0, -2));
  if (t.endsWith('s') && t.length - 1 >= 4) return raizSinPlural(t.slice(0, -1));
  return raizSinPlural(t);
}
function raizSinPlural(t) {
  if (t.length <= 4) return t;
  for (const s of SUFIJOS) {
    if (t.endsWith(s) && t.length - s.length >= 4) return t.slice(0, -s.length);
  }
  return t;
}

/** Palabras con significado de un texto: [{ original, raiz }]. */
export function palabras(texto) {
  const out = [];
  for (const crudo of String(texto ?? '').split(/[^\p{L}\p{N}-]+/u)) {
    const n = norm(crudo).replace(/^-+|-+$/g, '');
    if (!n) continue;
    for (const parte of n.split('-')) {
      if (parte.length < 2 || VACIAS.has(parte)) continue;
      out.push({ original: crudo.toLowerCase(), raiz: raiz(parte) });
    }
  }
  return out;
}

export const raices = texto => palabras(texto).map(p => p.raiz);

/** Expresión regular que encuentra una palabra o frase completa (admite plural) en un texto normalizado. */
export function reFrase(frase) {
  const f = norm(frase).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  return new RegExp('(^|[^a-z0-9])' + f + '(s|es)?(?=[^a-z0-9]|$)');
}

export function recortar(texto, max) {
  const t = String(texto ?? '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const corte = t.slice(0, max - 1);
  const espacio = corte.lastIndexOf(' ');
  return (espacio > max * 0.6 ? corte.slice(0, espacio) : corte).replace(/[\s,;:.]+$/, '') + '…'; // corta por palabra
}

/** Primera frase de una descripción, para usarla como asunto. */
export function resumirAsunto(descripcion) {
  const limpio = String(descripcion ?? '').replace(/\s+/g, ' ').trim()
    .replace(/^(hola|buenos d[ií]as|buenas tardes|buenas noches|buenas)[\s,.!:;]*/i, '');
  const frase = limpio.split(/(?<=[.!?])\s/)[0] || limpio;
  const t = recortar(frase.replace(/[.!]+$/, ''), 78);
  return t.charAt(0).toUpperCase() + t.slice(1);
}
