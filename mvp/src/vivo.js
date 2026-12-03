// Tiempo real: un WebSocket por pantalla abierta, solo de servidor a navegador.
// Lo que el navegador quiere decir lo dice por HTTP; así este módulo no necesita
// interpretar mensajes entrantes y cabe en pocas líneas sin dependencias.
import crypto from 'node:crypto';
import { cfg } from './datos.js';

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const conexiones = new Set();

function trama(texto, opcode = 0x1) {
  const carga = Buffer.from(texto);
  const n = carga.length;
  let cab;
  if (n < 126) {
    cab = Buffer.from([0x80 | opcode, n]);
  } else if (n < 65536) {
    cab = Buffer.alloc(4);
    cab[0] = 0x80 | opcode; cab[1] = 126; cab.writeUInt16BE(n, 2);
  } else {
    cab = Buffer.alloc(10);
    cab[0] = 0x80 | opcode; cab[1] = 127; cab.writeBigUInt64BE(BigInt(n), 2);
  }
  return Buffer.concat([cab, carga]);
}

/** Acepta la conexión WebSocket en /api/vivo?rol=&id=&peer= */
export function aceptarVivo(req, socket) {
  const url = new URL(req.url, 'http://x');
  const clave = req.headers['sec-websocket-key'];
  if (url.pathname !== '/api/vivo' || !clave) { socket.destroy(); return; }
  const rol = url.searchParams.get('rol');
  const id = url.searchParams.get('id') || '';
  const c = { socket, rol, id, peer: url.searchParams.get('peer') || '', clienteId: null, equipo: null };
  if (rol === 'cliente') c.clienteId = cfg.idx.contacto.get(id)?.clienteId || null;
  if (rol === 'agente') c.equipo = cfg.idx.agente.get(id)?.equipo || null;

  const aceptacion = crypto.createHash('sha1').update(clave + GUID).digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + aceptacion + '\r\n\r\n');
  socket.setNoDelay(true);
  conexiones.add(c);

  const cerrar = () => {
    if (!conexiones.delete(c)) return;
    try { socket.destroy(); } catch { /* ya cerrado */ }
    for (const fn of alCerrar) { try { fn(c); } catch { /* sigue con el resto */ } }
  };
  socket.on('data', buf => {
    if ((buf[0] & 0x0f) === 0x8) { // el navegador cierra: se responde y se suelta
      try { socket.write(trama('', 0x8)); } catch { /* ya cerrado */ }
      cerrar();
    }
  });
  socket.on('close', cerrar);
  socket.on('error', cerrar);
  enviarA(c, { t: 'hola' });
}

const alCerrar = [];
export function alDesconectar(fn) { alCerrar.push(fn); }

function enviarA(c, objeto) {
  try { c.socket.write(trama(JSON.stringify(objeto))); } catch { /* conexión rota: se limpiará sola */ }
}

/** Envía a cada conexión lo que devuelva `fn(conexion)`; null = no enviar. Devuelve cuántas lo reciben. */
export function difundir(fn) {
  let n = 0;
  for (const c of conexiones) {
    const o = fn(c);
    if (o) { enviarA(c, o); n++; }
  }
  return n;
}

export function enviarAPeer(peer, objeto) {
  return difundir(c => (c.peer === peer ? objeto : null));
}

export const numeroConexiones = () => conexiones.size;

// Latido: mantiene viva la conexión a través de proxies y detecta sockets muertos.
setInterval(() => {
  for (const c of conexiones) {
    try { c.socket.write(trama('', 0x9)); } catch { /* se limpiará en 'close' */ }
  }
}, 25000).unref();
